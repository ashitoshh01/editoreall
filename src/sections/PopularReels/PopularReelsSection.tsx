import { ArrowUpRight, Instagram, Play } from 'lucide-react';
import type { PublicWebsiteSettings, ReelItem } from '@shared/types';
import { safeExternalHref } from '@/utils/format';

interface PopularReelsSectionProps {
  reels: ReelItem[];
  settings: PublicWebsiteSettings;
}

export function PopularReelsSection({ reels, settings }: PopularReelsSectionProps) {
  const visibleReels = reels.filter((r) => r.published);

  return (
    <section
      id="reels"
      aria-label="Popular Instagram reels"
      className="w-full px-[var(--gutter-page)] py-14 sm:py-20 lg:py-24 border-t border-[#080808]/10 section-reveal"
    >
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 mb-10 sm:mb-12">
        <div>
          <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.08em] text-[#FE2806]">
            <Instagram className="h-3.5 w-3.5" />
            <span>{settings.instagramHandle}</span>
          </p>
          <h2 className="mt-2 text-[clamp(2rem,3.8vw,3.4rem)] font-medium tracking-[-0.035em] leading-[1.05] text-[#080808]">
            Popular reels.
          </h2>
        </div>

        <a
          href={safeExternalHref(settings.instagramUrl)}
          target="_blank"
          rel="noopener noreferrer"
          className="group inline-flex items-center gap-2 self-start sm:self-auto border border-[#080808] px-5 py-2.5 text-sm font-medium text-[#080808] hover:bg-[#080808] hover:text-white transition-colors"
        >
          <Instagram className="h-4 w-4" />
          <span>View Instagram</span>
          <ArrowUpRight className="h-4 w-4 arrow-ne" />
        </a>
      </div>

      {visibleReels.length === 0 ? (
        <div className="border border-[#080808]/12 p-8 text-sm text-[#454545]">
          Explore our latest edits directly on{' '}
          <a
            href={safeExternalHref(settings.instagramUrl)}
            target="_blank"
            rel="noopener noreferrer"
            className="text-[#080808] font-medium underline underline-offset-4 hover:text-[#FE2806]"
          >
            Instagram {settings.instagramHandle}
          </a>
          .
        </div>
      ) : (
        <div className="no-scrollbar flex overflow-x-auto snap-x snap-mandatory gap-4 sm:grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 sm:overflow-visible">
          {visibleReels.map((reel) => (
            <a
              key={reel.id}
              href={safeExternalHref(reel.instagramUrl)}
              target="_blank"
              rel="noopener noreferrer"
              className="group flex flex-col shrink-0 w-[76vw] sm:w-auto snap-start text-left"
            >
              <div className="relative aspect-[9/14] w-full overflow-hidden rounded-none bg-[#141312]">
                {reel.thumbnailUrl ? (
                  <img
                    src={reel.thumbnailUrl}
                    alt={reel.title}
                    loading="lazy"
                    decoding="async"
                    className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
                  />
                ) : (
                  <div className="flex h-full w-full flex-col items-center justify-center p-6 text-center text-white/75">
                    <Instagram className="h-8 w-8 mb-3 text-[#FE2806]" />
                    <span className="text-sm font-medium">{settings.instagramHandle}</span>
                  </div>
                )}

                <span
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-black/50 via-black/10 to-transparent"
                />
                <span
                  aria-hidden="true"
                  className="absolute inset-0 flex items-center justify-center"
                >
                  <span className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-white/90 text-[#080808] transition-transform duration-300 group-hover:scale-110 group-hover:bg-[#FE2806] group-hover:text-white">
                    <Play className="h-5 w-5 fill-current translate-x-[1px]" />
                  </span>
                </span>

                {(reel.verifiedViews !== null || reel.verifiedLikes !== null) && (
                  <div className="absolute bottom-3 left-3 flex items-center gap-3 text-xs font-medium text-white">
                    {reel.verifiedViews !== null && (
                      <span>{reel.verifiedViews.toLocaleString()} views</span>
                    )}
                    {reel.verifiedLikes !== null && (
                      <span>{reel.verifiedLikes.toLocaleString()} likes</span>
                    )}
                  </div>
                )}
              </div>

              <div className="flex items-start justify-between gap-2 pt-3">
                <div className="min-w-0">
                  <h3 className="truncate text-base font-semibold tracking-[-0.02em] text-[#080808] group-hover:text-[#FE2806] transition-colors">
                    {reel.title}
                  </h3>
                  {reel.caption && (
                    <p className="mt-1 line-clamp-2 text-sm text-[#454545]">{reel.caption}</p>
                  )}
                </div>
                <ArrowUpRight className="h-4 w-4 mt-1 shrink-0 text-[#080808] group-hover:text-[#FE2806] arrow-ne" />
              </div>
            </a>
          ))}
        </div>
      )}
    </section>
  );
}
