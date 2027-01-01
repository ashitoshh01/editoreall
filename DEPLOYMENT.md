# Deployment Guide — Editoreall

## 1. Prerequisites

- Node.js 22+
- Firebase CLI (`npm install -g firebase-tools`)
- Java 21+ (required only for running the Firebase Local Emulator Suite locally)
- Firebase Blaze plan (required for Cloud Functions v2, Secret Manager, and outbound Resend email requests)

## 2. Firebase Console Setup (Manual Steps)

1. Select Firebase project `editoreall` (or your target project ID in `.firebaserc`).
2. **Authentication**: Enable **Email/Password** sign-in. Do **not** enable public registration.
3. **Firestore Database**: Create database in `asia-south1` (or your chosen region matching `VITE_FIREBASE_FUNCTIONS_REGION`).
4. **Storage**: Enable Cloud Storage for Firebase.
5. **App Check**: Register your web app with **reCAPTCHA Enterprise**, copy the public site key into `VITE_FIREBASE_APP_CHECK_SITE_KEY`, and enforce App Check on Functions, Firestore, and Storage once live testing confirms tokens succeed.
6. **Authorized Domains**: Add `editoreall.cv`, `www.editoreall.cv`, `editoreall.vercel.app`, and your Firebase Hosting domains under Authentication → Settings → Authorized domains.
7. **Budget Alerts**: Set monthly billing budget alerts in Google Cloud Console before production traffic.

## 3. Configure Server-Side Secrets

Never place these in `VITE_*` variables or commit them to git:

```bash
firebase functions:secrets:set RESEND_API_KEY
firebase functions:secrets:set ADMIN_NOTIFICATION_EMAIL
firebase functions:secrets:set EMAIL_FROM_ADDRESS
firebase functions:secrets:set RATE_LIMIT_HMAC_SECRET
```

Suggested values:
- `ADMIN_NOTIFICATION_EMAIL`: `lavhateashitosh01@gmail.com`
- `EMAIL_FROM_ADDRESS`: a verified sender domain in Resend (e.g. `enquiries@yourdomain.com`)
- `RATE_LIMIT_HMAC_SECRET`: random 32+ byte hex string (`openssl rand -hex 32`)

## 4. Create the First Administrator

1. Create your admin user manually in **Firebase Console → Authentication → Users**.
2. Grant the `admin: true` custom claim and create `adminUsers/{uid}` using your local service account credentials (never commit the JSON key):

```bash
GOOGLE_APPLICATION_CREDENTIALS=/path/to/serviceAccountKey.json \
ADMIN_EMAIL=lavhateashitosh01@gmail.com \
npx tsx scripts/bootstrap-admin.ts
```

3. Sign in at `/admin/login` (this route is intentionally hidden from public navigation and disallowed in `robots.txt`).

## 5. Build & Deploy

```bash
# Copy example project alias
cp .firebaserc.example .firebaserc

# Build frontend & Cloud Functions
npm run build
npm --prefix functions run build

# Deploy security rules, indexes, functions, and hosting
firebase deploy --only firestore:rules,firestore:indexes,storage
firebase deploy --only functions
firebase deploy --only hosting
```

## 6. Running Automated Tests

```bash
# Unit & component tests
npm test

# TypeScript & production build verification
npm run typecheck
npm run functions:typecheck
npm run lint
npm run build

# Firestore security rules tests (requires Java 21+ and firebase-tools)
firebase emulators:exec --only firestore "npm run test:security"

# Playwright end-to-end checks
npx playwright install chromium
npm run test:e2e
```
