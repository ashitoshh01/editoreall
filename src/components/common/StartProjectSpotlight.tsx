import { useCallback, useEffect, useState } from 'react';
import { ArrowUpRight } from 'lucide-react';

const STORAGE_KEY = 'editoreall_cta_spotlight_seen';

interface StartProjectSpotlightProps {
  onStartProject: () => void;
  suppress?: boolean;
}

interface TargetRect {
  top: number;
  left: number;
  width: number;
  height: number;
}

export function StartProjectSpotlight({
  onStartProject,
  suppress = false,
}: StartProjectSpotlightProps) {
  const [open, setOpen] = useState(false);
  const [rect, setRect] = useState<TargetRect | null>(null);

  const measureTarget = useCallback(() => {
    const candidates = Array.from(
      document.querySelectorAll<HTMLElement>('[data-spotlight-cta="true"]')
    );
    const visible = candidates.find((el) => {
      const r = el.getBoundingClientRect();
      return r.width > 0 && r.height > 0;
    });
    if (!visible) return null;
    const r = visible.getBoundingClientRect();
    return {
      top: r.top,
      left: r.left,
      width: r.width,
      height: r.height,
    };
  }, []);

  const dismiss = useCallback(() => {
    try {
      window.sessionStorage.setItem(STORAGE_KEY, '1');
    } catch {
      // ignore storage errors
    }
    setOpen(false);
  }, []);

  // Show once per browser session after the initial paint settles cleanly.
  useEffect(() => {
    if (suppress) return;
    let seen = false;
    try {
      seen = window.sessionStorage.getItem(STORAGE_KEY) === '1';
    } catch {
      seen = false;
    }
    if (seen) return;

    const timer = window.setTimeout(() => {
      const measured = measureTarget();
      if (measured) {
        setRect(measured);
        setOpen(true);
      }
    }, 650);

    return () => window.clearTimeout(timer);
  }, [measureTarget, suppress]);

  // Dismiss immediately if another modal/drawer opens.
  useEffect(() => {
    if (suppress && open) {
      dismiss();
    }
  }, [suppress, open, dismiss]);

  // Keep cutout synced with viewport resize / scroll and handle Escape key.
  useEffect(() => {
    if (!open) return;

    const sync = () => {
      const measured = measureTarget();
      if (measured) setRect(measured);
    };

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') dismiss();
    };

    window.addEventListener('resize', sync);
    window.addEventListener('scroll', sync, { passive: true });
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('resize', sync);
      window.removeEventListener('scroll', sync);
      window.removeEventListener('keydown', onKey);
    };
  }, [open, measureTarget, dismiss]);

  if (!open || !rect) return null;

  const calloutTop = rect.top + rect.height + 18;
  const rightOffset = Math.max(12, window.innerWidth - (rect.left + rect.width));
  const isMobileButton = rect.width < 135;

  return (
    <div
      className="fixed inset-0 z-[51] pointer-events-none"
      role="dialog"
      aria-modal="false"
      aria-label="Start a project spotlight"
    >
      {/* Dim backdrop across the entire page including the header */}
      <div
        onClick={dismiss}
        aria-hidden="true"
        style={{ backgroundColor: 'rgba(8, 8, 8, 0.72)' }}
        className="fixed inset-0 pointer-events-auto cursor-pointer"
      />

      {/* Highlighted Start a project button directly on top of the real button position */}
      <button
        type="button"
        onClick={() => {
          dismiss();
          onStartProject();
        }}
        style={{
          top: rect.top,
          left: rect.left,
          width: rect.width,
          height: rect.height,
        }}
        className={`fixed inline-flex items-center justify-center gap-1.5 bg-[#FE2806] hover:bg-[#E02204] text-white font-medium tracking-[-0.015em] rounded-none border-0 cursor-pointer pointer-events-auto whitespace-nowrap shadow-[0_0_0_4px_rgba(254,40,6,0.35),0_0_0_8px_rgba(253,248,244,0.18)] ${
          isMobileButton ? 'text-[0.85rem]' : 'text-[0.95rem]'
        }`}
      >
        <span>Start a project</span>
        <ArrowUpRight className="h-[16px] w-[16px] stroke-[2]" />
      </button>

      {/* Minimal editorial callout anchored straight beneath the highlighted CTA */}
      <div
        style={{
          top: calloutTop,
          right: rightOffset,
        }}
        className="fixed w-[min(320px,calc(100vw-24px))] bg-[#FDF8F4] text-[#080808] border border-[#080808] p-5 pointer-events-auto shadow-[0_18px_50px_rgba(0,0,0,0.35)]"
      >
        {/* Small upward pointer tick aligned near the button */}
        <span
          aria-hidden="true"
          className="absolute -top-[7px] right-8 h-3 w-3 rotate-45 bg-[#FDF8F4] border-l border-t border-[#080808]"
        />

        <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#FE2806]">
          Start here
        </p>
        <h2 className="mt-1.5 text-lg font-semibold tracking-[-0.025em] leading-snug">
          Ready to start a project?
        </h2>
        <p className="mt-1.5 text-xs leading-relaxed text-[#454545]">
          Send your song, photo, or idea — takes under a minute and goes straight to our studio.
        </p>

        <div className="mt-4 flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => {
              dismiss();
              onStartProject();
            }}
            className="group inline-flex items-center gap-1.5 bg-[#FE2806] hover:bg-[#E02204] text-white px-4 py-2 text-xs font-semibold rounded-none transition-colors cursor-pointer"
          >
            <span>Start a project</span>
            <ArrowUpRight className="h-3.5 w-3.5 arrow-ne" />
          </button>

          <button
            type="button"
            onClick={dismiss}
            className="text-xs font-medium text-[#454545] hover:text-[#080808] underline underline-offset-4 cursor-pointer bg-transparent border-0 p-1"
          >
            Explore work first
          </button>
        </div>
      </div>
    </div>
  );
}
