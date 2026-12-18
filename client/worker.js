// Vite prepends the exact list of public files for this release.
const images = "packgo-photos-v1";
self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(release).then((cache) => cache.addAll(shell)));
});
self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys
          .filter((k) => k.startsWith("packgo-shell-") && k !== release)
          .map((k) => caches.delete(k)),
      );
      await self.clients.claim();
    })(),
  );
});
async function photo(request) {
  const cache = await caches.open(images);
  const match = await cache.match(request);
  if (match) return match;
  const response = await fetch(request);
  if (
    response.ok &&
    response.headers.get("content-type")?.startsWith("image/")
  ) {
    try {
      await cache.put(request, response.clone());
      const old = (await cache.keys()).slice(0, -60);
      await Promise.all(old.map((item) => cache.delete(item)));
    } catch {
      /* Device storage can be full. */
    }
  }
  return response;
}
self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (
    request.method !== "GET" ||
    url.origin !== self.location.origin ||
    url.pathname.startsWith("/api/")
  )
    return;
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request).catch(async () =>
        (await caches.open(release)).match("/index.html"),
      ),
    );
  } else if (shell.includes(url.pathname)) {
    event.respondWith(
      caches
        .open(release)
        .then(
          async (cache) => (await cache.match(url.pathname)) || fetch(request),
        ),
    );
  } else if (
    url.pathname.startsWith("/place-photos/") &&
    request.destination === "image"
  ) {
    event.respondWith(photo(request));
  }
});
