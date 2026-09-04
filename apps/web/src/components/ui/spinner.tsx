/** A ring, for a wait too short to deserve the logo. */
export default function Spinner({ className = "size-3.5" }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={`${className} animate-spin rounded-full border border-line border-t-ink-3`}
    />
  );
}
