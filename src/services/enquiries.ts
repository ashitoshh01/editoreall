import { httpsCallable } from 'firebase/functions';
import { getFirebaseFunctions, isFirebaseConfigured } from '@/lib/firebase/client';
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
 * Calls the server-side `submitEnquiry` callable Cloud Function v2.
 * Never writes directly to Firestore from the browser and never fakes success.
 */
export async function submitEnquiryRequest(
  payload: EnquirySubmissionInput
): Promise<SubmitEnquiryResponse> {
  if (!isFirebaseConfigured) {
    throw new Error(
      'Firebase is not configured. Please check the environment variables and try again.'
    );
  }

  const functions = getFirebaseFunctions();
  const callable = httpsCallable<EnquirySubmissionInput, SubmitEnquiryResponse>(
    functions,
    'submitEnquiry'
  );

  const response = await callable(payload);
  if (!response.data?.success || !response.data?.referenceId) {
    throw new Error('We could not confirm your enquiry submission. Please try again.');
  }
  return response.data;
}
