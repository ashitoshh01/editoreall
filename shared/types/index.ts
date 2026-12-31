export type EnquiryStatus =
  | 'New'
  | 'Reviewing'
  | 'Contacted'
  | 'Discussing'
  | 'Quoted'
  | 'Confirmed'
  | 'In Progress'
  | 'Completed'
  | 'Declined'
  | 'Spam'
  | 'Archived';

export type EnquiryPriority = 'Low' | 'Normal' | 'High' | 'Urgent';

export type PreferredContactMethod =
  | 'email'
  | 'whatsapp'
  | 'phone'
  | 'instagram'
  | 'other';

export interface EnquiryNote {
  id: string;
  body: string;
  authorUid: string;
  authorEmail: string;
  createdAt: string;
}

export interface EnquiryTask {
  id: string;
  title: string;
  done: boolean;
  createdAt: string;
}

export interface EnquiryRecord {
  id: string;
  referenceId: string;
  fullName: string;
  email: string;
  phone: string;
  whatsapp: string;
  instagram: string;
  otherContact: string;
  companyName: string;
  projectTitle: string;
  projectTypes: string[];
  customProjectType: string;
  projectDescription: string;
  preferredStyle: string;
  deliverables: string;
  videoDuration: string;
  budget: string;
  currency: string;
  freeBudget?: boolean;
  budgetTier?: 'free' | 'good' | 'standard' | 'low';
  budgetTierLabel?: string;
  deadline: string;
  referenceUrls: string[];
  footageAvailability: string;
  preferredContactMethod: PreferredContactMethod | '';
  additionalInformation: string;
  privacyAcknowledged: boolean;
  status: EnquiryStatus;
  priority: EnquiryPriority;
  assignedTo: string;
  tasks: EnquiryTask[];
  notesCount?: number;
  lastNotePreview?: string;
  source: string;
  createdAt: string;
  updatedAt: string;
  completedAt: string | null;
  archivedAt: string | null;
}

export interface PortfolioItem {
  id: string;
  title: string;
  slug: string;
  description: string;
  category: string;
  thumbnailUrl: string;
  previewVideoUrl: string;
  fullVideoUrl: string;
  externalUrl: string;
  mediaType: 'video' | 'external' | 'image';
  featured: boolean;
  published: boolean;
  displayOrder: number;
  isPreviewAsset?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ReelItem {
  id: string;
  title: string;
  instagramUrl: string;
  thumbnailUrl: string;
  caption: string;
  verifiedViews: number | null;
  verifiedLikes: number | null;
  popular: boolean;
  published: boolean;
  displayOrder: number;
  createdAt: string;
  updatedAt: string;
}

export interface ServiceItem {
  id: string;
  title: string;
  description: string;
  mediaUrl: string;
  published: boolean;
  displayOrder: number;
}

export interface PublicWebsiteSettings {
  brandName: string;
  heroLine1: string;
  heroLine2: string;
  heroDescription: string;
  showreelUrl: string;
  showreelPosterUrl: string;
  showreelLabel: string;
  aboutHeading: string;
  aboutBody: string;
  aboutImageUrl: string;
  aboutImageAlt: string;
  instagramHandle: string;
  instagramUrl: string;
  publicEmail: string;
  footerTagline: string;
  seoTitle: string;
  seoDescription: string;
  canonicalUrl: string;
  privacyRetentionNotice: string;
  updatedAt: string;
}

export interface NotificationQueueEntry {
  id: string;
  enquiryId: string;
  referenceId: string;
  recipientType: 'admin' | 'client';
  recipientEmail: string;
  status: 'pending' | 'sent' | 'failed' | 'unconfigured' | 'skipped-low-budget';
  attempts: number;
  lastError: string;
  createdAt: string;
  updatedAt: string;
}
