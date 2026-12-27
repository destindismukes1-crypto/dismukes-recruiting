// DD Chat — service worker. Build 2026-12-27-versionwatch. Two jobs only:
//  1) Navigations: always fetch fresh (the host answers pages with
//     Cache-Control max-age=600; "reload" skips the browser's copy so a
//     pushed fix shows at once). Offline gets a plain DD Chat note.
//     Nothing is cached, ever — same house rule as the root worker.
//  2) Web Push: show the buzz the server really sent, and only ever
//     open DD Chat when it is tapped. Lock-screen words stay short
//     and generic — the payload carries no message words and no
//     sender name, and this worker invents none.
self.addEventListener("install", function () { self.skipWaiting(); });
self.addEventListener("activate", function (e) { e.waitUntil(self.clients.claim()); });
self.addEventListener("fetch", function (e) {
  var r = e.request;
  if (r.method !== "GET" || r.mode !== "navigate") return;
  e.respondWith(
    fetch(new Request(r.url, { cache: "reload" })).catch(function () {
      return new Response(
        "<!DOCTYPE html><html lang=\"en\"><head><meta charset=\"UTF-8\">" +
        "<meta name=\"viewport\" content=\"width=device-width, initial-scale=1\">" +
        "<title>DD Chat</title></head>" +
        "<body style=\"background:#101412;color:#fff;font-family:Arial,sans-serif;padding:28px\">" +
        "<h1 style=\"color:#39FF14\">No signal right now.</h1>" +
        "<p style=\"font-size:19px\">DD Chat needs internet so your people and your messages are always fresh. Get a signal, then tap below.</p>" +
        "<p><a href=\"/ddchat/\" style=\"display:block;text-align:center;background:#39FF14;color:#000;font-weight:800;font-size:20px;padding:18px;border-radius:12px;text-decoration:none\">TRY AGAIN</a></p>" +
        "</body></html>",
        { headers: { "Content-Type": "text/html; charset=UTF-8" } }
      );
    })
  );
});

self.addEventListener("push", function (e) {
  var d = {};
  try { d = e.data ? e.data.json() : {}; } catch (err) {}
  var body = String(d.body || "You have a new message on DD Chat.").slice(0, 120);
  var kind = String(d.kind || "message");
  var opts = {
    body: body,
    icon: "/icon-192.png",
    badge: "/icon-192.png",
    tag: kind === "call" ? "ddchat-call" : "ddchat-msg",
    renotify: kind === "call",
    data: { url: "/ddchat/" }
  };
  if (kind === "call") opts.requireInteraction = true;
  e.waitUntil(self.registration.showNotification("DD Chat", opts));
});
self.addEventListener("notificationclick", function (e) {
  e.notification.close();
  e.waitUntil(clients.matchAll({ type: "window", includeUncontrolled: true }).then(function (list) {
    for (var i = 0; i < list.length; i++) {
      try {
        var u = new URL(list[i].url);
        if (u.origin === self.location.origin && u.pathname.indexOf("/ddchat/") === 0 && "focus" in list[i])
          return list[i].focus();
      } catch (err) {}
    }
    return clients.openWindow("/ddchat/");
  }));
});
