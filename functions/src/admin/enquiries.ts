import { onCall, HttpsError } from 'firebase-functions/v2/https';
import { FieldValue } from 'firebase-admin/firestore';
import {
  archiveEnquirySchema,
  updateEnquiryNoteSchema,
  updateEnquiryStatusSchema,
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

export const updateEnquiryStatus = onCall(callableOptions, async (request) => {
  const admin = await requireAdmin(request);

  const parsed = updateEnquiryStatusSchema.safeParse(request.data);
  if (!parsed.success) {
    throw new HttpsError('invalid-argument', 'Invalid enquiry update payload.');
  }

  const { enquiryId, status, priority, assignedTo, expectedUpdatedAt } = parsed.data;
  const ref = db.collection('enquiries').doc(enquiryId);

  await db.runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    if (!snap.exists) {
      throw new HttpsError('not-found', 'Enquiry not found.');
    }

    // Optimistic concurrency check when provided.
    if (expectedUpdatedAt) {
      const currentUpdated = snap.data()?.updatedAt?.toDate?.()?.toISOString?.();
      if (currentUpdated && currentUpdated !== expectedUpdatedAt) {
        throw new HttpsError(
          'aborted',
          'This enquiry was updated by another session. Please refresh and try again.'
        );
      }
    }

    const updates: Record<string, unknown> = {
      updatedAt: FieldValue.serverTimestamp(),
    };
    if (status) updates.status = status;
    if (priority) updates.priority = priority;
    if (typeof assignedTo === 'string') updates.assignedTo = assignedTo;

    tx.update(ref, updates);
  });

  await recordAuditLog({
    actorUid: admin.uid,
    actorEmail: admin.email,
    action: 'enquiry.update',
    targetType: 'enquiries',
    targetId: enquiryId,
    summary: `Updated enquiry (${[status && `status=${status}`, priority && `priority=${priority}`].filter(Boolean).join(', ')})`,
  });

  return { success: true };
});

export const updateEnquiryNotes = onCall(callableOptions, async (request) => {
  const admin = await requireAdmin(request);

  const parsed = updateEnquiryNoteSchema.safeParse(request.data);
  if (!parsed.success) {
    throw new HttpsError('invalid-argument', parsed.error.issues[0]?.message || 'Invalid note.');
  }

  const { enquiryId, body } = parsed.data;
  const enquiryRef = db.collection('enquiries').doc(enquiryId);
  const enquirySnap = await enquiryRef.get();
  if (!enquirySnap.exists) {
    throw new HttpsError('not-found', 'Enquiry not found.');
  }

  const noteRef = enquiryRef.collection('notes').doc();
  await noteRef.set({
    id: noteRef.id,
    body,
    authorUid: admin.uid,
    authorEmail: admin.email,
    createdAt: FieldValue.serverTimestamp(),
  });

  await enquiryRef.update({ updatedAt: FieldValue.serverTimestamp() });

  await recordAuditLog({
    actorUid: admin.uid,
    actorEmail: admin.email,
    action: 'enquiry.note.create',
    targetType: 'enquiries',
    targetId: enquiryId,
    summary: 'Added internal admin note',
  });

  return { success: true, noteId: noteRef.id };
});

export const archiveEnquiry = onCall(callableOptions, async (request) => {
  const admin = await requireAdmin(request);

  const parsed = archiveEnquirySchema.safeParse(request.data);
  if (!parsed.success) {
    throw new HttpsError('invalid-argument', 'Invalid archive payload.');
  }

  const { enquiryId, archived } = parsed.data;
  const ref = db.collection('enquiries').doc(enquiryId);
  const snap = await ref.get();
  if (!snap.exists) {
    throw new HttpsError('not-found', 'Enquiry not found.');
  }

  await ref.update({
    status: archived ? 'Archived' : 'Reviewing',
    archivedAt: archived ? FieldValue.serverTimestamp() : null,
    updatedAt: FieldValue.serverTimestamp(),
  });

  await recordAuditLog({
    actorUid: admin.uid,
    actorEmail: admin.email,
    action: archived ? 'enquiry.archive' : 'enquiry.restore',
    targetType: 'enquiries',
    targetId: enquiryId,
    summary: archived ? 'Archived enquiry' : 'Restored enquiry from archive',
  });

  return { success: true };
});
