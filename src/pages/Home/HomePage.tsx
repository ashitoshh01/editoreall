import { useEffect, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import type { PortfolioItem } from '@shared/types';
import { fetchPublicSiteContent } from '@/services/publicContent';
import {
  DEFAULT_PORTFOLIO_ITEMS,
  DEFAULT_PUBLIC_SETTINGS,
  DEFAULT_REEL_ITEMS,
  DEFAULT_SERVICES,
} from '@/config/defaults';
import { Header } from '@/components/layout/Header';
import { HeroSection } from '@/sections/Hero/HeroSection';
import { FeaturedWorkSection } from '@/sections/FeaturedWork/FeaturedWorkSection';
import { PopularReelsSection } from '@/sections/PopularReels/PopularReelsSection';
import { ServicesSection } from '@/sections/Services/ServicesSection';
import { AboutSection } from '@/sections/About/AboutSection';
import { FinalCtaSection } from '@/sections/Contact/FinalCtaSection';
import { FooterSection } from '@/sections/Footer/FooterSection';
import { VideoModal } from '@/components/common/VideoModal';
import { PrivacyModal } from '@/components/common/PrivacyModal';
import { StartProjectSpotlight } from '@/components/common/StartProjectSpotlight';
import { EnquiryDrawer } from '@/components/enquiries/EnquiryDrawer';

gsap.registerPlugin(ScrollTrigger);

export function HomePage() {
  const rootRef = useRef<HTMLDivElement>(null);
  const restoreFocusRef = useRef<HTMLElement | null>(null);

  const [enquiryOpen, setEnquiryOpen] = useState(false);
  const [enquiryInitialType, setEnquiryInitialType] = useState('');
  const [privacyOpen, setPrivacyOpen] = useState(false);
  const [videoModalState, setVideoModalState] = useState<{
    open: boolean;
    title: string;
    description: string;
    videoUrl: string;
    posterUrl: string;
    externalUrl: string;
  }>({
    open: false,
    title: '',
    description: '',
    videoUrl: '',
    posterUrl: '',
    externalUrl: '',
  });

  const { data } = useQuery({
    queryKey: ['public-content'],
    queryFn: fetchPublicSiteContent,
    staleTime: 5 * 60 * 1000,
  });

  const settings = data?.settings ?? DEFAULT_PUBLIC_SETTINGS;
  const portfolio = data?.portfolio ?? DEFAULT_PORTFOLIO_ITEMS;
  const reels = data?.reels ?? DEFAULT_REEL_ITEMS;
  const services = data?.services ?? DEFAULT_SERVICES;

  useEffect(() => {
    document.title = settings.seoTitle;
  }, [settings.seoTitle]);

  // Subtle editorial motion respecting prefers-reduced-motion
  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced || !rootRef.current) return;

    const ctx = gsap.context(() => {
      gsap.from('.hero-animate', {
        y: 16,
        opacity: 0,
        duration: 0.7,
        stagger: 0.08,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
      });

      gsap.utils.toArray<HTMLElement>('.section-reveal').forEach((section) => {
        gsap.from(section, {
          y: 20,
          opacity: 0,
          duration: 0.65,
          ease: 'power2.out',
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: section,
            start: 'top 86%',
            once: true,
          },
        });
      });
    }, rootRef);

    return () => ctx.revert();
  }, []);

  const openEnquiry = (projectType = '') => {
    setEnquiryInitialType(projectType);
    setEnquiryOpen(true);
  };

  const openShowreel = (triggerRef: React.RefObject<HTMLButtonElement | null>) => {
    restoreFocusRef.current = triggerRef.current;
    setVideoModalState({
      open: true,
      title: `${settings.brandName} — ${settings.showreelLabel}`,
      description: settings.heroDescription,
      videoUrl: settings.showreelUrl,
      posterUrl: settings.showreelPosterUrl,
      externalUrl: settings.instagramUrl,
    });
  };

  const openPortfolioItem = (item: PortfolioItem) => {
    setVideoModalState({
      open: true,
      title: item.title,
      description: item.description,
      videoUrl: item.fullVideoUrl || item.previewVideoUrl,
      posterUrl: item.thumbnailUrl,
      externalUrl: item.externalUrl || settings.instagramUrl,
    });
  };

  return (
    <div ref={rootRef} className="min-h-screen bg-[#FDF8F4] text-[#080808]">
      <a
        href="#work"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:bg-[#080808] focus:text-white focus:px-4 focus:py-2"
      >
        Skip to content
      </a>

      <Header onStartProject={() => openEnquiry()} />

      <main>
        <HeroSection settings={settings} onOpenShowreel={openShowreel} />
        <FeaturedWorkSection items={portfolio} onPlayItem={openPortfolioItem} />
        <PopularReelsSection reels={reels} settings={settings} />
        <ServicesSection services={services} onStartProject={(title) => openEnquiry(title)} />
        <AboutSection settings={settings} />
        <FinalCtaSection onStartProject={() => openEnquiry()} />
      </main>

      <FooterSection settings={settings} onOpenPrivacy={() => setPrivacyOpen(true)} />

      <VideoModal
        open={videoModalState.open}
        onClose={() => setVideoModalState((s) => ({ ...s, open: false }))}
        title={videoModalState.title}
        description={videoModalState.description}
        videoUrl={videoModalState.videoUrl}
        posterUrl={videoModalState.posterUrl}
        externalUrl={videoModalState.externalUrl}
        fallbackItems={portfolio}
        onStartProject={(title) => openEnquiry(title)}
        restoreFocusRef={restoreFocusRef}
      />

      <EnquiryDrawer
        open={enquiryOpen}
        onClose={() => setEnquiryOpen(false)}
        initialProjectType={enquiryInitialType}
        onOpenPrivacy={() => setPrivacyOpen(true)}
      />

      <PrivacyModal
        open={privacyOpen}
        onClose={() => setPrivacyOpen(false)}
        contactEmail={settings.publicEmail}
        retentionNotice={settings.privacyRetentionNotice}
      />

      <StartProjectSpotlight
        onStartProject={() => openEnquiry()}
        suppress={enquiryOpen || privacyOpen || videoModalState.open}
      />
    </div>
  );
}
