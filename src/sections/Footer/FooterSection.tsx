import { ArrowUp, ArrowUpRight, Instagram } from 'lucide-react';
import { BrandLogo } from '@/components/common/BrandLogo';
import type { PublicWebsiteSettings } from '@shared/types';
import { safeExternalHref } from '@/utils/format';

interface FooterSectionProps {
  settings: PublicWebsiteSettings;
  onOpenPrivacy: () => void;
}

export function FooterSection({ settings, onOpenPrivacy }: FooterSectionProps) {
  const currentYear = new Date().getFullYear();

  const scrollTo = (selector: string) => {
    const el = document.querySelector(selector);
    el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <footer className="w-full px-[var(--gutter-page)] py-12 bg-[#080808] text-white border-t border-white/12">
      <div className="flex flex-col md:flex-row md:items-start justify-between gap-10">
        <div className="max-w-sm">
          <BrandLogo inverted onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })} />
          <p className="mt-4 text-sm text-white/65 leading-relaxed">
            {settings.footerTagline}
          </p>
        </div>

        <div className="flex flex-wrap gap-x-10 gap-y-4 text-sm">
          <div className="flex flex-col gap-2.5">
            <button
              type="button"
              onClick={() => scrollTo('#work')}
              className="text-left text-white/80 hover:text-[#FE2806] transition-colors cursor-pointer bg-transparent border-0 p-0"
            >
              Work
            </button>
            <button
              type="button"
              onClick={() => scrollTo('#services')}
              className="text-left text-white/80 hover:text-[#FE2806] transition-colors cursor-pointer bg-transparent border-0 p-0"
            >
              Services
            </button>
            <button
              type="button"
              onClick={() => scrollTo('#studio')}
              className="text-left text-white/80 hover:text-[#FE2806] transition-colors cursor-pointer bg-transparent border-0 p-0"
            >
              Studio
            </button>
          </div>

          <div className="flex flex-col gap-2.5">
            <a
              href={safeExternalHref(settings.instagramUrl)}
              target="_blank"
              rel="noopener noreferrer"
              className="group inline-flex items-center gap-1.5 text-white/80 hover:text-[#FE2806] transition-colors"
            >
              <Instagram className="h-3.5 w-3.5" />
              <span>{settings.instagramHandle}</span>
              <ArrowUpRight className="h-3.5 w-3.5 arrow-ne" />
            </a>
            {settings.publicEmail && (
              <a
                href={`mailto:${settings.publicEmail}`}
                className="text-white/80 hover:text-[#FE2806] transition-colors"
              >
                {settings.publicEmail}
              </a>
            )}
            <button
              type="button"
              onClick={onOpenPrivacy}
              className="text-left text-white/80 hover:text-[#FE2806] transition-colors cursor-pointer bg-transparent border-0 p-0"
            >
              Privacy Policy
            </button>
          </div>
        </div>
      </div>

      <div className="mt-10 pt-6 border-t border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs text-white/50">
        <p>© {currentYear} Editoreall. All rights reserved.</p>
        <button
          type="button"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          className="inline-flex items-center gap-1.5 self-start sm:self-auto text-white/70 hover:text-white transition-colors cursor-pointer bg-transparent border-0 p-0"
        >
          <span>Back to top</span>
          <ArrowUp className="h-3.5 w-3.5" />
        </button>
      </div>
    </footer>
  );
}
