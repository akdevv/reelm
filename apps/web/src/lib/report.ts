/**
 * Sends browser errors to /api/errors (into Workers Logs). Uses sendBeacon so reports
 * survive unload. One report per error per page load.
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

/** Uncaught errors. In dev they stay in the console. */
export function watchForErrors() {
  if (!import.meta.env.PROD) return;
  window.addEventListener("error", (event) => reportError(event.error ?? event.message, "window"));
  window.addEventListener("unhandledrejection", (event) => reportError(event.reason, "promise"));
}
