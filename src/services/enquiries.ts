import type { EnquirySubmissionInput } from '@shared/schemas';

export interface SubmitEnquiryResponse {
  success: boolean;
  referenceId: string;
  duplicate?: boolean;
}

export function generateIdempotencyKey(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `edt-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
}

/**
 * Submits the project enquiry to the Vercel Serverless Function `/api/submit-enquiry`,
 * which validates the payload and delivers it directly via Resend.
 */
export async function submitEnquiryRequest(
  payload: EnquirySubmissionInput
): Promise<SubmitEnquiryResponse> {
  const response = await fetch('/api/submit-enquiry', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });

  const data = (await response.json().catch(() => null)) as
    | (Partial<SubmitEnquiryResponse> & { error?: string })
    | null;

  if (!response.ok || !data?.success || !data?.referenceId) {
    throw new Error(
      data?.error || 'Unable to send your enquiry right now. Please try again shortly.'
    );
  }

  return {
    success: true,
    referenceId: data.referenceId,
    duplicate: data.duplicate,
  };
}
