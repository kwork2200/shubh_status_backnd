// Run after npm run build. Only touches a new, randomly named local database.
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const { randomUUID } = require('node:crypto');
const { test } = require('node:test');
Object.assign(process.env, {
  NODE_ENV: 'test', SMS_PROVIDER:'console',
  MONGODB_URI: 'mongodb://127.0.0.1:' + (process.env.TEST_MONGO_PORT || '27017') + '/auth_' + randomUUID(),
  FACEBOOK_APP_ID:'test-app', FACEBOOK_APP_SECRET:'test-secret', TRUECALLER_CLIENT_ID:'tc-test', GOOGLE_CLIENT_ID:'google-test'
});
const { createApp } = require('../dist/app');
const { User } = require('../dist/models');
const { smsProvider } = require('../dist/services/smsService');
const { OAuth2Client } = require('google-auth-library');

test('OTP, social login, linking, refresh, logout, blocked users and deletion', async t => {
  await mongoose.connect(process.env.MONGODB_URI);
  t.after(async () => { await mongoose.connection.dropDatabase(); await mongoose.disconnect(); });
  await User.init();
  let otp;
  t.mock.method(smsProvider,'sendOtp',async (_,code) => { otp=code; });
  t.mock.method(OAuth2Client.prototype,'verifyIdToken',async ({audience}) => {
    assert.equal(audience,'google-test');
    return {getPayload:()=>({sub:'google-1', email_verified:true,email:'test@example.org',name:'Google'})};
  });
  const localFetch = global.fetch;
  let valid = false;
  t.mock.method(global,'fetch',async (url,options) => {
    if (url.includes('/debug_token')) return Response.json({data:{app_id:valid?'test-app':'other',is_valid:true,user_id:'fb-1',type:'USER'}});
    if (url.includes('/me?')) return Response.json({id:'fb-1',name:'Facebook',email:'test@example.org'});
    if (url.endsWith('/token')) {
      assert.equal(options.body.get('client_id'),'tc-test');
      return Response.json({access_token:'verified'});
    }
    if (url.endsWith('/userinfo')) return Response.json({sub:'tc-1',phone_number:'+919876543210',phone_number_verified:valid});
    throw Error('Unexpected provider request');
  });
  const server=createApp().listen(0,'127.0.0.1');
  await require('node:events').once(server,'listening');
  t.after(()=>server.close());
  async function call(path, body, status=200, bearer='', method='POST') {
    const response=await localFetch('http://127.0.0.1:'+server.address().port+'/api/v1/'+path,{
      method, headers:{'Content-Type':'application/json',Authorization:'Bearer '+bearer},body:JSON.stringify(body)
    });
    const result=await response.json();
    assert.equal(response.status,status,path+' '+result.code);
    return result.data;
  }
  const phone='9876543210';
  await call('auth/send-otp',{phone,name:'OTP user'});
  await call('auth/verify-otp',{phone,otp:'000000'},400);
  const login=await call('auth/verify-otp',{phone,otp});
  await call('auth/verify-otp',{phone,otp},400);
  const tc={authorizationCode:'fake_auth_code',codeVerifier:'a'.repeat(43)};
  const fb={accessToken:'fake_fb_token'};
  const google={idToken:'fake_google_token'};
  await call('auth/truecaller',tc,401);
  await call('auth/facebook',fb,401);
  valid=true;
  assert.equal((await call('auth/truecaller',tc)).user.id,login.user.id);
  const g=await call('auth/google',google);
  const f=await call('auth/facebook',fb);
  assert.notEqual(g.user.id,f.user.id);
  assert.equal(f.isNewUser, true);
  await call('auth/logout', {refreshToken: f.refreshToken});
  const returning = await call('auth/facebook', fb);
  assert.equal(returning.isNewUser, false);
  assert.equal(returning.user.id, f.user.id);
  assert.notEqual(returning.refreshToken, f.refreshToken);
  assert.equal(await User.countDocuments({facebookId: 'fb-1'}), 1);
  assert.equal((await call('me', undefined, 200, returning.accessToken, 'GET')).id, f.user.id);
  const { Greeting } = require('../dist/models');
  const ids = [new mongoose.Types.ObjectId(), new mongoose.Types.ObjectId()];
  await Greeting.collection.insertMany(ids.map(_id=>({_id,active:true})));
  const storage = require('../dist/services/storageService');
  const save = t.mock.method(storage,'saveImage',async file=>'/uploads/avatar/'+file.originalname);
  const remove = t.mock.method(storage,'deleteStoredImage',async()=>{});
  async function upload(id, name) {
    const form=new FormData();
    form.append('photo',new Blob(['test'],{type:'image/jpeg'}),name);
    const route = id ? 'greetings/'+id+'/photo' : 'greeting-photo';
    const response=await localFetch('http://127.0.0.1:'+server.address().port+'/api/v1/me/'+route,{
      method:'POST',headers:{Authorization:'Bearer '+login.accessToken},body:form
    });
    assert.equal(response.status,200);
  }
  await upload(ids[0],'one.jpg');
  await upload(ids[1],'two.jpg');
  const me = token=>call('me',undefined,200,token,'GET');
  await User.updateOne({_id:login.user.id},{$set:{photoUrl:'/uploads/avatar/profile.jpg'}});
  await upload(null,'shared.jpg');
  assert.equal((await me(login.accessToken)).greetingPhotoUrl,'/uploads/avatar/shared.jpg');
  assert.equal((await me(g.accessToken)).greetingPhotoUrl,null);
  await call('me/greeting-photo',undefined,200,login.accessToken,'DELETE');
  assert.equal((await me(login.accessToken)).photoUrl,'/uploads/avatar/profile.jpg');
  assert.equal((await me(login.accessToken)).greetingPhotoUrl,null);
  await User.updateOne({_id:login.user.id},{$set:{photoUrl:null}});
  assert.deepEqual((await me(g.accessToken)).greetingPhotos,{});
  const mine = await me(login.accessToken);
  assert.ok(!mine.photoUrl);
  assert.equal(mine.greetingPhotos[ids[0]],'/uploads/avatar/one.jpg');
  await call('me/greetings/'+ids[0]+'/photo',undefined,200,login.accessToken,'DELETE');
  assert.deepEqual((await me(login.accessToken)).greetingPhotos,{[ids[1]]:'/uploads/avatar/two.jpg'});
  await call('me/greetings/'+ids[1]+'/photo',undefined,200,login.accessToken,'DELETE');
  save.mock.restore();
  remove.mock.restore();
  assert.equal((await call('auth/google',google)).isNewUser,false);
  await call('auth/link/google',google,401);
  await call('auth/link/google',google,409,login.accessToken);
  await call('me',undefined,200,g.accessToken,'DELETE');
  const profile=await call('auth/link/google',google,200,login.accessToken);
  assert.equal(profile.linkedLogins.google,'test@example.org');
  assert.equal((await call('auth/google',google)).user.id,login.user.id);
  const rotated=await call('auth/refresh',{refreshToken:login.refreshToken});
  await call('auth/refresh',{refreshToken:login.refreshToken},401);
  await call('auth/logout',{refreshToken:rotated.refreshToken});
  await call('auth/refresh',{refreshToken:rotated.refreshToken},401);
  await User.updateOne({_id:f.user.id},{status:'blocked'});
  await call('auth/facebook',fb,403);
});
