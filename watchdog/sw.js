// Watch Hawk — My Doors: tiny service worker so the page installs as a
// web app and opens fast. Door hawks always come from the network
// first (doors.json); the cached copy is only a fallback for offline.
var CACHE = "watchhawk-doors-v14";
var SHELL = [
  "/watchdog/",
  "/watchdog/index.html",
  "/watchdog/manifest.webmanifest",
  "/watchdog/icon-192.png",
  "/watchdog/icon-512.png",
  "/watchdog/apple-touch-icon.png",
  "/watchdog/badge-dismukes-recruiting.svg",
  "/watchdog/hawk-green.png",
  "/watchdog/hawk-yellow.png",
  "/watchdog/hawk-red.png",
  "/watchdog/hawk-cry.mp3",
  "/watchdog/hawk-perched.png",
  "/watchdog/hawk-flight.png",
  "/watchdog/hawk-tricolor.png",
  "/watchdog/hawk-tricolor-cut.png",
  "/watchdog/watch-hawk-golden-egg.png",
  "/watchdog/watch-hawk-baby.png",
  "/watchdog/watch-hawk-nest.png",
  "/watchdog/watch-hawk-ankh-emblem-3d.png"
];

self.addEventListener("install", function (e) {
  e.waitUntil(
    caches.open(CACHE).then(function (c) { return c.addAll(SHELL); })
      .then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener("activate", function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.map(function (k) {
        if (k !== CACHE) return caches.delete(k);
      }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener("fetch", function (e) {
  var url = new URL(e.request.url);
  if (e.request.method !== "GET") return;
  if (url.pathname === "/watchdog/doors.json") {
    // Lights: network first, cache fallback.
    e.respondWith(
      fetch(e.request).then(function (r) {
        var copy = r.clone();
        caches.open(CACHE).then(function (c) { c.put(e.request, copy); });
        return r;
      }).catch(function () { return caches.match(e.request); })
    );
    return;
  }
  if (url.origin === location.origin && url.pathname.indexOf("/watchdog/") === 0) {
    // Shell: cache first, refresh in the background.
    e.respondWith(
      caches.match(e.request).then(function (hit) {
        var net = fetch(e.request).then(function (r) {
          var copy = r.clone();
          caches.open(CACHE).then(function (c) { c.put(e.request, copy); });
          return r;
        }).catch(function () { return hit; });
        return hit || net;
      })
    );
  }
});
