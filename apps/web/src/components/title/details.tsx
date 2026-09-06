import type { ItemDetail } from "@reelm/shared";
import type { ReactNode } from "react";
import { LuInfo } from "react-icons/lu";

import { runtime } from "@/lib/item";
import Section from "@/components/ui/section";
import { FactsSkeleton } from "@/components/title/skeleton";
import { money, type TmdbTitle } from "@/lib/tmdb";

const date = (value: string | null | undefined) => {
  if (!value) return null;
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime())
    ? value
    : parsed.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
};

/**
 * The same bay the crew is laid out in: a hairline, the label under it, the value under
 * that. Most of these are three or four characters, so two to a row leaves the rail half
 * as tall and reads no harder — the long ones take the full width and say so themselves.
 */
function Fact({ label, wide, children }: { label: string; wide?: boolean; children: ReactNode }) {
  return (
    <div className={`min-w-0 border-t border-line-soft pt-2.5 ${wide ? "col-span-2" : ""}`}>
      <dt className="font-mono text-[10px] tracking-[0.11em] text-ink-3 uppercase">{label}</dt>
      <dd className="mt-1.5 text-[13px] leading-snug text-ink-2">{children}</dd>
    </div>
  );
}

/** Everything TMDB knows that isn't a person or a paragraph. */
export default function Details({
  detail,
  tmdb,
  loading,
}: {
  detail: ItemDetail;
  tmdb: TmdbTitle | null;
  loading: boolean;
}) {
  const { meta } = detail;
  const show = detail.type === "show";

  const minutes = meta?.runtime ?? tmdb?.runtime ?? tmdb?.episode_run_time?.[0] ?? null;
  const language =
    tmdb?.spoken_languages?.[0]?.english_name ?? meta?.language?.toUpperCase() ?? null;
  const country = tmdb?.production_countries?.[0]?.name ?? null;
  const status = tmdb?.status ?? meta?.tmdbStatus ?? null;

  // Films are counted in money, shows in episodes. Neither sheet wants the other's rows.
  const budget = money(tmdb?.budget);
  const revenue = money(tmdb?.revenue);
  const studios = (tmdb?.production_companies ?? []).slice(0, 3).map((company) => company.name);
  const networks = (tmdb?.networks ?? []).slice(0, 2).map((network) => network.name);
  const seasons = tmdb?.number_of_seasons ?? detail.seasons?.length ?? null;
  const episodes = tmdb?.number_of_episodes ?? null;

  const released = date(meta?.releaseDate ?? (show ? tmdb?.first_air_date : tmdb?.release_date));
  const lastAired = date(tmdb?.last_air_date);

  return (
    <Section title="Details" icon={<LuInfo size={14} strokeWidth={2} />}>
      <dl className="grid grid-cols-2 gap-x-5 gap-y-3.5">
        {show && seasons !== null && <Fact label="Seasons">{seasons.toLocaleString()}</Fact>}
        {show && episodes !== null && <Fact label="Episodes">{episodes.toLocaleString()}</Fact>}

        {minutes && <Fact label={show ? "Episode" : "Runtime"}>{runtime(minutes)}</Fact>}
        {released && <Fact label={show ? "First aired" : "Released"}>{released}</Fact>}
        {show && lastAired && <Fact label="Last aired">{lastAired}</Fact>}
        {status && <Fact label="Status">{status}</Fact>}
        {language && <Fact label="Language">{language}</Fact>}
        {country && (
          <Fact label="Country" wide>
            {country}
          </Fact>
        )}

        {/* The money, the network and the studios only ever come from the live call. */}
        {loading && !tmdb ? (
          <FactsSkeleton cells={3} />
        ) : show ? (
          networks.length > 0 && (
            <Fact label="Network" wide>
              {networks.join(", ")}
            </Fact>
          )
        ) : (
          <>
            {budget && <Fact label="Budget">{budget}</Fact>}
            {revenue && <Fact label="Revenue">{revenue}</Fact>}
            {studios.length > 0 && (
              <Fact label="Studio" wide>
                {studios.join(", ")}
              </Fact>
            )}
          </>
        )}

        {/* A preview carries no added date, because it is not added. */}
        {detail.addedAt && (
          <Fact label="Added" wide>
            {date(detail.addedAt)}
          </Fact>
        )}
      </dl>
    </Section>
  );
}
