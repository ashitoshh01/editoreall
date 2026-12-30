import crypto from 'node:crypto';
import { HttpsError } from 'firebase-functions/v2/https';
import { FieldValue, Timestamp } from 'firebase-admin/firestore';
import { db } from '../config/firebase';

const WINDOW_MS = 10 * 60 * 1000; // 10 minutes
const MAX_REQUESTS_PER_WINDOW = 6;

/**
 * Privacy-preserving identifier hash using server-side HMAC secret.
 */
export function hashClientIdentifier(raw: string, hmacSecret: string): string {
  const key = hmacSecret || 'editoreall-dev-only-fallback';
  return crypto.createHmac('sha256', key).update(raw).digest('hex').slice(0, 32);
}

/**
 * Shared transactional rate limiter suitable for concurrent Cloud Function instances.
 */
export async function enforceRateLimit(hashedKey: string, maxRequests = MAX_REQUESTS_PER_WINDOW): Promise<void> {
  const ref = db.collection('rateLimits').doc(hashedKey);
  const now = Date.now();

  await db.runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    if (!snap.exists) {
      tx.set(ref, {
        count: 1,
        windowStartMs: now,
        expiresAt: Timestamp.fromMillis(now + WINDOW_MS),
        updatedAt: FieldValue.serverTimestamp(),
      });
      return;
    }

    const data = snap.data() ?? {};
    const windowStartMs = typeof data.windowStartMs === 'number' ? data.windowStartMs : 0;
    const count = typeof data.count === 'number' ? data.count : 0;

    if (now - windowStartMs > WINDOW_MS) {
      tx.set(ref, {
        count: 1,
        windowStartMs: now,
        expiresAt: Timestamp.fromMillis(now + WINDOW_MS),
        updatedAt: FieldValue.serverTimestamp(),
      });
      return;
    }

    if (count >= maxRequests) {
      throw new HttpsError(
        'resource-exhausted',
        'Too many submissions received. Please wait a few minutes and try again.'
      );
    }

    tx.update(ref, {
      count: count + 1,
      updatedAt: FieldValue.serverTimestamp(),
    });
  });
}
