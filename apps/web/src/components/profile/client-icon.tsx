import type { ReactNode } from "react";
import {
  SiAnthropic,
  SiClaude,
  SiClaudecode,
  SiCursor,
  SiDeepseek,
  SiGithubcopilot,
  SiGooglegemini,
  SiJetbrains,
  SiMistralai,
  SiNotion,
  SiObsidian,
  SiOllama,
  SiOpenrouter,
  SiPerplexity,
  SiRaycast,
  SiWarp,
  SiWindsurf,
  SiZedindustries,
} from "react-icons/si";

const SIZE = 14;

/**
 * A client's mark, matched on the name it registered itself under.
 *
 * Simple Icons through react-icons, which the app already depends on. Nothing is fetched
 * at runtime: a settings page should not call out to a logo host to draw a list, and a
 * mark that arrives late is worse than one that was never promised.
 *
 * Elements rather than component references, built once here. Resolving a component
 * inside a render and mounting it is how you get a subtree that remounts on every pass.
 *
 * Longest match first, so "Claude Code" does not resolve to Claude.
 *
 * OpenAI is deliberately missing. Simple Icons removed the mark at the owner's request,
 * so ChatGPT falls back to its initial rather than to something approximate.
 */
const MARKS: [string, ReactNode][] = [
  ["claude code", <SiClaudecode key="claudecode" size={SIZE} aria-hidden="true" />],
  ["claude", <SiClaude key="claude" size={SIZE} aria-hidden="true" />],
  ["anthropic", <SiAnthropic key="anthropic" size={SIZE} aria-hidden="true" />],
  ["cursor", <SiCursor key="cursor" size={SIZE} aria-hidden="true" />],
  ["gemini", <SiGooglegemini key="gemini" size={SIZE} aria-hidden="true" />],
  ["perplexity", <SiPerplexity key="perplexity" size={SIZE} aria-hidden="true" />],
  ["copilot", <SiGithubcopilot key="copilot" size={SIZE} aria-hidden="true" />],
  ["deepseek", <SiDeepseek key="deepseek" size={SIZE} aria-hidden="true" />],
  ["openrouter", <SiOpenrouter key="openrouter" size={SIZE} aria-hidden="true" />],
  ["mistral", <SiMistralai key="mistral" size={SIZE} aria-hidden="true" />],
  ["ollama", <SiOllama key="ollama" size={SIZE} aria-hidden="true" />],
  ["windsurf", <SiWindsurf key="windsurf" size={SIZE} aria-hidden="true" />],
  ["zed", <SiZedindustries key="zed" size={SIZE} aria-hidden="true" />],
  ["jetbrains", <SiJetbrains key="jetbrains" size={SIZE} aria-hidden="true" />],
  ["raycast", <SiRaycast key="raycast" size={SIZE} aria-hidden="true" />],
  ["warp", <SiWarp key="warp" size={SIZE} aria-hidden="true" />],
  ["obsidian", <SiObsidian key="obsidian" size={SIZE} aria-hidden="true" />],
  ["notion", <SiNotion key="notion" size={SIZE} aria-hidden="true" />],
];

/** The mark for a client name, or null when there is no honest one to draw. */
export function markFor(name: string): ReactNode | null {
  const needle = name.trim().toLowerCase();
  return MARKS.find(([key]) => needle.includes(key))?.[1] ?? null;
}
