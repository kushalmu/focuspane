/* FocusPane v7.0.0 Offline Service Worker (iOS, iPadOS, Android & Desktop Web)
 * Pre-caches core shell, all 13 bundled fonts, and all 9 tiny wallpaper thumbnails (~97 KB).
 * MP4 Range requests pass cleanly through to network (required by iOS Safari!) and avoid huge install bloat.
 */
const CACHE = "focuspane-v7.0.0";
const ASSETS = [
  "./",
  "./index.html",
  "./styles.css",
  "./app.js",
  "./audio.js",
  "./dotmatrix.js",
  "./scenes.js",
  "./logo.png",
  "./manifest.json",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/apple-touch-icon.png",
  "./fonts/outfit-light.woff2",
  "./fonts/doto.woff2",
  "./fonts/silkscreen.woff2",
  "./fonts/pixelify.woff2",
  "./fonts/dotgothic.woff2",
  "./fonts/orbitron.woff2",
  "./fonts/playfair-italic.woff2",
  "./fonts/bodoni-moda.woff2",
  "./fonts/instrument-serif.woff2",
  "./fonts/fraunces.woff2",
  "./fonts/anton.woff2",
  "./fonts/unbounded.woff2",
  "./fonts/space-grotesk.woff2",
  "./wallpapers/misty-torii.jpg",
  "./wallpapers/deep-starfield.jpg",
  "./wallpapers/winter-snow.jpg",
  "./wallpapers/forest-katana.jpg",
  "./wallpapers/midnight-ocean.jpg",
  "./wallpapers/porsche-gt3-rs.jpg",
  "./wallpapers/samurai-flowers.jpg",
  "./wallpapers/blue-blackhole.jpg",
  "./wallpapers/peerless-katana.jpg",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  // Never intercept Range requests or MP4 streaming (iOS Safari requires native 206 responses!)
  if (req.headers.has("range") || url.pathname.endsWith(".mp4") || url.pathname.endsWith(".webm")) return;
  event.respondWith(
    caches.match(req).then((cached) => {
      if (cached) return cached;
      return fetch(req).then((res) => {
        if (res && res.status === 200) {
          const clone = res.clone();
          caches.open(CACHE).then((c) => c.put(req, clone)).catch(() => {});
        }
        return res;
      }).catch(() => cached || caches.match("./index.html"));
    })
  );
});
