// 오프라인 캐시: 앱 껍데기를 캐시하고, 목록(apps.enc.json)은 네트워크 우선으로 받되
// 오프라인이면 캐시된 암호문을 쓴다 (복호화는 PIN 입력 시 기기 안에서만 이뤄진다).
// 다운로드 링크 자체는 온라인이 필요하다.
const CACHE = "family-platform-v4"; // 앱 버전 v2.0
const ASSETS = [
  "./",
  "index.html",
  "manifest.webmanifest",
  "icons/icon-192.png",
  "icons/icon-512.png",
  "icons/icon-maskable-512.png"
];

self.addEventListener("install", event => {
  event.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)));
});

self.addEventListener("message", event => {
  if (event.data && event.data.type === "SKIP_WAITING") self.skipWaiting();
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", event => {
  const url = new URL(event.request.url);
  if (event.request.method !== "GET" || url.origin !== self.location.origin) return;
  // 페이지와 목록 파일은 최신본을 우선하되, 오프라인이면 캐시를 쓴다 (network-first)
  const isPage = event.request.mode === "navigate" ||
    url.pathname.endsWith("/") || url.pathname.endsWith("index.html");
  if (isPage || url.pathname.endsWith("apps.enc.json") || url.pathname.endsWith("apps.json")) {
    event.respondWith(
      fetch(event.request)
        .then(res => {
          if (res.ok){
            const copy = res.clone();
            caches.open(CACHE).then(c => c.put(event.request, copy));
          }
          return res;
        })
        .catch(() => caches.match(event.request).then(hit => hit || caches.match("index.html")))
    );
    return;
  }
  // 나머지는 캐시 우선, 없으면 네트워크
  event.respondWith(
    caches.match(event.request).then(hit => hit || fetch(event.request))
  );
});
