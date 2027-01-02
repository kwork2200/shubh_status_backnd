const endpoints: Array<{ method: 'get' | 'post' | 'patch' | 'put' | 'delete'; path: string; tag: string; summary: string; auth?: 'user' | 'admin' }> = [
  { method: 'post', path: '/api/v1/auth/send-otp', tag: 'Mobile Auth', summary: 'Send OTP' },
  { method: 'post', path: '/api/v1/auth/verify-otp', tag: 'Mobile Auth', summary: 'Verify OTP' },
  { method: 'post', path: '/api/v1/auth/google', tag: 'Mobile Auth', summary: 'Login with google' },
  { method: 'post', path: '/api/v1/auth/facebook', tag: 'Mobile Auth', summary: 'Login with facebook' },
  { method: 'post', path: '/api/v1/auth/truecaller', tag: 'Mobile Auth', summary: 'Login with truecaller' },
  { method: 'post', path: '/api/v1/auth/link/google', tag: 'Mobile Auth', summary: 'Link google', auth: 'user' },
  { method: 'post', path: '/api/v1/auth/link/facebook', tag: 'Mobile Auth', summary: 'Link facebook', auth: 'user' },
  { method: 'post', path: '/api/v1/auth/link/truecaller', tag: 'Mobile Auth', summary: 'Link truecaller', auth: 'user' },
  { method: 'post', path: '/api/v1/auth/refresh', tag: 'Mobile Auth', summary: 'Refresh tokens' },
  { method: 'post', path: '/api/v1/auth/logout', tag: 'Mobile Auth', summary: 'Logout' },
  { method: 'get', path: '/api/v1/me', tag: 'Mobile Profile', summary: 'Get me', auth: 'user' },
  { method: 'patch', path: '/api/v1/me', tag: 'Mobile Profile', summary: 'Update me', auth: 'user' },
  { method: 'delete', path: '/api/v1/me', tag: 'Mobile Profile', summary: 'Delete account', auth: 'user' },
  { method: 'post', path: '/api/v1/me/greetings/{id}/photo', tag: 'Mobile Profile', summary: 'Upload greeting-specific photo (multipart: photo)', auth: 'user' },
  { method: 'delete', path: '/api/v1/me/greetings/{id}/photo', tag: 'Mobile Profile', summary: 'Remove greeting-specific photo', auth: 'user' },
  { method: 'post', path: '/api/v1/me/greeting-photo', tag: 'Mobile Profile', summary: 'Set shared greeting photo (multipart: photo)', auth: 'user' },
  { method: 'delete', path: '/api/v1/me/greeting-photo', tag: 'Mobile Profile', summary: 'Use profile photo on all greetings', auth: 'user' },
  { method: 'post', path: '/api/v1/me/photo', tag: 'Mobile Profile', summary: 'Upload photo', auth: 'user' },
  { method: 'delete', path: '/api/v1/me/photo', tag: 'Mobile Profile', summary: 'Delete photo', auth: 'user' },
  { method: 'post', path: '/api/v1/me/phone/send-otp', tag: 'Mobile Profile', summary: 'Send phone change OTP', auth: 'user' },
  { method: 'post', path: '/api/v1/me/phone/verify', tag: 'Mobile Profile', summary: 'Verify phone change', auth: 'user' },
  { method: 'get', path: '/api/v1/app/config', tag: 'Mobile Content', summary: 'App config' },
  { method: 'get', path: '/api/v1/app/strings', tag: 'Mobile Content', summary: 'UI strings' },
  { method: 'get', path: '/api/v1/categories', tag: 'Mobile Content', summary: 'Categories' },
  { method: 'get', path: '/api/v1/greetings', tag: 'Mobile Content', summary: 'Greetings list' },
  { method: 'get', path: '/api/v1/greetings/{id}', tag: 'Mobile Content', summary: 'Greeting detail' },
  { method: 'get', path: '/api/v1/pages/{slug}', tag: 'Mobile Content', summary: 'Policy/page' },
  { method: 'post', path: '/api/v1/greetings/{id}/share', tag: 'Mobile Share', summary: 'Share/download greeting', auth: 'user' },
  { method: 'get', path: '/api/v1/plans', tag: 'Mobile Premium', summary: 'Plans' },
  { method: 'post', path: '/api/v1/subscriptions', tag: 'Mobile Premium', summary: 'Create subscription', auth: 'user' },
  { method: 'post', path: '/api/v1/subscriptions/verify', tag: 'Mobile Premium', summary: 'Verify subscription', auth: 'user' },
  { method: 'get', path: '/api/v1/subscriptions/me', tag: 'Mobile Premium', summary: 'My subscription', auth: 'user' },
  { method: 'post', path: '/api/v1/subscriptions/revenuecat/sync', tag: 'Mobile Premium', summary: 'Sync verified RevenueCat entitlement', auth: 'user' },
  { method: 'post', path: '/api/v1/subscriptions/cancel', tag: 'Mobile Premium', summary: 'Cancel subscription', auth: 'user' },
  { method: 'post', path: '/api/v1/devices', tag: 'Mobile Notifications', summary: 'Register device', auth: 'user' },
  { method: 'get', path: '/api/v1/me/notification-settings', tag: 'Mobile Notifications', summary: 'Notification settings', auth: 'user' },
  { method: 'put', path: '/api/v1/me/notification-settings', tag: 'Mobile Notifications', summary: 'Update notification settings', auth: 'user' },
  { method: 'get', path: '/api/v1/notifications', tag: 'Mobile Notifications', summary: 'Notifications', auth: 'user' },
  { method: 'post', path: '/api/v1/notifications/read', tag: 'Mobile Notifications', summary: 'Mark notifications read', auth: 'user' },
  { method: 'post', path: '/api/admin/auth/login', tag: 'Admin Auth', summary: 'Admin login' },
  { method: 'post', path: '/api/admin/auth/logout', tag: 'Admin Auth', summary: 'Admin logout', auth: 'admin' },
  { method: 'get', path: '/api/admin/auth/me', tag: 'Admin Auth', summary: 'Admin me', auth: 'admin' },
  { method: 'get', path: '/api/admin/stats', tag: 'Admin Dashboard', summary: 'Dashboard stats', auth: 'admin' },
  { method: 'get', path: '/api/admin/users', tag: 'Admin Users', summary: 'List users', auth: 'admin' },
  { method: 'post', path: '/api/admin/users', tag: 'Admin Users', summary: 'Create user', auth: 'admin' },
  { method: 'get', path: '/api/admin/users/{id}', tag: 'Admin Users', summary: 'User detail', auth: 'admin' },
  { method: 'patch', path: '/api/admin/users/{id}', tag: 'Admin Users', summary: 'Update user', auth: 'admin' },
  { method: 'delete', path: '/api/admin/users/{id}', tag: 'Admin Users', summary: 'Delete user', auth: 'admin' },
  { method: 'patch', path: '/api/admin/users/{id}/status', tag: 'Admin Users', summary: 'Block/unblock user', auth: 'admin' },
  { method: 'post', path: '/api/admin/users/{id}/premium', tag: 'Admin Users', summary: 'Grant premium', auth: 'admin' },
  { method: 'delete', path: '/api/admin/users/{id}/premium', tag: 'Admin Users', summary: 'Remove premium', auth: 'admin' },
  { method: 'get', path: '/api/admin/categories', tag: 'Admin Categories', summary: 'List categories', auth: 'admin' },
  { method: 'post', path: '/api/admin/categories', tag: 'Admin Categories', summary: 'Create category', auth: 'admin' },
  { method: 'get', path: '/api/admin/categories/{id}', tag: 'Admin Categories', summary: 'Category detail', auth: 'admin' },
  { method: 'patch', path: '/api/admin/categories/{id}', tag: 'Admin Categories', summary: 'Update category', auth: 'admin' },
  { method: 'delete', path: '/api/admin/categories/{id}', tag: 'Admin Categories', summary: 'Delete category', auth: 'admin' },
  { method: 'put', path: '/api/admin/categories/reorder', tag: 'Admin Categories', summary: 'Reorder categories', auth: 'admin' },
  { method: 'get', path: '/api/admin/greetings', tag: 'Admin Greetings', summary: 'List greetings', auth: 'admin' },
  { method: 'post', path: '/api/admin/greetings', tag: 'Admin Greetings', summary: 'Create greeting', auth: 'admin' },
  { method: 'get', path: '/api/admin/greetings/{id}', tag: 'Admin Greetings', summary: 'Greeting detail', auth: 'admin' },
  { method: 'patch', path: '/api/admin/greetings/{id}', tag: 'Admin Greetings', summary: 'Update greeting', auth: 'admin' },
  { method: 'delete', path: '/api/admin/greetings/{id}', tag: 'Admin Greetings', summary: 'Delete greeting', auth: 'admin' },
  { method: 'post', path: '/api/admin/greetings/bulk', tag: 'Admin Greetings', summary: 'Bulk upload greetings', auth: 'admin' },
  { method: 'get', path: '/api/admin/plans', tag: 'Admin Plans', summary: 'List plans', auth: 'admin' },
  { method: 'post', path: '/api/admin/plans', tag: 'Admin Plans', summary: 'Create plan', auth: 'admin' },
  { method: 'patch', path: '/api/admin/plans/{id}', tag: 'Admin Plans', summary: 'Update plan', auth: 'admin' },
  { method: 'delete', path: '/api/admin/plans/{id}', tag: 'Admin Plans', summary: 'Delete plan', auth: 'admin' },
  { method: 'get', path: '/api/admin/subscriptions', tag: 'Admin Billing', summary: 'List subscriptions', auth: 'admin' },
  { method: 'get', path: '/api/admin/payments', tag: 'Admin Billing', summary: 'List payments', auth: 'admin' },
  { method: 'get', path: '/api/admin/campaigns', tag: 'Admin Campaigns', summary: 'List campaigns', auth: 'admin' },
  { method: 'post', path: '/api/admin/campaigns', tag: 'Admin Campaigns', summary: 'Create campaign', auth: 'admin' },
  { method: 'patch', path: '/api/admin/campaigns/{id}', tag: 'Admin Campaigns', summary: 'Update campaign', auth: 'admin' },
  { method: 'delete', path: '/api/admin/campaigns/{id}', tag: 'Admin Campaigns', summary: 'Delete campaign', auth: 'admin' },
  { method: 'get', path: '/api/admin/pages', tag: 'Admin Pages', summary: 'List pages', auth: 'admin' },
  { method: 'post', path: '/api/admin/pages', tag: 'Admin Pages', summary: 'Create page', auth: 'admin' },
  { method: 'patch', path: '/api/admin/pages/{id}', tag: 'Admin Pages', summary: 'Update page', auth: 'admin' },
  { method: 'delete', path: '/api/admin/pages/{id}', tag: 'Admin Pages', summary: 'Delete page', auth: 'admin' },
  { method: 'get', path: '/api/admin/languages', tag: 'Admin Languages', summary: 'List languages', auth: 'admin' },
  { method: 'post', path: '/api/admin/languages', tag: 'Admin Languages', summary: 'Create language', auth: 'admin' },
  { method: 'patch', path: '/api/admin/languages/{id}', tag: 'Admin Languages', summary: 'Update language', auth: 'admin' },
  { method: 'delete', path: '/api/admin/languages/{id}', tag: 'Admin Languages', summary: 'Delete language', auth: 'admin' },
  { method: 'get', path: '/api/admin/settings', tag: 'Admin Settings', summary: 'Get settings', auth: 'admin' },
  { method: 'put', path: '/api/admin/settings', tag: 'Admin Settings', summary: 'Update settings', auth: 'admin' },
  { method: 'get', path: '/api/admin/admins', tag: 'Admin Admins', summary: 'List admins', auth: 'admin' },
  { method: 'post', path: '/api/admin/admins', tag: 'Admin Admins', summary: 'Create admin', auth: 'admin' },
  { method: 'patch', path: '/api/admin/admins/{id}', tag: 'Admin Admins', summary: 'Update admin', auth: 'admin' },
  { method: 'delete', path: '/api/admin/admins/{id}', tag: 'Admin Admins', summary: 'Delete admin', auth: 'admin' },
  { method: 'get', path: '/api/admin/notification-topics', tag: 'Admin Topics', summary: 'List topics', auth: 'admin' },
  { method: 'post', path: '/api/admin/notification-topics', tag: 'Admin Topics', summary: 'Create topic', auth: 'admin' },
  { method: 'patch', path: '/api/admin/notification-topics/{id}', tag: 'Admin Topics', summary: 'Update topic', auth: 'admin' },
  { method: 'delete', path: '/api/admin/notification-topics/{id}', tag: 'Admin Topics', summary: 'Delete topic', auth: 'admin' },
  { method: 'get', path: '/api/admin/strings', tag: 'Admin Strings', summary: 'List UI strings', auth: 'admin' },
  { method: 'post', path: '/api/admin/strings', tag: 'Admin Strings', summary: 'Create UI string', auth: 'admin' },
  { method: 'patch', path: '/api/admin/strings/{id}', tag: 'Admin Strings', summary: 'Update UI string', auth: 'admin' },
  { method: 'delete', path: '/api/admin/strings/{id}', tag: 'Admin Strings', summary: 'Delete UI string', auth: 'admin' },
  { method: 'post', path: '/api/webhooks/razorpay', tag: 'Webhooks', summary: 'Razorpay webhook' },
];

function buildPaths() {
  const paths: Record<string, any> = {};
  for (const endpoint of endpoints) {
    const pathItem = paths[endpoint.path] || {};
    const operation: any = {
      tags: [endpoint.tag],
      summary: endpoint.summary,
      responses: {
        200: { description: 'Success', content: { 'application/json': { schema: { type: 'object' } } } },
        default: { description: 'Error', content: { 'application/json': { schema: { type: 'object' } } } },
      },
    };
    if (endpoint.auth) {
      operation.security = [{ bearerAuth: [] }];
    }
    if (['post', 'patch', 'put'].includes(endpoint.method) && !endpoint.path.includes('razorpay')) {
      operation.requestBody = {
        content: {
          'application/json': { schema: { type: 'object' } },
          'multipart/form-data': { schema: { type: 'object' } },
        },
      };
    }
    pathItem[endpoint.method] = operation;
    paths[endpoint.path] = pathItem;
  }
  return paths;
}

export const swaggerDocument = {
  openapi: '3.0.3',
  info: {
    title: 'Shubh Status API',
    version: '1.0.0',
    description: 'Mobile and admin APIs for Shubh Status greeting-card app.',
  },
  servers: [{ url: '/api' }],
  components: {
    securitySchemes: {
      bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' },
    },
    schemas: {
      Success: { type: 'object', properties: { success: { type: 'boolean', example: true }, data: {} } },
      List: { type: 'object', properties: { success: { type: 'boolean' }, data: { type: 'array' }, page: { type: 'integer' }, total: { type: 'integer' } } },
      Error: { type: 'object', properties: { success: { type: 'boolean', example: false }, code: { type: 'string' }, message: { type: 'string' } } },
    },
  },
  paths: buildPaths(),
};
