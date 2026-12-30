// Run after building. Use isolated local MongoDB data and never send real pushes.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const mongoose = require('mongoose');
process.env.NODE_ENV = 'test';
process.env.PUBLIC_BASE_URL = 'https://media.example.org';
process.env.S3_BUCKET = '';
process.env.MONGODB_URI = 'mongodb://127.0.0.1:' + (process.env.TEST_MONGO_PORT || '27017') + '/notifications_' + randomUUID();
const { createApp } = require('../dist/app');
const { Admin, User, Campaign, Notification, NotificationTopic, Greeting } = require('../dist/models');
const { signAccessToken } = require('../dist/services/authService');
const fcm = require('../dist/services/fcmService');
const { processDueNotifications } = require('../dist/services/campaignService');

test('topic preferences control inbox and push for manual, scheduled and publication events', async t => {
  const pushes = [];
  const payloads = [];
  t.mock.method(fcm, 'sendPushToTokens', async (tokens, title, body, data, card) => {
    payloads.push(card ? fcm.cardContent(title, body, data) : fcm.pushContent(title, body, data));
    pushes.push(...tokens.map(token => [token, data.topicKey]));
    return { sent: tokens.length };
  });
  await mongoose.connect(process.env.MONGODB_URI);
  t.after(async () => { await mongoose.connection.dropDatabase(); await mongoose.disconnect(); });
  await Greeting.init();
  const server = createApp().listen(0, '127.0.0.1');
  await require('node:events').once(server, 'listening');
  t.after(() => server.close());
  const admin = await Admin.create({name:'Test',email:'test@example.org',passwordHash:'test'});
  const users = await User.create([{name:'Festivals'}, {name:'Family'}, {name:'None'}]);
  await NotificationTopic.create(['festivals','family'].map(key => ({key,name:{en:key}})));
  const call = async (path, body, user = admin, method = 'POST', status = 200) => {
    const type = user === admin ? 'admin' : 'user';
    const bearer = signAccessToken({type,sub:user.id});
    const response = await fetch('http://127.0.0.1:'+server.address().port+'/api/'+(type === 'admin' ? 'admin' : 'v1')+'/'+path, {
      method,headers:{'Accept-Language':'hi-IN',Authorization:'Bearer '+bearer,'Content-Type':'application/json'},body:JSON.stringify(body),
    });
    const result = await response.json();
    assert.equal(response.status,status,path+' '+result.message);
    return result.data;
  };
  for (const [i,user] of users.entries()) {
    await call('devices',{platform:'android',token:'mock-device-'+i,notificationCard:i===1},user);
    await call('me/notification-settings',{preferredTime:'07:00',topics:[
      {key:'festivals',enabled:i===0},{key:'family',enabled:i===1},
    ]},user,'PUT');
  }
  const message = {title:{en:'Happy Holi'},body:{en:'Celebrate'},sendNow:true};
  await call('campaigns',message,admin,'POST',400);
  await call('campaigns',{...message,topicKey:'unknown'},admin,'POST',400);
  const form = new FormData();
  const png = await require('sharp')({create:{width:1500,height:900,channels:3,background:'orange'}}).png().toBuffer();
  form.append('image', new Blob([png], {type:'image/png'}),'test.png');
  const response = await fetch('http://127.0.0.1:'+server.address().port+'/api/admin/campaigns/image',{
    method:'POST',headers:{Authorization:'Bearer '+signAccessToken({type:'admin',sub:admin.id})},body:form,
  });
  assert.equal(response.status,200);
  const {imageUrl} = (await response.json()).data;
  assert.match(imageUrl,/^\/uploads\/campaign\/.*\.jpg$/);
  t.after(()=>require('fs/promises').unlink('.'+imageUrl));
  const media=await fetch('http://127.0.0.1:'+server.address().port+imageUrl);
  assert.equal(media.headers.get('content-type'),'image/jpeg');
  assert.ok((await media.arrayBuffer()).byteLength<1048576);
  const manual = await call('campaigns',{...message,topicKey:'festivals',imageUrl});
  assert.equal(payloads[0].notification.imageUrl,'https://media.example.org'+imageUrl);
  assert.equal(payloads[0].android.notification.imageUrl,payloads[0].notification.imageUrl);
  assert.equal(payloads[0].data.imageUrl,imageUrl);
  assert.equal((await Notification.findOne({campaign:manual.id})).imageUrl,imageUrl);
  const remote='https://example.org/image.jpg?size=320';
  assert.equal(fcm.pushContent('test','body',{imageUrl:remote}).notification.imageUrl,remote);
  assert.deepEqual(fcm.pushContent('test','body',{}).notification,{title:'test',body:'body'});
  assert.equal(manual.sentCount,1);
  assert.deepEqual(pushes,[['mock-device-0','festivals']]);
  const later = new Date(Date.now()+600000);
  const greeting = {title:{en:'Family day'},imageUrl:'/test.png',category:new mongoose.Types.ObjectId().toString()};
  const silent = await call('greetings',greeting);
  const path = 'greetings/' + silent.id;
  await call(path,{publishAt:'invalid'},admin,'PATCH',400);
  await call(path,{publishAt:later.toISOString()},admin,'PATCH');
  await call(path,undefined,users[0],'GET',404);
  await call(path+'/share',{action:'share'},users[0],'POST',404);
  assert.equal((await call('greetings',undefined,users[0],'GET')).length,0);
  const { refreshPublishedGreetings } = require('../dist/services/publication');
  const refresh = t.mock.method(require('../dist/services/liveUpdates'),'notifyChanges',()=>{});
  const before = new Date(+later-1);
  await refreshPublishedGreetings(new Date(),before);
  assert.equal(refresh.mock.callCount(),0);
  await refreshPublishedGreetings(before,later);
  await refreshPublishedGreetings(later,new Date(+later+1));
  assert.equal(refresh.mock.callCount(),1);
  refresh.mock.restore();
  await call(path,{publishAt:new Date(Date.now()-1000).toISOString()},admin,'PATCH');
  assert.equal((await call(path,undefined,users[0],'GET')).id,silent.id);
  assert.equal((await call('greetings',undefined,users[0],'GET'))[0].id,silent.id);
  const event = await call('greetings',{...greeting,topicKey:'family',publishAt:later.toISOString()});
  const disabled = await call('greetings',{...greeting,topicKey:'family',active:false});
  await processDueNotifications();
  assert.equal(pushes.length,1);
  await Promise.all([processDueNotifications(later),processDueNotifications(later)]);
  assert.equal(payloads[1].data.layout, 'card_v1');
  assert.equal(payloads[1].data.body, 'Family day');
  assert.equal(payloads[1].android.priority, 'high');
  assert.equal(payloads[1].notification, undefined);
  assert.deepEqual(pushes[1],['mock-device-1','family']);
  assert.equal(await Campaign.countDocuments({automatic:true}),1);
  await call('greetings/'+event.id,{title:{en:'Edited'}},admin,'PATCH');
  await processDueNotifications(later);
  assert.equal(pushes.length,2);
  assert.equal(await Notification.countDocuments({user:users[2]._id}),0);
  assert.equal(await Notification.countDocuments({user:users[1]._id,greeting:event.id}),1);
  await call('greetings/'+disabled.id,{active:true},admin,'PATCH');
  await processDueNotifications(later);
  assert.equal(pushes.length,3);
  await call('campaigns',{...message,sendNow:false,topicKey:'festivals',scheduleAt:later.toISOString()});
  await call('me/notification-settings',{preferredTime:'07:00',topics:[{key:'festivals',enabled:false},{key:'family',enabled:true}]},users[0],'PUT');
  await processDueNotifications(later);
  assert.equal(pushes.length,3);
  assert.equal(await Notification.countDocuments(),3);
  await call('devices',{platform:'android',token:'mock-device-1'},users[2]);
  await call('campaigns',{...message,topicKey:'family'});
  assert.deepEqual(pushes.slice(3),[['mock-device-0','family']]);

  const interrupted = await Campaign.create({...message,topicKey:'family',status:'sending'});
  const entry = {campaign:interrupted._id,title:message.title,body:message.body};
  await Notification.create({...entry,user:users[1]._id,pushPending:false,pushTargets:1,pushAccepted:1});
  await Notification.create({...entry,user:users[0]._id,pushPending:true});
  await processDueNotifications();
  assert.equal(pushes.length,4);
  await Campaign.collection.updateOne({_id:interrupted._id},{$set:{updatedAt:new Date(Date.now()-180000)}});
  await Promise.all([processDueNotifications(),processDueNotifications()]);
  assert.deepEqual(pushes.slice(4),[['mock-device-0','family']]);
  assert.equal(await Notification.countDocuments({campaign:interrupted._id}),2);
  const completed = await Campaign.findById(interrupted._id);
  assert.equal(completed.status,'sent');
  assert.equal(completed.pushAccepted,2);
});
