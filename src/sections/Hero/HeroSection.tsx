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
      className="w-full px-[var(--gutter-page)] pt-4 pb-6 sm:pt-5 sm:pb-7 lg:pt-6 lg:pb-8"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-y-6 lg:gap-x-8 items-start">
        {/* Left: Primary two-line editorial headline */}
        <div className="lg:col-span-7 xl:col-span-7 hero-animate">
          <h1 className="font-medium tracking-[-0.04em] leading-[1.03] text-[clamp(2.35rem,5.1vw,4.75rem)]">
            <span className="block text-[#080808]">{settings.heroLine1}</span>
            <span className="block text-[#FE2806]">{settings.heroLine2}</span>
          </h1>
        </div>

        {/* Right: Studio description + circular black Studio reel button */}
        <div className="lg:col-span-5 xl:col-span-4 xl:col-start-8 lg:pt-1.5 hero-animate">
          <p className="text-[clamp(1.05rem,1.45vw,1.42rem)] font-medium leading-[1.28] tracking-[-0.02em] text-[#080808] max-w-[26ch]">
            {settings.heroDescription}
          </p>

          <button
            ref={reelBtnRef}
            type="button"
            onClick={() => onOpenShowreel(reelBtnRef)}
            className="group mt-5 sm:mt-6 inline-flex items-center gap-3.5 cursor-pointer bg-transparent border-0 p-0 focus-visible:outline-offset-4"
            aria-label={`Play ${settings.showreelLabel}`}
          >
            <span className="inline-flex h-11 w-11 sm:h-12 sm:w-12 items-center justify-center rounded-full bg-[#080808] text-white transition-transform duration-300 group-hover:scale-105 group-hover:bg-[#FE2806]">
              <Play className="h-[18px] w-[18px] fill-white stroke-white translate-x-[1px]" />
            </span>
            <span className="text-[clamp(1.12rem,1.45vw,1.42rem)] font-semibold tracking-[-0.025em] text-[#080808] group-hover:text-[#FE2806] transition-colors">
              {settings.showreelLabel}
            </span>
          </button>
        </div>
      </div>
    </section>
  );
}
