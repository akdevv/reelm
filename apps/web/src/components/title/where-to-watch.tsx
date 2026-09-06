import { useState } from "react";
import { LuArrowUpRight, LuMonitorPlay } from "react-icons/lu";

import Skeleton from "@/components/ui/skeleton";
import Section from "@/components/ui/section";
import {
  countryName,
  guessCountry,
  providerCountries,
  tmdbImage,
  type CountryProviders,
  type TmdbTitle,
  type WatchProvider,
} from "@/lib/tmdb";

/** The country you last looked at, so the picker is answered once and not per title. */
const REMEMBERED = "reelm:watch-country";

const read = () => {
  try {
    return localStorage.getItem(REMEMBERED) ?? "";
  } catch {
    return "";
  }
};

const remember = (code: string) => {
  try {
    localStorage.setItem(REMEMBERED, code);
  } catch {
    // A browser with storage off still gets a working picker, just a forgetful one.
  }
};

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
  const countries = providerCountries(tmdb);
  // What was chosen on this page, if anything. The country is otherwise derived rather
  // than stored: the payload only lands on a later render, and an effect that copied it
  // into state would be a second source of truth for a value already in hand.
  const [chosen, setChosen] = useState(read);
  const picked = countries.includes(chosen) ? chosen : guessCountry(countries);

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

  const country = tmdb?.["watch/providers"]?.results?.[picked];
  const rows = ROWS.map((row) => ({
    ...row,
    providers: country ? gather(country, row.keys) : [],
  })).filter((row) => row.providers.length > 0);

  // No answer for this country, or no JustWatch link to credit: the block does not appear.
  if (!country?.link || !rows.length) return null;

  const change = (code: string) => {
    setChosen(code);
    remember(code);
  };

  return (
    <Section
      title="Where to watch"
      icon={<LuMonitorPlay size={14} strokeWidth={2} />}
      aside={
        // Native select: one control the platform draws better than we would, and there
        // are ~90 countries in the list.
        <select
          aria-label="Country"
          value={picked}
          onChange={(event) => change(event.target.value)}
          className="max-w-38 cursor-pointer truncate rounded-[5px] border border-line-soft bg-surface px-1.5 py-1 font-mono text-[11px] text-ink-3 outline-none transition-colors duration-150 ease-out hover:border-line hover:text-ink focus-visible:border-ink-3 [&>option]:font-sans [&>option]:text-ink"
        >
          {countries.map((code) => (
            <option key={code} value={code}>
              {countryName(code)}
            </option>
          ))}
        </select>
      }
    >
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
