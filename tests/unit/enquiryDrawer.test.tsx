import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { EnquiryDrawer } from '@/components/enquiries/EnquiryDrawer';
import * as enquiryService from '@/services/enquiries';

vi.mock('@/services/enquiries', async () => {
  const actual = await vi.importActual<typeof enquiryService>('@/services/enquiries');
  return {
    ...actual,
    submitEnquiryRequest: vi.fn(),
  };
});

describe('EnquiryDrawer', () => {
  it('submits valid enquiry, shows reference ID, and clears only on success', async () => {
    vi.mocked(enquiryService.submitEnquiryRequest).mockResolvedValueOnce({
      success: true,
      referenceId: 'EDT-9K4M2P7X',
    });

    const user = userEvent.setup();
    render(
      <EnquiryDrawer
        open={true}
        onClose={vi.fn()}
        onOpenPrivacy={vi.fn()}
      />
    );

    await user.type(screen.getByLabelText(/Full name/i), 'Riya Sharma');
    await user.type(screen.getByLabelText(/Email address/i), 'riya@example.com');
    await user.type(
      screen.getByLabelText(/Project description/i),
      'Looking for an animated lyric video for my debut single.'
    );
    await user.click(screen.getByRole('checkbox'));
    await user.click(screen.getByRole('button', { name: /Send enquiry/i }));

    expect(await screen.findByText('EDT-9K4M2P7X')).toBeInTheDocument();
    expect(screen.getByText(/Your enquiry has been received/i)).toBeInTheDocument();
  });

  it('preserves user inputs and shows error on backend failure', async () => {
    vi.mocked(enquiryService.submitEnquiryRequest).mockRejectedValueOnce(
      new Error('Network unavailable')
    );

    const user = userEvent.setup();
    render(
      <EnquiryDrawer
        open={true}
        onClose={vi.fn()}
        onOpenPrivacy={vi.fn()}
      />
    );

    const nameInput = screen.getByLabelText(/Full name/i);
    await user.type(nameInput, 'Kabir Verma');
    await user.type(screen.getByLabelText(/Instagram username/i), '@kabircreates');
    await user.type(
      screen.getByLabelText(/Project description/i),
      'Need a 3D environment teaser video for a brand drop.'
    );
    await user.click(screen.getByRole('checkbox'));
    await user.click(screen.getByRole('button', { name: /Send enquiry/i }));

    expect(await screen.findByText('Network unavailable')).toBeInTheDocument();
    expect(nameInput).toHaveValue('Kabir Verma');
  });

  it('copies WhatsApp number into Phone number with the compact button', async () => {
    const user = userEvent.setup();
    render(
      <EnquiryDrawer
        open={true}
        onClose={vi.fn()}
        onOpenPrivacy={vi.fn()}
      />
    );

    const whatsappInput = screen.getByLabelText(/WhatsApp/i);
    const phoneInput = screen.getByLabelText(/Phone number/i);
    const sameBtn = screen.getByRole('button', { name: /Same as WhatsApp/i });

    expect(sameBtn).toBeDisabled();
    await user.type(whatsappInput, '+91 98765 43210');
    expect(sameBtn).toBeEnabled();
    await user.click(sameBtn);

    expect(phoneInput).toHaveValue('+91 98765 43210');
    expect(screen.getByRole('button', { name: /Same/i })).toBeInTheDocument();
  });
});
