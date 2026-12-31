import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { classifyBudget } from '@shared/utils/budgetPriority';
import { EnquiryDrawer } from '@/components/enquiries/EnquiryDrawer';

describe('classifyBudget rules', () => {
  it('assigns Urgent (highest priority) + email alert when Free budget is enabled', () => {
    const res = classifyBudget({ freeBudget: true, budget: '1000', currency: 'INR' });
    expect(res.priority).toBe('Urgent');
    expect(res.tier).toBe('free');
    expect(res.shouldNotifyAdmin).toBe(true);
  });

  it('assigns Low (lowest priority) with NO email for budget <= 2000 INR', () => {
    expect(classifyBudget({ budget: '2000', currency: 'INR' })).toMatchObject({
      priority: 'Low',
      tier: 'low',
      shouldNotifyAdmin: false,
    });
    expect(classifyBudget({ budget: '1200', currency: 'INR' })).toMatchObject({
      priority: 'Low',
      tier: 'low',
      shouldNotifyAdmin: false,
    });
  });

  it('assigns Normal with NO email for budget between 2001 and 4999 INR', () => {
    expect(classifyBudget({ budget: '3500', currency: 'INR' })).toMatchObject({
      priority: 'Normal',
      tier: 'standard',
      shouldNotifyAdmin: false,
    });
  });

  it('assigns High (Good Client) WITH email alert for budget >= 5000 INR or custom text', () => {
    expect(classifyBudget({ budget: '5000', currency: 'INR' })).toMatchObject({
      priority: 'High',
      tier: 'good',
      shouldNotifyAdmin: true,
    });
    expect(classifyBudget({ budget: '12,000', currency: 'INR' })).toMatchObject({
      priority: 'High',
      tier: 'good',
      shouldNotifyAdmin: true,
    });
    expect(classifyBudget({ budget: 'Custom / Discuss later', currency: 'INR' })).toMatchObject({
      priority: 'High',
      tier: 'good',
      shouldNotifyAdmin: true,
    });
  });

  it('handles non-INR currencies accurately without misclassifying as <= 2000 INR', () => {
    expect(classifyBudget({ budget: '100', currency: 'USD' })).toMatchObject({
      priority: 'High',
      tier: 'good',
      shouldNotifyAdmin: true,
    });
  });
});

describe('EnquiryDrawer Free budget toggle', () => {
  it('disables the budget slider, input, and currency select when Free budget is clicked', async () => {
    const user = userEvent.setup();
    render(<EnquiryDrawer open={true} onClose={() => {}} onOpenPrivacy={() => {}} />);

    const slider = screen.getByLabelText(/Budget range slider/i);
    const amountInput = screen.getByLabelText(/Amount or custom note/i);
    const currencySelect = screen.getByLabelText(/Currency/i);
    const freeBtn = screen.getByRole('button', { name: /Free budget/i });

    expect(slider).toBeEnabled();
    expect(amountInput).toBeEnabled();
    expect(currencySelect).toBeEnabled();

    await user.click(freeBtn);

    expect(freeBtn).toHaveAttribute('aria-pressed', 'true');
    expect(slider).toBeDisabled();
    expect(amountInput).toBeDisabled();
    expect(currencySelect).toBeDisabled();
    expect(screen.getByText(/highest priority/i)).toBeInTheDocument();

    // Toggling off re-enables the range controls.
    await user.click(freeBtn);
    expect(slider).toBeEnabled();
    expect(amountInput).toBeEnabled();
  });
});
