import { useRef } from 'react';
import { Play } from 'lucide-react';
import type { PublicWebsiteSettings } from '@shared/types';

interface HeroSectionProps {
  settings: PublicWebsiteSettings;
  onOpenShowreel: (triggerRef: React.RefObject<HTMLButtonElement | null>) => void;
}

export function HeroSection({ settings, onOpenShowreel }: HeroSectionProps) {
  const reelBtnRef = useRef<HTMLButtonElement>(null);

  return (
    <section
      aria-label="Hero"
      className="w-full px-[var(--gutter-page)] pt-2 pb-3 sm:pt-2.5 sm:pb-4 lg:pt-3 lg:pb-4"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-y-4 lg:gap-x-8 items-start">
        {/* Left: Primary two-line editorial headline */}
        <div className="lg:col-span-7 hero-animate">
          <h1 className="font-medium tracking-[-0.04em] leading-[1.02] text-[clamp(2.15rem,4.35vw,4.35rem)]">
            <span className="block text-[#080808]">{settings.heroLine1}</span>
            <span className="block text-[#FE2806]">{settings.heroLine2}</span>
          </h1>
        </div>

        {/* Right: Studio description + circular black Studio reel button */}
        <div className="lg:col-span-5 xl:col-span-4 xl:col-start-8 lg:pt-1 hero-animate">
          <p className="text-[clamp(0.98rem,1.28vw,1.28rem)] font-medium leading-[1.28] tracking-[-0.02em] text-[#080808] max-w-[28ch]">
            {settings.heroDescription}
          </p>

          <button
            ref={reelBtnRef}
            type="button"
            onClick={() => onOpenShowreel(reelBtnRef)}
            className="group mt-3 sm:mt-4 inline-flex items-center gap-3 cursor-pointer bg-transparent border-0 p-0 focus-visible:outline-offset-4"
            aria-label={`Play ${settings.showreelLabel}`}
          >
            <span className="inline-flex h-10 w-10 sm:h-11 sm:w-11 items-center justify-center rounded-full bg-[#080808] text-white transition-transform duration-300 group-hover:scale-105 group-hover:bg-[#FE2806]">
              <Play className="h-[16px] w-[16px] fill-white stroke-white translate-x-[1px]" />
            </span>
            <span className="text-[clamp(1.05rem,1.28vw,1.28rem)] font-semibold tracking-[-0.025em] text-[#080808] group-hover:text-[#FE2806] transition-colors">
              {settings.showreelLabel}
            </span>
          </button>
        </div>
      </div>
    </section>
  );
}
