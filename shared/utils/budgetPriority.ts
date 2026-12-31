import type { EnquiryPriority } from '../types/index.js';

export type BudgetTier = 'free' | 'good' | 'standard' | 'low';

export interface BudgetClassification {
  priority: EnquiryPriority;
  tier: BudgetTier;
  label: string;
  shouldNotifyAdmin: boolean;
  numericAmountInr: number | null;
}

// Conservative approximate INR equivalents so international budgets aren't misclassified as <= 2,000 INR.
const APPROX_INR_RATE: Record<string, number> = {
  INR: 1,
  USD: 84,
  EUR: 91,
  GBP: 106,
  AED: 23,
  AUD: 55,
  CAD: 61,
  Other: 1,
};

/**
 * Extracts a numeric upper/single amount from natural budget text (e.g. "5000", "₹3,500", "4000-7000", "8k").
 * Returns null if the budget text is purely qualitative/custom (e.g. "Discuss later", "Flexible", "Custom").
 */
export function parseBudgetAmount(rawBudget: string): number | null {
  const cleaned = rawBudget.trim().toLowerCase().replace(/,/g, '');
  if (!cleaned) return null;

  // Find numeric tokens optionally followed by "k" (thousands).
  const matches = Array.from(cleaned.matchAll(/(\d+(?:\.\d+)?)\s*(k)?/g));
  if (matches.length === 0) return null;

  const numbers = matches
    .map((m) => {
      const n = Number(m[1]);
      if (!Number.isFinite(n)) return null;
      return m[2] === 'k' ? n * 1000 : n;
    })
    .filter((n): n is number => n !== null);

  if (numbers.length === 0) return null;
  // For ranges like "3000 - 6000", use the upper bound.
  return Math.max(...numbers);
}

/**
 * Server- and client-consistent budget tier & priority rules:
 * - Free Budget toggle -> Urgent (Highest priority) -> Send email
 * - >= 5,000 INR (or equivalent) -> High (Good client) -> Send email
 * - Custom / qualitative / empty budget -> High (Custom) -> Send email
 * - 2,001 - 4,999 INR -> Normal (Standard) -> Admin portal only (no email)
 * - <= 2,000 INR -> Low (Lowest priority) -> Admin portal only (no email)
 */
export function classifyBudget(params: {
  budget?: string;
  currency?: string;
  freeBudget?: boolean;
}): BudgetClassification {
  if (params.freeBudget) {
    return {
      priority: 'Urgent',
      tier: 'free',
      label: 'Free Budget',
      shouldNotifyAdmin: true,
      numericAmountInr: null,
    };
  }

  const raw = (params.budget || '').trim();
  const currency = params.currency || 'INR';
  const rawLower = raw.toLowerCase();

  // Explicit free/open/unlimited wording also maps to Highest Priority.
  if (
    rawLower.includes('free budget') ||
    rawLower.includes('no limit') ||
    rawLower.includes('unlimited') ||
    rawLower.includes('open budget')
  ) {
    return {
      priority: 'Urgent',
      tier: 'free',
      label: 'Free Budget',
      shouldNotifyAdmin: true,
      numericAmountInr: null,
    };
  }

  const numeric = parseBudgetAmount(raw);

  // Qualitative / custom / unspecified budget -> High priority & send email notification.
  if (numeric === null) {
    return {
      priority: 'High',
      tier: 'good',
      label: raw ? 'Custom Budget' : 'Flexible / Custom',
      shouldNotifyAdmin: true,
      numericAmountInr: null,
    };
  }

  const rate = APPROX_INR_RATE[currency] ?? 1;
  const inrApprox = Math.round(numeric * rate);

  if (inrApprox >= 5000) {
    return {
      priority: 'High',
      tier: 'good',
      label: 'Good Client (₹5k+)',
      shouldNotifyAdmin: true,
      numericAmountInr: inrApprox,
    };
  }

  if (inrApprox <= 2000) {
    return {
      priority: 'Low',
      tier: 'low',
      label: 'Low Budget (≤ ₹2k)',
      shouldNotifyAdmin: false,
      numericAmountInr: inrApprox,
    };
  }

  return {
    priority: 'Normal',
    tier: 'standard',
    label: 'Standard (₹2k–5k)',
    shouldNotifyAdmin: false,
    numericAmountInr: inrApprox,
  };
}
