import { LuTerminal } from "react-icons/lu";

import Reveal from "@/components/landing/reveal";

/** What the server answers, named as plainly as the routes are. */
const TOOLS = [
  ["search_titles", "find a film or show on TMDB"],
  ["add_title", "file one, with a status and a score"],
  ["log_episode", "mark an episode watched"],
  ["archive_stats", "hours, genres, decades"],
];

/**
 * The config, coloured the way an editor would colour it: keys in ink, strings in the
 * accent, punctuation dropped back so the shape of the object reads before the words do.
 *
 * Written as tokens rather than one string, because a block of JSON that is actually a
 * `<pre>` full of spans is the only way to get this without a syntax-highlighting
 * library on a page that loads no libraries.
 */
const CONFIG: [string, keyof typeof TOKEN][][] = [
  [["{", "punct"]],
  [
    ["  ", "punct"],
    ['"mcpServers"', "key"],
    [": {", "punct"],
  ],
  [
    ["    ", "punct"],
    ['"reelm"', "key"],
    [": {", "punct"],
  ],
  [
    ["      ", "punct"],
    ['"url"', "key"],
    [": ", "punct"],
    ['"https://reelm.app/mcp"', "value"],
    [",", "punct"],
  ],
  [
    ["      ", "punct"],
    ['"headers"', "key"],
    [": { ", "punct"],
    ['"Authorization"', "key"],
    [": ", "punct"],
    ['"Bearer …"', "value"],
    [" }", "punct"],
  ],
  [["    }", "punct"]],
  [["  }", "punct"]],
  [["}", "punct"]],
];

const TOKEN = {
  key: "text-ink-2",
  value: "text-accent-text",
  punct: "text-ink-3/70",
};

/**
 * The MCP block: what a client can ask the archive, and the config that points one at it.
 * The tools are named after the work they do, not after the routes behind them.
 */
export default function Mcp() {
  return (
    <Reveal className="mx-auto max-w-6xl scroll-mt-24 pb-28 max-sm:pb-20" id="mcp">
      <div className="group relative overflow-hidden rounded-md border border-line-soft bg-linear-to-b from-surface/95 to-surface/55 shadow-[0_30px_60px_-34px_rgba(0,0,0,0.95)] inset-ring-1 inset-ring-ink/6 backdrop-blur-sm light:shadow-frame light:inset-ring-ink/4">
        <span
          aria-hidden="true"
          className="absolute inset-x-0 top-0 h-px bg-ink/10 light:bg-ink/5"
        />

        {/* The one warm thing on the tile, thrown from behind the config pane. */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -top-28 -right-20 size-80 rounded-full bg-accent/10 blur-3xl light:bg-accent/8"
        />

        <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,0.95fr)] gap-12 p-8 max-lg:grid-cols-1 max-lg:gap-8 max-sm:p-5">
          <div>
            <p className="flex flex-wrap items-center gap-2.5 font-mono text-[10.5px] text-ink-3">
              <span
                aria-hidden="true"
                className="grid size-7 flex-none place-items-center rounded-[7px] border border-line-soft bg-raised/60 text-ink-2"
              >
                <LuTerminal size={13} strokeWidth={2} />
              </span>
              MCP server
            </p>

            <h2 className="mt-4 max-w-[18ch] font-display text-[clamp(30px,4vw,48px)] leading-[1.02] tracking-[-0.022em] text-ink">
              Ask your archive things<span className="text-accent-text">.</span>
            </h2>

            <p className="mt-5 max-w-[48ch] text-[14.5px] leading-relaxed text-ink-2">
              Point Claude, or any MCP client, at your own archive. File what you finished, log the
              episode you just watched, or work out what you have been putting off since March, in
              the same words you would use to ask a person.
            </p>

            <ul className="mt-8 border-t border-line-soft">
              {TOOLS.map(([name, what]) => (
                <li
                  key={name}
                  className="flex items-baseline gap-4 border-b border-line-soft py-3 max-sm:flex-col max-sm:gap-1"
                >
                  <span className="flex-none font-mono text-[12px] text-ink-2 transition-colors duration-200 ease-out group-hover:text-ink">
                    {name}
                  </span>
                  <span className="flex-1 text-[12.5px] text-ink-3 max-sm:text-left sm:text-right">
                    {what}
                  </span>
                </li>
              ))}
            </ul>
          </div>

          {/* The config, in the shape every MCP client already takes. The pane runs the
              full height of the column so the card has no dead corner under it, and it
              carries a gutter and a status strip like the editor it is quoting. */}
          <div className="flex">
            <div className="flex h-full w-full flex-col overflow-hidden rounded-sm border border-line-soft bg-canvas/85 inset-ring-1 inset-ring-ink/5">
              <div className="flex flex-none items-center gap-3 border-b border-line-soft bg-raised/40 px-4 py-2.5">
                <span aria-hidden="true" className="flex gap-1.5">
                  <span className="size-2 rounded-full bg-line" />
                  <span className="size-2 rounded-full bg-line" />
                  <span className="size-2 rounded-full bg-line" />
                </span>
                <p className="font-mono text-[10.5px] text-ink-3">claude_desktop_config.json</p>
              </div>

              <div className="flex flex-1 overflow-x-auto scrollbar-thin">
                {/* The gutter is decoration, not content: a screen reader has no use for
                    a column of line numbers read out before the code. */}
                <div
                  aria-hidden="true"
                  className="flex-none border-r border-line-soft/70 py-4 pr-3 pl-4 text-right font-mono text-[11.5px] leading-[1.85] text-ink-3/40 tabular-nums"
                >
                  {CONFIG.map((_, index) => (
                    <span key={index} className="block">
                      {index + 1}
                    </span>
                  ))}
                </div>

                <pre className="flex-1 px-4 py-4 font-mono text-[11.5px] leading-[1.85]">
                  <code>
                    {CONFIG.map((line, index) => (
                      <span key={index} className="block">
                        {line.map(([text, token], position) => (
                          <span key={position} className={TOKEN[token]}>
                            {text}
                          </span>
                        ))}
                      </span>
                    ))}
                  </code>
                </pre>
              </div>

              <div className="flex flex-none items-center justify-between gap-3 border-t border-line-soft bg-raised/30 px-4 py-2 font-mono text-[10px] tracking-[0.08em] text-ink-3/70 uppercase">
                <span>JSON</span>
                <span>{CONFIG.length} lines</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </Reveal>
  );
}
