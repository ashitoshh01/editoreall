import { useEffect, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  ArrowUpRight,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Loader2,
  X,
} from 'lucide-react';
import {
  CURRENCIES,
  enquirySubmissionSchema,
  type EnquirySubmissionInput,
} from '@shared/schemas';
import { PROJECT_TYPE_SUGGESTIONS } from '@/config/defaults';
import {
  generateIdempotencyKey,
  submitEnquiryRequest,
} from '@/services/enquiries';

interface EnquiryDrawerProps {
  open: boolean;
  onClose: () => void;
  initialProjectType?: string;
  onOpenPrivacy: () => void;
}

export function EnquiryDrawer({
  open,
  onClose,
  initialProjectType = '',
  onOpenPrivacy,
}: EnquiryDrawerProps) {
  const [showMore, setShowMore] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [submittedRef, setSubmittedRef] = useState('');
  const [copied, setCopied] = useState(false);
  const idempotencyKeyRef = useRef<string>(generateIdempotencyKey());
  const closeBtnRef = useRef<HTMLButtonElement>(null);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<EnquirySubmissionInput>({
    resolver: zodResolver(enquirySubmissionSchema),
    defaultValues: {
      fullName: '',
      email: '',
      whatsapp: '',
      phone: '',
      instagram: '',
      otherContact: '',
      companyName: '',
      projectTitle: '',
      projectTypes: initialProjectType ? [initialProjectType] : [],
      customProjectType: '',
      projectDescription: '',
      preferredStyle: '',
      deliverables: '',
      videoDuration: '',
      budget: '',
      freeBudget: false,
      currency: 'INR',
      deadline: '',
      referenceUrlsRaw: '',
      footageAvailability: '',
      preferredContactMethod: '',
      additionalInformation: '',
      privacyAcknowledged: false,
      websiteHoneypot: '',
    },
  });

  const selectedTypes = watch('projectTypes') ?? [];
  const whatsappValue = watch('whatsapp') ?? '';
  const phoneValue = watch('phone') ?? '';
  const freeBudget = watch('freeBudget') ?? false;
  const budgetValue = watch('budget') ?? '';
  const currencyValue = watch('currency') ?? 'INR';
  const phoneMatchesWhatsapp =
    Boolean(whatsappValue.trim()) && phoneValue.trim() === whatsappValue.trim();

  const numericSliderValue = (() => {
    const num = Number(budgetValue.replace(/[^0-9.]/g, ''));
    if (!Number.isFinite(num) || num <= 0) return 5000;
    return Math.min(25000, Math.max(500, num));
  })();

  useEffect(() => {
    if (!open) return;
    if (initialProjectType) {
      setValue('projectTypes', [initialProjectType]);
    }
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const t = window.setTimeout(() => closeBtnRef.current?.focus(), 20);

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);

    return () => {
      window.clearTimeout(t);
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [open, initialProjectType, setValue, onClose]);

  if (!open) return null;

  const toggleProjectType = (type: string) => {
    const current = selectedTypes;
    if (current.includes(type)) {
      setValue(
        'projectTypes',
        current.filter((t) => t !== type)
      );
    } else {
      setValue('projectTypes', [...current, type]);
    }
  };

  const onSubmit = async (values: EnquirySubmissionInput) => {
    setSubmitError('');
    try {
      const result = await submitEnquiryRequest({
        ...values,
        idempotencyKey: idempotencyKeyRef.current,
      });
      setSubmittedRef(result.referenceId);
      // Clear form only after confirmed backend success.
      reset();
      setShowMore(false);
      idempotencyKeyRef.current = generateIdempotencyKey();
    } catch (err) {
      const msg =
        err instanceof Error && err.message
          ? err.message
          : 'Unable to submit your enquiry right now. Your details are preserved — please try again.';
      setSubmitError(msg);
    }
  };

  const handleCopyRef = async () => {
    if (!submittedRef) return;
    try {
      await navigator.clipboard.writeText(submittedRef);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleClose = () => {
    setSubmitError('');
    setSubmittedRef('');
    setCopied(false);
    onClose();
  };

  const inputClass =
    'w-full bg-white border border-[#080808]/20 focus:border-[#080808] focus:outline-none px-3.5 py-2.5 text-[0.95rem] text-[#080808] placeholder:text-[#6E6A66] rounded-none transition-colors';
  const labelClass = 'block text-xs font-semibold uppercase tracking-[0.06em] text-[#080808] mb-1.5';

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/55"
      role="dialog"
      aria-modal="true"
      aria-label="Start a project enquiry"
      onClick={(e) => {
        if (e.target === e.currentTarget) handleClose();
      }}
    >
      <div className="relative flex h-full w-full md:max-w-[660px] flex-col bg-[#FDF8F4] text-[#080808] border-l border-[#080808]/15 overflow-hidden">
        {/* Sticky drawer header */}
        <div className="flex items-start justify-between gap-4 border-b border-[#080808]/12 px-5 sm:px-8 py-5 shrink-0 bg-[#FDF8F4]">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[#FE2806]">
              Editoreall Enquiry
            </p>
            <h2 className="mt-1 text-2xl sm:text-3xl font-medium tracking-[-0.03em] leading-tight">
              Let&apos;s create something.
            </h2>
          </div>
          <button
            ref={closeBtnRef}
            type="button"
            onClick={handleClose}
            aria-label="Close enquiry drawer"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center hover:bg-black/5 cursor-pointer bg-transparent border-0"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Scrollable body */}
        <div className="flex-1 overflow-y-auto px-5 sm:px-8 py-6">
          {submittedRef ? (
            <div className="py-10">
              <div className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-[#FE2806] text-white mb-6">
                <Check className="h-6 w-6" />
              </div>
              <h3 className="text-2xl sm:text-3xl font-medium tracking-[-0.03em]">
                Your enquiry has been received.
              </h3>
              <p className="mt-3 text-base text-[#454545] leading-relaxed max-w-md">
                We&apos;ll review your project and get back to you soon. Save your reference ID
                below for any follow-up.
              </p>

              <div className="mt-6 flex flex-wrap items-center gap-3 border border-[#080808]/15 bg-white p-4">
                <div>
                  <span className="block text-[11px] font-semibold uppercase tracking-[0.08em] text-[#6E6A66]">
                    Reference ID
                  </span>
                  <span className="font-mono text-lg font-semibold text-[#080808]">
                    {submittedRef}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleCopyRef}
                  className="ml-auto inline-flex items-center gap-1.5 border border-[#080808] px-3.5 py-2 text-xs font-semibold hover:bg-[#080808] hover:text-white transition-colors cursor-pointer bg-transparent"
                >
                  {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                  <span>{copied ? 'Copied' : 'Copy ID'}</span>
                </button>
              </div>

              <div className="mt-8 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={handleClose}
                  className="bg-[#080808] hover:bg-[#FE2806] text-white px-6 py-3 text-sm font-medium transition-colors cursor-pointer"
                >
                  Back to Editoreall
                </button>
                <button
                  type="button"
                  onClick={() => setSubmittedRef('')}
                  className="border border-[#080808]/25 hover:border-[#080808] px-6 py-3 text-sm font-medium cursor-pointer bg-transparent"
                >
                  Submit another enquiry
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-6 pb-8">
              <p className="text-sm sm:text-base text-[#454545] leading-relaxed">
                Tell us what you have in mind. Whether it&apos;s a complete concept or just a
                starting point, we&apos;d love to hear about it.
              </p>

              {submitError && (
                <div
                  role="alert"
                  className="border-l-2 border-[#FE2806] bg-[#FE2806]/8 px-4 py-3 text-sm text-[#080808]"
                >
                  {submitError}
                </div>
              )}

              {/* Hidden honeypot field */}
              <div className="hidden" aria-hidden="true">
                <label htmlFor="websiteHoneypot">Website</label>
                <input
                  id="websiteHoneypot"
                  type="text"
                  tabIndex={-1}
                  autoComplete="off"
                  {...register('websiteHoneypot')}
                />
              </div>

              {/* 1. Full name (required) */}
              <div>
                <label htmlFor="enq-fullName" className={labelClass}>
                  Full name <span className="text-[#FE2806]">*</span>
                </label>
                <input
                  id="enq-fullName"
                  type="text"
                  autoComplete="name"
                  placeholder="Your name"
                  className={inputClass}
                  {...register('fullName')}
                />
                {errors.fullName && (
                  <p role="alert" className="mt-1 text-xs font-medium text-[#FE2806]">
                    {errors.fullName.message}
                  </p>
                )}
              </div>

              {/* 2. Contact methods (at least one required) */}
              <fieldset className="space-y-3 border border-[#080808]/12 p-4 bg-[#FAF4EE]">
                <legend className="px-1.5 text-xs font-semibold uppercase tracking-[0.06em] text-[#080808]">
                  Contact method <span className="text-[#FE2806]">*</span> (provide at least one)
                </legend>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="enq-email" className="block text-xs font-medium text-[#454545] mb-1">
                      Email address
                    </label>
                    <input
                      id="enq-email"
                      type="email"
                      autoComplete="email"
                      placeholder="you@example.com"
                      className={inputClass}
                      {...register('email')}
                    />
                  </div>
                  <div>
                    <label htmlFor="enq-whatsapp" className="block text-xs font-medium text-[#454545] mb-1">
                      WhatsApp (with country code)
                    </label>
                    <input
                      id="enq-whatsapp"
                      type="tel"
                      placeholder="+91 98765 43210"
                      className={inputClass}
                      {...register('whatsapp')}
                    />
                  </div>
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <label htmlFor="enq-phone" className="block text-xs font-medium text-[#454545]">
                        Phone number
                      </label>
                      <button
                        type="button"
                        disabled={!whatsappValue.trim()}
                        onClick={() =>
                          setValue('phone', whatsappValue.trim(), {
                            shouldValidate: true,
                            shouldDirty: true,
                          })
                        }
                        title={
                          whatsappValue.trim()
                            ? 'Copy WhatsApp number to phone number'
                            : 'Enter a WhatsApp number first'
                        }
                        className="inline-flex items-center gap-0.5 text-[10px] font-medium leading-none px-1.5 py-0.5 border border-[#080808]/20 text-[#080808] hover:border-[#FE2806] hover:text-[#FE2806] disabled:opacity-40 disabled:hover:border-[#080808]/20 disabled:hover:text-[#080808] disabled:cursor-not-allowed bg-white rounded-none transition-colors cursor-pointer whitespace-nowrap"
                      >
                        {phoneMatchesWhatsapp ? (
                          <>
                            <Check className="h-2.5 w-2.5 text-[#FE2806]" />
                            <span>Same</span>
                          </>
                        ) : (
                          <span>Same as WhatsApp</span>
                        )}
                      </button>
                    </div>
                    <input
                      id="enq-phone"
                      type="tel"
                      autoComplete="tel"
                      placeholder="+91 ..."
                      className={inputClass}
                      {...register('phone')}
                    />
                  </div>
                  <div>
                    <label htmlFor="enq-instagram" className="block text-xs font-medium text-[#454545] mb-1">
                      Instagram username
                    </label>
                    <input
                      id="enq-instagram"
                      type="text"
                      placeholder="@username"
                      className={inputClass}
                      {...register('instagram')}
                    />
                  </div>
                </div>
                <div>
                  <label htmlFor="enq-otherContact" className="block text-xs font-medium text-[#454545] mb-1">
                    Other contact method
                  </label>
                  <input
                    id="enq-otherContact"
                    type="text"
                    placeholder="Discord, Telegram, LinkedIn, etc."
                    className={inputClass}
                    {...register('otherContact')}
                  />
                </div>
                {(errors.email || errors.whatsapp || errors.phone || errors.instagram) && (
                  <p role="alert" className="text-xs font-medium text-[#FE2806]">
                    {errors.email?.message ||
                      errors.whatsapp?.message ||
                      errors.phone?.message ||
                      errors.instagram?.message}
                  </p>
                )}
              </fieldset>

              {/* 3. Project description (required) */}
              <div>
                <label htmlFor="enq-description" className={labelClass}>
                  Project description <span className="text-[#FE2806]">*</span>
                </label>
                <textarea
                  id="enq-description"
                  rows={4}
                  placeholder="Share your idea, song, photo, visual goals, or any starting point..."
                  className={inputClass}
                  {...register('projectDescription')}
                />
                {errors.projectDescription && (
                  <p role="alert" className="mt-1 text-xs font-medium text-[#FE2806]">
                    {errors.projectDescription.message}
                  </p>
                )}
              </div>

              {/* 4. Project budget with range slider & Free budget toggle */}
              <fieldset className="space-y-3 border border-[#080808]/12 p-4 bg-[#FAF4EE]">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <legend className="text-xs font-semibold uppercase tracking-[0.06em] text-[#080808]">
                    Estimated budget
                  </legend>
                  <button
                    type="button"
                    aria-pressed={freeBudget}
                    onClick={() => {
                      const next = !freeBudget;
                      setValue('freeBudget', next, { shouldDirty: true });
                      if (next) {
                        setValue('budget', 'Free budget (no limit)', { shouldDirty: true });
                      } else {
                        setValue('budget', '', { shouldDirty: true });
                      }
                    }}
                    className={`inline-flex items-center gap-1.5 px-3 py-1 text-xs font-semibold border transition-colors cursor-pointer rounded-none ${
                      freeBudget
                        ? 'bg-[#FE2806] text-white border-[#FE2806]'
                        : 'bg-white text-[#080808] border-[#080808]/25 hover:border-[#FE2806] hover:text-[#FE2806]'
                    }`}
                  >
                    {freeBudget && <Check className="h-3 w-3" />}
                    <span>Free budget</span>
                  </button>
                </div>

                {/* Range slider (disabled when Free budget is active) */}
                <div className={freeBudget ? 'opacity-45 pointer-events-none select-none' : ''}>
                  <div className="flex items-center justify-between text-[11px] font-medium text-[#454545] mb-1">
                    <span>Budget range</span>
                    <span className="font-mono font-semibold text-[#080808]">
                      {freeBudget
                        ? 'Disabled (Free budget)'
                        : budgetValue.trim()
                          ? `${budgetValue} ${currencyValue}`
                          : 'Slide or type amount'}
                    </span>
                  </div>
                  <input
                    id="enq-budget-range"
                    type="range"
                    aria-label="Budget range slider"
                    min={500}
                    max={25000}
                    step={500}
                    disabled={freeBudget}
                    value={numericSliderValue}
                    onChange={(e) =>
                      setValue('budget', e.target.value, { shouldDirty: true, shouldValidate: true })
                    }
                    className="w-full accent-[#FE2806] cursor-pointer disabled:cursor-not-allowed"
                  />
                  <div className="flex justify-between text-[10px] text-[#6E6A66] mt-0.5 tabular-nums">
                    <span>500</span>
                    <span>2,000</span>
                    <span>5,000</span>
                    <span>15,000</span>
                    <span>25,000+</span>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="sm:col-span-2">
                    <label htmlFor="enq-budget" className="block text-[11px] font-medium text-[#454545] mb-1">
                      Amount or custom note
                    </label>
                    <input
                      id="enq-budget"
                      type="text"
                      disabled={freeBudget}
                      placeholder={
                        freeBudget
                          ? 'Free budget selected — no cap'
                          : 'e.g. 5000, 10000+, or Custom / Flexible'
                      }
                      className={`${inputClass} disabled:bg-black/5 disabled:text-[#6E6A66] disabled:cursor-not-allowed`}
                      {...register('budget')}
                    />
                  </div>
                  <div>
                    <label htmlFor="enq-currency" className="block text-[11px] font-medium text-[#454545] mb-1">
                      Currency
                    </label>
                    <select
                      id="enq-currency"
                      disabled={freeBudget}
                      className={`${inputClass} disabled:bg-black/5 disabled:text-[#6E6A66] disabled:cursor-not-allowed`}
                      {...register('currency')}
                    >
                      {CURRENCIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {!freeBudget && (
                  <div className="flex flex-wrap gap-1.5 pt-0.5">
                    {[
                      { label: '≤ 2,000', value: '2000' },
                      { label: '3,500', value: '3500' },
                      { label: '5,000+', value: '5000' },
                      { label: '10,000+', value: '10000' },
                      { label: 'Custom / Discuss', value: 'Custom / Discuss later' },
                    ].map((preset) => (
                      <button
                        key={preset.label}
                        type="button"
                        onClick={() =>
                          setValue('budget', preset.value, { shouldDirty: true, shouldValidate: true })
                        }
                        className={`text-[11px] font-medium border px-2 py-0.5 transition-colors cursor-pointer rounded-none ${
                          budgetValue === preset.value
                            ? 'bg-[#080808] text-white border-[#080808]'
                            : 'bg-white text-[#454545] border-[#080808]/20 hover:border-[#080808]'
                        }`}
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>
                )}

                {freeBudget && (
                  <p className="text-[11px] font-medium text-[#FE2806]">
                    Free budget selected — range disabled. Your enquiry will receive highest priority.
                  </p>
                )}
              </fieldset>

              {/* Expandable optional details */}
              <div className="border-t border-[#080808]/12 pt-4">
                <button
                  type="button"
                  onClick={() => setShowMore((v) => !v)}
                  aria-expanded={showMore}
                  className="flex w-full items-center justify-between text-sm font-semibold text-[#080808] hover:text-[#FE2806] transition-colors cursor-pointer bg-transparent border-0 p-0"
                >
                  <span>More project details (optional)</span>
                  {showMore ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                </button>

                {showMore && (
                  <div className="mt-5 space-y-5">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label htmlFor="enq-company" className={labelClass}>
                          Company / brand / artist name
                        </label>
                        <input
                          id="enq-company"
                          type="text"
                          className={inputClass}
                          {...register('companyName')}
                        />
                      </div>
                      <div>
                        <label htmlFor="enq-title" className={labelClass}>
                          Project title
                        </label>
                        <input
                          id="enq-title"
                          type="text"
                          className={inputClass}
                          {...register('projectTitle')}
                        />
                      </div>
                    </div>

                    <div>
                      <span className={labelClass}>Type of project (select any or write your own)</span>
                      <div className="flex flex-wrap gap-2 mt-2">
                        {PROJECT_TYPE_SUGGESTIONS.map((type) => {
                          const active = selectedTypes.includes(type);
                          return (
                            <button
                              key={type}
                              type="button"
                              onClick={() => toggleProjectType(type)}
                              className={`px-3 py-1.5 text-xs font-medium border transition-colors cursor-pointer rounded-none ${
                                active
                                  ? 'bg-[#080808] text-white border-[#080808]'
                                  : 'bg-white text-[#080808] border-[#080808]/20 hover:border-[#080808]'
                              }`}
                            >
                              {type}
                            </button>
                          );
                        })}
                      </div>
                      <input
                        type="text"
                        placeholder="Custom project type (optional)"
                        className={`${inputClass} mt-2.5`}
                        {...register('customProjectType')}
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label htmlFor="enq-duration" className={labelClass}>
                          Expected duration
                        </label>
                        <input
                          id="enq-duration"
                          type="text"
                          placeholder="e.g. 30s, 3–5 min, multiple reels"
                          className={inputClass}
                          {...register('videoDuration')}
                        />
                      </div>
                      <div>
                        <label htmlFor="enq-deliverables" className={labelClass}>
                          Deliverables
                        </label>
                        <input
                          id="enq-deliverables"
                          type="text"
                          placeholder="e.g. 16:9 master + 2 vertical cuts"
                          className={inputClass}
                          {...register('deliverables')}
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label htmlFor="enq-deadline" className={labelClass}>
                          Expected deadline
                        </label>
                        <input
                          id="enq-deadline"
                          type="text"
                          placeholder="e.g. End of month / flexible"
                          className={inputClass}
                          {...register('deadline')}
                        />
                      </div>
                      <div>
                        <label htmlFor="enq-preferredContact" className={labelClass}>
                          Preferred contact method
                        </label>
                        <select
                          id="enq-preferredContact"
                          className={inputClass}
                          {...register('preferredContactMethod')}
                        >
                          <option value="">No preference</option>
                          <option value="email">Email</option>
                          <option value="whatsapp">WhatsApp</option>
                          <option value="phone">Phone</option>
                          <option value="instagram">Instagram</option>
                          <option value="other">Other</option>
                        </select>
                      </div>
                    </div>

                    <div>
                      <label htmlFor="enq-style" className={labelClass}>
                        Preferred style / mood
                      </label>
                      <input
                        id="enq-style"
                        type="text"
                        placeholder="Describe any vibe, pacing, or visual direction"
                        className={inputClass}
                        {...register('preferredStyle')}
                      />
                    </div>

                    <div>
                      <label htmlFor="enq-refs" className={labelClass}>
                        Reference URLs (one per line, https:// only)
                      </label>
                      <textarea
                        id="enq-refs"
                        rows={2}
                        placeholder="Instagram, YouTube, Google Drive, Dropbox, Pinterest, Behance..."
                        className={inputClass}
                        {...register('referenceUrlsRaw')}
                      />
                      {errors.referenceUrlsRaw && (
                        <p role="alert" className="mt-1 text-xs font-medium text-[#FE2806]">
                          {errors.referenceUrlsRaw.message}
                        </p>
                      )}
                    </div>

                    <div>
                      <label htmlFor="enq-footage" className={labelClass}>
                        Existing footage / assets availability
                      </label>
                      <input
                        id="enq-footage"
                        type="text"
                        placeholder="e.g. Have audio & photos ready, need full 3D creation"
                        className={inputClass}
                        {...register('footageAvailability')}
                      />
                    </div>

                    <div>
                      <label htmlFor="enq-additional" className={labelClass}>
                        Additional information
                      </label>
                      <textarea
                        id="enq-additional"
                        rows={2}
                        className={inputClass}
                        {...register('additionalInformation')}
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Privacy acknowledgement */}
              <div className="pt-2">
                <label className="flex items-start gap-2.5 text-xs leading-relaxed text-[#454545] cursor-pointer">
                  <input
                    type="checkbox"
                    className="mt-0.5 h-4 w-4 accent-[#FE2806] shrink-0"
                    {...register('privacyAcknowledged')}
                  />
                  <span>
                    I acknowledge that Editoreall will use my contact details to review and respond
                    to this enquiry in accordance with the{' '}
                    <button
                      type="button"
                      onClick={onOpenPrivacy}
                      className="text-[#080808] font-medium underline underline-offset-2 hover:text-[#FE2806] cursor-pointer bg-transparent border-0 p-0"
                    >
                      Privacy Policy
                    </button>
                    .
                  </span>
                </label>
                {errors.privacyAcknowledged && (
                  <p role="alert" className="mt-1 text-xs font-medium text-[#FE2806]">
                    {errors.privacyAcknowledged.message}
                  </p>
                )}
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="group flex w-full items-center justify-center gap-2 bg-[#FE2806] hover:bg-[#E02204] disabled:opacity-60 text-white py-3.5 px-6 text-base font-medium rounded-none transition-colors cursor-pointer"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Sending enquiry...</span>
                  </>
                ) : (
                  <>
                    <span>Send enquiry</span>
                    <ArrowUpRight className="h-5 w-5 arrow-ne" />
                  </>
                )}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
