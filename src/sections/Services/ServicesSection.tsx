import { ArrowUpRight } from 'lucide-react';
import type { ServiceItem } from '@shared/types';
import { DEFAULT_SERVICES } from '@/config/defaults';

interface ServicesSectionProps {
  services: ServiceItem[];
  onStartProject: (serviceTitle?: string) => void;
}

interface DisciplinePillar {
  number: string;
  title: string;
  summary: string;
  capabilities: string[];
}

const CORE_PILLARS: DisciplinePillar[] = [
  {
    number: '01',
    title: 'Editing & Film',
    summary:
      'Narrative pacing, sound design, and color grading built for retention across campaigns and social feeds.',
    capabilities: ['Video Editing', 'Commercial & Brand Films', 'Social Media Content'],
  },
  {
    number: '02',
    title: '3D & Environments',
    summary:
      'Bespoke 3D worlds, product sequences, and character animation crafted from concept to final render.',
    capabilities: ['3D Animation', '3D Environments & Modelling'],
  },
  {
    number: '03',
    title: 'Music Visuals',
    summary:
      'Visualizers, full music videos, and kinetic typographic lyric films shaped around each track’s mood.',
    capabilities: ['Music Videos & Visualizers', 'Lyric Videos'],
  },
  {
    number: '04',
    title: 'Motion & Mixed Media',
    summary:
      'Tactile papercraft portraits, 3D collage, motion graphics, and custom briefs that break standard templates.',
    capabilities: ['Motion Graphics', 'Papercraft & Mixed Media', 'Custom Creative Projects'],
  },
];

function isDefaultServicesList(services: ServiceItem[]): boolean {
  const defaultIds = new Set(DEFAULT_SERVICES.map((s) => s.id));
  return services.length === DEFAULT_SERVICES.length && services.every((s) => defaultIds.has(s.id));
}

export function ServicesSection({ services, onStartProject }: ServicesSectionProps) {
  const visible = services.filter((s) => s.published);
  const usePillars = visible.length === 0 || isDefaultServicesList(visible);

  return (
    <section
      id="services"
      aria-label="Services"
      className="w-full px-[var(--gutter-page)] py-14 sm:py-20 lg:py-24 border-t border-[#080808]/10 scroll-mt-16 section-reveal"
    >
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10 sm:mb-12">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[#FE2806]">
            Capabilities
          </p>
          <h2 className="mt-2 text-[clamp(2rem,3.8vw,3.4rem)] font-medium tracking-[-0.035em] leading-[1.05] text-[#080808]">
            What we do.
          </h2>
        </div>
        <p className="text-sm sm:text-base text-[#454545] leading-relaxed max-w-md">
          Four core disciplines covering everything from quick social edits to full 3D worlds and
          one-off custom concepts.
        </p>
      </div>

      {usePillars ? (
        <div className="grid grid-cols-1 md:grid-cols-2 border-t border-[#080808]/15">
          {CORE_PILLARS.map((pillar, idx) => {
            const isRightCol = idx % 2 === 1;
            return (
              <div
                key={pillar.number}
                className={`group flex flex-col justify-between py-7 sm:py-9 border-b border-[#080808]/15 ${
                  isRightCol ? 'md:pl-9 lg:pl-12 md:border-l md:border-l-[#080808]/15' : 'md:pr-9 lg:pr-12'
                }`}
              >
                <div>
                  <div className="flex items-baseline justify-between gap-4">
                    <div className="flex items-baseline gap-4">
                      <span className="text-sm font-semibold tabular-nums text-[#FE2806]">
                        {pillar.number}.
                      </span>
                      <h3 className="text-[clamp(1.35rem,2.2vw,2rem)] font-medium tracking-[-0.03em] text-[#080808]">
                        {pillar.title}
                      </h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => onStartProject(pillar.title)}
                      aria-label={`Start a project for ${pillar.title}`}
                      className="inline-flex h-8 w-8 shrink-0 items-center justify-center text-[#080808] hover:text-[#FE2806] transition-colors cursor-pointer bg-transparent border-0 p-0"
                    >
                      <ArrowUpRight className="h-5 w-5 arrow-ne" />
                    </button>
                  </div>

                  <p className="mt-3 text-sm sm:text-base text-[#454545] leading-relaxed max-w-lg pl-8 sm:pl-9">
                    {pillar.summary}
                  </p>
                </div>

                <div className="mt-5 pl-8 sm:pl-9 flex flex-wrap gap-x-2 gap-y-2">
                  {pillar.capabilities.map((cap) => (
                    <button
                      key={cap}
                      type="button"
                      onClick={() => onStartProject(cap)}
                      className="text-xs font-medium text-[#080808] border border-[#080808]/20 px-2.5 py-1 hover:border-[#FE2806] hover:text-[#FE2806] transition-colors cursor-pointer bg-transparent rounded-none"
                    >
                      {cap}
                    </button>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 border-t border-[#080808]/15">
          {visible.map((service, idx) => {
            const isRightCol = idx % 2 === 1;
            const num = String(idx + 1).padStart(2, '0');
            return (
              <div
                key={service.id}
                className={`group flex flex-col justify-between py-6 sm:py-8 border-b border-[#080808]/15 ${
                  isRightCol ? 'md:pl-9 lg:pl-12 md:border-l md:border-l-[#080808]/15' : 'md:pr-9 lg:pr-12'
                }`}
              >
                <div>
                  <div className="flex items-baseline justify-between gap-4">
                    <div className="flex items-baseline gap-4 min-w-0">
                      <span className="text-sm font-semibold tabular-nums text-[#FE2806] shrink-0">
                        {num}.
                      </span>
                      <h3 className="text-[clamp(1.25rem,1.9vw,1.7rem)] font-medium tracking-[-0.025em] text-[#080808]">
                        {service.title}
                      </h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => onStartProject(service.title)}
                      aria-label={`Start a project for ${service.title}`}
                      className="inline-flex h-8 w-8 shrink-0 items-center justify-center text-[#080808] hover:text-[#FE2806] transition-colors cursor-pointer bg-transparent border-0 p-0"
                    >
                      <ArrowUpRight className="h-5 w-5 arrow-ne" />
                    </button>
                  </div>
                  <p className="mt-2.5 text-sm sm:text-base text-[#454545] leading-relaxed pl-8 sm:pl-9">
                    {service.description}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <div className="mt-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-l-2 border-[#FE2806] pl-5 py-1">
        <p className="text-sm sm:text-base text-[#454545] max-w-xl">
          Have something outside these categories? Share it anyway — every brief is shaped around
          your specific vision.
        </p>
        <button
          type="button"
          onClick={() => onStartProject()}
          className="group inline-flex items-center gap-1.5 self-start sm:self-auto bg-[#080808] hover:bg-[#FE2806] text-white px-5 py-2.5 text-sm font-medium transition-colors cursor-pointer shrink-0 rounded-none"
        >
          <span>Start a project</span>
          <ArrowUpRight className="h-4 w-4 arrow-ne" />
        </button>
      </div>
    </section>
  );
}
