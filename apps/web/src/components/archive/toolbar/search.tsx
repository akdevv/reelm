import { useEffect, useRef, useState } from "react";
import { LuSearch, LuX } from "react-icons/lu";

import Kbd from "@/components/ui/kbd";

const EDITABLE_ELEMENTS = new Set(["INPUT", "SELECT", "TEXTAREA"]);

type SearchProps = {
  onChange: (query: string) => void;
  /** A ?q= arriving on the URL. Read once — after that the field owns its own text. */
  initial?: string;
  delay?: number;
  /** The friends page searches people with the same field, so the words are the caller's. */
  placeholder?: string;
};

export default function Search({
  onChange,
  initial = "",
  delay = 250,
  placeholder = "Search your archive…",
}: SearchProps) {
  const [typed, setTyped] = useState(initial);
  const inputRef = useRef<HTMLInputElement>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const target = event.target;
      const isEditable =
        target instanceof HTMLElement &&
        (target.isContentEditable || EDITABLE_ELEMENTS.has(target.tagName));

      if (event.key !== "/" || isEditable) return;

      event.preventDefault();
      inputRef.current?.focus();
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  useEffect(() => () => clearTimeout(timerRef.current), []);

  const handleChange = (value: string) => {
    setTyped(value);
    clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => onChange(value.trim()), delay);
  };

  const handleClear = () => {
    setTyped("");
    clearTimeout(timerRef.current);
    onChange("");
    inputRef.current?.focus();
  };

  return (
    <div className="group relative min-w-0 flex-1">
      <LuSearch
        size={16}
        strokeWidth={2.1}
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-ink-3 transition-colors duration-150 ease-out group-focus-within:text-ink-2"
      />

      <input
        ref={inputRef}
        type="search"
        value={typed}
        onChange={(event) => handleChange(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Escape" && typed) handleClear();
        }}
        placeholder={placeholder}
        aria-label={placeholder.replace("…", "")}
        autoComplete="off"
        className="h-11 w-full overflow-hidden rounded-sm border border-line-soft bg-surface pr-11 pl-10 text-[15px] text-ellipsis text-ink outline-none transition-[background-color,border-color] duration-150 ease-out placeholder:text-ink-3 hover:border-line focus:border-line focus:bg-raised [&::-webkit-search-cancel-button]:appearance-none placeholder:text-ellipsis"
      />

      {typed ? (
        <button
          type="button"
          onClick={handleClear}
          aria-label="Clear search"
          className="absolute top-1/2 right-2 grid size-7 -translate-y-1/2 cursor-pointer place-items-center rounded-[6px] text-ink-3 outline-none transition-[color,background-color,transform] duration-150 ease-out hover:bg-line/60 hover:text-ink focus-visible:ring-2 focus-visible:ring-accent/50 active:scale-[0.94] motion-reduce:transition-none"
        >
          <LuX size={15} strokeWidth={2.2} aria-hidden="true" />
        </button>
      ) : (
        <Kbd className="pointer-events-none absolute top-1/2 right-3 hidden -translate-y-1/2 border border-line-soft text-ink-3 transition-opacity duration-150 ease-out group-focus-within:opacity-0 sm:inline-flex">
          /
        </Kbd>
      )}
    </div>
  );
}
