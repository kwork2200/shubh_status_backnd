# Shubh Status

Greeting-card app with a mobile API backend and a separate web admin panel.

## Structure

```text
shubh_status/
  backend/   # Node.js + Express + TypeScript + MongoDB API
  admin/     # React + Vite + TypeScript admin panel
```

## Backend

```bash
cd backend
npm install
cp .env.example .env
npm run seed
npm run dev
```

- API: `http://localhost:5000/api`
- Mobile base: `/api/v1`
- Admin base: `/api/admin`
- Swagger: `http://localhost:5000/docs`
- Postman: `backend/postman/ShubhStatus.postman_collection.json`

## Admin

```bash
cd admin
npm install
cp .env.example .env
npm run dev
```

Set `VITE_API_URL=http://localhost:5000` in `admin/.env`.

## Verification done

- Backend `npm run typecheck` passed
- Backend `npm run build` passed
- Admin `npx tsc --noEmit` passed
- Admin `npm run build` passed

## Android login and local testing

The Flutter project is in [shubh_status](./shubh_status). Local Mac testing uses a separate database on port 27019; the bundled Windows database is not reused.

1. In [backend](./backend), run `sh run-mac-local.sh` with Node 22 and MongoDB 8 installed. It starts local MongoDB if needed and runs the social index migration. This Mac's database has already been seeded. On a fresh local database run `MONGODB_URI=mongodb://127.0.0.1:27019/shubh_status npm run seed` once. **Development OTPs are printed in this terminal**, not sent over SMS. Use MSG91 for real delivery.
2. In [admin](./admin), run `npm run dev -- --host 127.0.0.1`. The initial local login uses ADMIN_SEED_EMAIL and ADMIN_SEED_PASSWORD in the backend .env. The Users list shows linked providers. Upload active greetings for each language; seed creates categories and plans, not greeting artwork.
3. In [shubh_status](./shubh_status), copy [auth.example.json](./shubh_status/auth.example.json) to auth.local.json. Run `adb reverse tcp:5000 tcp:5000` after connecting the Android phone via USB, then `flutter run --dart-define-from-file=auth.local.json`. Allow the install on the device. The default debug build targets 127.0.0.1:5000 via this USB tunnel. Release builds need an HTTPS API_URL ending in /api/v1 and production signing.
4. Choose **Maybe later → Continue with mobile OTP** to test without provider keys. Enter a test name and 10-digit Indian mobile, then the latest six-digit code from the backend terminal. Verify the account under Admin → Users. Pick Hindi or English and interests. Check Profile → Linked logins, number change and logout.

### Live provider setup (Android)

Register the actual package and signing certificates with each provider. Current package: `com.vapronix.shubhstatus.ai.video.photo.wishes.status.maker`. Debug SHA-1: `C6:90:E7:80:AF:16:C4:07:E5:F3:B8:D8:46:34:C2:23:42:B3:5E:7D`. Register release/Play signing separately. For Meta Android settings, use activity `com.vapronix.shubhstatus.ai.video.photo.wishes.status.maker.MainActivity` and debug key hash `xpDngK8WxAfl87jYRjTCI0KzXn0=`. Register this package and signing certificate in Truecaller too; if a new client ID is issued, update both the Flutter build defines and the API configuration. Rebuild Flutter and restart the API after changes.

| Provider | Backend .env | Android auth.local.json |
| --- | --- | --- |
| Truecaller India OAuth | TRUECALLER_CLIENT_ID | Same TRUECALLER_CLIENT_ID. Verified Truecaller app required; otherwise Google/Facebook/OTP are shown. |
| Google | GOOGLE_CLIENT_ID (Web client ID) | Same Web ID as GOOGLE_CLIENT_ID; also create the Android OAuth client with package and SHA-1. |
| Facebook | FACEBOOK_APP_ID, FACEBOOK_APP_SECRET | FACEBOOK_APP_ID, FACEBOOK_CLIENT_TOKEN (not the app secret). Enable Facebook Login and register the Android key hash. |

Do not put server secrets into Flutter. Use unique production JWT secrets. Provider configuration is absent by default: no demo login is granted. Only Android SDK configuration is included.

### API contract

POST under /api/v1/auth: **truecaller** accepts authorizationCode and codeVerifier; **google** accepts idToken; **facebook** accepts accessToken. Successful login returns data.accessToken, refreshToken, isNewUser and user. Google no longer returns needsPhone/tempToken. For linking, use the same JSON at /api/v1/auth/link/{provider} with the signed-in user's Bearer token. GET /api/v1/me returns linkedLogins. Email alone never merges accounts. A verified Truecaller number can match an existing OTP account. For an existing account, sign in with its original provider and link others from Profile before using them separately. Conflicting links return 409.

Before deploying to an existing database run `npm run build && node dist/db/socialIndexes.js` in backend. The migration creates unique partial identity indexes before dropping the legacy phone_1 constraint. Resolve duplicate provider IDs before retrying if index creation fails. Run `TEST_MONGO_PORT=27019 node --test test/auth.cjs` after building for an isolated MongoDB integration test with simulated external providers; run `flutter test` in the Flutter directory.


/// Terminal 1 — MongoDB
cd "/Users/neurapses/Downloads/SUBARU copy/shubh_status_admin/backend"

if ! nc -z 127.0.0.1 27019; then
  .data/mongodb-macos-aarch64-8.0.12/bin/mongod \
    --dbpath .data/mac-db \
    --bind_ip 127.0.0.1 \
    --port 27019 \
    --nounixsocket \
    --logpath "$PWD/.data/mac.log" \
    --fork
fi


/// Terminal 2 — Backend API
cd "/Users/neurapses/Downloads/SUBARU copy/shubh_status_admin/backend"

MONGODB_URI=mongodb://127.0.0.1:27019/shubh_status \
node dist/server.js


Check:
curl http://127.0.0.1:5000/health

Expected:
{"success":true,"data":{"status":"ok"}}



///  Terminal 3 — Admin Panel
cd "/Users/neurapses/Downloads/SUBARU copy/shubh_status_admin/admin"

npm run dev -- --host 127.0.0.1

Admin URL:

http://127.0.0.1:5173/login

/// Terminal 4 — Android phone connection

Phone USB se connected rakhkar:

adb devices
adb reverse tcp:5000 tcp:5000
adb reverse --list

Expected:

UsbFfs tcp:5000 tcp:5000

App run

cd "/Users/neurapses/Downloads/SUBARU copy/shubh_status"

flutter run --dart-define-from-file=auth.example.json

Agar APK already build hai:

adb install -r build/app/outputs/flutter-apk/app-debug.apk
adb shell am force-stop com.vapronix.shubhstatus.ai.video.photo.wishes.status.maker
adb shell monkey -p com.vapronix.shubhstatus.ai.video.photo.wishes.status.maker 1