import { ArrowUpRight } from 'lucide-react';
import type { PublicWebsiteSettings } from '@shared/types';
import { safeExternalHref } from '@/utils/format';

interface AboutSectionProps {
  settings: PublicWebsiteSettings;
}

export function AboutSection({ settings }: AboutSectionProps) {
  const paragraphs = settings.aboutBody
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);

  return (
    <section
      id="studio"
      aria-label="About Editoreall"
      className="w-full px-[var(--gutter-page)] py-14 sm:py-20 lg:py-24 border-t border-[#080808]/10 scroll-mt-16 section-reveal"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-y-8 lg:gap-x-12 items-start">
        <div className="lg:col-span-5">
          <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[#FE2806]">
            The Studio
          </p>
          <h2 className="mt-2 text-[clamp(2rem,3.8vw,3.4rem)] font-medium tracking-[-0.035em] leading-[1.05] text-[#080808]">
            {settings.aboutHeading}
          </h2>

          {settings.aboutImageUrl && safeExternalHref(settings.aboutImageUrl) !== '#' && (
            <div className="mt-7 overflow-hidden bg-[#161514]">
              <img
                src={safeExternalHref(settings.aboutImageUrl)}
                alt={settings.aboutImageAlt || settings.aboutHeading}
                loading="lazy"
                className="w-full aspect-[4/3] object-cover"
              />
            </div>
          )}
        </div>

        <div className="lg:col-span-6 lg:col-start-7">
          <div className="space-y-5 text-[clamp(1.06rem,1.45vw,1.3rem)] leading-[1.55] tracking-[-0.01em] text-[#222222]">
            {paragraphs.map((paragraph, index) => (
              <p key={index}>{paragraph}</p>
            ))}
          </div>

          <div className="mt-8 pt-6 border-t border-[#080808]/12 flex flex-wrap items-center gap-6">
            <a
              href={safeExternalHref(settings.instagramUrl)}
              target="_blank"
              rel="noopener noreferrer"
              className="group inline-flex items-center gap-1.5 text-sm font-semibold text-[#080808] hover:text-[#FE2806] transition-colors"
            >
              <span>Follow {settings.instagramHandle}</span>
              <ArrowUpRight className="h-4 w-4 arrow-ne" />
            </a>
            {settings.publicEmail && (
              <a
                href={`mailto:${settings.publicEmail}`}
                className="text-sm font-medium text-[#454545] hover:text-[#080808] transition-colors"
              >
                {settings.publicEmail}
              </a>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
