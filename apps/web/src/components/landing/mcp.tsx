import { useState } from "react";
import { LuBraces, LuCheck, LuCopy } from "react-icons/lu";

/** The MCP tools, as the landing page lists them. */
const TOOLS = [
  ["search_titles", "find a film or show on TMDB"],
  ["add_title", "file one, with a status and a score"],
  ["log_episode", "mark an episode watched"],
  ["archive_stats", "hours, genres, decades"],
];

/**
 * The config as tokens, coloured like an editor would, without a highlighting library.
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
    [": {", "punct"],
  ],
  [
    ["        ", "punct"],
    ['"Authorization"', "key"],
    [": ", "punct"],
    ['"Bearer …"', "value"],
  ],
  [["      }", "punct"]],
  [["    }", "punct"]],
  [["  }", "punct"]],
  [["}", "punct"]],
];

const TOKEN = {
  key: "text-ink-2",
  value: "text-accent-text",
  punct: "text-ink-3",
};

/** The MCP section: what a client can ask, and the config that connects one. */
export default function Mcp() {
  return (
    <section
      id="mcp"
      className="mx-auto grid max-w-6xl scroll-mt-24 lg:grid-cols-12 gap-x-10 gap-y-10 border-t border-line py-16 max-sm:py-12"
    >
      <div className="lg:col-span-5">
        <h2 className="font-display text-[clamp(34px,4.4vw,54px)] leading-[1] tracking-[-0.022em] text-ink">
          Ask your archive things<span className="text-accent-text">.</span>
        </h2>

        <p className="mt-5 max-w-[46ch] text-[15.5px] leading-relaxed text-ink-2">
          Reelm runs an MCP server, the standard way to let an assistant like Claude use an app on
          your behalf. File what you finished, log the episode you just watched, or work out what
          you have been putting off since March, in the words you would use to ask a person.
        </p>

        <dl className="mt-9 border-t border-line-soft">
          {TOOLS.map(([name, what]) => (
            <div
              key={name}
              className="flex items-baseline justify-between gap-4 border-b border-line-soft py-3 max-sm:flex-col max-sm:gap-1"
            >
              <dt className="font-mono text-[12.5px] text-ink">{name}</dt>
              <dd className="text-[13.5px] text-ink-2">{what}</dd>
            </div>
          ))}
        </dl>
      </div>

      <div className="flex min-w-0 lg:col-span-7 lg:pl-6">
        <Editor />
      </div>
    </section>
  );
}

/** The config as plain text, for the clipboard. */
const SOURCE = CONFIG.map((line) => line.map(([text]) => text).join("")).join("\n");

function Editor() {
  const [copied, setCopied] = useState(false);

  const copy = () => {
    void navigator.clipboard?.writeText(SOURCE).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    });
  };

  return (
    <div className="flex lg:min-h-80 w-full flex-col overflow-hidden rounded-md border border-line bg-surface shadow-[0_24px_48px_-30px_rgb(0_0_0/0.9)] light:shadow-card">
      <div className="flex flex-none items-stretch justify-between gap-1 border-b border-line bg-canvas/70">
        <p className="relative -mb-px flex min-w-0 items-center gap-2 border-r border-line bg-surface px-4 max-sm:px-2.5 py-2.5 text-[12.5px] text-ink before:absolute before:inset-x-0 before:top-0 before:h-0.5 before:bg-accent">
          <LuBraces size={14} aria-hidden="true" className="text-accent-text" />
          <span className="truncate">claude_desktop_config.json</span>
        </p>

        <button
          type="button"
          onClick={copy}
          aria-label={copied ? "Copied" : "Copy configuration"}
          className="my-1.5 mr-1.5 inline-flex h-8 w-20 flex-none cursor-pointer items-center justify-center gap-1.5 self-center rounded-[7px] text-[12px] text-ink-2 outline-none transition-colors duration-150 hover:bg-raised hover:text-ink focus-visible:ring-2 focus-visible:ring-accent/60 active:bg-line max-[380px]:w-9 pointer-coarse:h-10"
        >
          {copied ? (
            <LuCheck size={13} aria-hidden="true" className="text-accent-text" />
          ) : (
            <LuCopy size={13} aria-hidden="true" />
          )}
          <span className="max-[380px]:sr-only">{copied ? "Copied" : "Copy"}</span>
        </button>
      </div>

      <div className="flex flex-1 overflow-x-auto scrollbar-thin">
        {/* The line-number gutter is decorative. */}
        <div
          aria-hidden="true"
          className="max-sm:hidden flex-none border-r border-line-soft bg-canvas/40 py-4 pr-3.5 pl-4 text-right font-mono text-[13px] leading-[1.9] text-ink-3/70 tabular-nums select-none"
        >
          {CONFIG.map((_, index) => (
            <span key={index} className="block">
              {index + 1}
            </span>
          ))}
        </div>

        <pre className="flex-1 px-5 py-4 max-sm:px-3 max-sm:text-[12px] max-sm:whitespace-pre-wrap max-sm:wrap-anywhere max-sm:[&_code>span]:pl-[2ch] max-sm:[&_code>span]:-indent-[2ch] font-mono text-[13px] leading-[1.9]">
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
    </div>
  );
}
