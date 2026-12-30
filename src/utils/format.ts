import type { Timestamp } from 'firebase/firestore';

export function timestampToIso(value: unknown): string {
  if (!value) return '';
  if (typeof value === 'string') return value;
  if (typeof value === 'object' && value !== null && 'toDate' in value) {
    const fn = (value as Timestamp).toDate;
    if (typeof fn === 'function') {
      return fn.call(value).toISOString();
    }
  }
  return '';
}

export function formatShortDate(iso: string): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(d);
}

/**
 * Protects CSV cell values against spreadsheet formula injection
 * (=, +, -, @, tab, carriage return).
 */
export function sanitizeCsvCell(value: unknown): string {
  const str = String(value ?? '');
  const trimmed = str.replace(/\r?\n/g, ' ');
  const neutralized = /^[=+\-@\t\r]/.test(trimmed) ? `'${trimmed}` : trimmed;
  return `"${neutralized.replace(/"/g, '""')}"`;
}

export function buildWhatsAppUrl(rawPhone: string): string | null {
  const digits = rawPhone.replace(/[^\d]/g, '');
  if (digits.length < 7 || digits.length > 15) return null;
  return `https://wa.me/${digits}`;
}

export function buildInstagramUrl(rawIg: string): string | null {
  const trimmed = rawIg.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith('https://')) return trimmed;
  const handle = trimmed.replace(/^@/, '');
  if (!/^[a-zA-Z0-9._]{1,30}$/.test(handle)) return null;
  return `https://www.instagram.com/${handle}/`;
}

export function safeExternalHref(url: string): string {
  try {
    const parsed = new URL(url);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
  } catch {
    // ignore invalid URL
  }
  return '#';
}
