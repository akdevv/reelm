import type { ReactNode } from "react";
import {
  LuFileJson,
  LuListChecks,
  LuSigma,
  LuStar,
  LuTicket,
  LuTvMinimalPlay,
  LuUsersRound,
} from "react-icons/lu";

import Poster from "@/components/common/poster";
import Reveal from "@/components/landing/reveal";
import { SHOWCASE } from "@/lib/showcase";

/** Real artwork, by name, so the tiles are made of the thing they describe. */
const art = (title: string) => SHOWCASE.find((piece) => piece.title === title)?.path ?? null;

/**
 * The services' own marks, from TMDB's image CDN — the same source the app uses on a
 * title page, and the same one the posters here come from, so no key is needed and a
 * signed-out visitor sees them.
 */
const LOGO = "https://image.tmdb.org/t/p/w92";

const STREAM = [
  ["Netflix", "/rK1KljqmbvO9HQa1PBFLILWah72.png"],
  ["JioHotstar", "/ledoS6EgdjTNq8F1e6wubUQer18.png"],
];

const PAID = [
  ["Apple TV", "/qdEGArH3lKfFnAtYXMkSYk5wxuG.png"],
  ["Google Play", "/aZRENwYILujqs0RVOZutTh0BVGV.png"],
  ["YouTube", "/5Maob4o5w8oZnNeYpCDyVFD3M7X.png"],
  ["Amazon", "/jn6TLbtaTZntTRX9UYucHJvpQx1.png"],
];

/**
 * What the app does, laid out as a bento rather than a column of rows.
 *
 * The features are not the same size and a stack of identical rows insisted they were.
 * Here the ones worth dwelling on take two thirds of a row and the rest sit three abreast,
 * which gives the eye an order to read them in.
 *
 * Every tile is the same object: one border, one lit top edge, one shadow, one ground.
 * The samples inside are the real interface in markup, not screenshots, so they carry the
 * theme and cannot go stale.
 */
export default function Showcase() {
  return (
    <section id="what" className="mx-auto max-w-6xl pb-28 max-sm:pb-20 scroll-mt-24">
      <Reveal>
        <header className="pt-20 max-sm:pt-14">
          <p className="font-mono text-[11px] tracking-[0.11em] text-ink-3 uppercase">
            What it does
          </p>
          <h2 className="mt-5 max-w-[14ch] font-display text-[clamp(38px,5.2vw,64px)] leading-[0.98] tracking-tight text-ink">
            A ledger, not a feed<span className="text-accent-text">.</span>
          </h2>
          <p className="mt-6 max-w-[54ch] text-[16px] leading-relaxed text-ink-2 max-sm:text-[15px]">
            Everything here is yours: what you watched, what you made of it, and how far into
            something you got. Nothing is recommended at you. Nothing is ranked for anyone else.
          </p>
        </header>
      </Reveal>

      <div className="mt-14 grid grid-cols-12 gap-4 max-sm:mt-10 max-sm:gap-3">
        <Tile
          span="col-span-7 max-lg:col-span-12"
          icon={<LuStar size={13} strokeWidth={2} />}
          kicker="Your verdict"
          title="Score it, or don't"
          copy="A status, a thumb, a score out of ten, tags in your own words, and a note nobody else reads. Every field is optional."
        >
          <div className="flex items-center gap-5 max-sm:gap-4">
            <Poster
              path={art("Parasite")}
              title="Parasite"
              size="w342"
              monogram="text-[18px]"
              className="w-24 flex-none rounded-sm shadow-card ring-1 ring-ink/12 transition-transform duration-300 ease-soft group-hover:-translate-y-1 motion-reduce:transition-none max-sm:w-20"
            />

            <div className="min-w-0 flex-1">
              <p className="truncate font-display text-[21px] leading-none text-ink">Parasite</p>
              <p className="mt-2 font-mono text-[10.5px] text-ink-3">2019 · Film · 2h 13m</p>

              <div className="mt-4 flex flex-wrap items-center gap-2">
                <Chip on>Watched</Chip>
                <Chip on>Liked it</Chip>
                <span className="ml-auto font-mono text-[14px] text-ink tabular-nums transition-colors duration-200 ease-out group-hover:text-accent-text">
                  9<span className="text-ink-3">/10</span>
                </span>
              </div>

              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {["heist", "seen twice"].map((tag) => (
                  <Chip key={tag}>{tag}</Chip>
                ))}
              </div>
            </div>
          </div>
        </Tile>

        <Tile
          span="col-span-5 max-lg:col-span-12"
          icon={<LuSigma size={13} strokeWidth={2} />}
          kicker="The arithmetic"
          title="Hours, counted properly"
          copy="Runtimes for films, per-season minutes for shows, a part-watched season counted pro rata."
        >
          <div className="grid grid-cols-3 gap-4">
            {[
              ["hours", "1,333"],
              ["titles", "270"],
              ["episodes", "1,392"],
            ].map(([label, value]) => (
              <div key={label}>
                <p className="font-mono text-[10px] tracking-[0.11em] text-ink-3 uppercase">
                  {label}
                </p>
                <p className="mt-2 font-display text-[30px] leading-none text-ink max-sm:text-[26px]">
                  {value}
                </p>
              </div>
            ))}
          </div>
        </Tile>

        <Tile
          span="col-span-5 max-lg:col-span-12"
          icon={<LuTvMinimalPlay size={13} strokeWidth={2} />}
          kicker="Shows in progress"
          title="It knows the episode you are on"
          copy="Log episodes as you go and the front page keeps the count, down to the next one with nothing against it."
        >
          <div className="flex items-center gap-4">
            <Poster
              path={art("The Last of Us")}
              title="The Last of Us"
              size="w342"
              monogram="text-[13px]"
              className="w-14 flex-none rounded-sm shadow-card ring-1 ring-ink/12"
            />

            <div className="min-w-0 flex-1">
              <div className="flex items-baseline justify-between gap-3">
                <p className="truncate text-[14px] font-medium text-ink">The Last of Us</p>
                <p className="flex-none font-mono text-[12px] text-accent-text tabular-nums">
                  <span className="group-hover:hidden">S2 E5</span>
                  <span className="hidden group-hover:inline">S2 E6</span>
                </p>
              </div>

              {/* Hover logs one more: the bar advances and the numbers keep up, which is
                  the whole feature demonstrated in one gesture. */}
              <span aria-hidden="true" className="mt-3 block h-1 w-full rounded-full bg-line">
                <span className="block h-full w-1/2 rounded-full bg-accent transition-[width] duration-500 ease-soft group-hover:w-[56.25%] motion-reduce:transition-none" />
              </span>

              <p className="mt-2.5 flex items-center gap-2 font-mono text-[10.5px] text-ink-3">
                <span className="group-hover:hidden">8 of 16</span>
                <span className="hidden group-hover:inline">9 of 16</span>
                <Rule />
                <span className="group-hover:hidden">8 left</span>
                <span className="hidden group-hover:inline">7 left</span>
                <Rule />
                <span className="group-hover:hidden">1d ago</span>
                <span className="hidden text-accent-text group-hover:inline">just now</span>
              </p>
            </div>
          </div>
        </Tile>

        <Tile
          span="col-span-7 max-lg:col-span-12"
          icon={<LuListChecks size={13} strokeWidth={2} />}
          kicker="Lists"
          title="Shelves you fill by hand"
          copy="Keep a list to yourself, open it to friends, or let them add to it. A list can hold a title nobody has archived yet."
        >
          <div className="flex flex-col gap-3.5">
            {[
              {
                name: "Comfort films",
                scope: "Only you",
                count: "5 titles",
                covers: ["Spirited Away", "Howl's Moving Castle", "Your Name.", "Whiplash"],
              },
              {
                name: "Watch with Ada",
                scope: "Friends can add",
                count: "12 titles",
                covers: ["Inception", "Parasite", "Arcane", "The Dark Knight"],
              },
            ].map(({ name, scope, count, covers }) => (
              <div key={name} className="flex items-center gap-3.5">
                <span
                  aria-hidden="true"
                  className="grid size-11 flex-none grid-cols-2 grid-rows-2 gap-px overflow-hidden rounded-[7px] bg-line-soft shadow-card ring-1 ring-ink/10 transition-transform duration-300 ease-soft group-hover:scale-[1.06] motion-reduce:transition-none"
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

                <span className="min-w-0 flex-1">
                  <span className="block truncate font-display text-[18px] leading-tight text-ink">
                    {name}
                  </span>
                  <span className="mt-1 flex items-center gap-2 font-mono text-[10.5px] text-ink-3">
                    {scope} <Rule /> {count}
                  </span>
                </span>
              </div>
            ))}
          </div>
        </Tile>

        <Tile
          span="col-span-6 max-lg:col-span-12"
          icon={<LuUsersRound size={13} strokeWidth={2} />}
          kicker="Friends"
          title="One request, one open archive"
          copy="Accepted, and their archive, their numbers and their shared lists read in your own pages. A pending request opens nothing."
        >
          <div className="flex flex-col gap-3">
            {[
              ["@ada", "Parasite", "9/10"],
              ["@linus", "Whiplash", "8/10"],
            ].map(([who, what, score]) => (
              <div key={who} className="flex items-center gap-2.5">
                <Poster
                  path={art(what)}
                  title={what}
                  size="w185"
                  monogram="text-[9px]"
                  className="w-7 flex-none rounded-[5px] ring-1 ring-ink/10"
                />
                <span className="min-w-0 flex-1 truncate text-[12.5px] text-ink-2">
                  <span className="font-mono text-ink">{who}</span> filed {what}
                </span>
                <span className="flex-none font-mono text-[11px] text-ink-3 tabular-nums">
                  {score}
                </span>
              </div>
            ))}
          </div>
        </Tile>

        <Tile
          span="col-span-6 max-lg:col-span-12"
          icon={<LuTicket size={13} strokeWidth={2} />}
          kicker="Where to watch"
          title="What is streaming it tonight"
          copy="Every title page says where it is playing in your country, live from JustWatch by way of TMDB."
        >
          <div className="flex flex-col gap-4">
            <div className="flex flex-wrap gap-2">
              {STREAM.map(([name, logo]) => (
                <span
                  key={name}
                  className="inline-flex items-center gap-2.5 rounded-[7px] border border-line-soft bg-raised/60 py-1.5 pr-3 pl-1.5 text-[12.5px] text-ink-2 transition-colors duration-200 ease-out group-hover:border-line group-hover:text-ink"
                >
                  <img
                    src={`${LOGO}${logo}`}
                    alt=""
                    loading="lazy"
                    className="size-6 rounded-[5px] object-cover ring-1 ring-ink/10"
                  />
                  {name}
                </span>
              ))}
            </div>

            <div className="flex items-center gap-3">
              <p className="flex-none font-mono text-[10px] tracking-[0.11em] text-ink-3 uppercase">
                Rent or buy
              </p>
              <span className="flex gap-1.5">
                {PAID.map(([name, logo]) => (
                  <img
                    key={name}
                    src={`${LOGO}${logo}`}
                    alt={name}
                    title={name}
                    loading="lazy"
                    className="size-6 rounded-[5px] object-cover opacity-80 ring-1 ring-ink/10 transition-opacity duration-200 ease-out group-hover:opacity-100"
                  />
                ))}
              </span>
            </div>

            {/* TMDB's terms ask for the JustWatch credit wherever this data appears.
                Their own mark, served from our origin rather than hotlinked off theirs,
                and set on the same plate the provider marks sit on so the row reads as
                one system instead of a logo dropped onto a card. */}
            <p className="flex items-center gap-2.5 font-mono text-[10px] tracking-[0.11em] text-ink-3/70 uppercase">
              Data by
              <span className="inline-flex items-center rounded-[6px] border border-line-soft bg-raised/60 px-2.5 py-1.5 transition-colors duration-200 ease-out group-hover:border-line">
                <img
                  src="/justwatch.png"
                  alt="JustWatch"
                  loading="lazy"
                  className="h-3 w-auto opacity-85 transition-opacity duration-200 ease-out group-hover:opacity-100"
                />
              </span>
            </p>
          </div>
        </Tile>

        <Tile
          wide
          span="col-span-12"
          icon={<LuFileJson size={13} strokeWidth={2} />}
          kicker="Your data"
          title="Leave whenever you like"
          copy="Export the archive as JSON or CSV in one click and import it back the same way. Or run the whole thing yourself: a Cloudflare Worker, a D1 database and a static site."
        >
          <div className="flex flex-col gap-3">
            <div className="rounded-sm border border-line-soft bg-canvas/70 px-4 py-3 font-mono text-[12px] leading-relaxed">
              <p className="text-ink-3">$ curl reelm.app/api/export?format=json</p>
              <p className="mt-1.5 text-ink-2">
                <span className="text-ink-3/70">{"{"}</span> exportedAt{" "}
                <span className="text-ink-3/70">:</span>{" "}
                <span className="text-accent-text">"2026-09-06"</span>, items{" "}
                <span className="text-ink-3/70">:</span>{" "}
                <span className="text-accent-text">[ 270 ]</span>{" "}
                <span className="text-ink-3/70">{"}"}</span>
              </p>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {["json", "csv", "self-hosted"].map((tag) => (
                <Chip key={tag}>{tag}</Chip>
              ))}
            </div>
          </div>
        </Tile>
      </div>
    </section>
  );
}

/**
 * One tile of the bento: what it is at the top, the interface itself underneath, and the
 * same material on every one of them — a lit top edge, a ground that falls away, and a
 * shadow deep enough to sit the tile above the page rather than draw a box on it.
 */
function Tile({
  span,
  icon,
  kicker,
  title,
  copy,
  children,
  wide = false,
}: {
  span: string;
  icon: ReactNode;
  kicker: string;
  title: string;
  copy: string;
  children: ReactNode;
  /** A tile the width of the grid puts its sample beside the copy, not under it. */
  wide?: boolean;
}) {
  return (
    <Reveal className={span}>
      {/* A hairline and an inner ring rather than a hard border: the app's own cards are
          edged this way, and full-strength borders on seven tiles drew a grid of boxes
          before anyone read a word of them. Nothing moves on hover; the content does. */}
      <div className="group relative flex h-full flex-col overflow-hidden rounded-md border border-line-soft bg-linear-to-b from-surface/95 to-surface/55 p-6 shadow-[0_30px_60px_-34px_rgba(0,0,0,0.95)] inset-ring-1 inset-ring-ink/6 backdrop-blur-sm light:shadow-frame light:inset-ring-ink/4 max-sm:p-5">
        <span
          aria-hidden="true"
          className="absolute inset-x-0 top-0 h-px bg-ink/10 light:bg-ink/5"
        />

        <p className="flex items-center gap-2.5 font-mono text-[10.5px] text-ink-3">
          {/* The mark gets a plate of its own, so seven kickers read as one system rather
              than seven loose glyphs floating at the top of seven tiles. */}
          <span
            aria-hidden="true"
            className="grid size-7 flex-none place-items-center rounded-[7px] border border-line-soft bg-raised/60 text-ink-2 transition-colors duration-200 ease-out group-hover:border-accent/35 group-hover:text-accent-text"
          >
            {icon}
          </span>
          {kicker}
        </p>

        <div
          className={
            wide
              ? "grid grid-cols-2 items-center gap-12 max-lg:grid-cols-1 max-lg:gap-7"
              : "contents"
          }
        >
          <div>
            <h3 className="mt-3 max-w-[22ch] font-display text-[25px] leading-[1.08] tracking-[-0.015em] text-balance text-ink max-sm:text-[22px]">
              {title}
            </h3>

            <p className="mt-3 max-w-[46ch] text-[13.5px] leading-relaxed text-ink-2">{copy}</p>
          </div>

          {/* On a tall tile the sample sits at the foot, so a row of tiles lines its
              artwork up along the bottom whatever the copy above it does. */}
          <div className={wide ? "" : "mt-auto pt-7"}>{children}</div>
        </div>
      </div>
    </Reveal>
  );
}

function Chip({ children, on = false }: { children: ReactNode; on?: boolean }) {
  return (
    <span
      className={`inline-flex h-6.5 flex-none items-center rounded-[5px] border px-2.5 font-mono text-[10.5px] whitespace-nowrap ${
        on
          ? "border-accent/40 bg-accent-wash text-accent-text"
          : "border-line-soft bg-raised text-ink-3"
      }`}
    >
      {children}
    </span>
  );
}

const Rule = () => <span aria-hidden="true" className="h-2.5 w-px flex-none bg-ink-3/35" />;
