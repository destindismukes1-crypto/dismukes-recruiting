/* Jan 1, 2027 — DD VISIT LOGGER (city level).
   A silent visit counter that runs beside GoatCounter. Once per page
   load it records: the page path, the referrer, and the city / region /
   country the visitor's internet connection routes through.
   HONEST LIMIT: the city is IP-based — the city the connection comes
   out of, usually right, sometimes the next town over. It is NOT GPS
   and it never asks the visitor for their location.
   Rows land in the owner's own Supabase table `site_visits`
   (anon INSERT only — nobody can read the rows back through the API).
   If the geo lookup is blocked or fails, the visit is still logged
   with the city left blank rather than losing the visit.
   No visible UI, no prompts, nothing that can break a page:
   every step is wrapped and every failure is swallowed silently. */
(function () {
  try {
    if (window.__ddVisitLogged) return;
    window.__ddVisitLogged = true;

    var SB_URL = "https://wwqorezsjerwpizvindp.supabase.co";
    var SB_KEY = "sb_publishable_vuMAOZ29DTrQnrQDf9cIhQ_HROeipKu";

    function send(city, region, country) {
      try {
        var body = JSON.stringify({
          page: (location.pathname || "/").slice(0, 500),
          referrer: (document.referrer || "").slice(0, 500) || null,
          city: city || null,
          region: region || null,
          country: country || null
        });
        fetch(SB_URL + "/rest/v1/site_visits", {
          method: "POST",
          keepalive: true,
          headers: {
            "apikey": SB_KEY,
            "Authorization": "Bearer " + SB_KEY,
            "Content-Type": "application/json",
            "Prefer": "return=minimal"
          },
          body: body
        }).catch(function () {});
      } catch (e) {}
    }

    var done = false;
    function finish(c, r, k) {
      if (done) return;
      done = true;
      send(c, r, k);
    }

    function timedFetch(url, ms) {
      var ctl = ("AbortController" in window) ? new AbortController() : null;
      var timer = setTimeout(function () {
        if (ctl) { try { ctl.abort(); } catch (e) {} }
      }, ms);
      return fetch(url, ctl ? { signal: ctl.signal } : {})
        .then(function (r) { clearTimeout(timer); return r.json(); })
        .catch(function (e) { clearTimeout(timer); throw e; });
    }

    timedFetch("https://ipapi.co/json/", 2500)
      .then(function (g) {
        if (g && !g.error && (g.city || g.region || g.country_name)) {
          finish(g.city, g.region, g.country_name || g.country);
        } else {
          throw new Error("geo1");
        }
      })
      .catch(function () {
        timedFetch("https://ipwho.is/", 2500)
          .then(function (g) {
            if (g && g.success !== false) finish(g.city, g.region, g.country);
            else finish(null, null, null);
          })
          .catch(function () { finish(null, null, null); });
      });
  } catch (e) {}
})();
