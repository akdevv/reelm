import { LuMoon, LuSun } from "react-icons/lu";

import { Button } from "@/components/ui/button";
import { centreOf, setTheme, useTheme } from "@/lib/theme";

/** Sun and moon turn in opposite directions, like one dial. Neither scales to zero. */
const icon = (shown: boolean, sun: boolean) =>
  [
    "col-start-1 row-start-1 transition-[opacity,transform] duration-200 ease-out motion-reduce:transition-none",
    shown
      ? `scale-100 rotate-0 opacity-100 ${sun ? "group-hover:rotate-[18deg]" : "group-hover:-rotate-[14deg]"}`
      : `scale-75 opacity-0 ${sun ? "-rotate-90" : "rotate-90"}`,
  ].join(" ");

export default function ThemeToggle() {
  const dark = useTheme() === "dark";

  return (
    <Button
      variant="outline"
      size="icon-sm"
      onClick={(e) => setTheme(dark ? "light" : "dark", centreOf(e))}
      aria-label={`Switch to ${dark ? "light" : "dark"} mode`}
      title={`Switch to ${dark ? "light" : "dark"} mode`}
      // Both icons share one grid cell so they can cross-fade.
      className="group ml-auto grid text-ink-2 hover:text-ink"
    >
      <LuSun className={icon(!dark, true)} size={15} />
      <LuMoon className={icon(dark, false)} size={15} />
    </Button>
  );
}
