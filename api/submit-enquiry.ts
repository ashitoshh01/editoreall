import crypto from 'node:crypto';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { enquirySubmissionSchema } from '../shared/schemas/index.js';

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

  const resendApiKey = process.env.RESEND_API_KEY?.trim();
  const adminEmail =
    process.env.ADMIN_NOTIFICATION_EMAIL?.trim() || 'lavhateashitosh01@gmail.com';
  const fromAddress =
    process.env.EMAIL_FROM_ADDRESS?.trim() || 'Editoreall <onboarding@resend.dev>';

  if (!resendApiKey) {
    res.status(500).json({
      error:
        'RESEND_API_KEY is not configured in Vercel Environment Variables. Add it in Project Settings → Environment Variables and redeploy.',
    });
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

  const referenceId = generateReferenceId();

  const detailRows: Array<[string, string]> = [
    ['Reference ID', referenceId],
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
    ['Budget', input.budget ? `${input.budget} (${input.currency})` : ''],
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
        <div style="font-size:12px;color:#b5b5b5;margin-top:4px;">New Project Enquiry · ${escapeHtml(referenceId)}</div>
      </div>
      <div style="padding:24px;background:#FDF8F4;border:1px solid #e5ddd4;">
        <h2 style="margin:0 0 12px;font-size:18px;">Project Brief</h2>
        <p style="margin:0 0 20px;padding:14px;background:#ffffff;border-left:3px solid #FE2806;white-space:pre-wrap;font-size:14px;">${escapeHtml(input.projectDescription)}</p>
        <table style="width:100%;border-collapse:collapse;background:#ffffff;border:1px solid #ece6df;">
          ${rowsHtml}
        </table>
      </div>
    </div>
  `;

  try {
    const adminResult = await sendResendEmail(resendApiKey, {
      from: fromAddress,
      to: [adminEmail],
      subject: `New Editoreall Enquiry — ${referenceId} (${input.fullName})`,
      html: adminHtml,
      ...(input.email ? { reply_to: input.email } : {}),
    });

    if (!adminResult.ok) {
      res.status(502).json({
        error: `Resend rejected the email (${adminResult.status}): ${adminResult.body.slice(0, 200)}`,
      });
      return;
    }

    // Best-effort client confirmation email (only succeeds when using a verified sender domain in Resend).
    if (input.email) {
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

    res.status(200).json({
      success: true,
      referenceId,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to send enquiry email.';
    res.status(500).json({ error: message });
  }
}
