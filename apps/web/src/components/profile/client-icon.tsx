import type { ReactNode } from "react";
import { RiGrokAiFill, RiOpenaiFill } from "react-icons/ri";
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
 * A client's logo, matched on the name it registered. Built once (elements, not
 * components) so nothing remounts. Longest match first, so "Claude Code" isn't Claude.
 * OpenAI and Grok come from Remix Icon, because Simple Icons doesn't have them. The consent
 * page has its own copy of the main ones in apps/api/src/lib/client-marks.ts.
 */
const MARKS: [string, ReactNode][] = [
  ["claude code", <SiClaudecode key="claudecode" size={SIZE} aria-hidden="true" />],
  ["claude", <SiClaude key="claude" size={SIZE} aria-hidden="true" />],
  ["anthropic", <SiAnthropic key="anthropic" size={SIZE} aria-hidden="true" />],
  ["chatgpt", <RiOpenaiFill key="chatgpt" size={SIZE} aria-hidden="true" />],
  ["openai", <RiOpenaiFill key="openai" size={SIZE} aria-hidden="true" />],
  ["grok", <RiGrokAiFill key="grok" size={SIZE} aria-hidden="true" />],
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

/** The mark for a client name, or null if there isn't one. */
export function markFor(name: string): ReactNode | null {
  const needle = name.trim().toLowerCase();
  return MARKS.find(([key]) => needle.includes(key))?.[1] ?? null;
}
