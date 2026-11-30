/**
 * Sends a browser-side error to /api/errors, where it lands in Workers Logs beside the
 * server's own. sendBeacon when it can, so a report survives the page unloading.
 *
 * Deduplicated per page load: one bug in a render loop is one report, not a thousand.
 */
const sent = new Set<string>();

export function reportError(error: unknown, kind: string) {
  const err = error instanceof Error ? error : new Error(String(error));
  const key = `${kind}:${err.message}`;
  if (sent.has(key) || sent.size > 20) return;
  sent.add(key);

  const body = JSON.stringify({
    kind,
    message: err.message,
    name: err.name,
    stack: err.stack,
    page: location.pathname,
    release: import.meta.env.VITE_RELEASE ?? null,
  });

  try {
    const blob = new Blob([body], { type: "application/json" });
    if (navigator.sendBeacon?.("/api/errors", blob)) return;
  } catch {
    // Fall through to fetch.
  }
  void fetch("/api/errors", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body,
    keepalive: true,
  }).catch(() => {});
}

/** The errors nothing else caught. Dev keeps them in the console, where you are looking. */
export function watchForErrors() {
  if (!import.meta.env.PROD) return;
  window.addEventListener("error", (event) => reportError(event.error ?? event.message, "window"));
  window.addEventListener("unhandledrejection", (event) => reportError(event.reason, "promise"));
}
