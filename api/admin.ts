import type { IncomingMessage, ServerResponse } from 'node:http';
import { FieldValue, type QueryDocumentSnapshot } from 'firebase-admin/firestore';
import {
  portfolioItemInputSchema,
  publicSettingsInputSchema,
  reelItemInputSchema,
  serviceItemInputSchema,
  updateEnquiryNoteSchema,
  updateEnquiryStatusSchema,
  updateEnquiryTasksSchema,
} from '../shared/schemas/index.js';
import type { EnquiryStatus, EnquiryTask } from '../shared/types/index.js';
import { classifyBudget } from '../shared/utils/budgetPriority.js';
import {
  clearSessionCookie,
  createSignedSessionToken,
  getConfiguredAdminCredentials,
  setSessionCookie,
  timingSafeEqualStr,
  verifyAdminRequest,
} from './_lib/auth.js';
import { getAdminDb, isAdminDbConfigured, timestampToIso } from './_lib/firebaseAdmin.js';

interface VercelRequest extends IncomingMessage {
  method?: string;
  body?: unknown;
}

interface VercelResponse extends ServerResponse {
  status: (code: number) => VercelResponse;
  json: (data: unknown) => void;
}

const DISCUSSION_STATUSES = new Set<EnquiryStatus>([
  'Reviewing',
  'Contacted',
  'Discussing',
  'Quoted',
]);
const PENDING_WORK_STATUSES = new Set<EnquiryStatus>(['Confirmed', 'In Progress']);
const ARCHIVED_STATUSES = new Set<EnquiryStatus>(['Declined', 'Spam', 'Archived']);

function mapEnquiry(d: QueryDocumentSnapshot) {
  const data = d.data();
  const tasksRaw = Array.isArray(data.tasks) ? data.tasks : [];
  const tasks: EnquiryTask[] = tasksRaw.map((t) => ({
    id: String(t?.id || ''),
    title: String(t?.title || ''),
    done: Boolean(t?.done),
    createdAt: timestampToIso(t?.createdAt),
  }));

  return {
    id: d.id,
    referenceId: String(data.referenceId || ''),
    fullName: String(data.fullName || ''),
    email: String(data.email || ''),
    phone: String(data.phone || ''),
    whatsapp: String(data.whatsapp || ''),
    instagram: String(data.instagram || ''),
    otherContact: String(data.otherContact || ''),
    companyName: String(data.companyName || ''),
    projectTitle: String(data.projectTitle || ''),
    projectTypes: Array.isArray(data.projectTypes) ? data.projectTypes.map(String) : [],
    customProjectType: String(data.customProjectType || ''),
    projectDescription: String(data.projectDescription || ''),
    preferredStyle: String(data.preferredStyle || ''),
    deliverables: String(data.deliverables || ''),
    videoDuration: String(data.videoDuration || ''),
    budget: String(data.budget || ''),
    freeBudget: Boolean(data.freeBudget),
    budgetTier:
      (data.budgetTier as 'free' | 'good' | 'standard' | 'low') ||
      classifyBudget({
        budget: String(data.budget || ''),
        currency: String(data.currency || 'INR'),
        freeBudget: Boolean(data.freeBudget),
      }).tier,
    budgetTierLabel:
      String(data.budgetTierLabel || '') ||
      classifyBudget({
        budget: String(data.budget || ''),
        currency: String(data.currency || 'INR'),
        freeBudget: Boolean(data.freeBudget),
      }).label,
    currency: String(data.currency || 'INR'),
    deadline: String(data.deadline || ''),
    referenceUrls: Array.isArray(data.referenceUrls) ? data.referenceUrls.map(String) : [],
    footageAvailability: String(data.footageAvailability || ''),
    preferredContactMethod: String(data.preferredContactMethod || ''),
    additionalInformation: String(data.additionalInformation || ''),
    privacyAcknowledged: Boolean(data.privacyAcknowledged),
    status: (data.status as EnquiryStatus) || 'New',
    priority: String(data.priority || 'Normal'),
    assignedTo: String(data.assignedTo || ''),
    tasks,
    notesCount: Number(data.notesCount ?? 0),
    lastNotePreview: String(data.lastNotePreview || ''),
    source: String(data.source || 'website'),
    createdAt: timestampToIso(data.createdAt),
    updatedAt: timestampToIso(data.updatedAt),
    completedAt: data.completedAt ? timestampToIso(data.completedAt) : null,
    archivedAt: data.archivedAt ? timestampToIso(data.archivedAt) : null,
  };
}

function parseBody(req: VercelRequest): Record<string, unknown> {
  if (!req.body) return {};
  if (typeof req.body === 'string') {
    try {
      return JSON.parse(req.body) as Record<string, unknown>;
    } catch {
      return {};
    }
  }
  if (typeof req.body === 'object') {
    return req.body as Record<string, unknown>;
  }
  return {};
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  const body = parseBody(req);
  const action = String(body.action || '');

  // Public auth actions (login / logout / session check)
  if (action === 'session') {
    const session = await verifyAdminRequest(req);
    res.status(200).json({
      authenticated: Boolean(session),
      email: session?.email || '',
      authConfigured: Boolean(getConfiguredAdminCredentials()),
      dbConfigured: isAdminDbConfigured(),
      emailConfigured: Boolean(process.env.RESEND_API_KEY?.trim()),
    });
    return;
  }

  if (action === 'login') {
    const creds = getConfiguredAdminCredentials();
    if (!creds) {
      res.status(500).json({
        error:
          'Admin credentials are not configured on the server. Set ADMIN_EMAIL and ADMIN_PASSWORD in Vercel Environment Variables (and .env locally).',
      });
      return;
    }

    const email = String(body.email || '').trim().toLowerCase();
    const password = String(body.password || '');

    const emailOk = timingSafeEqualStr(email, creds.email);
    const passOk = timingSafeEqualStr(password, creds.password);

    if (!emailOk || !passOk) {
      res.status(401).json({ error: 'Invalid admin email or password.' });
      return;
    }

    const token = createSignedSessionToken(creds.email);
    setSessionCookie(req, res, token);
    res.status(200).json({
      success: true,
      email: creds.email,
      dbConfigured: isAdminDbConfigured(),
      emailConfigured: Boolean(process.env.RESEND_API_KEY?.trim()),
    });
    return;
  }

  if (action === 'logout') {
    clearSessionCookie(req, res);
    res.status(200).json({ success: true });
    return;
  }

  // Every action below strictly requires a verified admin session.
  const session = await verifyAdminRequest(req);
  if (!session) {
    res.status(401).json({ error: 'Authentication required. Please sign in.' });
    return;
  }

  const db = getAdminDb();
  if (!db) {
    res.status(503).json({
      error:
        'Firestore database is not connected yet. Add FIREBASE_SERVICE_ACCOUNT_JSON to Vercel Environment Variables (and .env locally) to store and manage clients.',
      code: 'DB_NOT_CONFIGURED',
    });
    return;
  }

  const writeAudit = (auditAction: string, targetType: string, targetId: string, summary: string) =>
    db
      .collection('auditLogs')
      .add({
        actorUid: session.uid,
        actorEmail: session.email,
        action: auditAction,
        targetType,
        targetId,
        summary,
        createdAt: FieldValue.serverTimestamp(),
      })
      .catch(() => {});

  try {
    switch (action) {
      case 'dashboard': {
        const [enqSnap, notifSnap] = await Promise.all([
          db.collection('enquiries').orderBy('createdAt', 'desc').limit(300).get(),
          db.collection('notificationQueue').orderBy('createdAt', 'desc').limit(15).get(),
        ]);

        const all = enqSnap.docs.map(mapEnquiry);
        const newItems = all.filter((e) => e.status === 'New');
        const discussionItems = all.filter((e) => DISCUSSION_STATUSES.has(e.status));
        const pendingItems = all.filter((e) => PENDING_WORK_STATUSES.has(e.status));
        const completedItems = all.filter((e) => e.status === 'Completed');
        const archivedItems = all.filter((e) => ARCHIVED_STATUSES.has(e.status));
        const openTasks = pendingItems.reduce(
          (acc, e) => acc + e.tasks.filter((t) => !t.done).length,
          0
        );
        const tierCounts = {
          free: all.filter((e) => e.budgetTier === 'free' || e.priority === 'Urgent').length,
          good: all.filter((e) => e.budgetTier === 'good' && e.priority !== 'Urgent').length,
          standard: all.filter((e) => e.budgetTier === 'standard').length,
          low: all.filter((e) => e.budgetTier === 'low' || e.priority === 'Low').length,
        };

        res.status(200).json({
          counts: {
            total: all.length,
            newCount: newItems.length,
            inDiscussion: discussionItems.length,
            pendingWork: pendingItems.length,
            completed: completedItems.length,
            archived: archivedItems.length,
            openTasks,
          },
          tierCounts,
          pendingClients: pendingItems.slice(0, 8),
          recentEnquiries: all.slice(0, 8),
          notifications: notifSnap.docs.map((d) => {
            const data = d.data();
            return {
              id: d.id,
              enquiryId: String(data.enquiryId || ''),
              referenceId: String(data.referenceId || ''),
              recipientType: data.recipientType === 'client' ? 'client' : 'admin',
              recipientEmail: String(data.recipientEmail || ''),
              status: String(data.status || 'pending'),
              attempts: Number(data.attempts ?? 0),
              lastError: String(data.lastError || ''),
              createdAt: timestampToIso(data.createdAt),
              updatedAt: timestampToIso(data.updatedAt),
            };
          }),
        });
        return;
      }

      case 'listEnquiries': {
        const snap = await db.collection('enquiries').orderBy('createdAt', 'desc').limit(300).get();
        res.status(200).json({
          items: snap.docs.map(mapEnquiry),
        });
        return;
      }

      case 'getEnquiry': {
        const enquiryId = String(body.enquiryId || '').trim();
        if (!enquiryId) {
          res.status(400).json({ error: 'Missing enquiryId.' });
          return;
        }
        const docRef = db.collection('enquiries').doc(enquiryId);
        const [snap, notesSnap] = await Promise.all([
          docRef.get(),
          docRef.collection('notes').orderBy('createdAt', 'desc').get(),
        ]);
        if (!snap.exists) {
          res.status(404).json({ error: 'Enquiry not found.' });
          return;
        }
        res.status(200).json({
          enquiry: mapEnquiry(snap as QueryDocumentSnapshot),
          notes: notesSnap.docs.map((n) => {
            const data = n.data();
            return {
              id: n.id,
              body: String(data.body || ''),
              authorUid: String(data.authorUid || ''),
              authorEmail: String(data.authorEmail || ''),
              createdAt: timestampToIso(data.createdAt),
            };
          }),
        });
        return;
      }

      case 'updateEnquiry': {
        const parsed = updateEnquiryStatusSchema.safeParse(body);
        if (!parsed.success) {
          res.status(400).json({ error: 'Invalid enquiry update payload.' });
          return;
        }
        const { enquiryId, status, priority, assignedTo } = parsed.data;
        const ref = db.collection('enquiries').doc(enquiryId);
        const snap = await ref.get();
        if (!snap.exists) {
          res.status(404).json({ error: 'Enquiry not found.' });
          return;
        }

        const updates: Record<string, unknown> = {
          updatedAt: FieldValue.serverTimestamp(),
        };
        if (status) {
          updates.status = status;
          if (status === 'Completed') {
            updates.completedAt = FieldValue.serverTimestamp();
            updates.archivedAt = null;
          } else if (status === 'Archived') {
            updates.archivedAt = FieldValue.serverTimestamp();
          } else {
            updates.completedAt = null;
            updates.archivedAt = null;
          }
        }
        if (priority) updates.priority = priority;
        if (typeof assignedTo === 'string') updates.assignedTo = assignedTo;

        await ref.update(updates);
        await writeAudit(
          'enquiry.update',
          'enquiries',
          enquiryId,
          `Updated enquiry (${[status && `status=${status}`, priority && `priority=${priority}`].filter(Boolean).join(', ')})`
        );
        res.status(200).json({ success: true });
        return;
      }

      case 'updateTasks': {
        const parsed = updateEnquiryTasksSchema.safeParse(body);
        if (!parsed.success) {
          res.status(400).json({ error: 'Invalid tasks payload.' });
          return;
        }
        const { enquiryId, tasks } = parsed.data;
        const ref = db.collection('enquiries').doc(enquiryId);
        const snap = await ref.get();
        if (!snap.exists) {
          res.status(404).json({ error: 'Enquiry not found.' });
          return;
        }
        await ref.update({
          tasks,
          updatedAt: FieldValue.serverTimestamp(),
        });
        await writeAudit('enquiry.tasks.update', 'enquiries', enquiryId, `Updated ${tasks.length} deliverable task(s)`);
        res.status(200).json({ success: true });
        return;
      }

      case 'addNote': {
        const parsed = updateEnquiryNoteSchema.safeParse(body);
        if (!parsed.success) {
          res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid comment.' });
          return;
        }
        const { enquiryId, body: noteBody } = parsed.data;
        const enquiryRef = db.collection('enquiries').doc(enquiryId);
        const enquirySnap = await enquiryRef.get();
        if (!enquirySnap.exists) {
          res.status(404).json({ error: 'Enquiry not found.' });
          return;
        }
        const noteRef = enquiryRef.collection('notes').doc();
        const currentCount = Number(enquirySnap.data()?.notesCount ?? 0);
        await Promise.all([
          noteRef.set({
            id: noteRef.id,
            body: noteBody,
            authorUid: session.uid,
            authorEmail: session.email,
            createdAt: FieldValue.serverTimestamp(),
          }),
          enquiryRef.update({
            notesCount: currentCount + 1,
            lastNotePreview: noteBody.slice(0, 120),
            updatedAt: FieldValue.serverTimestamp(),
          }),
        ]);
        await writeAudit('enquiry.note.create', 'enquiries', enquiryId, 'Added comment on client');
        res.status(200).json({ success: true, noteId: noteRef.id });
        return;
      }

      case 'deleteNote': {
        const enquiryId = String(body.enquiryId || '').trim();
        const noteId = String(body.noteId || '').trim();
        if (!enquiryId || !noteId) {
          res.status(400).json({ error: 'Missing enquiryId or noteId.' });
          return;
        }
        const enquiryRef = db.collection('enquiries').doc(enquiryId);
        await enquiryRef.collection('notes').doc(noteId).delete();
        const remaining = await enquiryRef.collection('notes').orderBy('createdAt', 'desc').limit(1).get();
        const countSnap = await enquiryRef.collection('notes').count().get();
        await enquiryRef.update({
          notesCount: countSnap.data().count,
          lastNotePreview: remaining.docs[0] ? String(remaining.docs[0].data().body || '').slice(0, 120) : '',
          updatedAt: FieldValue.serverTimestamp(),
        });
        res.status(200).json({ success: true });
        return;
      }

      case 'deleteEnquiry': {
        const enquiryId = String(body.enquiryId || '').trim();
        if (!enquiryId) {
          res.status(400).json({ error: 'Missing enquiryId.' });
          return;
        }
        const enquiryRef = db.collection('enquiries').doc(enquiryId);
        const notesSnap = await enquiryRef.collection('notes').get();
        const batch = db.batch();
        notesSnap.docs.forEach((n) => batch.delete(n.ref));
        batch.delete(enquiryRef);
        await batch.commit();
        await writeAudit('enquiry.delete', 'enquiries', enquiryId, 'Deleted enquiry permanently');
        res.status(200).json({ success: true });
        return;
      }

      case 'listCollection': {
        const name = String(body.collection || '');
        if (!['portfolio', 'popularReels', 'services'].includes(name)) {
          res.status(400).json({ error: 'Invalid collection name.' });
          return;
        }
        const snap = await db.collection(name).orderBy('displayOrder', 'asc').get();
        res.status(200).json({
          items: snap.docs.map((d) => {
            const data = d.data();
            return {
              ...data,
              id: d.id,
              createdAt: timestampToIso(data.createdAt),
              updatedAt: timestampToIso(data.updatedAt),
            };
          }),
        });
        return;
      }

      case 'upsertPortfolio': {
        const parsed = portfolioItemInputSchema.safeParse(body.item);
        if (!parsed.success) {
          res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid portfolio item.' });
          return;
        }
        const item = parsed.data;
        const ref = item.id ? db.collection('portfolio').doc(item.id) : db.collection('portfolio').doc();
        const existing = item.id ? await ref.get() : null;
        await ref.set(
          {
            ...item,
            id: ref.id,
            updatedAt: FieldValue.serverTimestamp(),
            ...(existing?.exists ? {} : { createdAt: FieldValue.serverTimestamp() }),
          },
          { merge: true }
        );
        await writeAudit('portfolio.upsert', 'portfolio', ref.id, `Saved portfolio item "${item.title}"`);
        res.status(200).json({ success: true, id: ref.id });
        return;
      }

      case 'deletePortfolio': {
        const id = String(body.id || '').trim();
        if (!id) {
          res.status(400).json({ error: 'Missing id.' });
          return;
        }
        await db.collection('portfolio').doc(id).delete();
        await writeAudit('portfolio.delete', 'portfolio', id, 'Deleted portfolio item');
        res.status(200).json({ success: true });
        return;
      }

      case 'upsertReel': {
        const parsed = reelItemInputSchema.safeParse(body.item);
        if (!parsed.success) {
          res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid reel.' });
          return;
        }
        const item = parsed.data;
        const ref = item.id ? db.collection('popularReels').doc(item.id) : db.collection('popularReels').doc();
        const existing = item.id ? await ref.get() : null;
        await ref.set(
          {
            ...item,
            id: ref.id,
            updatedAt: FieldValue.serverTimestamp(),
            ...(existing?.exists ? {} : { createdAt: FieldValue.serverTimestamp() }),
          },
          { merge: true }
        );
        await writeAudit('reel.upsert', 'popularReels', ref.id, `Saved reel "${item.title}"`);
        res.status(200).json({ success: true, id: ref.id });
        return;
      }

      case 'deleteReel': {
        const id = String(body.id || '').trim();
        if (!id) {
          res.status(400).json({ error: 'Missing id.' });
          return;
        }
        await db.collection('popularReels').doc(id).delete();
        await writeAudit('reel.delete', 'popularReels', id, 'Deleted reel');
        res.status(200).json({ success: true });
        return;
      }

      case 'upsertService': {
        const parsed = serviceItemInputSchema.safeParse(body.item);
        if (!parsed.success) {
          res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid service.' });
          return;
        }
        const item = parsed.data;
        const ref = item.id ? db.collection('services').doc(item.id) : db.collection('services').doc();
        await ref.set({ ...item, id: ref.id, updatedAt: FieldValue.serverTimestamp() }, { merge: true });
        await writeAudit('service.upsert', 'services', ref.id, `Saved service "${item.title}"`);
        res.status(200).json({ success: true, id: ref.id });
        return;
      }

      case 'deleteService': {
        const id = String(body.id || '').trim();
        if (!id) {
          res.status(400).json({ error: 'Missing id.' });
          return;
        }
        await db.collection('services').doc(id).delete();
        await writeAudit('service.delete', 'services', id, 'Deleted service');
        res.status(200).json({ success: true });
        return;
      }

      case 'getSettings': {
        const snap = await db.collection('websiteSettings').doc('public').get();
        res.status(200).json({
          settings: snap.exists ? snap.data() : null,
        });
        return;
      }

      case 'updateSettings': {
        const parsed = publicSettingsInputSchema.safeParse(body.settings);
        if (!parsed.success) {
          res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid settings.' });
          return;
        }
        await db
          .collection('websiteSettings')
          .doc('public')
          .set({ ...parsed.data, updatedAt: FieldValue.serverTimestamp() }, { merge: true });
        await writeAudit('settings.update', 'websiteSettings', 'public', 'Updated public website settings');
        res.status(200).json({ success: true });
        return;
      }

      default:
        res.status(400).json({ error: `Unknown admin action: ${action}` });
    }
  } catch (err) {
    console.error(`Admin action "${action}" failed:`, err instanceof Error ? err.message : err);
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Unexpected server error.',
    });
  }
}
