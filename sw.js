// Dismukes Recruiting — install helper only. Build 2026-12-27-versionwatch
// (rolled 2026-12-31 phoneverdict: bytes changed so browsers pick up
// this worker on the next visit; behavior is identical).
// (bytes changed so browsers pick up this worker on the next visit;
// behavior is identical). NO caching at all:
// every page, sign-in, and API call goes to the network fresh, so
// nothing stale can ever be served. This worker only answers a
// page navigation when the phone is offline, with a plain note.
self.addEventListener("install", function () { self.skipWaiting(); });
self.addEventListener("activate", function (e) { e.waitUntil(self.clients.claim()); });
self.addEventListener("fetch", function (e) {
  var r = e.request;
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
