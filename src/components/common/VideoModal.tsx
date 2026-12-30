import { useEffect, useRef } from 'react';
import { ArrowUpRight, Film, X } from 'lucide-react';
import type { PortfolioItem } from '@shared/types';
import { safeExternalHref } from '@/utils/format';

interface VideoModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  videoUrl: string;
  posterUrl?: string;
  externalUrl?: string;
  fallbackItems?: PortfolioItem[];
  onStartProject?: (subject?: string) => void;
  restoreFocusRef?: React.RefObject<HTMLElement | null>;
}

export function VideoModal({
  open,
  onClose,
  title,
  description,
  videoUrl,
  posterUrl,
  externalUrl,
  fallbackItems = [],
  onStartProject,
  restoreFocusRef,
}: VideoModalProps) {
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!open) return;
    previousFocusRef.current = document.activeElement as HTMLElement | null;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const timer = window.setTimeout(() => {
      closeBtnRef.current?.focus();
    }, 20);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
      if (e.key === ' ' && videoRef.current && document.activeElement?.tagName !== 'BUTTON') {
        e.preventDefault();
        if (videoRef.current.paused) {
          videoRef.current.play().catch(() => {});
        } else {
          videoRef.current.pause();
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);

    return () => {
      window.clearTimeout(timer);
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
      if (videoRef.current) {
        videoRef.current.pause();
        videoRef.current.currentTime = 0;
      }
      const target = restoreFocusRef?.current ?? previousFocusRef.current;
      target?.focus?.();
    };
  }, [open, onClose, restoreFocusRef]);

  if (!open) return null;

  const hasVideo = Boolean(videoUrl && safeExternalHref(videoUrl) !== '#');

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/88 p-4 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative w-full max-w-5xl bg-[#0B0B0B] text-white border border-white/15">
        <div className="flex items-center justify-between gap-4 border-b border-white/12 px-5 py-3.5">
          <div className="min-w-0">
            <h2 className="truncate text-base sm:text-lg font-medium tracking-[-0.02em]">
              {title}
            </h2>
          </div>
          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            aria-label="Close video modal"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center text-white/80 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="relative bg-black">
          {hasVideo ? (
            <video
              ref={videoRef}
              src={safeExternalHref(videoUrl)}
              poster={posterUrl || undefined}
              controls
              autoPlay
              playsInline
              preload="metadata"
              className="aspect-video w-full bg-black object-contain"
            />
          ) : (
            <div className="px-6 py-14 sm:px-10 sm:py-16 text-left">
              <div className="inline-flex items-center gap-2 text-[#FE2806] text-xs font-semibold uppercase tracking-[0.08em] mb-4">
                <Film className="h-4 w-4" />
                <span>Showreel video not yet uploaded</span>
              </div>
              <h3 className="text-2xl sm:text-3xl font-medium tracking-[-0.03em] text-white max-w-xl">
                Our full studio reel is being updated.
              </h3>
              <p className="mt-3 text-sm sm:text-base text-white/70 max-w-xl leading-relaxed">
                {description ||
                  'In the meantime, explore our featured work below or visit @editoreall on Instagram to view published edits and reels.'}
              </p>

              {fallbackItems.length > 0 && (
                <div className="mt-8 grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {fallbackItems.slice(0, 3).map((item) => (
                    <a
                      key={item.id}
                      href={safeExternalHref(item.externalUrl || 'https://www.instagram.com/editoreall/')}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="group block border border-white/15 p-2.5 hover:border-[#FE2806] transition-colors"
                    >
                      <div className="aspect-[4/3] overflow-hidden bg-white/5 mb-2.5">
                        <img
                          src={item.thumbnailUrl}
                          alt={item.title}
                          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                        />
                      </div>
                      <div className="flex items-center justify-between gap-2 text-sm font-medium text-white">
                        <span className="truncate">{item.title}</span>
                        <ArrowUpRight className="h-4 w-4 shrink-0 text-[#FE2806] arrow-ne" />
                      </div>
                    </a>
                  ))}
                </div>
              )}

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <a
                  href={safeExternalHref(externalUrl || 'https://www.instagram.com/editoreall/')}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 bg-[#FE2806] hover:bg-[#E02204] text-white px-5 py-2.5 text-sm font-medium transition-colors"
                >
                  <span>View on Instagram</span>
                  <ArrowUpRight className="h-4 w-4 arrow-ne" />
                </a>
                {onStartProject && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onStartProject(title);
                    }}
                    className="inline-flex items-center gap-2 border border-white/30 hover:border-white text-white px-5 py-2.5 text-sm font-medium transition-colors cursor-pointer bg-transparent"
                  >
                    <span>Start a project</span>
                    <ArrowUpRight className="h-4 w-4 arrow-ne" />
                  </button>
                )}
              </div>
            </div>
          )}
        </div>

        {hasVideo && (description || externalUrl || onStartProject) && (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-t border-white/12 px-5 py-4">
            <p className="text-sm text-white/75 max-w-2xl">{description}</p>
            <div className="flex items-center gap-3 shrink-0">
              {externalUrl && safeExternalHref(externalUrl) !== '#' && (
                <a
                  href={safeExternalHref(externalUrl)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-white hover:text-[#FE2806] transition-colors"
                >
                  <span>Open link</span>
                  <ArrowUpRight className="h-4 w-4 arrow-ne" />
                </a>
              )}
              {onStartProject && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onStartProject(title);
                  }}
                  className="inline-flex items-center gap-1.5 bg-[#FE2806] hover:bg-[#E02204] text-white px-4 py-2 text-sm font-medium transition-colors cursor-pointer"
                >
                  <span>Start a project</span>
                  <ArrowUpRight className="h-4 w-4 arrow-ne" />
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
