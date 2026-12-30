# Security Architecture — Editoreall

## Threat Model & Controls

1. **Zero Public Write Access to Enquiries**:
   - `firestore.rules` uses a default-deny policy.
   - Public visitors cannot read, list, create, update, or delete `/enquiries` or `/enquiries/{id}/notes`.
   - All public submissions pass through the `submitEnquiry` callable Cloud Function v2.

2. **Server-Side Authorization**:
   - Every admin Cloud Function independently calls `requireAdmin(request)`, verifying both the Firebase Auth custom claim `admin === true` AND an active document in `adminUsers/{uid}`.
   - All administrative actions append an immutable entry to `/auditLogs`.

3. **Abuse Prevention & Privacy**:
   - Firebase App Check with reCAPTCHA Enterprise is enforced on callable functions outside the local emulator.
   - Transactional shared rate limiting (`rateLimits` collection) uses HMAC-SHA256 hashed identifiers keyed by `RATE_LIMIT_HMAC_SECRET`.
   - Idempotency keys prevent duplicate enquiry documents on network retries.
   - Hidden honeypot field rejects automated bot submissions without storing spam.
   - Enquiry data is never stored in `localStorage`.

4. **Validation & Output Encoding**:
   - Shared Zod schemas (`shared/schemas/index.ts`) validate inputs identically on frontend and backend.
   - Reference URLs are strictly restricted to `https://`.
   - Email templates escape all user-supplied content via `escapeHtml`.
   - CSV exports neutralize formula injection prefixes (`=`, `+`, `-`, `@`, `\t`, `\r`).

5. **Security Headers**:
   - `firebase.json` configures `Content-Security-Policy`, `Strict-Transport-Security`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy`, and `X-Robots-Tag: noindex, nofollow` on `/admin/**`.

6. **Secrets Management**:
   - `RESEND_API_KEY`, `ADMIN_NOTIFICATION_EMAIL`, `EMAIL_FROM_ADDRESS`, and `RATE_LIMIT_HMAC_SECRET` are stored exclusively in Firebase Secret Manager.
   - No service account credentials exist in the repository or frontend bundle.
