import { useState } from "react";
import { LuHash, LuX } from "react-icons/lu";

/** Type and Enter to add; × or Backspace on an empty field to remove. */
export default function TagInput({
  tags,
  onChange,
}: {
  tags: string[];
  onChange: (tags: string[]) => void;
}) {
  const [typed, setTyped] = useState("");

  const add = () => {
    const tag = typed.trim().toLowerCase().replace(/\s+/g, "-");
    if (tag && !tags.includes(tag)) onChange([...tags, tag]);
    setTyped("");
  };

  return (
    // One tile tall when empty, grows with content.
    <div className="flex min-h-10 w-full flex-wrap items-center gap-1.5 rounded-[7px] border border-line bg-raised px-2.5 py-1.5 transition-[border-color,box-shadow,background-color] duration-150 ease-out focus-within:border-accent/45 focus-within:bg-canvas/40 focus-within:ring-2 focus-within:ring-accent/15">
      <LuHash
        size={12}
        strokeWidth={2.4}
        aria-hidden="true"
        className="flex-none text-ink-3 transition-colors duration-150 ease-out"
      />

      {/* Tags as words on a tint, with a faint × that's always visible (touch screens
         can't hover). */}
      {tags.map((tag) => (
        <span
          key={tag}
          className="group/tag inline-flex h-6.5 animate-[rise_200ms_var(--ease-out)_backwards] items-center gap-0.5 rounded-[5px] bg-accent-wash pr-1 pl-2 font-mono text-[11px] whitespace-nowrap text-accent-text transition-colors duration-150 ease-out hover:bg-accent/16"
        >
          {tag}
          <button
            type="button"
            aria-label={`Remove ${tag}`}
            onClick={() => onChange(tags.filter((value) => value !== tag))}
            className="grid size-4 cursor-pointer place-items-center rounded-full text-accent-text/40 outline-none transition-[color,background-color] duration-150 ease-out group-hover/tag:text-accent-text/70 hover:bg-danger/18! hover:text-danger! focus-visible:text-accent-text focus-visible:ring-2 focus-visible:ring-accent/50"
          >
            <LuX size={9} strokeWidth={3} aria-hidden="true" />
          </button>
        </span>
      ))}

      <input
        value={typed}
        onChange={(event) => setTyped(event.target.value)}
        onBlur={add}
        onKeyDown={(event) => {
          if (event.key === "Enter") {
            event.preventDefault();
            event.stopPropagation();
            add();
          } else if (event.key === "Backspace" && !typed && tags.length) {
            onChange(tags.slice(0, -1));
          }
        }}
        placeholder={tags.length ? "add more…" : "heist, rewatch, comfort…"}
        aria-label="Add a tag"
        autoComplete="off"
        spellCheck={false}
        // 16px on phones: smaller makes iOS Safari zoom in on focus.
        className="h-7 min-w-24 flex-1 bg-transparent px-0.5 text-[13px] text-ink outline-none placeholder:text-ink-3 max-sm:text-[16px]"
      />
    </div>
  );
}
