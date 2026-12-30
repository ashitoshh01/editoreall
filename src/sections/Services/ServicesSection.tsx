import { useState } from 'react';
import { ArrowUpRight, Minus, Plus } from 'lucide-react';
import type { ServiceItem } from '@shared/types';
import { safeExternalHref } from '@/utils/format';

interface ServicesSectionProps {
  services: ServiceItem[];
  onStartProject: (serviceTitle?: string) => void;
}

export function ServicesSection({ services, onStartProject }: ServicesSectionProps) {
  const visible = services.filter((s) => s.published);
  const [openId, setOpenId] = useState<string | null>(visible[0]?.id ?? null);

  return (
    <section
      id="services"
      aria-label="Services"
      className="w-full px-[var(--gutter-page)] py-14 sm:py-20 lg:py-24 border-t border-[#080808]/10 scroll-mt-16 section-reveal"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-y-8 lg:gap-x-10">
        <div className="lg:col-span-4">
          <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[#FE2806]">
            Capabilities
          </p>
          <h2 className="mt-2 text-[clamp(2rem,3.8vw,3.4rem)] font-medium tracking-[-0.035em] leading-[1.05] text-[#080808]">
            What we do.
          </h2>
          <p className="mt-4 text-base text-[#454545] leading-relaxed max-w-sm">
            Video editing, 3D animation, motion design, and mixed-media visuals built around the
            story each project needs to tell.
          </p>
        </div>

        <div className="lg:col-span-8">
          <div className="border-t border-[#080808]/15 divide-y divide-[#080808]/15">
            {visible.map((service, idx) => {
              const isOpen = openId === service.id;
              const num = String(idx + 1).padStart(2, '0');
              const panelId = `service-panel-${service.id}`;

              return (
                <div key={service.id}>
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls={panelId}
                    onClick={() => setOpenId(isOpen ? null : service.id)}
                    className="group flex w-full items-center justify-between gap-4 py-5 sm:py-6 text-left cursor-pointer bg-transparent border-0"
                  >
                    <div className="flex items-baseline gap-4 sm:gap-7 min-w-0">
                      <span className="text-sm font-medium tabular-nums text-[#FE2806] shrink-0">
                        {num}.
                      </span>
                      <span className="text-[clamp(1.25rem,2.1vw,1.9rem)] font-medium tracking-[-0.025em] text-[#080808] group-hover:text-[#FE2806] transition-colors">
                        {service.title}
                      </span>
                    </div>
                    <span className="shrink-0 text-[#080808] group-hover:text-[#FE2806] transition-colors">
                      {isOpen ? (
                        <Minus className="h-5 w-5 stroke-[1.75]" />
                      ) : (
                        <Plus className="h-5 w-5 stroke-[1.75]" />
                      )}
                    </span>
                  </button>

                  {isOpen && (
                    <div id={panelId} className="pb-6 pl-9 sm:pl-14 pr-4">
                      <p className="text-base text-[#454545] leading-relaxed max-w-2xl">
                        {service.description}
                      </p>

                      {service.mediaUrl && safeExternalHref(service.mediaUrl) !== '#' && (
                        <div className="mt-4 max-w-md overflow-hidden border border-[#080808]/10">
                          <img
                            src={safeExternalHref(service.mediaUrl)}
                            alt={service.title}
                            loading="lazy"
                            className="w-full h-auto object-cover"
                          />
                        </div>
                      )}

                      <button
                        type="button"
                        onClick={() => onStartProject(service.title)}
                        className="group/btn mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-[#080808] hover:text-[#FE2806] underline underline-offset-4 cursor-pointer bg-transparent border-0 p-0 transition-colors"
                      >
                        <span>Start a project for {service.title}</span>
                        <ArrowUpRight className="h-4 w-4 arrow-ne" />
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <div className="mt-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-l-2 border-[#FE2806] pl-5 py-1">
            <p className="text-sm sm:text-base text-[#454545] max-w-xl">
              Have a creative requirement outside this list? Reach out anyway — we collaborate on
              custom concepts, hybrid formats, and experimental ideas.
            </p>
            <button
              type="button"
              onClick={() => onStartProject()}
              className="group inline-flex items-center gap-1.5 self-start sm:self-auto bg-[#080808] hover:bg-[#FE2806] text-white px-5 py-2.5 text-sm font-medium transition-colors cursor-pointer shrink-0"
            >
              <span>Start a project</span>
              <ArrowUpRight className="h-4 w-4 arrow-ne" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
