import { onCall, HttpsError } from 'firebase-functions/v2/https';
import { FieldValue, Timestamp } from 'firebase-admin/firestore';
import { enquirySubmissionSchema } from '../../../shared/schemas';
import {
  db,
  ENFORCE_APP_CHECK,
  FUNCTIONS_REGION,
  RATE_LIMIT_HMAC_SECRET,
} from '../config/firebase';
import { enforceRateLimit, hashClientIdentifier } from '../security/rateLimit';
import {
  generateReferenceId,
  normalizeInstagram,
  parseReferenceUrls,
} from '../utils/escape';

const MAX_PAYLOAD_BYTES = 32 * 1024;

export const submitEnquiry = onCall(
  {
    region: FUNCTIONS_REGION,
    enforceAppCheck: ENFORCE_APP_CHECK,
    consumeAppCheckToken: ENFORCE_APP_CHECK,
    maxInstances: 20,
    concurrency: 40,
    timeoutSeconds: 30,
    memory: '256MiB',
    secrets: [RATE_LIMIT_HMAC_SECRET],
  },
  async (request) => {
    const rawData = request.data;
    if (!rawData || typeof rawData !== 'object') {
      throw new HttpsError('invalid-argument', 'Invalid enquiry payload.');
    }

    const approxSize = Buffer.byteLength(JSON.stringify(rawData), 'utf8');
    if (approxSize > MAX_PAYLOAD_BYTES) {
      throw new HttpsError('invalid-argument', 'Submission payload is too large.');
    }

    const parsed = enquirySubmissionSchema.safeParse(rawData);
    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0];
      throw new HttpsError(
        'invalid-argument',
        firstIssue?.message || 'Please check the form fields and try again.'
      );
    }

    const input = parsed.data;

    // Honeypot check: silently reject automated bots without storing spam.
    if (input.websiteHoneypot && input.websiteHoneypot.trim().length > 0) {
      throw new HttpsError('invalid-argument', 'Unable to process this submission.');
    }

    // Privacy-preserving rate limit keyed from App Check token or request origin/app info
    // Never trust arbitrary client-supplied IP headers.
    const rawKeySource =
      request.app?.appId ||
      request.rawRequest?.ip ||
      input.email.toLowerCase() ||
      input.whatsapp ||
      input.phone ||
      input.instagram;

    const hmacSecret = RATE_LIMIT_HMAC_SECRET.value() || '';
    const hashedLimitKey = hashClientIdentifier(rawKeySource || 'anonymous', hmacSecret);
    await enforceRateLimit(hashedLimitKey);

    const referenceUrls = parseReferenceUrls(input.referenceUrlsRaw || '');
    const normalizedIg = normalizeInstagram(input.instagram || '');

    // Use transactional idempotency protection to prevent duplicate enquiries on retries.
    const idempotencyKey = input.idempotencyKey
      ? hashClientIdentifier(`idem:${input.idempotencyKey}`, hmacSecret)
      : '';

    const result = await db.runTransaction(async (tx) => {
      if (idempotencyKey) {
        const idemRef = db.collection('idempotencyKeys').doc(idempotencyKey);
        const idemSnap = await tx.get(idemRef);
        if (idemSnap.exists) {
          const existing = idemSnap.data();
          return {
            duplicate: true,
            enquiryId: String(existing?.enquiryId || ''),
            referenceId: String(existing?.referenceId || ''),
          };
        }
      }

      const enquiryRef = db.collection('enquiries').doc();
      const referenceId = generateReferenceId();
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
        budget: input.budget,
        currency: input.currency,
        deadline: input.deadline,
        referenceUrls,
        footageAvailability: input.footageAvailability,
        preferredContactMethod: input.preferredContactMethod,
        additionalInformation: input.additionalInformation,
        privacyAcknowledged: true,
        status: 'New',
        priority: 'Normal',
        assignedTo: '',
        source: 'website',
        searchTerms: [
          referenceId.toLowerCase(),
          input.fullName.toLowerCase(),
          input.email.toLowerCase(),
          input.companyName.toLowerCase(),
        ].filter(Boolean),
        createdAt: nowServer,
        updatedAt: nowServer,
        archivedAt: null,
      });

      // Queue admin notification entry atomically inside the same transaction.
      const adminQueueRef = db.collection('notificationQueue').doc();
      tx.set(adminQueueRef, {
        id: adminQueueRef.id,
        enquiryId: enquiryRef.id,
        referenceId,
        recipientType: 'admin',
        recipientEmail: '',
        status: 'pending',
        attempts: 0,
        lastError: '',
        nextAttemptAt: Timestamp.now(),
        createdAt: nowServer,
        updatedAt: nowServer,
      });

      // Queue client confirmation email when a valid client email is provided.
      if (input.email) {
        const clientQueueRef = db.collection('notificationQueue').doc();
        tx.set(clientQueueRef, {
          id: clientQueueRef.id,
          enquiryId: enquiryRef.id,
          referenceId,
          recipientType: 'client',
          recipientEmail: input.email.toLowerCase(),
          status: 'pending',
          attempts: 0,
          lastError: '',
          nextAttemptAt: Timestamp.now(),
          createdAt: nowServer,
          updatedAt: nowServer,
        });
      }

      if (idempotencyKey) {
        const idemRef = db.collection('idempotencyKeys').doc(idempotencyKey);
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

    // Log only non-sensitive metadata. Never log full enquiry payloads.
    console.info('Enquiry processed', {
      referenceId: result.referenceId,
      duplicate: result.duplicate,
    });

    return {
      success: true,
      referenceId: result.referenceId,
      duplicate: result.duplicate,
    };
  }
);
