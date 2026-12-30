import { describe, expect, it } from 'vitest';
import { enquirySubmissionSchema, reelItemInputSchema } from '@shared/schemas';
import { buildWhatsAppUrl, sanitizeCsvCell } from '@/utils/format';

describe('enquirySubmissionSchema', () => {
  it('accepts a valid minimal enquiry with WhatsApp contact only', () => {
    const parsed = enquirySubmissionSchema.safeParse({
      fullName: 'Aarav Mehta',
      whatsapp: '+91 98765 43210',
      projectDescription: 'Need a 30-second 3D music visualizer for an upcoming single.',
      privacyAcknowledged: true,
    });
    expect(parsed.success).toBe(true);
  });

  it('rejects enquiry with no contact method', () => {
    const parsed = enquirySubmissionSchema.safeParse({
      fullName: 'Aarav Mehta',
      projectDescription: 'Need a lyric video for my song release next month.',
      privacyAcknowledged: true,
    });
    expect(parsed.success).toBe(false);
  });

  it('rejects unsafe javascript: reference URLs', () => {
    const parsed = enquirySubmissionSchema.safeParse({
      fullName: 'Aarav Mehta',
      email: 'aarav@example.com',
      projectDescription: 'Need a papercraft portrait animation.',
      referenceUrlsRaw: 'javascript:alert(1)',
      privacyAcknowledged: true,
    });
    expect(parsed.success).toBe(false);
  });

  it('requires privacy acknowledgement', () => {
    const parsed = enquirySubmissionSchema.safeParse({
      fullName: 'Aarav Mehta',
      email: 'aarav@example.com',
      projectDescription: 'Need a commercial brand film edit.',
      privacyAcknowledged: false,
    });
    expect(parsed.success).toBe(false);
  });
});

describe('reelItemInputSchema', () => {
  it('accepts verified Instagram reel URLs', () => {
    const parsed = reelItemInputSchema.safeParse({
      title: 'Editoreall Reel',
      instagramUrl: 'https://www.instagram.com/reel/Dhfg1MhNEph/',
      published: true,
    });
    expect(parsed.success).toBe(true);
  });

  it('rejects non-Instagram URLs', () => {
    const parsed = reelItemInputSchema.safeParse({
      title: 'Bad link',
      instagramUrl: 'https://example.com/reel/123/',
    });
    expect(parsed.success).toBe(false);
  });
});

describe('format helpers', () => {
  it('neutralizes CSV spreadsheet formula injection', () => {
    expect(sanitizeCsvCell('=CMD("calc")')).toBe('"\'=CMD(""calc"")"');
    expect(sanitizeCsvCell('+1+2')).toBe('"\'+1+2"');
    expect(sanitizeCsvCell('@SUM(A1)')).toBe('"\'@SUM(A1)"');
    expect(sanitizeCsvCell('Normal text')).toBe('"Normal text"');
  });

  it('builds safe WhatsApp chat URLs', () => {
    expect(buildWhatsAppUrl('+91 98765 43210')).toBe('https://wa.me/919876543210');
    expect(buildWhatsAppUrl('123')).toBeNull();
  });
});
