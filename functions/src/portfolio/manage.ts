import { onCall, HttpsError } from 'firebase-functions/v2/https';
import { FieldValue } from 'firebase-admin/firestore';
import {
  portfolioItemInputSchema,
  publicSettingsInputSchema,
  reelItemInputSchema,
  serviceItemInputSchema,
} from '../../../shared/schemas';
import { db, ENFORCE_APP_CHECK, FUNCTIONS_REGION } from '../config/firebase';
import { recordAuditLog, requireAdmin } from '../security/auth';

const callableOptions = {
  region: FUNCTIONS_REGION,
  enforceAppCheck: ENFORCE_APP_CHECK,
  maxInstances: 10,
  timeoutSeconds: 30,
  memory: '256MiB' as const,
};

type ActionType = 'upsert' | 'delete';

function getAction(data: unknown): ActionType {
  if (data && typeof data === 'object' && 'action' in data) {
    const action = (data as { action?: unknown }).action;
    if (action === 'delete') return 'delete';
  }
  return 'upsert';
}

export const managePortfolio = onCall(callableOptions, async (request) => {
  const admin = await requireAdmin(request);
  const action = getAction(request.data);
  const payload = (request.data as { item?: unknown; id?: string }) ?? {};

  if (action === 'delete') {
    if (!payload.id || typeof payload.id !== 'string') {
      throw new HttpsError('invalid-argument', 'Missing portfolio item ID.');
    }
    await db.collection('portfolio').doc(payload.id).delete();
    await recordAuditLog({
      actorUid: admin.uid,
      actorEmail: admin.email,
      action: 'portfolio.delete',
      targetType: 'portfolio',
      targetId: payload.id,
      summary: 'Deleted portfolio item',
    });
    return { success: true, id: payload.id };
  }

  const parsed = portfolioItemInputSchema.safeParse(payload.item);
  if (!parsed.success) {
    throw new HttpsError(
      'invalid-argument',
      parsed.error.issues[0]?.message || 'Invalid portfolio item.'
    );
  }

  const item = parsed.data;
  const docRef = item.id
    ? db.collection('portfolio').doc(item.id)
    : db.collection('portfolio').doc();
  const existing = item.id ? await docRef.get() : null;

  await docRef.set(
    {
      ...item,
      id: docRef.id,
      updatedAt: FieldValue.serverTimestamp(),
      ...(existing?.exists ? {} : { createdAt: FieldValue.serverTimestamp() }),
    },
    { merge: true }
  );

  await recordAuditLog({
    actorUid: admin.uid,
    actorEmail: admin.email,
    action: existing?.exists ? 'portfolio.update' : 'portfolio.create',
    targetType: 'portfolio',
    targetId: docRef.id,
    summary: `${existing?.exists ? 'Updated' : 'Created'} portfolio item "${item.title}"`,
  });

  return { success: true, id: docRef.id };
});

export const manageReels = onCall(callableOptions, async (request) => {
  const admin = await requireAdmin(request);
  const action = getAction(request.data);
  const payload = (request.data as { item?: unknown; id?: string }) ?? {};

  if (action === 'delete') {
    if (!payload.id || typeof payload.id !== 'string') {
      throw new HttpsError('invalid-argument', 'Missing reel ID.');
    }
    await db.collection('popularReels').doc(payload.id).delete();
    await recordAuditLog({
      actorUid: admin.uid,
      actorEmail: admin.email,
      action: 'reel.delete',
      targetType: 'popularReels',
      targetId: payload.id,
      summary: 'Deleted Instagram reel entry',
    });
    return { success: true, id: payload.id };
  }

  const parsed = reelItemInputSchema.safeParse(payload.item);
  if (!parsed.success) {
    throw new HttpsError('invalid-argument', parsed.error.issues[0]?.message || 'Invalid reel.');
  }

  const item = parsed.data;
  const docRef = item.id
    ? db.collection('popularReels').doc(item.id)
    : db.collection('popularReels').doc();
  const existing = item.id ? await docRef.get() : null;

  await docRef.set(
    {
      ...item,
      id: docRef.id,
      updatedAt: FieldValue.serverTimestamp(),
      ...(existing?.exists ? {} : { createdAt: FieldValue.serverTimestamp() }),
    },
    { merge: true }
  );

  await recordAuditLog({
    actorUid: admin.uid,
    actorEmail: admin.email,
    action: existing?.exists ? 'reel.update' : 'reel.create',
    targetType: 'popularReels',
    targetId: docRef.id,
    summary: `${existing?.exists ? 'Updated' : 'Created'} reel "${item.title}"`,
  });

  return { success: true, id: docRef.id };
});

export const manageServices = onCall(callableOptions, async (request) => {
  const admin = await requireAdmin(request);
  const action = getAction(request.data);
  const payload = (request.data as { item?: unknown; id?: string }) ?? {};

  if (action === 'delete') {
    if (!payload.id || typeof payload.id !== 'string') {
      throw new HttpsError('invalid-argument', 'Missing service ID.');
    }
    await db.collection('services').doc(payload.id).delete();
    await recordAuditLog({
      actorUid: admin.uid,
      actorEmail: admin.email,
      action: 'service.delete',
      targetType: 'services',
      targetId: payload.id,
      summary: 'Deleted service item',
    });
    return { success: true, id: payload.id };
  }

  const parsed = serviceItemInputSchema.safeParse(payload.item);
  if (!parsed.success) {
    throw new HttpsError(
      'invalid-argument',
      parsed.error.issues[0]?.message || 'Invalid service item.'
    );
  }

  const item = parsed.data;
  const docRef = item.id ? db.collection('services').doc(item.id) : db.collection('services').doc();
  await docRef.set(
    {
      ...item,
      id: docRef.id,
      updatedAt: FieldValue.serverTimestamp(),
    },
    { merge: true }
  );

  await recordAuditLog({
    actorUid: admin.uid,
    actorEmail: admin.email,
    action: 'service.upsert',
    targetType: 'services',
    targetId: docRef.id,
    summary: `Saved service "${item.title}"`,
  });

  return { success: true, id: docRef.id };
});

export const updateWebsiteSettings = onCall(callableOptions, async (request) => {
  const admin = await requireAdmin(request);

  const parsed = publicSettingsInputSchema.safeParse(request.data);
  if (!parsed.success) {
    throw new HttpsError(
      'invalid-argument',
      parsed.error.issues[0]?.message || 'Invalid website settings.'
    );
  }

  await db.collection('websiteSettings').doc('public').set(
    {
      ...parsed.data,
      updatedAt: FieldValue.serverTimestamp(),
    },
    { merge: true }
  );

  await recordAuditLog({
    actorUid: admin.uid,
    actorEmail: admin.email,
    action: 'settings.update',
    targetType: 'websiteSettings',
    targetId: 'public',
    summary: 'Updated public website settings',
  });

  return { success: true };
});
