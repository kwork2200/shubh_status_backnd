import bcrypt from 'bcrypt';
import { connectDb, disconnectDb } from '../db/mongoose';
import env from '../config/env';
import { logger } from '../config/logger';
import { Admin, Category, Language, NotificationTopic, Page, Plan, Settings, UiString } from '../models';

const L = (en: string, hi: string) => ({ en, hi });

async function upsertLanguage(code: string, nativeName: string, order: number) {
  await Language.updateOne({ code }, { $set: { nativeName, active: true, order } }, { upsert: true });
}

async function upsertCategory(en: string, hi: string, order: number, parentId: any = null, showInInterests = true) {
  const existing = await Category.findOne({ 'name.en': en, parentId });
  if (existing) {
    await Category.updateOne({ _id: existing._id }, { $set: { name: L(en, hi), order, showInInterests, active: true } });
    return existing._id;
  }
  const created = await Category.create({ name: L(en, hi), parentId, order, showInInterests, active: true });
  return created._id;
}

async function main() {
  await connectDb();
  logger.info('Seeding Shubh Status...');

  const passwordHash = await bcrypt.hash(env.seed.adminPassword, 12);
  await Admin.updateOne(
    { email: env.seed.adminEmail },
    { $set: { name: env.seed.superAdminName, passwordHash, role: 'super_admin', active: true } },
    { upsert: true }
  );

  await upsertLanguage('en', 'English', 1);
  await upsertLanguage('hi', 'हिन्दी', 2);

  const festival = await upsertCategory('Festivals', 'त्योहार', 1, null);
  await upsertCategory('Diwali', 'दीवाली', 1, festival);
  await upsertCategory('Holi', 'होली', 2, festival);
  await upsertCategory('Eid', 'ईद', 3, festival);
  const family = await upsertCategory('Family', 'परिवार', 2, null);
  await upsertCategory('Parents', 'माता-पिता', 1, family);
  await upsertCategory('Siblings', 'भाई-बहन', 2, family);
  const friends = await upsertCategory('Friends', 'दोस्त', 3, null);
  await upsertCategory('Birthday', 'जन्मदिन', 1, friends);
  const love = await upsertCategory('Love', 'प्यार', 4, null);
  await upsertCategory('Anniversary', 'सालगिरह', 1, love);
  const work = await upsertCategory('Profession', 'पेशा', 5, null);
  await upsertCategory('Colleagues', 'सहकर्मी', 1, work);
  const religious = await upsertCategory('Religious', 'धार्मिक', 6, null);
  await upsertCategory('Good Morning', 'सुप्रभात', 1, religious);
  const motivation = await upsertCategory('Motivation', 'प्रेरणा', 7, null);
  await upsertCategory('Success', 'सफलता', 1, motivation);

  await Plan.updateOne(
    { period: 'monthly' },
    { $set: { price: 99, currency: 'INR', trialDays: 3, revenueCatProductId: 'premium:monthly', active: true }, $setOnInsert: { name: L('Monthly Premium', 'मासिक प्रीमियम'), period: 'monthly', benefits: { en: ['Photo cards', 'Name on card', 'Festival greetings'], hi: ['फोटो कार्ड', 'कार्ड पर नाम', 'त्योहार शुभकामनाएं'] } } },
    { upsert: true }
  );
  await Plan.updateOne(
    { period: 'yearly' },
    { $set: { price: 499, currency: 'INR', trialDays: 3, revenueCatProductId: 'premium:yearly', active: true }, $setOnInsert: { name: L('Yearly Premium', 'वार्षिक प्रीमियम'), period: 'yearly', benefits: { en: ['Everything in monthly', 'Best value'], hi: ['मासिक की सभी सुविधाएं', 'सबसे सस्ता'] } } },
    { upsert: true }
  );
  await Plan.updateOne(
    { period: 'lifetime' },
    { $setOnInsert: { name: L('Lifetime Premium', 'लाइफ़टाइम प्रीमियम'), period: 'lifetime', price: 99.99, currency: 'USD', trialDays: 0, revenueCatProductId: 'lifetime', benefits: { en: ['Lifetime Premium access'], hi: ['लाइफ़टाइम Premium सुविधा'] }, active: true } },
    { upsert: true }
  );

  await Settings.updateOne(
    { key: 'app' },
    {
      $set: {
        key: 'app',
        profileMenu: [
          { key: 'edit_profile', label: L('Edit profile', 'प्रोफ़ाइल संपादित करें'), icon: 'user', order: 1 },
          { key: 'notification_settings', label: L('Notifications', 'सूचनाएं'), icon: 'bell', order: 2 },
          { key: 'premium', label: L('Go Premium', 'प्रीमियम लें'), icon: 'star', order: 3 },
          { key: 'support', label: L('Support', 'सहायता'), icon: 'help', order: 4 },
          { key: 'logout', label: L('Logout', 'लॉगआउट'), icon: 'logout', order: 5 },
        ],
        support: [
          { type: 'whatsapp', label: L('WhatsApp', 'व्हाट्सऐप'), value: '' },
          { type: 'email', label: L('Email', 'ईमेल'), value: 'support@shubhstatus.app' },
        ],
        policies: [
          { slug: 'privacy', title: L('Privacy Policy', 'गोपनीयता नीति') },
          { slug: 'refund', title: L('Refund Policy', 'रिफंड नीति') },
          { slug: 'terms', title: L('Terms of Service', 'सेवा की शर्तें') },
        ],
        minAppVersion: '1.0.0',
        forceUpdate: false,
        rateAppAfterShares: 3,
        trialBanner: L('Discover Premium', 'Premium देखें'),
      },
    },
    { upsert: true }
  );

  const pages = [
    { slug: 'privacy', title: L('Privacy Policy', 'गोपनीयता नीति'), body: L('We respect your privacy...', 'हम आपकी गोपनीयता का सम्मान करते हैं...') },
    { slug: 'refund', title: L('Refund Policy', 'रिफंड नीति'), body: L('Refunds are handled as per policy...', 'रिफंड नीति के अनुसार संसाधित किए जाते हैं...') },
    { slug: 'terms', title: L('Terms of Service', 'सेवा की शर्तें'), body: L('By using Shubh Status you agree...', 'शुभ स्टेटस का उपयोग करके आप सहमत होते हैं...') },
  ];
  for (const page of pages) {
    for (const lang of ['en', 'hi']) {
      await Page.updateOne(
        { slug: page.slug, language: lang },
        { $set: { slug: page.slug, language: lang, title: page.title[lang as 'en' | 'hi'], body: page.body[lang as 'en' | 'hi'] } },
        { upsert: true }
      );
    }
  }

  const topics = [
    { key: 'festivals', name: L('Festivals', 'त्योहार') },
    { key: 'family', name: L('Family', 'परिवार') },
    { key: 'friends', name: L('Friends', 'दोस्त') },
    { key: 'offers', name: L('Offers', 'ऑफर') },
  ];
  for (const [index, topic] of topics.entries()) {
    await NotificationTopic.updateOne({ key: topic.key }, { $set: { ...topic, order: index + 1, active: true } }, { upsert: true });
  }

  const strings = [
    { key: 'app.name', values: { en: 'Shubh Status', hi: 'शुभ स्टेटस' } },
    { key: 'home.title', values: { en: 'Share good vibes', hi: 'अच्छी Shenhar बांटें' } },
    { key: 'premium.title', values: { en: 'Go Premium', hi: 'प्रीमियम लें' } },
    { key: 'auth.login', values: { en: 'Login with OTP', hi: 'OTP से लॉगिन करें' } },
  ];
  for (const item of strings) {
    await UiString.updateOne({ key: item.key }, { $set: { ...item, active: true } }, { upsert: true });
  }

  logger.info('Seed completed');
  await disconnectDb();
}

main().catch(async (error) => {
  logger.error({ error }, 'Seed failed');
  await disconnectDb();
  process.exit(1);
});
