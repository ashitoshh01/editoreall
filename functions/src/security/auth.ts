import { HttpsError, type CallableRequest } from 'firebase-functions/v2/https';
import { FieldValue } from 'firebase-admin/firestore';
import { db } from '../config/firebase';

export interface VerifiedAdmin {
  uid: string;
  email: string;
}

/**
 * Verifies the caller is authenticated, holds the `admin: true` custom claim,
 * and has an active document inside `adminUsers/{uid}`.
 */
export async function requireAdmin(request: CallableRequest<unknown>): Promise<VerifiedAdmin> {
  if (!request.auth) {
    throw new HttpsError('unauthenticated', 'Authentication required.');
  }

  const token = request.auth.token;
  if (token.admin !== true) {
    throw new HttpsError('permission-denied', 'Administrator privileges required.');
  }

  const adminDoc = await db.collection('adminUsers').doc(request.auth.uid).get();
  if (!adminDoc.exists || adminDoc.data()?.active !== true) {
    throw new HttpsError('permission-denied', 'Administrator account is inactive.');
  }

  return {
    uid: request.auth.uid,
    email: typeof token.email === 'string' ? token.email : '',
  };
}

/**
 * Records an immutable administrative audit entry.
 */
export async function recordAuditLog(params: {
  actorUid: string;
  actorEmail: string;
  action: string;
  targetType: string;
  targetId: string;
  summary: string;
}): Promise<void> {
  await db.collection('auditLogs').add({
    ...params,
    createdAt: FieldValue.serverTimestamp(),
  });
}
