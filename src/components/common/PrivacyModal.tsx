import { useEffect, useRef } from 'react';
import { X } from 'lucide-react';

interface PrivacyModalProps {
  open: boolean;
  onClose: () => void;
  contactEmail: string;
  retentionNotice: string;
}

export function PrivacyModal({
  open,
  onClose,
  contactEmail,
  retentionNotice,
}: PrivacyModalProps) {
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeRef.current?.focus();

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Privacy Policy"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-2xl max-h-[85vh] overflow-y-auto bg-[#FDF8F4] text-[#080808] border border-[#080808]/15 p-6 sm:p-8">
        <div className="flex items-start justify-between gap-4 border-b border-[#080808]/12 pb-4 mb-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[#FE2806]">
              Editoreall
            </p>
            <h2 className="mt-1 text-2xl font-medium tracking-[-0.03em]">Privacy Policy</h2>
          </div>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label="Close privacy policy"
            className="inline-flex h-9 w-9 items-center justify-center hover:bg-black/5 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-5 text-sm leading-relaxed text-[#454545]">
          <section>
            <h3 className="text-base font-semibold text-[#080808] mb-1.5">
              1. Information we collect
            </h3>
            <p>
              When you submit a project enquiry, we collect only the details you choose to provide:
              your name, at least one contact method (email, WhatsApp, phone, Instagram, or other),
              your project description, and any optional brief details or reference URLs. We do not
              require account creation or store submitted enquiries in browser localStorage.
            </p>
          </section>

          <section>
            <h3 className="text-base font-semibold text-[#080808] mb-1.5">
              2. How information is processed and stored
            </h3>
            <p>{retentionNotice}</p>
            <p className="mt-2">
              Submissions pass through Firebase App Check and validated Firebase Cloud Functions
              before being written to private, access-controlled Cloud Firestore collections. Public
              visitors cannot read or list enquiries.
            </p>
          </section>

          <section>
            <h3 className="text-base font-semibold text-[#080808] mb-1.5">
              3. Abuse prevention &amp; security
            </h3>
            <p>
              To protect against spam and automated abuse, we use privacy-preserving HMAC-hashed
              rate-limit counters, duplicate-submission idempotency keys, and Google reCAPTCHA
              Enterprise via Firebase App Check when enabled in production.
            </p>
          </section>

          <section>
            <h3 className="text-base font-semibold text-[#080808] mb-1.5">
              4. Third-party services
            </h3>
            <p>
              Email confirmations and administrator alerts (when configured) are delivered via
              Resend. Links to Instagram reels, YouTube, Google Drive, or other external sites open
              those services under their own privacy policies.
            </p>
          </section>

          <section>
            <h3 className="text-base font-semibold text-[#080808] mb-1.5">
              5. Deletion &amp; contact requests
            </h3>
            <p>
              You may request access, correction, or deletion of your enquiry at any time by
              emailing{' '}
              {contactEmail ? (
                <a
                  href={`mailto:${contactEmail}`}
                  className="text-[#080808] font-medium underline underline-offset-4 hover:text-[#FE2806]"
                >
                  {contactEmail}
                </a>
              ) : (
                'our studio directly via Instagram @editoreall'
              )}
              .
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
