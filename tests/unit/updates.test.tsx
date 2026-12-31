import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ServicesSection } from '@/sections/Services/ServicesSection';
import { StartProjectSpotlight } from '@/components/common/StartProjectSpotlight';
import { DEFAULT_PUBLIC_SETTINGS, DEFAULT_SERVICES } from '@/config/defaults';

describe('ServicesSection', () => {
  it('renders the 4 compact editorial pillars and opens enquiry for clicked capability', async () => {
    const onStart = vi.fn();
    const user = userEvent.setup();
    render(<ServicesSection services={DEFAULT_SERVICES} onStartProject={onStart} />);

    expect(screen.getByText('Editing & Film')).toBeInTheDocument();
    expect(screen.getByText('3D & Environments')).toBeInTheDocument();
    expect(screen.getByText('Music Visuals')).toBeInTheDocument();
    expect(screen.getByText('Motion & Mixed Media')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Lyric Videos' }));
    expect(onStart).toHaveBeenCalledWith('Lyric Videos');
  });
});

describe('Branding defaults', () => {
  it('attributes Editoreall behind-the-scenes bio to Raj Shinde', () => {
    expect(DEFAULT_PUBLIC_SETTINGS.aboutBody).toContain('Raj Shinde');
    expect(DEFAULT_PUBLIC_SETTINGS.aboutBody).not.toContain('Ashitosh Lavhate');
    expect(DEFAULT_PUBLIC_SETTINGS.publicEmail).toBe('lavhateashitosh01@gmail.com');
  });
});

describe('StartProjectSpotlight', () => {
  beforeEach(() => {
    window.sessionStorage.clear();
    vi.useFakeTimers();
  });

  it('shows once per session over the target CTA and dismisses on Escape', () => {
    const btn = document.createElement('button');
    btn.setAttribute('data-spotlight-cta', 'true');
    btn.getBoundingClientRect = () => ({
      top: 12,
      left: 1100,
      width: 150,
      height: 40,
      right: 1250,
      bottom: 52,
      x: 1100,
      y: 12,
      toJSON: () => {},
    });
    document.body.appendChild(btn);

    render(<StartProjectSpotlight onStartProject={vi.fn()} />);

    act(() => {
      vi.advanceTimersByTime(700);
    });

    expect(screen.getByText('Ready to start a project?')).toBeInTheDocument();

    act(() => {
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    });

    expect(screen.queryByText('Ready to start a project?')).not.toBeInTheDocument();
    expect(window.sessionStorage.getItem('editoreall_cta_spotlight_seen')).toBe('1');
    btn.remove();
    vi.useRealTimers();
  });
});
