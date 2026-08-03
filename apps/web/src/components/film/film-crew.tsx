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

import FilmSection from "@/components/film/film-section";
import { CrewSkeleton } from "@/components/film/skeletons";
import { keyCrew, type TmdbFilm } from "@/lib/tmdb";

const CREW_ICON = <LuClapperboard size={14} strokeWidth={2} />;

/**
 * TMDB's job titles are database keys, not credits: "Original Music Composer" is what a
 * form field is called, "Music" is what the card says. Each one carries a mark, because
 * a column of identical mono labels is a column you read left-to-right one line at a
 * time — a megaphone and a pair of scissors you find without reading at all.
 */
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

/** The names on the poster: who directed, wrote, shot, scored and cut it. */
export default function FilmCrew({ film, loading }: { film: TmdbFilm | null; loading: boolean }) {
  if (loading && !film) {
    return (
      <FilmSection title="Crew" icon={CREW_ICON}>
        <CrewSkeleton />
      </FilmSection>
    );
  }

  const crew = keyCrew(film);
  if (crew.length === 0) return null;

  return (
    <FilmSection title="Crew" icon={CREW_ICON}>
      {/* Uneven cells over a hairline grid: the director takes a double bay and sets in
          larger type, everyone else takes one. Eight equal boxes said the editor and the
          person whose film it is were the same size of fact, which is the one thing a
          crew list should never say. No border round the outside — the rules already
          hold it together, and a card would only draw a box around a box. */}
      <dl className="grid gap-x-8 gap-y-4 sm:grid-cols-2 lg:grid-cols-4">
        {crew.map(({ job, names }) => {
          const { label, icon: Icon } = JOBS[job] ?? { label: job, icon: LuClapperboard };
          // Films are credited to a director, shows to a creator; whichever the
          // title has leads, and takes the double bay.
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
    </FilmSection>
  );
}
