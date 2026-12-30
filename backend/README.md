# Shubh Status Backend

Node.js + Express + TypeScript backend for the Shubh Status greeting-card app.

## Stack

- Express + TypeScript
- MongoDB + Mongoose
- zod validation
- JWT access/refresh sessions
- Razorpay subscriptions + webhook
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

Response shapes:

- success: `{ success:true, data }`
- list: `{ success:true, data:[], page, total }`
- error: `{ success:false, code, message }`

## Notes

- Phone numbers are stored as `+91XXXXXXXXXX`.
- OTP is 6 digits, hashed, 5 minute expiry, 30s resend, max 5 attempts.
- In development `SMS_PROVIDER=console` logs OTP to the console.
- Premium is decided server-side from `subscriptions`.
- Admin-created users can log in on mobile with OTP on the same number.
