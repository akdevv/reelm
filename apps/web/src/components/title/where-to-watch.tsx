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

const gather = (country: CountryProviders, keys: readonly (keyof CountryProviders)[]) => {
  const seen = new Map<number, WatchProvider>();
  for (const key of keys) {
    for (const provider of (country[key] as WatchProvider[] | undefined) ?? []) {
      if (!seen.has(provider.provider_id)) seen.set(provider.provider_id, provider);
    }
  }
  return [...seen.values()];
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
        <div className="flex gap-2 border-t border-line-soft pt-3">
          {Array.from({ length: 4 }, (_, i) => (
            <Skeleton key={i} className="size-9 rounded-[7px]" />
          ))}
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
    <Section title="Where to watch" icon={<LuMonitorPlay size={14} strokeWidth={2} />}>
      <dl className="flex flex-col gap-3.5">
        {rows.map((row) => (
          <div key={row.label} className="border-t border-line-soft pt-2.5">
            <dt className="font-mono text-[10px] tracking-[0.11em] text-ink-3 uppercase">
              {row.label}
            </dt>
            <dd className="mt-2 flex flex-wrap gap-2">
              {row.providers.map((provider) => (
                <Logo key={provider.provider_id} provider={provider} />
              ))}
            </dd>
          </div>
        ))}
      </dl>

      {/* Required by TMDB, and useful anyway — the prices live on the other end. */}
      <a
        href={country.link}
        target="_blank"
        rel="noreferrer"
        className="group mt-3.5 inline-flex items-center gap-1.5 font-mono text-[10.5px] tracking-[0.11em] text-ink-3 uppercase outline-none transition-colors duration-150 ease-out hover:text-ink focus-visible:text-ink"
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

/** The service's own mark, which is how anyone recognises it — the name is the alt text. */
function Logo({ provider }: { provider: WatchProvider }) {
  const src = tmdbImage(provider.logo_path, "w92");

  return src ? (
    <img
      src={src}
      alt={provider.provider_name}
      title={provider.provider_name}
      loading="lazy"
      className="size-9 rounded-[7px] object-cover ring-1 ring-ink/10"
    />
  ) : (
    <span className="grid h-9 place-items-center rounded-[7px] bg-raised px-2 text-[11px] text-ink-2 ring-1 ring-ink/10">
      {provider.provider_name}
    </span>
  );
}
