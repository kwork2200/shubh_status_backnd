# Shubh Status Backend

Node.js + Express + TypeScript backend for the Shubh Status greeting-card app.

## Stack

- Express + TypeScript
- MongoDB + Mongoose
- zod validation
- JWT access/refresh sessions
- RevenueCat subscriptions, server-side entitlement sync + webhook (Razorpay retained for legacy plans)
- Firebase Cloud Messaging
- S3-compatible image storage (local `uploads/` fallback)
- Swagger UI at `/docs`

## Setup

```bash
npm install
cp .env.example .env
npm run seed
npm run dev
```

Server: `http://localhost:5000`
Swagger: `http://localhost:5000/docs`
Health: `http://localhost:5000/health`

## Scripts

- `npm run dev` — tsx watch
- `npm run build` — compile TypeScript
- `npm start` — run compiled server
- `npm run seed` — seed super admin, languages, categories, plans, settings, pages, topics, strings
- `npm run typecheck`

## API bases

- Mobile: `/api/v1`
- Admin: `/api/admin`
- Razorpay webhook: `/api/webhooks/razorpay`
- RevenueCat webhook: `/api/webhooks/revenuecat` (configure the matching Authorization header)

Response shapes:

- success: `{ success:true, data }`
- list: `{ success:true, data:[], page, total }`
- error: `{ success:false, code, message }`

## Notes

- Phone numbers are stored as `+91XXXXXXXXXX`.
- OTP is 6 digits, hashed, 5 minute expiry, 30s resend, max 5 attempts.
- In development `SMS_PROVIDER=console` logs OTP to the console.
- Premium is decided server-side from `subscriptions`.
- Mobile purchases are tied to the authenticated Mongo user ID in RevenueCat; the app's public SDK key is not a server credential.
- Set `REVENUECAT_SECRET_API_KEY` and `REVENUECAT_WEBHOOK_AUTHORIZATION` in `.env`. RevenueCat webhook deliveries update the subscription and payment records; `/api/v1/subscriptions/revenuecat/sync` refreshes the authoritative subscriber entitlement after purchase/restore.
- Map backend plans to exact RevenueCat product IDs in Admin → Plans. The client displays localized product pricing returned by RevenueCat/store, not plan table prices.
- Admin-created users can log in on mobile with OTP on the same number.

### Android shared-post links

Set `PUBLIC_BASE_URL` to the public HTTPS origin serving this backend (no API path). Route both `/g/*` and `/.well-known/assetlinks.json` on this host to Express. Set `ANDROID_APP_LINK_SHA256` to the **app signing** SHA-256 fingerprint from Play Console, not the upload key. Multiple fingerprints may be comma-separated.

Build the Android release with the same host (Flutter dart define `SHARE_LINK_HOST`, hostname only; defaults to the `API_URL` host). The release uses the store package `com.vapronix.shubhstatus.photo.quotes.wishes.status.maker`; supply its Firebase Android configuration under `android/app/src/release/google-services.json` and the listing's upload signing configuration. Existing debug builds retain their development package.

To test deferred opening, share a greeting to an Android device without the app, tap the link, install the updated build through its Play test track, and sign in. The first card should match the shared greeting. Tap a different greeting link while signed in and check that it replaces the first. A sideloaded APK cannot test the Play install referrer.
