import type { ReactNode } from "react";
import { LuBraces, LuCheck, LuSearch, LuServer, LuSheet } from "react-icons/lu";

import Avatar from "@/components/common/avatar";
import Poster from "@/components/common/poster";
import { Ticket } from "@/components/landing/pieces";
import { art, type ShowcaseTitle } from "@/lib/showcase";

/** Hours by month for the sample chart, peaking in December. */
const MONTHS = [38, 52, 44, 61, 47, 35, 58, 72, 49, 66, 81, 100];
const INITIALS = ["J", "F", "M", "A", "M", "J", "J", "A", "S", "O", "N", "D"];

/** Streaming service logos from TMDB's image CDN; no key needed. */
const LOGO = "https://image.tmdb.org/t/p/w92";

const STREAM = [
  ["Netflix", "/rK1KljqmbvO9HQa1PBFLILWah72.png"],
  ["JioHotstar", "/ledoS6EgdjTNq8F1e6wubUQer18.png"],
  ["Apple TV", "/qdEGArH3lKfFnAtYXMkSYk5wxuG.png"],
  ["Prime Video", "/jn6TLbtaTZntTRX9UYucHJvpQx1.png"],
];

/** Landing features: two full-width spreads, then six smaller ones three across. */
export default function Showcase() {
  return (
    <section id="what" className="mx-auto max-w-6xl scroll-mt-10 pt-24 pb-20 max-sm:py-14">
      <header className="max-w-[64ch] text-pretty">
        <h2 className="font-display text-[clamp(40px,5.4vw,68px)] leading-[0.98] tracking-[-0.025em] text-ink">
          A ledger, not a feed<span className="text-accent-text">.</span>
        </h2>
        <p className="mt-5 text-[17px] leading-relaxed text-ink-2 max-sm:text-[15.5px]">
          Everything here is yours: what you watched, what you made of it, and how far into
          something you got. When it does suggest something, it works from your own scores and your
          friends&apos;, not from what anyone else is paid to show you.
        </p>
      </header>

      <Spread
        title="Score it, or don't"
        copy="A status, a thumb, a score out of ten, tags in your own words, and a note nobody else reads. Every field is optional."
      >
        <Ticket
          title="Parasite"
          facts="2019 · 2h 13m"
          score={9}
          note="The stairs. Every single time."
          tags={["thriller", "rewatch"]}
        />
      </Spread>

      <Spread
        title="Hours, counted properly"
        copy="Runtimes for films, per-season minutes for shows, and a part-watched season counted pro rata. The total is the real one."
      >
        <div className="w-full max-w-[540px]">
          <dl className="grid grid-cols-3 gap-6">
            {[
              ["Hours", "1,333"],
              ["Titles", "270"],
              ["Episodes", "1,392"],
            ].map(([label, value]) => (
              <div key={label}>
                <dt className="text-[12.5px] text-ink-3">{label}</dt>
                <dd className="mt-1.5 font-display text-[46px] leading-none tracking-[-0.02em] text-ink tabular-nums max-sm:text-[34px]">
                  {value}
                </dd>
              </div>
            ))}
          </dl>

          <div aria-hidden="true" className="mt-8 border-b border-line pb-0">
            <div className="flex h-24 items-end gap-2">
              {MONTHS.map((height, i) => (
                <span
                  key={i}
                  style={{ height: `${height}%` }}
                  className={`flex-1 rounded-t-[2px] ${
                    i === MONTHS.length - 1 ? "bg-accent" : "bg-ink/14"
                  }`}
                />
              ))}
            </div>
          </div>
          <div aria-hidden="true" className="mt-2 flex gap-2">
            {INITIALS.map((letter, i) => (
              <span
                key={i}
                className={`flex-1 text-center font-mono text-[11px] ${
                  i === INITIALS.length - 1 ? "text-accent-text" : "text-ink-3"
                }`}
              >
                {letter}
              </span>
            ))}
          </div>
        </div>
      </Spread>

      <div className="grid grid-cols-1 border-t border-line sm:grid-cols-2 lg:grid-cols-3">
        <Entry
          title="It knows the episode you're on"
          copy="Log episodes as you go. The front page keeps the count, down to the next one."
        >
          <ul className="flex flex-col gap-3">
            {(
              [
                ["Breaking Bad", "S3 E5", 39, "24 of 62"],
                ["Chernobyl", "S1 E4", 60, "3 of 5"],
              ] as const
            ).map(([title, next, done, count]) => (
              <li key={title} className="flex items-center gap-3.5">
                <Poster
                  path={art(title)}
                  title={title}
                  size="w185"
                  monogram="text-[9px]"
                  className="w-9 flex-none rounded-[5px] ring-1 ring-ink/10"
                />
                <div className="min-w-0 flex-1">
                  <p className="flex items-baseline justify-between gap-3 text-[14px] text-ink">
                    <span className="truncate">{title}</span>
                    <span className="flex-none font-mono text-[11.5px] text-accent-text">
                      {next}
                    </span>
                  </p>
                  <span aria-hidden="true" className="mt-2 block h-[3px] rounded-full bg-line">
                    <span
                      style={{ width: `${done}%` }}
                      className="block h-full overflow-hidden rounded-full bg-accent after:block after:size-full after:-translate-x-full after:bg-linear-to-r after:from-transparent after:via-white/65 after:to-transparent motion-safe:group-hover/entry:after:translate-x-full motion-safe:group-hover/entry:after:transition-transform motion-safe:group-hover/entry:after:duration-700"
                    />
                  </span>
                  <p className="mt-1.5 font-mono text-[11px] text-ink-3">{count}</p>
                </div>
              </li>
            ))}
          </ul>
        </Entry>

        <Entry
          title="Shelves you fill by hand"
          copy="Keep a list to yourself, open it to friends, or let them add to it."
        >
          <ul className="flex flex-col gap-3">
            {[
              {
                name: "Comfort films",
                scope: "Only you · 5 titles",
                covers: [
                  "Spirited Away",
                  "Forrest Gump",
                  "Star Wars",
                  "The Fellowship of the Ring",
                ] satisfies ShowcaseTitle[],
              },
              {
                name: "Watch with Ada",
                scope: "Friends can add · 12 titles",
                covers: [
                  "Inception",
                  "Parasite",
                  "Breaking Bad",
                  "The Dark Knight",
                ] satisfies ShowcaseTitle[],
              },
            ].map(({ name, scope, covers }) => (
              <li key={name} className="flex items-center gap-3.5">
                <span
                  aria-hidden="true"
                  className="grid size-12 flex-none grid-cols-2 gap-px overflow-hidden rounded-[7px] bg-line-soft ring-1 ring-ink/10 transition-transform duration-300 ease-out motion-safe:group-hover/entry:-rotate-6 motion-safe:group-hover/entry:scale-105"
                >
                  {covers.map((cover) => (
                    <img
                      key={cover}
                      src={`https://image.tmdb.org/t/p/w185${art(cover)}`}
                      alt=""
                      loading="lazy"
                      className="size-full bg-raised object-cover"
                    />
                  ))}
                </span>
                <span className="min-w-0">
                  <span className="block truncate font-display text-[18px] leading-tight text-ink">
                    {name}
                  </span>
                  <span className="mt-0.5 block text-[12px] text-ink-3">{scope}</span>
                </span>
              </li>
            ))}
          </ul>
        </Entry>

        <Entry
          title="Ask for a mood, or a film you loved"
          copy="“Crime thriller”, or “something like Interstellar”: titles you haven't seen, weighed by what you scored highly."
        >
          <p className="flex h-9 items-center gap-2.5 rounded-sm border border-line bg-surface px-3 text-[13px] text-ink shadow-[inset_0_1px_2px_rgb(0_0_0/0.25)]">
            <LuSearch size={14} aria-hidden="true" className="flex-none text-ink-3" />
            something like Interstellar
          </p>
          <div className="mt-3 grid grid-cols-4 gap-2">
            {(
              ["Inception", "Dune: Part Two", "The Matrix", "The Empire Strikes Back"] as const
            ).map((title) => (
              <Poster
                key={title}
                path={art(title)}
                title={title}
                size="w185"
                monogram="text-[9px]"
                className="w-full rounded-[5px] ring-1 ring-ink/10 transition-transform duration-300 ease-out motion-safe:group-hover/entry:-translate-y-1 nth-2:delay-50 nth-3:delay-100 nth-4:delay-150"
              />
            ))}
          </div>
        </Entry>

        <Entry
          title="One request, one open archive"
          copy="Once accepted, a friend's archive, numbers and shared lists read like your own pages."
        >
          <ul className="flex flex-col divide-y divide-line-soft">
            {[
              ["ada", "Parasite", "9"],
              ["linus", "Whiplash", "8"],
              ["mira", "Breaking Bad", "10"],
            ].map(([who, what, score]) => (
              <li key={who} className="flex items-center gap-3 py-2 text-[13.5px] first:pt-0">
                <Avatar handle={who} src={null} size={26} />
                <span className="min-w-0 flex-1 truncate text-ink-2">
                  <span className="text-ink">@{who}</span> scored {what}
                </span>
                <span className="font-display text-[20px] leading-none text-ink tabular-nums transition-[color,scale] duration-300 group-hover/entry:text-accent-text motion-safe:group-hover/entry:scale-110">
                  {score}
                </span>
              </li>
            ))}
          </ul>
        </Entry>

        <Entry
          title="What's streaming it tonight"
          copy="Every title says where it's playing in your country, live from JustWatch by way of TMDB."
        >
          <ul className="grid grid-cols-2 gap-x-4 gap-y-2.5">
            {STREAM.map(([name, logo]) => (
              <li key={name} className="flex items-center gap-2.5 text-[13px] text-ink-2">
                <img
                  src={`${LOGO}${logo}`}
                  alt=""
                  loading="lazy"
                  className="size-7 flex-none rounded-[7px] object-cover ring-1 ring-ink/12 transition-transform duration-300 ease-out motion-safe:group-hover/entry:scale-110"
                />
                {name}
              </li>
            ))}
          </ul>
          {/* TMDB's terms require the JustWatch credit wherever this data appears. */}
          <p className="mt-4 flex items-center gap-2 border-t border-line-soft pt-3 text-[12px] text-ink-3">
            Availability data from
            <img
              src="/justwatch.png"
              alt="JustWatch"
              loading="lazy"
              className="h-[11px] w-auto translate-y-px opacity-90"
            />
          </p>
        </Entry>

        <Entry
          title="Leave whenever you like"
          copy="Export everything as JSON or CSV and import it back the same way. Or host the whole thing yourself."
        >
          <div className="overflow-hidden rounded-sm border border-line bg-surface font-mono text-[12px] leading-relaxed">
            <p className="overflow-x-auto px-3.5 pt-3 whitespace-nowrap text-ink">
              <span className="text-accent-text">$</span> curl reelm.app/api/export
            </p>
            <p className="flex items-center gap-1.5 px-3.5 pb-3 text-ink-3 transition-colors duration-300 group-hover/entry:text-ink-2">
              <LuCheck
                size={13}
                aria-hidden="true"
                className="text-accent-text transition-transform duration-300 motion-safe:group-hover/entry:scale-125"
              />{" "}
              270 titles, 1,392 episodes
            </p>
          </div>
          <ul className="mt-3 flex flex-wrap gap-2">
            {[
              [<LuBraces key="j" />, "JSON"],
              [<LuSheet key="c" />, "CSV"],
              [<LuServer key="s" />, "Self-hostable"],
            ].map(([icon, label]) => (
              <li
                key={String(label)}
                className="inline-flex h-7 items-center gap-1.5 rounded-full border border-line-soft px-2.5 text-[12px] text-ink-2 [&_svg]:size-3.5 [&_svg]:text-ink-3"
              >
                {icon}
                {label}
              </li>
            ))}
          </ul>
        </Entry>
      </div>
    </section>
  );
}

function Spread({ title, copy, children }: { title: string; copy: string; children: ReactNode }) {
  return (
    <div className="grid items-center gap-x-8 gap-y-7 border-t border-line py-12 first-of-type:mt-14 max-sm:py-9 max-sm:first-of-type:mt-10 md:grid-cols-12">
      <div className="md:col-span-5">
        <h3 className="font-display text-[clamp(30px,3.4vw,42px)] leading-[1.02] tracking-[-0.02em] text-ink">
          {title}
          <span className="text-accent-text">.</span>
        </h3>
        <p className="mt-4 max-w-[42ch] text-pretty text-[15.5px] leading-relaxed text-ink-2">
          {copy}
        </p>
      </div>
      <div className="flex min-w-0 md:col-span-7 md:justify-end">{children}</div>
    </div>
  );
}

function Entry({ title, copy, children }: { title: string; copy: string; children: ReactNode }) {
  return (
    <div className="group/entry grid min-w-0 grid-rows-subgrid row-span-3 border-b border-line-soft py-8 transition-colors duration-300 hover:bg-ink/[0.015] sm:py-10 sm:max-lg:odd:pr-6 sm:max-lg:even:border-l sm:max-lg:even:pl-6 lg:px-7 lg:[&:nth-child(3n+1)]:pl-0 lg:[&:nth-child(3n)]:pr-0 lg:[&:not(:nth-child(3n+1))]:border-l">
      <h3 className="font-display text-[26px] text-balance leading-[1.1] tracking-[-0.01em] text-ink">
        {title}
        <span className="text-accent-text opacity-0 transition-opacity duration-300 ease-out group-hover/entry:opacity-100">
          .
        </span>
      </h3>
      <p className="mt-3 max-w-[40ch] text-pretty text-[14px] leading-relaxed text-ink-2">{copy}</p>
      <div className="mt-6 min-w-0">{children}</div>
    </div>
  );
}
