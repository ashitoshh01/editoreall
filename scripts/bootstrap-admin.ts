/**
 * One-time Administrator Bootstrap Script
 *
 * Usage (requires local Application Default Credentials or GOOGLE_APPLICATION_CREDENTIALS):
 *   GOOGLE_APPLICATION_CREDENTIALS=/path/to/serviceAccountKey.json \
 *   ADMIN_EMAIL=lavhateashitosh01@gmail.com \
 *   npx tsx scripts/bootstrap-admin.ts
 *
 * Never commit a service account JSON key into this repository.
 */
import { initializeApp, applicationDefault } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore, FieldValue } from 'firebase-admin/firestore';

async function main() {
  const email = process.env.ADMIN_EMAIL?.trim();
  if (!email) {
    console.error('Error: Set ADMIN_EMAIL environment variable to the Firebase Auth user email.');
    process.exit(1);
  }

  initializeApp({
    credential: applicationDefault(),
  });

  const auth = getAuth();
  const db = getFirestore();

  const user = await auth.getUserByEmail(email);
  await auth.setCustomUserClaims(user.uid, {
    ...(user.customClaims ?? {}),
    admin: true,
  });

  await db.collection('adminUsers').doc(user.uid).set(
    {
      uid: user.uid,
      email: user.email ?? email,
      active: true,
      role: 'owner',
      updatedAt: FieldValue.serverTimestamp(),
      createdAt: FieldValue.serverTimestamp(),
    },
    { merge: true }
  );

  console.log(`Administrator access granted to ${user.email} (uid: ${user.uid}).`);
  console.log('The user must sign out and sign back in for the new custom claim to take effect.');
}

main().catch((err) => {
  console.error('Bootstrap failed:', err);
  process.exit(1);
});
