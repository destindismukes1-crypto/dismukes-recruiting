// Dismukes Recruiting — install helper + music file cache. Build 2026-12-31-jobgo5
// (rolled 2026-12-31 Job Go buddies build: guide hawk flying the same
// bearing as the line and arrow, the dog walking beside little DD on the
// real fix stream, and the blue line gone BOLD — solid, thick, dark-
// under-stroked — after the owner read it as faded on his phone. A
// byte-changed worker so every phone picks up the fresh build.)
// (rolled 2026-12-31 Job Go fix 4: a byte-changed worker so every phone
// picks up the fresh-page worker on its next visit — the worker update
// check is byte-for-byte, and this roll is how a phone holding any
// older worker is forced onto the current one. Pages are STILL never
// cached — the latency pass below stands word for word.)
// (rolled 2026-12-31 latency pass: pages are STILL never cached —
// every page, sign-in, and API call goes to the network fresh, so
// nothing stale can ever be served, and a navigation answered by
// this worker only happens when the phone is offline, with a plain
// note. What changed: SONG FILES are cached, runtime-only. The
// music ride re-fetched a ~4-5 MB song from the network on every
// page hop, tab discard and takeover, which measured 2-9 s of
// silence per hop on the owner's phone. Now the first play of a
// song also leaves a copy in the dd-audio cache, and every later
// play of that same file is served from the phone's own disk —
// no network at all. Only requests the player itself makes are
// stored (nothing is pre-downloaded), and a failed cache write
// never blocks the song: it falls through to the network.)
var DD_AUDIO_CACHE = "dd-audio-v20270101-greet1";
/* Offline-downloads completion (Jan 1, 2027): the MUSIC DOOR's own
   shell gets a cache of its own, so a phone that saved songs can
   reload /music/ with the towers down and play them from IndexedDB.
   Network-first while there IS signal (the fresh page always wins);
   the cached shell is only the no-signal fallback, and only for
   /music/ + the scripts that door itself loads. Every other page
   keeps the never-cached rule below, word for word. The audio
   cache name is unchanged, so saved song copies survive. */
var DD_MUSIC_SHELL_CACHE = "dd-music-shell-v20270101-offline1";
function ddIsMusicShell(r) {
  try {
    var u = new URL(r.url);
    if (u.origin !== self.location.origin) return false;
    return u.pathname === "/music/" || u.pathname === "/music/index.html" ||
      u.pathname === "/music/library.js" || u.pathname === "/music/jokes-live.js" ||
      u.pathname === "/music/manifest.webmanifest" ||
      u.pathname === "/assets/site/app-tabs.js" || u.pathname === "/assets/site/back-bar.js" ||
      u.pathname === "/assets/site/access-entry.js" || u.pathname === "/assets/site/homescreen.js";
  } catch (e) { return false; }
}
function ddMusicShellFetch(e) {
  var r = e.request;
  return fetch(r).then(function (resp) {
    if (resp && resp.ok) {
      var copy = resp.clone();
      e.waitUntil(caches.open(DD_MUSIC_SHELL_CACHE).then(function (cache) {
        return cache.put(r, copy);
      }).catch(function () {}));
    }
    return resp;
  }).catch(function () {
    return caches.open(DD_MUSIC_SHELL_CACHE).then(function (cache) {
      return cache.match(r, { ignoreSearch: true }).then(function (hit) {
        if (hit) return hit;
        if (r.mode === "navigate") return new Response(
          "<!DOCTYPE html><html lang=\"en\"><head><meta charset=\"UTF-8\"><title>DD Music</title></head>" +
          "<body style=\"background:#000;color:#fff;font-family:Arial,sans-serif;padding:28px\">" +
          "<h1 style=\"color:#39FF14\">No signal right now.</h1>" +
          "<p style=\"font-size:19px\">DD Music needs one visit with signal before it can open offline. Get a signal, then try again.</p></body></html>",
          { headers: { "Content-Type": "text/html; charset=UTF-8" } });
        throw new Error("music shell not cached");
      });
    });
  });
}
self.addEventListener("install", function () { self.skipWaiting(); });
self.addEventListener("activate", function (e) {
  e.waitUntil(
    caches.keys().then(function (names) {
      return Promise.all(names.map(function (n) {
        if (n.indexOf("dd-audio-") === 0 && n !== DD_AUDIO_CACHE) return caches.delete(n);
        if (n.indexOf("dd-music-shell-") === 0 && n !== DD_MUSIC_SHELL_CACHE) return caches.delete(n);
        if (n.indexOf("dd-shell-") === 0 && n !== DD_SHELL_CACHE) return caches.delete(n);
        if (n.indexOf("dd-tiles-") === 0 && n !== DD_TILE_CACHE) return caches.delete(n);
        return null;
      }));
    }).then(function () { return self.clients.claim(); })
  );
});
function ddIsAudio(r) {
  if (r.method !== "GET") return false;
  if (r.destination === "audio") return true;
  try { return /\.(mp3|m4a|aac|ogg|oga|wav|flac)$/i.test(new URL(r.url).pathname); }
  catch (e) { return false; }
}
function ddAudioFetch(e) {
  var r = e.request, url = r.url;
  return caches.open(DD_AUDIO_CACHE).then(function (cache) {
    return cache.match(url).then(function (hit) {
      if (hit) return hit;
      var ranged = !!r.headers.get("range");
      return fetch(r).then(function (resp) {
        if (!ranged && resp && (resp.status === 200 || resp.type === "opaque")) {
          /* a whole file came back: keep a copy for the next hop */
          var copy = resp.clone();
          e.waitUntil(cache.put(url, copy).catch(function () {}));
        } else if (resp) {
          /* the player asked for a slice, or the answer is a
             partial: never store a slice as if it were the song.
             Fetch the whole file in the background and store that. */
          e.waitUntil(fetch(url).then(function (full) {
            if (full && (full.status === 200 || full.type === "opaque"))
              return cache.put(url, full).catch(function () {});
          }).catch(function () {}));
        }
        return resp;
      });
    });
  }).catch(function () { return fetch(r); });
}
/* Towers-down stack (Jan 1, 2027): three doors — Survival in
   DD Chat, the Network profile + DD Chat code, and DD Job Go —
   keep their shells on the phone (network-first: signal always
   wins; the copy is only the towers-down fallback), and Job Go
   map tiles get a cache of their own for the home-turf save.
   The music shell above and the audio road are untouched. */
/* Jan 1, 2027 ~10:21 AM bar build: the name bumped td1 -> bar1
   so every phone drops the pre-bar /ddchat/ shell copy — the
   activate sweep below deletes dd-shell-* names that are not
   this one, and the new cache refills from the new bytes. The
   lane stays network-first; the cache is still only the
   towers-down fallback. */
var DD_SHELL_CACHE = "dd-shell-v20270101-bar1";
var DD_TILE_CACHE = "dd-tiles-v1";

function ddLanePath(p) {
  if (!p) return false;
  p = p.replace(/index\.html$/, "");
  return p === "/ddchat/" || p === "/network/" || p === "/hawk-hunt/";
}
function ddShellWorthy(r) {
  var u;
  try { u = new URL(r.url); } catch (e) { return false; }
  if ((u.hostname === "cdn.jsdelivr.net" && u.pathname.indexOf("/npm/@supabase/supabase-js@2") === 0) ||
      (u.hostname === "unpkg.com" && u.pathname.indexOf("/@supabase/supabase-js@2") === 0)) {
    /* The sign-in library the Network door is built on: same public
       bytes for everyone, and without it the Network page cannot
       even open its own code offline — its script stops at the
       door. Network-first keeps the copy fresh on every signal. */
    return true;
  }
  if (u.hostname === "unpkg.com" && u.pathname.indexOf("/leaflet@1.9.4/dist/") === 0) {
    /* The Leaflet library files ride on view, whoever asked: they
       are the same public bytes for every door that uses them
       (the hunt, DD Earth), and the shell that loads the hunt can
       report the root page as a script's referrer — gating these
       on the referrer left the hunt with no map offline. */
    return true;
  }
  if (u.origin !== self.location.origin) return false;
  if (u.pathname.indexOf("/music/") === 0) return false; /* the music lane is its own crew's */
  if (r.mode === "navigate") return ddLanePath(u.pathname);
  try { return ddLanePath(new URL(r.referrer).pathname); } catch (e) { return false; }
}
function ddShellFetch(e) {
  var r = e.request;
  var fresh = r.mode === "navigate" ? fetch(new Request(r.url, { cache: "reload" })) : fetch(r);
  return fresh.then(function (resp) {
    if (resp && (resp.status === 200 || resp.type === "opaque")) {
      var copy = resp.clone();
      e.waitUntil(caches.open(DD_SHELL_CACHE).then(function (c) { return c.put(r.url, copy); }).catch(function () {}));
    }
    return resp;
  }).catch(function () {
    return caches.open(DD_SHELL_CACHE).then(function (c) {
      return c.match(r.url, { ignoreSearch: r.mode === "navigate" });
    }).then(function (hit) {
      if (hit) return hit;
      if (r.mode === "navigate") return ddOfflinePage();
      return new Response("", { status: 504, statusText: "offline" });
    });
  });
}
function ddOfflinePage() {
  return new Response(
    "<!DOCTYPE html><html lang=\"en\"><head><meta charset=\"UTF-8\">" +
    "<meta name=\"viewport\" content=\"width=device-width, initial-scale=1\">" +
    "<title>Dismukes Recruiting</title></head>" +
    "<body style=\"background:#000;color:#fff;font-family:Arial,sans-serif;padding:28px\">" +
    "<h1 style=\"color:#39FF14\">No signal right now.</h1>" +
    "<p style=\"font-size:19px\">Dismukes Recruiting needs internet so jobs, profiles, and your sign-in are always fresh. Get a signal, then tap below.</p>" +
    "<p><a href=\"/\" style=\"display:block;text-align:center;background:#39FF14;color:#000;font-weight:800;font-size:20px;padding:18px;border-radius:12px;text-decoration:none\">TRY AGAIN</a></p>" +
    "</body></html>",
    { headers: { "Content-Type": "text/html; charset=UTF-8" } }
  );
}
function ddTileFetch(e) {
  var r = e.request;
  return caches.open(DD_TILE_CACHE).then(function (cache) {
    return cache.match(r.url).then(function (hit) {
      if (hit) return hit;
      return fetch(r).then(function (resp) {
        if (resp && (resp.status === 200 || resp.type === "opaque")) {
          var copy = resp.clone();
          e.waitUntil(cache.put(r.url, copy).catch(function () {}));
        }
        return resp;
      }).catch(function () {
        /* No tile and no signal: answer with an ERROR, never a fake
           blank tile. A blank handed back as if it were a real tile is
           one Leaflet marks loaded and never asks for again — on a
           weak signal the first failed tiles turned the whole map
           into a lasting black square even after the signal came back
           (owner's phone, Jan 1 2027). An errored tile shows the same
           empty ground while it is missing, but Leaflet asks for it
           again when the layer redraws, so the map can heal itself. */
        return new Response("", { status: 504, statusText: "tile unavailable offline" });
      });
    });
  }).catch(function () { return fetch(r); });
}

self.addEventListener("fetch", function (e) {
  var r = e.request;
  if (r.method === "GET" && ddIsMusicShell(r)) {
    e.respondWith(ddMusicShellFetch(e));
    return;
  }
  if (r.method === "GET" && ddShellWorthy(r)) return;
  if (r.method === "GET" && r.mode !== "navigate" && ddIsAudio(r)) {
    e.respondWith(ddAudioFetch(e));
    return;
  }
  if (r.method !== "GET" || r.mode !== "navigate") return;
  /* cache:"reload" matters: the host answers pages with
     Cache-Control: max-age=600, so without this the browser may
     reuse its own copy of a page for up to 10 minutes and a pushed
     fix would not show. "reload" makes the browser skip its copy
     and ask the network, so the newest page is the one served. */
  e.respondWith(
    fetch(new Request(r.url, { cache: "reload" })).catch(function () {
      return new Response(
        "<!DOCTYPE html><html lang=\"en\"><head><meta charset=\"UTF-8\">" +
        "<meta name=\"viewport\" content=\"width=device-width, initial-scale=1\">" +
        "<title>Dismukes Recruiting</title></head>" +
        "<body style=\"background:#000;color:#fff;font-family:Arial,sans-serif;padding:28px\">" +
        "<h1 style=\"color:#39FF14\">No signal right now.</h1>" +
        "<p style=\"font-size:19px\">Dismukes Recruiting needs internet so jobs, profiles, and your sign-in are always fresh. Get a signal, then tap below.</p>" +
        "<p><a href=\"/\" style=\"display:block;text-align:center;background:#39FF14;color:#000;font-weight:800;font-size:20px;padding:18px;border-radius:12px;text-decoration:none\">TRY AGAIN</a></p>" +
        "</body></html>",
        { headers: { "Content-Type": "text/html; charset=UTF-8" } }
      );
    })
  );
});

/* Dec 17: phone notifications (web push). This only shows a notice the
   server really sent; it caches nothing and asks for no permission.
   Tapping the notice opens the network. */
self.addEventListener("push", function (e) {
  var d = {};
  try { d = e.data ? e.data.json() : {}; } catch (err) {}
  /* Fixed door only: a push can never send this phone anywhere but
     the network, and lock-screen words stay short and generic. */
  e.waitUntil(self.registration.showNotification("DD Trade Network", {
    body: String(d.body || "Something new in DD Trade Network.").slice(0, 120),
    icon: "/assets/site/cowboy-icon-192.png",
    badge: "/assets/site/cowboy-icon-192.png",
    data: { url: "/network/" }
  }));
});
self.addEventListener("notificationclick", function (e) {
  e.notification.close();
  e.waitUntil(clients.matchAll({ type: "window", includeUncontrolled: true }).then(function (list) {
    for (var i = 0; i < list.length; i++) {
      try {
        var u = new URL(list[i].url);
        if (u.origin === self.location.origin && u.pathname === "/network/" && "focus" in list[i])
          return list[i].focus();
      } catch (err) {}
    }
    return clients.openWindow("/network/");
  }));
});

self.addEventListener("fetch", function (e) {
  var r = e.request;
  if (r.method !== "GET") return;
  if (ddIsAudio(r)) return; /* the audio road above answers first, unchanged */
  var u;
  try { u = new URL(r.url); } catch (err) { return; }
  if (u.hostname === "tile.openstreetmap.org") { e.respondWith(ddTileFetch(e)); return; }
  if (ddShellWorthy(r)) { e.respondWith(ddShellFetch(e)); return; }
});
