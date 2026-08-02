import { useEffect, useRef, useState } from "react";

import { LuSearch } from "react-icons/lu";

/**
 * Owns what you typed; the page only hears the settled query. The trailing `/`
 * hint is also the shortcut that focuses this box, and it steps aside once the
 * box has focus and it can no longer be pressed.
 */
export default function ArchiveSearch({
  onChange,
  delay = 250,
}: {
  onChange: (query: string) => void;
  delay?: number;
}) {
  const [typed, setTyped] = useState("");
  const box = useRef<HTMLInputElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (event.key !== "/" || target?.tagName === "INPUT" || target?.tagName === "SELECT") return;
      event.preventDefault();
      box.current?.focus();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => () => clearTimeout(timer.current), []);

  const search = (value: string) => {
    setTyped(value);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => onChange(value.trim()), delay);
  };

  return (
    <div className="group relative min-w-0 flex-1">
      <LuSearch
        size={16}
        strokeWidth={2.1}
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-ink-3 transition-colors duration-150 ease-out group-focus-within:text-accent-text"
      />

      <input
        ref={box}
        type="search"
        value={typed}
        onChange={(event) => search(event.target.value)}
        placeholder="Search your archive…"
        aria-label="Search your archive"
        autoComplete="off"
        className="h-11 w-full rounded-md border border-line-soft bg-surface pr-11 pl-10 text-[15px] text-ink outline-none transition-[background-color,border-color,box-shadow] duration-150 ease-out placeholder:text-ink-3 focus:border-accent/40 focus:bg-raised focus:ring-3 focus:ring-accent-wash [&::-webkit-search-cancel-button]:opacity-60"
      />

      <kbd className="pointer-events-none absolute top-1/2 right-3 hidden -translate-y-1/2 rounded-[5px] border border-line-soft px-1.5 py-0.5 font-mono text-[11px] text-ink-3 transition-opacity duration-150 ease-out group-focus-within:opacity-0 sm:block">
        /
      </kbd>
    </div>
  );
}
