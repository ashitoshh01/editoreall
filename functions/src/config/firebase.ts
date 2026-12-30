import { initializeApp, getApps } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { getAuth } from 'firebase-admin/auth';
import { defineSecret } from 'firebase-functions/params';

export const FUNCTIONS_REGION = process.env.FUNCTIONS_REGION || 'asia-south1';

// Firebase Secret Manager secrets (never exposed to frontend)
export const RESEND_API_KEY = defineSecret('RESEND_API_KEY');
export const ADMIN_NOTIFICATION_EMAIL = defineSecret('ADMIN_NOTIFICATION_EMAIL');
export const EMAIL_FROM_ADDRESS = defineSecret('EMAIL_FROM_ADDRESS');
export const RATE_LIMIT_HMAC_SECRET = defineSecret('RATE_LIMIT_HMAC_SECRET');

// Initialize Firebase Admin SDK exactly once using Application Default Credentials.
if (!getApps().length) {
  initializeApp();
}

export const db = getFirestore();
export const adminAuth = getAuth();

export const ENFORCE_APP_CHECK = process.env.FUNCTIONS_EMULATOR !== 'true';
