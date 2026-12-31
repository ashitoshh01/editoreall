import crypto from 'node:crypto';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { FieldValue, Timestamp } from 'firebase-admin/firestore';
import { enquirySubmissionSchema } from '../shared/schemas/index.js';
import { classifyBudget } from '../shared/utils/budgetPriority.js';
import { getAdminDb } from './_lib/firebaseAdmin.js';

interface VercelRequest extends IncomingMessage {
  method?: string;
  body?: unknown;
}

interface VercelResponse extends ServerResponse {
  status: (code: number) => VercelResponse;
  json: (data: unknown) => void;
}

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function generateReferenceId(): string {
  const bytes = crypto.randomBytes(8);
  let suffix = '';
  for (let i = 0; i < 8; i++) {
    suffix += ALPHABET[bytes[i] % ALPHABET.length];
  }
  return `EDT-${suffix}`;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function parseReferenceUrls(raw: string): string[] {
  if (!raw.trim()) return [];
  return Array.from(
    new Set(
      raw
        .split(/[\n,]+/)
        .map((s) => s.trim())
        .filter(Boolean)
    )
  ).slice(0, 10);
}

function normalizeInstagram(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('https://')) return trimmed;
  return trimmed.startsWith('@') ? trimmed : `@${trimmed}`;
}

async function sendResendEmail(
  apiKey: string,
  payload: {
    from: string;
    to: string[];
    subject: string;
    html: string;
    reply_to?: string;
  }
): Promise<{ ok: boolean; status: number; body: string }> {
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });
  const body = await res.text().catch(() => '');
  return { ok: res.ok, status: res.status, body };
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  let rawBody: unknown = req.body;
  if (typeof rawBody === 'string') {
    try {
      rawBody = JSON.parse(rawBody);
    } catch {
      res.status(400).json({ error: 'Invalid JSON payload.' });
      return;
    }
  }

  const parsed = enquirySubmissionSchema.safeParse(rawBody);
  if (!parsed.success) {
    res.status(400).json({
      error: parsed.error.issues[0]?.message || 'Please check the form fields and try again.',
    });
    return;
  }

  const input = parsed.data;

  // Reject automated bot submissions silently via honeypot.
  if (input.websiteHoneypot && input.websiteHoneypot.trim().length > 0) {
    res.status(400).json({ error: 'Unable to process this submission.' });
    return;
  }

  const resendApiKey = process.env.RESEND_API_KEY?.trim() || '';
  const adminEmail =
    process.env.ADMIN_NOTIFICATION_EMAIL?.trim() || 'lavhateashitosh01@gmail.com';
  const fromAddress =
    process.env.EMAIL_FROM_ADDRESS?.trim() || 'Editoreall <onboarding@resend.dev>';

  // Server-side priority & email-notification classification from budget rules.
  const classification = classifyBudget({
    budget: input.budget,
    currency: input.currency,
    freeBudget: input.freeBudget,
  });

  const db = getAdminDb();
  let referenceId = generateReferenceId();
  let enquiryId = '';
  let storedInDb = false;
  let duplicate = false;

  // 1. Persist full enquiry record to Firestore (when Firebase Admin service account is configured).
  if (db) {
    try {
      const idemHash = input.idempotencyKey
        ? crypto.createHash('sha256').update(`idem:${input.idempotencyKey}`).digest('hex').slice(0, 32)
        : '';

      const referenceUrls = parseReferenceUrls(input.referenceUrlsRaw || '');
      const normalizedIg = normalizeInstagram(input.instagram || '');

      const txResult = await db.runTransaction(async (tx) => {
        if (idemHash) {
          const idemRef = db.collection('idempotencyKeys').doc(idemHash);
          const idemSnap = await tx.get(idemRef);
          if (idemSnap.exists) {
            const existing = idemSnap.data();
            return {
              duplicate: true,
              enquiryId: String(existing?.enquiryId || ''),
              referenceId: String(existing?.referenceId || referenceId),
            };
          }
        }

        const enquiryRef = db.collection('enquiries').doc();
        const nowServer = FieldValue.serverTimestamp();

        tx.set(enquiryRef, {
          id: enquiryRef.id,
          referenceId,
          fullName: input.fullName,
          email: input.email.toLowerCase(),
          phone: input.phone,
          whatsapp: input.whatsapp,
          instagram: normalizedIg,
          otherContact: input.otherContact,
          companyName: input.companyName,
          projectTitle: input.projectTitle,
          projectTypes: input.projectTypes,
          customProjectType: input.customProjectType,
          projectDescription: input.projectDescription,
          preferredStyle: input.preferredStyle,
          deliverables: input.deliverables,
          videoDuration: input.videoDuration,
          budget: input.freeBudget ? 'Free budget (no limit)' : input.budget,
          freeBudget: Boolean(input.freeBudget),
          budgetTier: classification.tier,
          budgetTierLabel: classification.label,
          currency: input.currency,
          deadline: input.deadline,
          referenceUrls,
          footageAvailability: input.footageAvailability,
          preferredContactMethod: input.preferredContactMethod,
          additionalInformation: input.additionalInformation,
          privacyAcknowledged: true,
          status: 'New',
          priority: classification.priority,
          assignedTo: '',
          tasks: [],
          notesCount: 0,
          lastNotePreview: '',
          source: 'website',
          searchTerms: [
            referenceId.toLowerCase(),
            input.fullName.toLowerCase(),
            input.email.toLowerCase(),
            input.companyName.toLowerCase(),
          ].filter(Boolean),
          createdAt: nowServer,
          updatedAt: nowServer,
          completedAt: null,
          archivedAt: null,
        });

        if (idemHash) {
          const idemRef = db.collection('idempotencyKeys').doc(idemHash);
          tx.set(idemRef, {
            enquiryId: enquiryRef.id,
            referenceId,
            createdAt: nowServer,
            expiresAt: Timestamp.fromMillis(Date.now() + 24 * 60 * 60 * 1000),
          });
        }

        return {
          duplicate: false,
          enquiryId: enquiryRef.id,
          referenceId,
        };
      });

      storedInDb = true;
      duplicate = txResult.duplicate;
      enquiryId = txResult.enquiryId;
      referenceId = txResult.referenceId;
    } catch (err) {
      console.error('Firestore enquiry write failed:', err instanceof Error ? err.message : err);
    }
  }

  // If this was an idempotent duplicate retry, return cleanly without resending emails.
  if (duplicate) {
    res.status(200).json({
      success: true,
      referenceId,
      storedInDb: true,
      duplicate: true,
    });
    return;
  }

  // 2. Deliver notification email via Resend ONLY for High/Urgent (Free budget, >= 5,000, or Custom).
  // Low (<= 2,000) and Standard (2,001-4,999) enquiries are logged quietly inside the Admin Portal without emailing.
  let emailSent = false;
  let emailSkipped = false;
  let emailError = '';

  const shouldEmail = classification.shouldNotifyAdmin;

  if (!shouldEmail) {
    emailSkipped = true;
    emailError = `Skipped email alert (${classification.label} — stored in Admin Portal only).`;
  } else if (resendApiKey) {
    const badgeColor = classification.tier === 'free' ? '#FE2806' : '#047857';
    const detailRows: Array<[string, string]> = [
      ['Reference ID', referenceId],
      ['Priority', `${classification.priority} — ${classification.label}`],
      ['Full Name', input.fullName],
      ['Email', input.email],
      ['WhatsApp', input.whatsapp],
      ['Phone', input.phone],
      ['Instagram', input.instagram],
      ['Other Contact', input.otherContact],
      ['Company / Brand', input.companyName],
      ['Project Title', input.projectTitle],
      ['Project Types', [...input.projectTypes, input.customProjectType].filter(Boolean).join(', ')],
      ['Duration', input.videoDuration],
      ['Deliverables', input.deliverables],
      [
        'Budget',
        input.freeBudget
          ? 'Free budget (no limit) — HIGHEST PRIORITY'
          : input.budget
            ? `${input.budget} (${input.currency})`
            : 'Custom / Flexible',
      ],
      ['Deadline', input.deadline],
      ['Preferred Contact', input.preferredContactMethod],
      ['Preferred Style', input.preferredStyle],
      ['Footage Availability', input.footageAvailability],
      ['Reference URLs', input.referenceUrlsRaw],
      ['Additional Info', input.additionalInformation],
    ].filter(([, val]) => Boolean(val && val.trim())) as Array<[string, string]>;

    const rowsHtml = detailRows
      .map(
        ([label, value]) => `
          <tr>
            <td style="padding:8px 12px;border-bottom:1px solid #ece6df;font-size:13px;font-weight:600;color:#454545;vertical-align:top;width:160px;">${escapeHtml(label)}</td>
            <td style="padding:8px 12px;border-bottom:1px solid #ece6df;font-size:14px;color:#080808;white-space:pre-wrap;">${escapeHtml(value)}</td>
          </tr>
        `
      )
      .join('');

    const adminHtml = `
      <div style="font-family:Inter,Arial,sans-serif;max-width:640px;margin:0 auto;color:#080808;line-height:1.5;">
        <div style="padding:20px 24px;background:#080808;color:#ffffff;">
          <span style="color:#FE2806;font-weight:700;font-size:18px;">//</span>
          <span style="font-weight:700;font-size:18px;margin-left:4px;">editoreall</span>
          <span style="float:right;background:${badgeColor};color:#ffffff;font-size:11px;font-weight:700;padding:4px 10px;text-transform:uppercase;letter-spacing:0.06em;">${escapeHtml(classification.label)}</span>
          <div style="font-size:12px;color:#b5b5b5;margin-top:4px;">New ${escapeHtml(classification.priority)} Priority Enquiry · ${escapeHtml(referenceId)}</div>
        </div>
        <div style="padding:24px;background:#FDF8F4;border:1px solid #e5ddd4;">
          <h2 style="margin:0 0 12px;font-size:18px;">Project Brief</h2>
          <p style="margin:0 0 20px;padding:14px;background:#ffffff;border-left:3px solid ${badgeColor};white-space:pre-wrap;font-size:14px;">${escapeHtml(input.projectDescription)}</p>
          <table style="width:100%;border-collapse:collapse;background:#ffffff;border:1px solid #ece6df;">
            ${rowsHtml}
          </table>
          ${
            storedInDb
              ? `<p style="margin:18px 0 0;font-size:12px;color:#454545;">Stored in your Editoreall Admin Panel (ID: ${escapeHtml(enquiryId)}).</p>`
              : ''
          }
        </div>
      </div>
    `;

    try {
      const subjectPrefix =
        classification.tier === 'free' ? '[FREE BUDGET - URGENT]' : '[GOOD CLIENT]';
      const adminResult = await sendResendEmail(resendApiKey, {
        from: fromAddress,
        to: [adminEmail],
        subject: `${subjectPrefix} ${input.fullName} — ${referenceId} | Editoreall`,
        html: adminHtml,
        ...(input.email ? { reply_to: input.email } : {}),
      });

      if (adminResult.ok) {
        emailSent = true;
      } else {
        emailError = `Resend rejected the email (${adminResult.status}): ${adminResult.body.slice(0, 180)}`;
      }

      // Best-effort client confirmation email (requires verified domain in Resend).
      if (adminResult.ok && input.email) {
        await sendResendEmail(resendApiKey, {
          from: fromAddress,
          to: [input.email],
          subject: `We received your enquiry — ${referenceId} | Editoreall`,
          html: `
            <div style="font-family:Inter,Arial,sans-serif;max-width:560px;margin:0 auto;color:#080808;line-height:1.6;">
              <h2 style="margin:0 0 12px;"><span style="color:#FE2806;">//</span> editoreall</h2>
              <p>Hi ${escapeHtml(input.fullName)},</p>
              <p>Your enquiry has been received. We'll review your project and get back to you soon.</p>
              <p><strong>Reference ID:</strong> ${escapeHtml(referenceId)}</p>
              <p style="color:#454545;font-size:13px;">Keep this reference ID handy if you'd like to follow up.</p>
            </div>
          `,
        }).catch(() => {});
      }
    } catch (err) {
      emailError = err instanceof Error ? err.message : 'Failed to send email via Resend.';
    }
  } else {
    emailError = 'RESEND_API_KEY is not configured.';
  }

  // Record notification outcome in Firestore when available.
  if (db && enquiryId) {
    await db
      .collection('notificationQueue')
      .add({
        enquiryId,
        referenceId,
        recipientType: 'admin',
        recipientEmail: shouldEmail ? adminEmail : '',
        status: emailSkipped
          ? 'skipped-low-budget'
          : emailSent
            ? 'sent'
            : resendApiKey
              ? 'failed'
              : 'unconfigured',
        attempts: shouldEmail && resendApiKey ? 1 : 0,
        lastError: emailError.slice(0, 280),
        nextAttemptAt: Timestamp.now(),
        createdAt: FieldValue.serverTimestamp(),
        updatedAt: FieldValue.serverTimestamp(),
      })
      .catch(() => {});
  }

  if (!storedInDb && !emailSent && !emailSkipped) {
    res.status(502).json({
      error: emailError || 'Could not save or deliver your enquiry. Please try again later.',
    });
    return;
  }

  // Honest warning if a low/standard budget enquiry arrived while Firestore isn't connected yet.
  if (!storedInDb && emailSkipped) {
    res.status(503).json({
      error:
        'Database storage is not connected yet (FIREBASE_SERVICE_ACCOUNT_JSON missing). Please try again shortly.',
    });
    return;
  }

  res.status(200).json({
    success: true,
    referenceId,
    storedInDb,
    emailSent,
    emailSkipped,
  });
}
