import { onDocumentCreated } from 'firebase-functions/v2/firestore';
import { FieldValue, Timestamp } from 'firebase-admin/firestore';
import {
  ADMIN_NOTIFICATION_EMAIL,
  db,
  EMAIL_FROM_ADDRESS,
  FUNCTIONS_REGION,
  RESEND_API_KEY,
} from '../config/firebase';
import { escapeHtml } from '../utils/escape';

const MAX_ATTEMPTS = 3;

interface ResendPayload {
  from: string;
  to: string[];
  subject: string;
  html: string;
}

async function sendViaResend(apiKey: string, payload: ResendPayload): Promise<void> {
  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const errText = await response.text().catch(() => 'Unknown email provider error');
    throw new Error(`Resend HTTP ${response.status}: ${errText.slice(0, 240)}`);
  }
}

/**
 * Processes queued enquiry notifications asynchronously.
 * An email delivery failure never loses or duplicates a stored enquiry.
 */
export const processEmailNotifications = onDocumentCreated(
  {
    region: FUNCTIONS_REGION,
    document: 'notificationQueue/{notificationId}',
    maxInstances: 5,
    timeoutSeconds: 30,
    memory: '256MiB',
    secrets: [RESEND_API_KEY, ADMIN_NOTIFICATION_EMAIL, EMAIL_FROM_ADDRESS],
  },
  async (event) => {
    const snap = event.data;
    if (!snap) return;

    const entry = snap.data();
    if (!entry || entry.status !== 'pending') return;

    const attempts = Number(entry.attempts || 0);
    if (attempts >= MAX_ATTEMPTS) return;

    const apiKey = RESEND_API_KEY.value() || '';
    const adminEmail = ADMIN_NOTIFICATION_EMAIL.value() || '';
    const fromAddress = EMAIL_FROM_ADDRESS.value() || '';

    // Honest handling when transactional email provider is not yet configured.
    if (!apiKey || !fromAddress) {
      await snap.ref.update({
        status: 'unconfigured',
        lastError: 'Email provider secrets (RESEND_API_KEY / EMAIL_FROM_ADDRESS) not configured.',
        updatedAt: FieldValue.serverTimestamp(),
      });
      return;
    }

    const recipientEmail =
      entry.recipientType === 'admin' ? adminEmail : String(entry.recipientEmail || '');

    if (!recipientEmail) {
      await snap.ref.update({
        status: 'unconfigured',
        lastError: 'No recipient email configured.',
        updatedAt: FieldValue.serverTimestamp(),
      });
      return;
    }

    const enquirySnap = await db.collection('enquiries').doc(String(entry.enquiryId)).get();
    if (!enquirySnap.exists) {
      await snap.ref.update({
        status: 'failed',
        attempts: attempts + 1,
        lastError: 'Referenced enquiry document not found.',
        updatedAt: FieldValue.serverTimestamp(),
      });
      return;
    }

    const enquiry = enquirySnap.data() ?? {};
    const refId = escapeHtml(String(entry.referenceId || enquiry.referenceId || ''));
    const clientName = escapeHtml(String(enquiry.fullName || 'Client'));
    const description = escapeHtml(String(enquiry.projectDescription || '')).slice(0, 1000);

    const payload: ResendPayload =
      entry.recipientType === 'admin'
        ? {
            from: fromAddress,
            to: [recipientEmail],
            subject: `New Editoreall Enquiry — ${refId}`,
            html: `
              <div style="font-family:Inter,Arial,sans-serif;color:#080808;line-height:1.6;">
                <h2 style="margin:0 0 12px;">New Project Enquiry</h2>
                <p><strong>Reference:</strong> ${refId}</p>
                <p><strong>Client:</strong> ${clientName}</p>
                <p><strong>Brief summary:</strong></p>
                <p style="white-space:pre-wrap;background:#FDF8F4;padding:12px;border-left:3px solid #FE2806;">${description}</p>
                <p style="color:#454545;font-size:13px;">Sign in to the private Editoreall Admin Dashboard to view full contact details and respond.</p>
              </div>
            `,
          }
        : {
            from: fromAddress,
            to: [recipientEmail],
            subject: `We received your enquiry — ${refId} | Editoreall`,
            html: `
              <div style="font-family:Inter,Arial,sans-serif;color:#080808;line-height:1.6;">
                <h2 style="margin:0 0 12px;">// editoreall</h2>
                <p>Hi ${clientName},</p>
                <p>Your enquiry has been received. We'll review your project and get back to you soon.</p>
                <p><strong>Reference ID:</strong> ${refId}</p>
                <p style="color:#454545;font-size:13px;">Keep this reference ID handy if you'd like to follow up. This is an automated confirmation email.</p>
              </div>
            `,
          };

    try {
      await sendViaResend(apiKey, payload);
      await snap.ref.update({
        status: 'sent',
        attempts: attempts + 1,
        recipientEmail,
        lastError: '',
        sentAt: FieldValue.serverTimestamp(),
        updatedAt: FieldValue.serverTimestamp(),
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Email delivery failed';
      await snap.ref.update({
        status: attempts + 1 >= MAX_ATTEMPTS ? 'failed' : 'pending',
        attempts: attempts + 1,
        lastError: msg.slice(0, 300),
        nextAttemptAt: Timestamp.fromMillis(Date.now() + 5 * 60 * 1000),
        updatedAt: FieldValue.serverTimestamp(),
      });
      console.error('Email notification failed', { notificationId: snap.id, error: msg });
    }
  }
);
