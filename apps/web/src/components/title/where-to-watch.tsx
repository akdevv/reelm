import { LuArrowUpRight, LuMonitorPlay } from "react-icons/lu";

import Section from "@/components/ui/section";
import Skeleton from "@/components/ui/skeleton";
import { CAPTION } from "@/components/ui/label";
import { tmdbImage, type CountryProviders, type TmdbTitle, type WatchProvider } from "@/lib/tmdb";

/** One country only: ours. TMDB covers ~130. */
const COUNTRY = "IN";

/** Free, ads and subscription all count as streaming. */
const STREAM = ["flatrate", "free", "ads"] as const;

const KINDS = { rent: "Rent", buy: "Buy" } as const;

const gather = (country: CountryProviders, keys: readonly (keyof CountryProviders)[]) => {
  const seen = new Map<number, WatchProvider>();
  for (const key of keys) {
    for (const provider of (country[key] as WatchProvider[] | undefined) ?? []) {
      if (!seen.has(provider.provider_id)) seen.set(provider.provider_id, provider);
    }
  }
  // TMDB's priority order.
  return [...seen.values()].sort((a, b) => (a.display_priority ?? 99) - (b.display_priority ?? 99));
};

/** Rent and buy are merged into one row of logos, each saying which it offers. */
function paidAt(country: CountryProviders) {
  const offers = new Map<number, { provider: WatchProvider; how: string[] }>();
  for (const key of ["rent", "buy"] as const) {
    for (const provider of country[key] ?? []) {
      const found = offers.get(provider.provider_id) ?? { provider, how: [] };
      found.how.push(KINDS[key]);
      offers.set(provider.provider_id, found);
    }
  }
  return [...offers.values()].sort(
    (a, b) => (a.provider.display_priority ?? 99) - (b.provider.display_priority ?? 99),
  );
}

/**
 * Where it's streaming (JustWatch data via TMDB). Streaming gets names; rent/buy get
 * logos. TMDB requires the JustWatch link, so nothing renders without one.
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
        <div className="flex flex-col gap-2.5 border-t border-line-soft pt-3">
          <Skeleton className="h-6 w-40" />
          <Skeleton className="h-6 w-28" />
        </div>
      </Section>
    );
  }

  const country = tmdb?.["watch/providers"]?.results?.[COUNTRY];
  if (!country?.link) return null;

  const streaming = gather(country, STREAM);
  const paid = paidAt(country);
  if (!streaming.length && !paid.length) return null;

  // "Rent", "Buy" or "Rent or buy", from what's actually offered.
  const paidLabel = [...new Set(paid.flatMap((offer) => offer.how))].join(" or ");

  return (
    <Section
      title="Where to watch"
      icon={<LuMonitorPlay size={14} strokeWidth={2} />}
      aside={<span className="font-mono text-[11px] text-ink-3">India</span>}
    >
      <div className="border-t border-line-soft pt-2.5">
        {streaming.length > 0 && (
          <ul className="-mx-2 flex flex-col">
            {streaming.map((provider) => (
              <li key={provider.provider_id}>
                <a
                  href={country.link}
                  target="_blank"
                  rel="noreferrer"
                  className="group flex items-center gap-2.5 rounded-[6px] px-2 py-1.5 outline-none transition-colors duration-150 ease-out hover:bg-raised/60 focus-visible:ring-2 focus-visible:ring-accent/50"
                >
                  <Logo provider={provider} />
                  <span className="min-w-0 truncate text-[13px] text-ink-2 transition-colors duration-150 ease-out group-hover:text-ink">
                    {provider.provider_name}
                  </span>
                  <LuArrowUpRight
                    size={12}
                    strokeWidth={2.2}
                    aria-hidden="true"
                    className="ml-auto flex-none text-ink-3 opacity-0 transition-opacity duration-150 ease-out group-hover:opacity-100 group-focus-visible:opacity-100 motion-reduce:transition-none"
                  />
                </a>
              </li>
            ))}
          </ul>
        )}

        {paid.length > 0 && (
          <div
            className={`flex flex-wrap items-center justify-between gap-x-3 gap-y-2 ${
              streaming.length ? "mt-2.5 border-t border-line-soft pt-3" : ""
            }`}
          >
            <span className={CAPTION}>{paidLabel}</span>

            <div className="flex flex-wrap items-center justify-end gap-1">
              {paid.map(({ provider, how }) => (
                <a
                  key={provider.provider_id}
                  href={country.link}
                  target="_blank"
                  rel="noreferrer"
                  title={`${provider.provider_name} — ${how.join(" or ").toLowerCase()}`}
                  aria-label={`${provider.provider_name}, ${how.join(" or ").toLowerCase()}`}
                  className="rounded-[7px] p-1 opacity-75 max-sm:p-1.5 outline-none transition-opacity duration-150 ease-out hover:opacity-100 focus-visible:opacity-100 focus-visible:ring-2 focus-visible:ring-accent/50 motion-reduce:transition-none"
                >
                  {/* The link is labelled, so the logo is decorative. */}
                  <Logo provider={provider} />
                </a>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Required by TMDB. */}
      <a
        href={country.link}
        target="_blank"
        rel="noreferrer"
        className="group mt-3 inline-flex items-center gap-1.5 font-mono text-[10px] tracking-[0.11em] text-ink-3/70 uppercase outline-none transition-colors duration-150 ease-out hover:text-ink-3 focus-visible:text-ink-3"
      >
        Data by JustWatch
        <LuArrowUpRight
          size={9}
          strokeWidth={2.4}
          aria-hidden="true"
          className="flex-none transition-transform duration-150 ease-out group-hover:-translate-y-px group-hover:translate-x-px motion-reduce:transition-none"
        />
      </a>
    </Section>
  );
}

/** The service's logo. Decorative: the row or link names it. */
function Logo({ provider }: { provider: WatchProvider }) {
  const src = tmdbImage(provider.logo_path, "w92");

  return src ? (
    <img
      src={src}
      alt=""
      loading="lazy"
      decoding="async"
      className="size-6 flex-none rounded-[5px] object-cover ring-1 ring-ink/10"
    />
  ) : (
    <span
      aria-hidden="true"
      className="grid size-6 flex-none place-items-center rounded-[5px] bg-line font-mono text-[10px] text-ink-2"
    >
      {provider.provider_name.slice(0, 1)}
    </span>
  );
}
