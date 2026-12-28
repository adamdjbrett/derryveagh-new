const CACHE = "v1";
const OFFLINE = "/offline/";

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.add(OFFLINE)));
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key)))));
  self.clients.claim();
});

// Show the response at once and store the copy in the background; a full disk must not look like being offline.
const save = (event, response) => {
  if (response.status === 200) {
    const copy = response.clone();
    event.waitUntil(caches.open(CACHE).then((cache) => cache.put(event.request, copy)).catch(() => {}));
  }
  return response;
};

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== location.origin || request.headers.has("range")) return;
  if (/^\/cdn-cgi\/|\.(?:pdf|mp4)$/i.test(url.pathname)) return;

  // no-cache: ask the server, even if the browser holds an unexpired copy from before the last deploy.
  // Pages: network first, then the saved copy, then the offline page.
  if (request.mode === "navigate") {
    event.respondWith(fetch(request, { cache: "no-cache" }).then((response) => save(event, response)).catch(async () => (await caches.match(request)) ?? caches.match(OFFLINE)));
    return;
  }
  // Scripts, styles and images: saved copy first, refreshed in the background.
  if (["script", "style", "image"].includes(request.destination)) {
    const fresh = fetch(request, request.destination === "script" ? { cache: "no-cache" } : {}).then((response) => save(event, response));
    event.waitUntil(fresh.catch(() => {}));
    event.respondWith(caches.match(request).then((saved) => saved ?? fresh));
  }
});
