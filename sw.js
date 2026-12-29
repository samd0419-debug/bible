const CACHE_NAME = "davar-logos-v109";
const ASSETS = [
  "./",
  "./index.html",
  "./style.css?v=20",
  "./data.js?v=4",
  "./prompts.js?v=4",
  "./audio.js?v=26",
  "./map.js?v=10",
  "./theology-map-link.js?v=4",
  "./app.js?v=14",
  "./invite.js?v=17",
  "./feedback.js?v=3",
  "./monitor-modal.js?v=4",
  "./service-notice.js?v=5",
  "./manifest.json",
  "./icon.png"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS)).catch(() => {})
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // 1) HTML 페이지(index.html)는 네트워크 우선 -> 업데이트 즉시 반영
  const isHtml =
    req.mode === "navigate" ||
    url.pathname.endsWith("/") ||
    url.pathname.endsWith(".html");

  if (isHtml) {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((c) => c.put(req, copy)).catch(() => {});
          }
          return res;
        })
        .catch(() => caches.match(req).then((m) => m || caches.match("./index.html")))
    );
    return;
  }

  // 2) JS · CSS · 이미지 등은 캐시 즉시 반환 + 백그라운드 최신화 (오프라인 시 쿼리 무시 폴백)
  event.respondWith(
    caches.match(req).then((cached) => {
      const networkFetch = fetch(req)
        .then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((c) => c.put(req, copy)).catch(() => {});
          }
          return res;
        })
        .catch(() => cached || caches.match(req, { ignoreSearch: true }));

      return cached || networkFetch;
    })
  );
});