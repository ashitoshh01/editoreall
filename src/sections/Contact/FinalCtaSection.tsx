import { ArrowUpRight } from 'lucide-react';

interface FinalCtaSectionProps {
  onStartProject: () => void;
}

export function FinalCtaSection({ onStartProject }: FinalCtaSectionProps) {
  return (
    <section
      aria-label="Start a project"
      className="w-full px-[var(--gutter-page)] py-20 sm:py-28 border-t border-[#080808]/10 bg-[#080808] text-white section-reveal"
    >
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-8">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[#FE2806]">
            Project Enquiries
          </p>
          <h2 className="mt-3 text-[clamp(2.4rem,5.4vw,4.8rem)] font-medium tracking-[-0.04em] leading-[1.02] text-white">
            Have something in mind?
          </h2>
        </div>

        <button
          type="button"
          onClick={onStartProject}
          className="group inline-flex items-center gap-2 self-start md:self-auto bg-[#FE2806] hover:bg-[#E02204] text-white px-7 py-4 text-lg font-medium tracking-[-0.015em] rounded-none transition-colors cursor-pointer whitespace-nowrap"
        >
          <span>Start a project</span>
          <ArrowUpRight className="h-5 w-5 arrow-ne" />
        </button>
      </div>
    </section>
  );
}
