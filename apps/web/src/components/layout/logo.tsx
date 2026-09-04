import raw from "@/assets/logo.svg?raw";

// Inline the SVG so its `currentColor` fill follows the surrounding UI theme.
export default function Logo({ className }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={`inline-block [&>svg]:block [&>svg]:size-full ${className ?? ""}`}
      dangerouslySetInnerHTML={{ __html: raw }}
    />
  );
}
