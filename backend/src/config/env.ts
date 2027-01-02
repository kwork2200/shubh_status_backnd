import 'dotenv/config';

const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT || 5000),
  publicBaseUrl: process.env.PUBLIC_BASE_URL || '',
  mongoUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/shubh_status',
  jwt: {
    accessSecret: process.env.JWT_ACCESS_SECRET || 'dev-access-secret',
    refreshSecret: process.env.JWT_REFRESH_SECRET || 'dev-refresh-secret',
    tempSecret: process.env.JWT_TEMP_SECRET || 'dev-temp-secret',
    accessExpiresIn: process.env.JWT_ACCESS_EXPIRES_IN || '15m',
    refreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '30d',
  },
  sms: {
    provider: process.env.SMS_PROVIDER || 'console',
    msg91AuthKey: process.env.MSG91_AUTH_KEY || '',
    msg91TemplateId: process.env.MSG91_TEMPLATE_ID || '',
    msg91SenderId: process.env.MSG91_SENDER_ID || 'SHUBHST',
  },
  facebookAppId: process.env.FACEBOOK_APP_ID || '',
  facebookSecret: process.env.FACEBOOK_APP_SECRET || '',
  truecallerClientId: process.env.TRUECALLER_CLIENT_ID || '',
  googleClientId: process.env.GOOGLE_CLIENT_ID || '',
  firebase: {
    serviceAccountPath: process.env.FIREBASE_SERVICE_ACCOUNT_PATH || '',
    projectId: process.env.FIREBASE_PROJECT_ID || '',
  },
  razorpay: {
    keyId: process.env.RAZORPAY_KEY_ID || '',
    keySecret: process.env.RAZORPAY_KEY_SECRET || '',
    webhookSecret: process.env.RAZORPAY_WEBHOOK_SECRET || '',
  },
  revenueCat: {
    secretApiKey: process.env.REVENUECAT_SECRET_API_KEY || '',
    webhookAuthorization: process.env.REVENUECAT_WEBHOOK_AUTHORIZATION || '',
    entitlementId: process.env.REVENUECAT_ENTITLEMENT_ID || 'shubh_status_pro',
  },
  s3: {
    endpoint: process.env.S3_ENDPOINT || '',
    region: process.env.S3_REGION || 'ap-south-1',
    bucket: process.env.S3_BUCKET || '',
    accessKeyId: process.env.S3_ACCESS_KEY_ID || '',
    secretAccessKey: process.env.S3_SECRET_ACCESS_KEY || '',
    publicBaseUrl: process.env.S3_PUBLIC_BASE_URL || '',
  },
  seed: {
    adminEmail: process.env.ADMIN_SEED_EMAIL || 'admin@shubhstatus.local',
    adminPassword: process.env.ADMIN_SEED_PASSWORD || 'change-me',
    superAdminName: process.env.SUPER_ADMIN_NAME || 'Super Admin',
    defaultLanguage: process.env.DEFAULT_LANGUAGE || 'en',
  },
};

export default env;
