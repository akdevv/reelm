import { useId } from "react";

import raw from "@/assets/logo.svg?raw";

// Inline SVG so `currentColor` follows the theme. Each copy needs its own mask id, or
// hiding one blanks the rest.
export default function Logo({ className }: { className?: string }) {
  const id = `stub${useId().replace(/:/g, "")}`;
  return (
    <span
      aria-hidden="true"
      className={`inline-block [&>svg]:block [&>svg]:size-full ${className ?? ""}`}
      dangerouslySetInnerHTML={{ __html: raw.replaceAll("stub", id) }}
    />
  );
}
