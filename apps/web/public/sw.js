/*
 * Just enough service worker to make reelm an app you can install and open on a train.
 *
 * What it caches is deliberately narrow:
 * - Built assets under /assets/. Their names carry a content hash, so a cached copy is
 *   never stale — a new deploy asks for new names.
 * - The app shell (index.html), network first. Online you always get the newest; offline
 *   you get the last one rather than the browser's dinosaur.
 *
 * Never the API, MCP or OAuth: an archive answered from a cache would be a lie about your
 * own data, and a cached sign-in is a security bug.
 */
const CACHE = "reelm-v1";
const SHELL = "/";
const NEVER = ["/api/", "/mcp", "/oauth/", "/.well-known/", "/health"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.add(SHELL))
      .catch(() => {}),
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== location.origin || NEVER.some((path) => url.pathname.startsWith(path))) return;

  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response.ok) {
            const copy = response.clone();
            caches.open(CACHE).then((cache) => cache.put(SHELL, copy));
          }
          return response;
        })
        .catch(() => caches.match(SHELL).then((cached) => cached ?? Response.error())),
    );
    return;
  }

  if (url.pathname.startsWith("/assets/")) {
    event.respondWith(
      caches.match(request).then(
        (cached) =>
          cached ??
          fetch(request).then((response) => {
            if (response.ok) {
              const copy = response.clone();
              caches.open(CACHE).then((cache) => cache.put(request, copy));
            }
            return response;
          }),
      ),
    );
  }
});
