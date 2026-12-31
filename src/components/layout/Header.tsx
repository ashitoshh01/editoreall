import { useEffect, useState } from 'react';
import { ArrowUpRight, Menu, X } from 'lucide-react';
import { BrandLogo } from '@/components/common/BrandLogo';

interface HeaderProps {
  onStartProject: () => void;
}

const NAV_LINKS = [
  { label: 'Work', href: '#work' },
  { label: 'Services', href: '#services' },
  { label: 'Studio', href: '#studio' },
] as const;

export function Header({ onStartProject }: HeaderProps) {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 12);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const scrollToTop = () => {
    setMobileOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleNavClick = (href: string) => {
    setMobileOpen(false);
    const el = document.querySelector(href);
    el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <header
      className={`sticky top-0 z-40 w-full transition-colors duration-200 ${
        scrolled
          ? 'bg-[#FDF8F4]/95 backdrop-blur-sm border-b border-[#080808]/10'
          : 'bg-[#FDF8F4] border-b border-transparent'
      }`}
    >
      <div className="flex w-full items-center justify-between pl-[var(--gutter-page)] pr-[var(--gutter-page)] h-[52px] sm:h-[58px]">
        <BrandLogo onClick={scrollToTop} />

        {/* Desktop navigation matching approved reference */}
        <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-8 lg:gap-10">
          {NAV_LINKS.map((item) => (
            <button
              key={item.href}
              type="button"
              onClick={() => handleNavClick(item.href)}
              className="text-[0.95rem] font-medium tracking-[-0.015em] text-[#080808] hover:text-[#FE2806] transition-colors cursor-pointer bg-transparent border-0 p-0"
            >
              {item.label}
            </button>
          ))}

          <button
            type="button"
            data-spotlight-cta="true"
            onClick={onStartProject}
            className="group relative inline-flex items-center gap-1.5 bg-[#FE2806] hover:bg-[#E02204] text-white px-4.5 py-2 text-[0.95rem] font-medium tracking-[-0.015em] rounded-none transition-colors cursor-pointer whitespace-nowrap"
          >
            <span>Start a project</span>
            <ArrowUpRight className="h-[16px] w-[16px] stroke-[2] arrow-ne" />
          </button>
        </nav>

        {/* Mobile controls: keep Start a project clearly visible */}
        <div className="flex md:hidden items-center gap-2">
          <button
            type="button"
            data-spotlight-cta="true"
            onClick={() => {
              setMobileOpen(false);
              onStartProject();
            }}
            className="relative inline-flex items-center gap-1 bg-[#FE2806] hover:bg-[#E02204] text-white px-3 py-1.5 text-[0.85rem] font-medium rounded-none transition-colors cursor-pointer whitespace-nowrap"
          >
            <span>Start a project</span>
            <ArrowUpRight className="h-3.5 w-3.5 stroke-[2]" />
          </button>
          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            className="inline-flex h-9 w-9 items-center justify-center text-[#080808] hover:bg-black/5 cursor-pointer bg-transparent border-0"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Accessible mobile menu */}
      {mobileOpen && (
        <nav
          aria-label="Mobile navigation"
          className="md:hidden border-t border-[#080808]/10 bg-[#FDF8F4] px-[var(--gutter-page)] py-4"
        >
          <div className="flex flex-col divide-y divide-[#080808]/10">
            {NAV_LINKS.map((item) => (
              <button
                key={item.href}
                type="button"
                onClick={() => handleNavClick(item.href)}
                className="py-3 text-left text-lg font-medium tracking-[-0.02em] text-[#080808] hover:text-[#FE2806] cursor-pointer bg-transparent border-0"
              >
                {item.label}
              </button>
            ))}
          </div>
        </nav>
      )}
    </header>
  );
}
