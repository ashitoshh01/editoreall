import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowUpRight, Play } from 'lucide-react';
import type { PortfolioItem } from '@shared/types';
import { safeExternalHref } from '@/utils/format';

interface FeaturedWorkSectionProps {
  items: PortfolioItem[];
  onPlayItem: (item: PortfolioItem) => void;
}

const TICK_COUNT = 16;

export function FeaturedWorkSection({ items, onPlayItem }: FeaturedWorkSectionProps) {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const [progress, setProgress] = useState(0.245); // Matches approved reference initial playhead position
  const [activeIndex, setActiveIndex] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [canScroll, setCanScroll] = useState(false);

  const featuredItems = items.filter((item) => item.featured !== false);

  const measureOverflow = useCallback(() => {
    const el = scrollerRef.current;
    if (!el) return;
    setCanScroll(el.scrollWidth - el.clientWidth > 8);
  }, []);

  useEffect(() => {
    measureOverflow();
    window.addEventListener('resize', measureOverflow);
    return () => window.removeEventListener('resize', measureOverflow);
  }, [measureOverflow, featuredItems.length]);

  // Synchronize timeline when visitor scrolls/swipes the gallery horizontally
  const handleScroll = useCallback(() => {
    const el = scrollerRef.current;
    if (!el || isDragging) return;
    const maxScroll = el.scrollWidth - el.clientWidth;
    if (maxScroll > 8) {
      const ratio = Math.min(1, Math.max(0, el.scrollLeft / maxScroll));
      setProgress(ratio);
      const idx = Math.round(ratio * Math.max(0, featuredItems.length - 1));
      setActiveIndex(idx);
    }
  }, [featuredItems.length, isDragging]);

  // Seek gallery and/or active project index from normalized progress [0..1]
  const applyProgress = useCallback(
    (rawRatio: number) => {
      const clamped = Math.min(1, Math.max(0, rawRatio));
      setProgress(clamped);

      const maxIdx = Math.max(0, featuredItems.length - 1);
      const nextIdx = Math.min(maxIdx, Math.round(clamped * maxIdx));
      setActiveIndex(nextIdx);

      const el = scrollerRef.current;
      if (el) {
        const maxScroll = el.scrollWidth - el.clientWidth;
        if (maxScroll > 8) {
          el.scrollTo({ left: clamped * maxScroll, behavior: 'auto' });
        }
      }
    },
    [featuredItems.length]
  );

  const seekFromClientX = useCallback(
    (clientX: number) => {
      const track = trackRef.current;
      if (!track) return;
      const rect = track.getBoundingClientRect();
      if (rect.width <= 0) return;
      applyProgress((clientX - rect.left) / rect.width);
    },
    [applyProgress]
  );

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    setIsDragging(true);
    seekFromClientX(e.clientX);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging) return;
    seekFromClientX(e.clientX);
  };

  const handlePointerUp = () => {
    setIsDragging(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const step = featuredItems.length > 1 ? 1 / (featuredItems.length - 1) : 0.1;
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      applyProgress(progress + (canScroll ? 0.1 : step));
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      applyProgress(progress - (canScroll ? 0.1 : step));
    } else if (e.key === 'Home') {
      e.preventDefault();
      applyProgress(0);
    } else if (e.key === 'End') {
      e.preventDefault();
      applyProgress(1);
    } else if (e.key === 'Enter' && featuredItems[activeIndex]) {
      e.preventDefault();
      onPlayItem(featuredItems[activeIndex]);
    }
  };

  return (
    <section
      id="work"
      aria-label="Featured work"
      className="w-full scroll-mt-16"
    >
      {/* Featured project strip — sharp rectangular 3-column grid with minimal 6px gap */}
      <div className="px-[var(--gutter-page)]">
        <div
          ref={scrollerRef}
          onScroll={handleScroll}
          className={`no-scrollbar flex overflow-x-auto snap-x snap-mandatory gap-[var(--gutter-grid)] ${
            featuredItems.length <= 3 ? 'md:grid md:grid-cols-3 md:overflow-visible' : ''
          }`}
        >
          {featuredItems.map((item, idx) => {
            const isActive = idx === activeIndex;
            const hasPreviewVideo = Boolean(item.previewVideoUrl);
            const showPreview = hoveredId === item.id && hasPreviewVideo;
            const href = safeExternalHref(item.externalUrl || item.fullVideoUrl);

            return (
              <article
                key={item.id}
                onMouseEnter={() => {
                  setHoveredId(item.id);
                  if (!canScroll) setActiveIndex(idx);
                }}
                onMouseLeave={() => setHoveredId(null)}
                className={`group flex flex-col shrink-0 snap-start ${
                  featuredItems.length <= 3
                    ? 'w-[84vw] sm:w-[62vw] md:w-auto'
                    : 'w-[84vw] sm:w-[48vw] lg:w-[calc((100%-12px)/3)]'
                }`}
              >
                {/* Sharp-cornered rectangular media frame matching reference aspect ratio */}
                <button
                  type="button"
                  onClick={() => onPlayItem(item)}
                  aria-label={`Play ${item.title}`}
                  className="relative block w-full aspect-[498/571] overflow-hidden rounded-none bg-[#171615] cursor-pointer border-0 p-0 text-left"
                >
                  <img
                    src={item.thumbnailUrl}
                    alt={item.title}
                    loading={idx < 3 ? 'eager' : 'lazy'}
                    decoding="async"
                    className={`h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04] ${
                      showPreview ? 'opacity-0' : 'opacity-100'
                    }`}
                  />

                  {showPreview && (
                    <video
                      src={safeExternalHref(item.previewVideoUrl)}
                      autoPlay
                      muted
                      loop
                      playsInline
                      preload="none"
                      aria-hidden="true"
                      className="absolute inset-0 h-full w-full object-cover"
                    />
                  )}

                  {/* Subtle dark vignette on hover for crisp white play icon legibility */}
                  <span
                    aria-hidden="true"
                    className="absolute inset-0 bg-black/0 transition-colors duration-300 group-hover:bg-black/20"
                  />

                  {/* Centered white play triangle matching reference */}
                  <span
                    aria-hidden="true"
                    className="absolute inset-0 flex items-center justify-center pointer-events-none"
                  >
                    <Play className="h-10 w-10 sm:h-11 sm:w-11 fill-white stroke-white drop-shadow-[0_2px_10px_rgba(0,0,0,0.28)] transition-transform duration-300 group-hover:scale-110" />
                  </span>
                </button>

                {/* Title left + northeast diagonal arrow right */}
                <div className="flex items-center justify-between gap-3 pt-3 pb-2.5 sm:pt-3.5 sm:pb-3">
                  {href !== '#' ? (
                    <a
                      href={href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex w-full items-center justify-between gap-3 text-[#080808] hover:text-[#FE2806] transition-colors"
                    >
                      <h2
                        className={`truncate text-[clamp(1.25rem,1.9vw,1.82rem)] font-semibold tracking-[-0.03em] leading-tight transition-colors ${
                          isActive && canScroll ? 'text-[#FE2806]' : ''
                        }`}
                      >
                        {item.title}
                      </h2>
                      <ArrowUpRight className="h-6 w-6 sm:h-7 sm:w-7 shrink-0 stroke-[1.6] text-[#080808] group-hover:text-[#FE2806] arrow-ne" />
                    </a>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onPlayItem(item)}
                      className="flex w-full items-center justify-between gap-3 text-[#080808] hover:text-[#FE2806] transition-colors cursor-pointer bg-transparent border-0 p-0 text-left"
                    >
                      <h2 className="truncate text-[clamp(1.25rem,1.9vw,1.82rem)] font-semibold tracking-[-0.03em] leading-tight">
                        {item.title}
                      </h2>
                      <ArrowUpRight className="h-6 w-6 sm:h-7 sm:w-7 shrink-0 stroke-[1.6] arrow-ne" />
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      </div>

      {/* Interactive Red Editing Timeline — exact signature element beneath project cards */}
      <div
        className="w-full px-[var(--gutter-page)] pt-2 pb-7 sm:pt-3 sm:pb-10"
        aria-label="Interactive editing timeline"
      >
        <div
          ref={trackRef}
          role="slider"
          tabIndex={0}
          aria-label="Featured work timeline scrubber"
          aria-valuemin={1}
          aria-valuemax={Math.max(1, featuredItems.length)}
          aria-valuenow={Math.min(featuredItems.length, activeIndex + 1)}
          aria-valuetext={featuredItems[activeIndex]?.title || 'Project'}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          onKeyDown={handleKeyDown}
          className="relative flex h-8 w-full items-center cursor-ew-resize select-none touch-none focus-visible:outline-offset-4"
        >
          {/* Thin red-orange horizontal line */}
          <span
            aria-hidden="true"
            className="absolute inset-x-0 top-1/2 h-[1.5px] -translate-y-1/2 bg-[#FE2806]"
          />

          {/* Evenly spaced vertical tick marks */}
          <div
            aria-hidden="true"
            className="relative flex w-full items-center justify-between px-[3%]"
          >
            {Array.from({ length: TICK_COUNT }).map((_, i) => (
              <span
                key={i}
                className="block h-[14px] w-[1.5px] bg-[#FE2806]"
              />
            ))}
          </div>

          {/* Circular draggable playhead */}
          <span
            aria-hidden="true"
            style={{ left: `${progress * 100}%` }}
            className={`absolute top-1/2 -translate-x-1/2 -translate-y-1/2 h-[18px] w-[18px] rounded-full bg-[#FE2806] shadow-[0_0_0_3px_rgba(253,248,244,0.9)] transition-transform ${
              isDragging ? 'scale-125' : 'hover:scale-110'
            }`}
          />
        </div>
      </div>
    </section>
  );
}
