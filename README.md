# Editoreall

Production web application for **Editoreall** — a creative video editing, 3D animation, and motion design studio (`@editoreall`).

## Architecture

- **Frontend**: React 18, TypeScript (strict), Vite 6, Tailwind CSS v4, React Router, GSAP + ScrollTrigger, React Hook Form + Zod, TanStack Query, Lucide React.
- **Backend**: Firebase Cloud Functions v2 (Node 22, TypeScript, region `asia-south1`), Cloud Firestore, Firebase Authentication (custom claims), Firebase Storage, Firebase App Check (reCAPTCHA Enterprise), Firebase Hosting.
- **Shared Validation**: `shared/schemas` and `shared/types` are used identically by frontend and Cloud Functions.
- **Notifications**: Asynchronous `notificationQueue` processor (`processEmailNotifications`) using Resend via Firebase Secret Manager.

## Quick Start

```bash
# 1. Install dependencies
npm install
npm --prefix functions install

# 2. Configure environment
cp .env.example .env
# Populate VITE_FIREBASE_* values from your Firebase Web App config.

# 3. Run frontend locally
npm run dev

# 4. Run checks & tests
npm run typecheck
npm run functions:build
npm run lint
npm test
npm run build
```

## Documentation

- [DEPLOYMENT.md](./DEPLOYMENT.md) — Firebase Console setup, secrets, admin bootstrap, deployment commands, and smoke tests.
- [SECURITY.md](./SECURITY.md) — Security rules, App Check, rate limiting, secrets management, and CSV/XSS protections.

## Preview Assets Notice

The initial three featured thumbnails in `src/assets/preview/` (`preview-3d-environments.webp`, `preview-lyric-videos.webp`, `preview-papercraft-portraits.webp`) are cropped from the approved design reference image for layout preview only (`isPreviewAsset: true`). Replace them with original verified portfolio uploads through `/admin/portfolio` before announcing production launches.
