import type { IconType } from "react-icons";
import {
  LuBookOpen,
  LuBriefcase,
  LuCamera,
  LuLightbulb,
  LuClapperboard,
  LuMegaphone,
  LuMusic,
  LuPen,
  LuScissors,
  LuScrollText,
} from "react-icons/lu";

import Section from "@/components/ui/section";
import { CrewSkeleton } from "@/components/title/skeleton";
import { keyCrew, type TmdbTitle } from "@/lib/tmdb";

const CREW_ICON = <LuClapperboard size={14} strokeWidth={2} />;

/** TMDB job titles mapped to short credits, each with an icon. */
const JOBS: Record<string, { label: string; icon: IconType }> = {
  Creator: { label: "Creator", icon: LuLightbulb },
  Director: { label: "Director", icon: LuMegaphone },
  "Executive Producer": { label: "Exec. producer", icon: LuBriefcase },
  Screenplay: { label: "Screenplay", icon: LuScrollText },
  Writer: { label: "Writer", icon: LuPen },
  Story: { label: "Story", icon: LuBookOpen },
  "Director of Photography": { label: "Photography", icon: LuCamera },
  "Original Music Composer": { label: "Music", icon: LuMusic },
  Editor: { label: "Editor", icon: LuScissors },
  Producer: { label: "Producer", icon: LuBriefcase },
};

/** Who directed, wrote, shot, scored and edited it. */
export default function Crew({ tmdb, loading }: { tmdb: TmdbTitle | null; loading: boolean }) {
  if (loading && !tmdb) {
    return (
      <Section title="Crew" icon={CREW_ICON}>
        <CrewSkeleton />
      </Section>
    );
  }

  const crew = keyCrew(tmdb);
  if (crew.length === 0) return null;

  return (
    <Section title="Crew" icon={CREW_ICON}>
      {/* The director takes a double cell in larger type; everyone else takes one. */}
      <dl className="grid gap-x-8 gap-y-4 sm:grid-cols-2 lg:grid-cols-4">
        {crew.map(({ job, names }) => {
          const { label, icon: Icon } = JOBS[job] ?? { label: job, icon: LuClapperboard };
          // Films credit a director, shows a creator; whichever leads takes the double
          // cell.
          const lead = job === "Director" || job === "Creator";

          return (
            <div
              key={job}
              className={`min-w-0 border-t border-line-soft pt-3 ${lead ? "sm:col-span-2" : ""}`}
            >
              <dt className="flex items-center gap-1.5 font-mono text-[10px] tracking-[0.11em] text-ink-3 uppercase">
                <Icon size={11} strokeWidth={2.2} aria-hidden="true" className="flex-none" />
                {label}
              </dt>
              <dd
                className={`mt-1.5 leading-snug ${
                  lead
                    ? "text-[17px] font-medium tracking-[-0.01em] text-ink"
                    : "text-[13px] text-ink-2"
                }`}
              >
                {names.join(", ")}
              </dd>
            </div>
          );
        })}
      </dl>
    </Section>
  );
}
