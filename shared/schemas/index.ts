import { z } from 'zod';

export const ENQUIRY_STATUSES = [
  'New',
  'Reviewing',
  'Contacted',
  'Discussing',
  'Quoted',
  'Confirmed',
  'In Progress',
  'Completed',
  'Declined',
  'Spam',
  'Archived',
] as const;

export const ENQUIRY_PRIORITIES = ['Low', 'Normal', 'High', 'Urgent'] as const;

export const PREFERRED_CONTACT_METHODS = [
  'email',
  'whatsapp',
  'phone',
  'instagram',
  'other',
] as const;

export const CURRENCIES = ['INR', 'USD', 'EUR', 'GBP', 'AED', 'AUD', 'CAD', 'Other'] as const;

export function isSafeHttpUrl(raw: string): boolean {
  if (!raw.trim()) return true;
  try {
    const parsed = new URL(raw.trim());
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function isSafeHttpsUrl(raw: string): boolean {
  if (!raw.trim()) return true;
  try {
    const parsed = new URL(raw.trim());
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

const optionalTrimmed = (max: number) =>
  z.string().trim().max(max).optional().default('');

const optionalPhone = z
  .string()
  .trim()
  .max(32, 'Phone number is too long')
  .refine(
    (val) => val === '' || /^[+\d][\d\s\-().]{5,28}$/.test(val),
    'Enter a valid phone or WhatsApp number (include country code if international)'
  )
  .optional()
  .default('');

const optionalInstagram = z
  .string()
  .trim()
  .max(120)
  .refine(
    (val) =>
      val === '' ||
      /^@?[a-zA-Z0-9._]{1,30}$/.test(val) ||
      /^https:\/\/(www\.)?instagram\.com\/[a-zA-Z0-9._/?=&-]+$/.test(val),
    'Enter an Instagram handle (e.g. @editoreall) or Instagram profile URL'
  )
  .optional()
  .default('');

export const enquirySubmissionSchema = z
  .object({
    fullName: z
      .string()
      .trim()
      .min(2, 'Please enter your full name')
      .max(120, 'Name must be 120 characters or fewer'),
    email: z
      .string()
      .trim()
      .max(180)
      .refine(
        (val) => val === '' || z.string().email().safeParse(val).success,
        'Enter a valid email address'
      )
      .optional()
      .default(''),
    whatsapp: optionalPhone,
    phone: optionalPhone,
    instagram: optionalInstagram,
    otherContact: optionalTrimmed(180),
    companyName: optionalTrimmed(120),
    projectTitle: optionalTrimmed(160),
    projectTypes: z.array(z.string().trim().max(80)).max(15).optional().default([]),
    customProjectType: optionalTrimmed(160),
    projectDescription: z
      .string()
      .trim()
      .min(10, 'Please share a brief description of your project (at least 10 characters)')
      .max(5000, 'Description must be 5,000 characters or fewer'),
    preferredStyle: optionalTrimmed(300),
    deliverables: optionalTrimmed(300),
    videoDuration: optionalTrimmed(160),
    budget: optionalTrimmed(120),
    freeBudget: z.boolean().optional().default(false),
    currency: z.enum(CURRENCIES).optional().default('INR'),
    deadline: optionalTrimmed(120),
    referenceUrlsRaw: optionalTrimmed(2000),
    footageAvailability: optionalTrimmed(200),
    preferredContactMethod: z
      .union([z.enum(PREFERRED_CONTACT_METHODS), z.literal('')])
      .optional()
      .default(''),
    additionalInformation: optionalTrimmed(2000),
    privacyAcknowledged: z
      .boolean()
      .refine((v) => v === true, 'Please acknowledge how we use your contact details to respond'),
    // Hidden honeypot field (must stay empty)
    websiteHoneypot: z.string().max(200).optional().default(''),
    // Client-generated idempotency key to prevent duplicate enquiries on retries
    idempotencyKey: z.string().trim().min(12).max(120).optional(),
  })
  .superRefine((data, ctx) => {
    const hasContact = Boolean(
      data.email || data.whatsapp || data.phone || data.instagram || data.otherContact
    );
    if (!hasContact) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['email'],
        message: 'Provide at least one contact method (email, WhatsApp, phone, Instagram, or other)',
      });
    }

    if (data.referenceUrlsRaw) {
      const urls = data.referenceUrlsRaw
        .split(/[\n,]+/)
        .map((s) => s.trim())
        .filter(Boolean);
      if (urls.length > 10) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['referenceUrlsRaw'],
          message: 'Please provide up to 10 reference URLs',
        });
      }
      for (const u of urls) {
        if (!isSafeHttpsUrl(u)) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ['referenceUrlsRaw'],
            message: `Reference URL must start with https:// (${u.slice(0, 60)})`,
          });
          break;
        }
      }
    }
  });

export type EnquirySubmissionInput = z.input<typeof enquirySubmissionSchema>;
export type EnquirySubmissionParsed = z.output<typeof enquirySubmissionSchema>;

export const updateEnquiryStatusSchema = z.object({
  enquiryId: z.string().trim().min(1).max(120),
  status: z.enum(ENQUIRY_STATUSES).optional(),
  priority: z.enum(ENQUIRY_PRIORITIES).optional(),
  assignedTo: z.string().trim().max(120).optional(),
  expectedUpdatedAt: z.string().trim().max(60).optional(),
});

export const updateEnquiryNoteSchema = z.object({
  enquiryId: z.string().trim().min(1).max(120),
  body: z.string().trim().min(1, 'Note cannot be empty').max(3000),
});

export const enquiryTaskSchema = z.object({
  id: z.string().trim().min(1).max(80),
  title: z.string().trim().min(1).max(200),
  done: z.boolean(),
  createdAt: z.string().trim().max(60),
});

export const updateEnquiryTasksSchema = z.object({
  enquiryId: z.string().trim().min(1).max(120),
  tasks: z.array(enquiryTaskSchema).max(50),
});

export const archiveEnquirySchema = z.object({
  enquiryId: z.string().trim().min(1).max(120),
  archived: z.boolean(),
});

export const portfolioItemInputSchema = z.object({
  id: z.string().trim().max(120).optional(),
  title: z.string().trim().min(1).max(120),
  slug: z.string().trim().min(1).max(120).regex(/^[a-z0-9-]+$/),
  description: optionalTrimmed(1200),
  category: z.string().trim().min(1).max(80),
  thumbnailUrl: z.string().trim().min(1).max(1000).refine(isSafeHttpUrl, 'Invalid URL'),
  previewVideoUrl: z.string().trim().max(1000).refine(isSafeHttpUrl, 'Invalid URL').optional().default(''),
  fullVideoUrl: z.string().trim().max(1000).refine(isSafeHttpUrl, 'Invalid URL').optional().default(''),
  externalUrl: z.string().trim().max(1000).refine(isSafeHttpUrl, 'Invalid URL').optional().default(''),
  mediaType: z.enum(['video', 'external', 'image']).default('video'),
  featured: z.boolean().default(true),
  published: z.boolean().default(false),
  displayOrder: z.number().int().min(0).max(9999).default(0),
});

export const reelItemInputSchema = z.object({
  id: z.string().trim().max(120).optional(),
  title: z.string().trim().min(1).max(140),
  instagramUrl: z
    .string()
    .trim()
    .url()
    .refine(
      (u) => /^https:\/\/(www\.)?instagram\.com\/(reel|p)\/[a-zA-Z0-9_-]+\/?/.test(u),
      'Must be a valid Instagram reel or post URL'
    ),
  thumbnailUrl: z.string().trim().max(1000).refine(isSafeHttpUrl, 'Invalid URL').optional().default(''),
  caption: optionalTrimmed(600),
  verifiedViews: z.number().int().min(0).max(1_000_000_000).nullable().optional().default(null),
  verifiedLikes: z.number().int().min(0).max(1_000_000_000).nullable().optional().default(null),
  popular: z.boolean().default(true),
  published: z.boolean().default(true),
  displayOrder: z.number().int().min(0).max(9999).default(0),
});

export const serviceItemInputSchema = z.object({
  id: z.string().trim().max(120).optional(),
  title: z.string().trim().min(1).max(120),
  description: z.string().trim().min(1).max(1200),
  mediaUrl: z.string().trim().max(1000).refine(isSafeHttpUrl, 'Invalid URL').optional().default(''),
  published: z.boolean().default(true),
  displayOrder: z.number().int().min(0).max(9999).default(0),
});

export const publicSettingsInputSchema = z.object({
  brandName: z.string().trim().min(1).max(60),
  heroLine1: z.string().trim().min(1).max(140),
  heroLine2: z.string().trim().min(1).max(140),
  heroDescription: z.string().trim().min(1).max(320),
  showreelUrl: z.string().trim().max(1000).refine(isSafeHttpUrl, 'Invalid URL').optional().default(''),
  showreelPosterUrl: z.string().trim().max(1000).refine(isSafeHttpUrl, 'Invalid URL').optional().default(''),
  showreelLabel: z.string().trim().min(1).max(40).default('Studio reel'),
  aboutHeading: z.string().trim().min(1).max(120),
  aboutBody: z.string().trim().min(1).max(4000),
  aboutImageUrl: z.string().trim().max(1000).refine(isSafeHttpUrl, 'Invalid URL').optional().default(''),
  aboutImageAlt: optionalTrimmed(180),
  instagramHandle: z.string().trim().min(1).max(60),
  instagramUrl: z.string().trim().url().refine(isSafeHttpsUrl, 'Must use https://'),
  publicEmail: z
    .string()
    .trim()
    .max(180)
    .refine((v) => v === '' || z.string().email().safeParse(v).success, 'Invalid email')
    .optional()
    .default(''),
  footerTagline: optionalTrimmed(240),
  seoTitle: z.string().trim().min(1).max(160),
  seoDescription: z.string().trim().min(1).max(320),
  canonicalUrl: z.string().trim().url().refine(isSafeHttpsUrl, 'Must use https://'),
  privacyRetentionNotice: optionalTrimmed(600),
});
