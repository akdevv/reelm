import { LuArrowUpRight, LuMonitorPlay } from "react-icons/lu";

import Skeleton from "@/components/ui/skeleton";
import Section from "@/components/ui/section";
import { tmdbImage, type CountryProviders, type TmdbTitle, type WatchProvider } from "@/lib/tmdb";

/**
 * One country, and it is this one. TMDB answers for ~130 of them; a picker over that is
 * a control nobody here would ever touch, so the archive names its country and shows the
 * one answer that applies.
 */
const COUNTRY = "IN";

/**
 * Streaming first, because it is the only row that answers "can I watch this tonight"
 * without paying. Free and ad-supported sit with it — they are the same answer with a
 * different price of admission.
 */
const ROWS = [
  { label: "Stream", keys: ["flatrate", "free", "ads"] },
  { label: "Rent", keys: ["rent"] },
  { label: "Buy", keys: ["buy"] },
] as const satisfies { label: string; keys: (keyof CountryProviders)[] }[];

/**
 * A service the title is on. Named, not just marked: half these logos are a wordless
 * glyph, and a lone sticker in the rail is a guessing game.
 *
 * Every one is a link to the same JustWatch page, because that is where the prices and
 * the actual "play" live — the block is a way out to them, not a display case.
 */
const PILL =
  "group flex min-w-0 items-center gap-2 rounded-sm border border-line-soft bg-raised/50 py-1 pr-2.5 pl-1 outline-none transition-[border-color,background-color,transform] duration-150 ease-out hover:border-line hover:bg-raised focus-visible:ring-2 focus-visible:ring-accent/50 active:scale-[0.98] motion-reduce:transition-none";

/** How many fit before the rail turns into a wall. The rest are one line of type. */
const SHOWN = 5;

const gather = (country: CountryProviders, keys: readonly (keyof CountryProviders)[]) => {
  const seen = new Map<number, WatchProvider>();
  for (const key of keys) {
    for (const provider of (country[key] as WatchProvider[] | undefined) ?? []) {
      if (!seen.has(provider.provider_id)) seen.set(provider.provider_id, provider);
    }
  }
  // TMDB's own order puts the ones people actually use first.
  return [...seen.values()].sort((a, b) => (a.display_priority ?? 99) - (b.display_priority ?? 99));
};

/**
 * Where a title is streaming, per country — JustWatch's data, by way of TMDB, riding the
 * same call the rest of the page already makes.
 *
 * The link back to JustWatch is not decoration: TMDB's terms of use require it wherever
 * this data appears, which is why the block renders nothing at all without one.
 */
export default function WhereToWatch({
  tmdb,
  loading,
}: {
  tmdb: TmdbTitle | null;
  loading: boolean;
}) {
  if (loading && !tmdb) {
    return (
      <Section title="Where to watch" icon={<LuMonitorPlay size={14} strokeWidth={2} />}>
        <div className="flex flex-col gap-2 border-t border-line-soft pt-3">
          <Skeleton className="h-9 w-full rounded-sm" />
          <Skeleton className="h-9 w-4/5 rounded-sm" />
        </div>
      </Section>
    );
  }

  const country = tmdb?.["watch/providers"]?.results?.[COUNTRY];
  const rows = ROWS.map((row) => ({
    ...row,
    providers: country ? gather(country, row.keys) : [],
  })).filter((row) => row.providers.length > 0);

  // Nothing streaming in India, or no JustWatch link to credit: the block does not appear.
  if (!country?.link || !rows.length) return null;

  return (
    <Section
      title="Where to watch"
      icon={<LuMonitorPlay size={14} strokeWidth={2} />}
      // The country belongs in the heading: it is the one condition the whole block is
      // true under, and it says so once instead of per row.
      aside={<span className="font-mono text-[11px] text-ink-3">India</span>}
    >
      <dl className="flex flex-col gap-4">
        {rows.map((row) => {
          const shown = row.providers.slice(0, SHOWN);
          const rest = row.providers.length - shown.length;

          return (
            <div key={row.label} className="border-t border-line-soft pt-3">
              <dt className="font-mono text-[10px] tracking-[0.11em] text-ink-3 uppercase">
                {row.label}
              </dt>

              {/* One to a line: the rail is 320px, and two columns cut "Amazon Prime
                  Video" in half — the name is the whole point of naming them. */}
              <dd className="mt-2.5 flex flex-col gap-1.5">
                {shown.map((provider) => (
                  <a
                    key={provider.provider_id}
                    href={country.link}
                    target="_blank"
                    rel="noreferrer"
                    className={PILL}
                  >
                    <Logo provider={provider} />
                    <span className="min-w-0 truncate text-[12.5px] text-ink-2 transition-colors duration-150 ease-out group-hover:text-ink">
                      {provider.provider_name}
                    </span>
                  </a>
                ))}

                {rest > 0 && (
                  <a
                    href={country.link}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center rounded-sm px-2.5 py-1 font-mono text-[11px] text-ink-3 outline-none transition-colors duration-150 ease-out hover:text-ink focus-visible:ring-2 focus-visible:ring-accent/50"
                  >
                    +{rest} more
                  </a>
                )}
              </dd>
            </div>
          );
        })}
      </dl>

      {/* Required by TMDB, and useful anyway — the prices live on the other end. */}
      <a
        href={country.link}
        target="_blank"
        rel="noreferrer"
        className="group mt-4 inline-flex items-center gap-1.5 font-mono text-[10px] tracking-[0.11em] text-ink-3/80 uppercase outline-none transition-colors duration-150 ease-out hover:text-ink focus-visible:text-ink"
      >
        Data by JustWatch
        <LuArrowUpRight
          size={10}
          strokeWidth={2.4}
          aria-hidden="true"
          className="flex-none opacity-55 transition-[opacity,transform] duration-150 ease-out group-hover:-translate-y-px group-hover:translate-x-px group-hover:opacity-100"
        />
      </a>
    </Section>
  );
}

/** The service's own mark — how anyone recognises it before they read the name. */
function Logo({ provider }: { provider: WatchProvider }) {
  const src = tmdbImage(provider.logo_path, "w92");

  return src ? (
    <img
      src={src}
      alt=""
      loading="lazy"
      decoding="async"
      className="size-7 flex-none rounded-[6px] object-cover ring-1 ring-ink/10"
    />
  ) : (
    <span
      aria-hidden="true"
      className="grid size-7 flex-none place-items-center rounded-[6px] bg-line font-mono text-[11px] text-ink-2"
    >
      {provider.provider_name.slice(0, 1)}
    </span>
  );
}
