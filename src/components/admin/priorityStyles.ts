import type { EnquiryPriority } from '@shared/types';
import type { BudgetTier } from '@shared/utils/budgetPriority';

export interface PriorityVisual {
  badgeClass: string;
  borderLeftClass: string;
  cardTintClass: string;
  dotClass: string;
  shortLabel: string;
  emailPolicyText: string;
}

export function getPriorityVisual(priority: EnquiryPriority, tier?: BudgetTier): PriorityVisual {
  if (priority === 'Urgent' || tier === 'free') {
    return {
      badgeClass: 'bg-[#FE2806] text-white',
      borderLeftClass: 'border-l-4 border-l-[#FE2806]',
      cardTintClass: 'bg-[#FE2806]/[0.04]',
      dotClass: 'bg-[#FE2806]',
      shortLabel: 'Free Budget · Highest',
      emailPolicyText: 'Email alert sent',
    };
  }

  if (priority === 'High' || tier === 'good') {
    return {
      badgeClass: 'bg-emerald-700 text-white',
      borderLeftClass: 'border-l-4 border-l-emerald-600',
      cardTintClass: 'bg-emerald-50/45',
      dotClass: 'bg-emerald-600',
      shortLabel: 'Good Client · High',
      emailPolicyText: 'Email alert sent',
    };
  }

  if (priority === 'Low' || tier === 'low') {
    return {
      badgeClass: 'bg-slate-200 text-slate-700',
      borderLeftClass: 'border-l-4 border-l-slate-300',
      cardTintClass: 'bg-slate-50/50',
      dotClass: 'bg-slate-400',
      shortLabel: 'Low · ≤ ₹2k',
      emailPolicyText: 'Portal only (no email)',
    };
  }

  return {
    badgeClass: 'bg-amber-100 text-amber-900',
    borderLeftClass: 'border-l-4 border-l-amber-500',
    cardTintClass: 'bg-amber-50/35',
    dotClass: 'bg-amber-500',
    shortLabel: 'Standard · ₹2k–5k',
    emailPolicyText: 'Portal only (no email)',
  };
}
