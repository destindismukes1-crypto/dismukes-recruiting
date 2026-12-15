// Dismukes Recruiting — install helper only. NO caching at all:
// every page, sign-in, and API call goes to the network fresh, so
// nothing stale can ever be served. This worker only answers a
// page navigation when the phone is offline, with a plain note.
self.addEventListener("install", function () { self.skipWaiting(); });
self.addEventListener("activate", function (e) { e.waitUntil(self.clients.claim()); });
self.addEventListener("fetch", function (e) {
  var r = e.request;
  if (r.method !== "GET" || r.mode !== "navigate") return;
  e.respondWith(
    fetch(r).catch(function () {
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
