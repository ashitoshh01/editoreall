import crypto from 'node:crypto';

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

/**
 * Generates a unique, non-sequential human-friendly enquiry reference ID.
 * Example: EDT-9K4M2P7X
 */
export function generateReferenceId(): string {
  const bytes = crypto.randomBytes(8);
  let suffix = '';
  for (let i = 0; i < 8; i++) {
    suffix += ALPHABET[bytes[i] % ALPHABET.length];
  }
  return `EDT-${suffix}`;
}

/**
 * Escapes untrusted text for safe inclusion inside HTML email templates.
 */
export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Normalizes reference URLs list from multiline/comma string.
 */
export function parseReferenceUrls(raw: string): string[] {
  if (!raw.trim()) return [];
  return Array.from(
    new Set(
      raw
        .split(/[\n,]+/)
        .map((s) => s.trim())
        .filter(Boolean)
    )
  ).slice(0, 10);
}

/**
 * Normalizes Instagram handle or URL cleanly.
 */
export function normalizeInstagram(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('https://')) return trimmed;
  return trimmed.startsWith('@') ? trimmed : `@${trimmed}`;
}
