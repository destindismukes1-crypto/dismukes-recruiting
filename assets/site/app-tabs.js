/* Dec 17: one fluent app, same bottom bar everywhere inside
   Dismukes. Destin: tapping Hawk or another door must not make the
   bar go away, and it should feel the same across all of them.
   Look lives in app-shell.css, shared with the network's own bar:
   same nine taps, order, icons, labels, height, colors, active
   door, and safe area. Me is last. Fullscreen games use
   game-exit.js instead so controls are not covered.

   The notifications bell is TOP-LEFT only, never a bottom tap.
   Signed in, it carries the network bell's real count: unread
   notifications + due reminders + Destin's unread member messages.
   Only count fields are requested; no name, message, or reminder
   words reach the badge. Guests get no bell at all, like the
   network. A member's own thread is not counted here because the
   existing thread door marks it read when opened; the network
   badge has that same limit. */
(function () {
  /* Dec 27, 2026: back-bar.js can load this file a second time (its
     "already loaded?" check runs before the page's own app-tabs
     script tag is parsed, so it cannot see it). One run only —
     a second run used to stack duplicate song-ride holders and
     re-bind the bars. */
  if (window.__ddAppShellLoaded) return;
  window.__ddAppShellLoaded = true;
  var path = location.pathname;
  if (/\/network\/?$/.test(path) || document.getElementById("appTabs")) return;

  var tabsLeft = [
    ["home", "🏠", "Home", "/", "Home — Dismukes Recruiting"],
    ["feed", "📰", "Feed", "/network/?tab=feed", "Feed — DD Trade Network"],
    ["games", "🎮", "Games", "/games.html", "Games — the Break Room"],
    ["bid", "🏛️", "Bid", "/bid/rooms/", "Bid — all the bid rooms"],
    ["rooms", "🛏️", "Rooms", "/per-diem-stays/", "Rooms — per diem stays"]
  ];
  var tabsRight = [
    ["doors", "🚪", "Doors", "/network/?tab=doors", "Doors — all our doors"],
    ["market", "🏷️", "Market", "/marketplace/", "Marketplace"],
    ["hawk", "🦅", "Hawks", "/hawks/", "Hawks — one page, all the hawks"],
    ["me", "🤠", "Me", "/network/?tab=me", "Me — my profile"]
  ];

  function activeTab(p) {
    if (p === "/" || p === "/index.html") return "home";
    if (/^\/(bid|bid-barn|bid-board|all-boards-pass)(\/|$)/.test(p)) return "bid";
    if (/^\/per-diem-stays(\/|$)/.test(p)) return "rooms";
    if (/^\/marketplace(\/|$)/.test(p)) return "market";
    if (/^\/(hawks|my-hawk|watchhawk|texthawk|cert-hawk|pay-hawk|failure-log|second-chance-seal|form-hawk|name-hawk|listing-hawk|watch-hawk-outbound|quiet-quote|jsa-builder|traffichawk|document-looker|pitch-hawk)(\/|$)/.test(p)) return "hawk";
    if (/^\/globe(\/|$)/.test(p)) return "world";
    if (/^\/games\.html$/.test(p) || /^\/games(\/|$)/.test(p)) return "games";
    if (/^\/ddchat(\/|$)/.test(p)) return "chat";
    if (/^\/boards(\/|$)/.test(p)) return "doors";
    if (/^\/profile(\/|$)/.test(p)) return "people";
    return "";
  }

  /* Intent-only prefetch: a finger or cursor heading for a door
     warms that one internal page. Nothing prerenders, so no page
     scripts, counts, or sign-in checks run before a real tap, and
     data-saver phones are left alone. */
  var warmed = window.__ddWarmedDoors || (window.__ddWarmedDoors = {});
  function warm(href) {
    try {
      var url = new URL(href, location.href);
      if (url.origin !== location.origin || warmed[url.href]) return;
      if (navigator.connection && navigator.connection.saveData) return;
      warmed[url.href] = true;
      var l = document.createElement("link");
      l.rel = "prefetch"; l.as = "document"; l.href = url.href;
      document.head.appendChild(l);
    } catch (e) { /* a plain tap still works */ }
  }

  function bindBar(nav) {
    [].forEach.call(nav.querySelectorAll("a"), function (a) {
      if (a.__ddShellBound) return;
      a.__ddShellBound = true;
      ["pointerenter", "focus", "touchstart"].forEach(function (name) {
        a.addEventListener(name, function () { warm(a.href); }, { passive: true });
      });
      a.addEventListener("pointerdown", function () {
        [].forEach.call(nav.querySelectorAll(".dd-tapped"), function (x) {
          x.classList.remove("dd-tapped");
        });
        a.classList.add("dd-tapped");
        warm(a.href);
      }, { passive: true });
      a.addEventListener("click", function (e) {
        var url;
        try { url = new URL(a.href, location.href); } catch (err) { return; }
        /* Tapping the door you are already on goes to its top,
           like an app, instead of reloading the whole page. Back
           and scroll restoration elsewhere stay the browser's. */
        if (url.pathname === location.pathname && url.search === location.search) {
          e.preventDefault();
          a.classList.remove("dd-tapped");
          var still = window.matchMedia &&
            matchMedia("(prefers-reduced-motion: reduce)").matches;
          window.scrollTo({ top: 0, behavior: still ? "auto" : "smooth" });
        }
      });
    });
  }

  function mountBar() {
    var nav = document.getElementById("ddAppTabs");
    if (!nav) {
      nav = document.createElement("nav");
      nav.id = "ddAppTabs";
      nav.setAttribute("aria-label", "DD Trade Network");
      function tabHtml(t) {
        return '<a data-dd-tab="' + t[0] + '" href="' + t[3] +
          '" aria-label="' + t[4] + '"><span aria-hidden="true">' +
          t[1] + "</span>" + t[2] + "</a>";
      }
      /* Dec 24, 2026 (Destin): ONE BAR — every door visible at once, no
         swipe, no scroll, no hidden doors. And the WORLD moved OUT of
         the bar to the top-left of the header (see mountWorldTop). The
         bar is doors only, spread evenly across the full width. DD Chat
         is NOT a bar door — it lives in the home GET DD CHAT box and
         the small envelope door in the network feed's hawk-search row.
         Dec 24, 2026 ONE CHROME: this bar's icons are the canonical
         set, identical to the network's own bar — 🏠 Home, 📰 Feed
         (newspaper everywhere, never the web), 🎮 Games, 🏛️ Bid,
         🛏️ Rooms, 🚪 Doors, 🏷️ Market, 🦅 Hawks, 🤠 Me. */
      nav.innerHTML = tabsLeft.concat(tabsRight).map(tabHtml).join("");
      document.body.appendChild(nav);
    }
    /* Every page turn is a plain full load (the old in-page song
       router is gone — the song lives on the home page only), so
       each destination lights its own door on arrival. */
    var active = activeTab(location.pathname);
    [].forEach.call(nav.querySelectorAll("a"), function (a) {
      a.classList.remove("dd-tapped");
      if (a.getAttribute("data-dd-tab") === active) a.setAttribute("aria-current", "page");
      else a.removeAttribute("aria-current");
    });
    document.body.classList.add("dd-has-app-tabs");
    bindBar(nav);
    return nav;
  }

  /* ---- top-left bell, existing saved network session only ---- */
  var API = "https://wwqorezsjerwpizvindp.supabase.co";
  var PUBLIC_KEY = "sb_publishable_vuMAOZ29DTrQnrQDf9cIhQ_HROeipKu";
  var STORE = "sb-wwqorezsjerwpizvindp-auth-token";

  function savedSession() {
    try {
      var s = JSON.parse(localStorage.getItem(STORE) || "null");
      return s && s.access_token && s.user && s.user.id ? s : null;
    } catch (e) { return null; }
  }
  function refresh(session) {
    if (!session.refresh_token) return Promise.resolve(null);
    return fetch(API + "/auth/v1/token?grant_type=refresh_token", {
      method: "POST",
      headers: { apikey: PUBLIC_KEY, "Content-Type": "application/json" },
      body: JSON.stringify({ refresh_token: session.refresh_token })
    }).then(function (r) { return r.ok ? r.json() : null; })
      .then(function (fresh) {
        if (!fresh || !fresh.access_token) return null;
        fresh.expires_at = fresh.expires_at ||
          Math.floor(Date.now() / 1000) + (fresh.expires_in || 3600);
        var merged = Object.assign({}, session, fresh);
        try { localStorage.setItem(STORE, JSON.stringify(merged)); } catch (e) {}
        return merged;
      }).catch(function () { return null; });
  }
  function liveSession(force) {
    var s = savedSession();
    if (!s) return Promise.resolve(null);
    if (force || !s.expires_at || s.expires_at <= Date.now() / 1000 + 30) return refresh(s);
    return Promise.resolve(s);
  }
  function rpc(session, name, fields) {
    return fetch(API + "/rest/v1/rpc/" + name + "?select=" + fields, {
      method: "POST",
      headers: {
        apikey: PUBLIC_KEY,
        Authorization: "Bearer " + session.access_token,
        "Content-Type": "application/json"
      },
      body: "{}"
    }).then(function (r) {
      if (r.status === 401) { var e = new Error("auth"); e.auth = true; throw e; }
      if (!r.ok) throw new Error(name);
      return r.json();
    });
  }
  function dateKey(d) {
    return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") +
      "-" + String(d.getDate()).padStart(2, "0");
  }
  function countFor(session) {
    return Promise.all([
      rpc(session, "network_notifications", "is_read"),
      rpc(session, "network_my_reminders", "due_at,all_day,date_only,done_at"),
      /* Empty for everyone except Destin; unread count field only. */
      rpc(session, "network_owner_inbox", "unread").catch(function (e) {
        if (e && e.auth) throw e;
        return [];
      })
    ]).then(function (rows) {
      var today = dateKey(new Date());
      var unread = rows[0].filter(function (n) { return !n.is_read; }).length;
      var due = rows[1].filter(function (x) {
        return !x.done_at && (x.all_day ? x.date_only <= today
          : new Date(x.due_at) <= new Date());
      }).length;
      var messages = rows[2].reduce(function (a, t) { return a + (+t.unread || 0); }, 0);
      return unread + due + messages;
    });
  }
  function paintBell(total) {
    var bell = document.getElementById("ddBell");
    if (!bell) return;
    var badge = bell.querySelector(".dd-bell-badge");
    badge.hidden = !total;
    badge.textContent = total > 99 ? "99+" : String(total);
    bell.setAttribute("aria-label", total
      ? "Notifications — " + total + " new" : "Notifications");
  }
  function removeBell() {
    var bell = document.getElementById("ddBell");
    if (bell) bell.remove();
    var bar = document.getElementById("ddBackBar");
    if (bar) bar.classList.remove("dd-back-with-bell");
  }
  function loadBellCount() {
    if (!document.getElementById("ddBell")) return;
    liveSession(false).then(function (session) {
      /* Dec 24, 2026 ONE CHROME (Destin): the bell STANDS in the top
         banner on every page, guests too — same as the Doors banner.
         No session just means no badge count, never no bell. */
      if (!session) return null;
      return countFor(session).catch(function (e) {
        if (!e || !e.auth) throw e;
        return liveSession(true).then(function (fresh) {
          if (!fresh) return null;
          return countFor(fresh);
        });
      }).then(function (total) {
        if (total === null || total === undefined) return;
        window.__ddBellCache = { user: session.user.id, total: total };
        paintBell(total);
      });
    }).catch(function () { /* bell stays a real door; no made-up badge */ });
  }
  function mountBell() {
    if (document.getElementById("ddBell")) { loadBellCount(); return; }
    var bell = document.createElement("a");
    bell.id = "ddBell";
    bell.className = "dd-bell";
    bell.href = "/network/?tab=bell";
    bell.setAttribute("aria-label", "Notifications");
    bell.innerHTML = '<span aria-hidden="true">🔔</span>' +
      '<span class="dd-bell-badge" hidden></span>';
    bell.addEventListener("pointerenter", function () { warm(bell.href); }, { passive: true });
    bell.addEventListener("touchstart", function () { warm(bell.href); }, { passive: true });

    var slot = document.querySelector("#ddTopShell .dd-top-left");
    var back = document.getElementById("ddBackBar");
    var header = document.querySelector(".topbar-in");
    if (slot) {
      slot.appendChild(bell);
    } else if (back) {
      back.classList.add("dd-back-with-bell");
      back.insertBefore(bell, back.firstChild);
    } else if (header) {
      header.insertBefore(bell, header.firstChild);
    } else return;

    var cache = window.__ddBellCache;
    if (cache && cache.user === session.user.id) paintBell(cache.total);
    loadBellCount();
  }

  /* ---- one top bar everywhere: bell slot left, wordmark, MENU ---- */
  function mountTopShell() {
    if (document.getElementById("ddTopShell") || document.getElementById("ddTopBar")) return null;
    /* Dec 24, 2026 (Destin): the recruiting HOME page carries ONE
       fluent top bar of its own (brand stack, song, games, menu) —
       the shell does not stack a second bar on top of it there.
       Home test is the same one home-song.js uses. */
    if (/^\/(index\.html)?$/.test(location.pathname)) return null;
    if (document.getElementById("menuBtn") && document.getElementById("the-song")) return null;
    if (!document.body) return null;
    var shell = document.createElement("div");
    shell.id = "ddTopShell";
    /* Dec 27, 2026 ONE HEADER (Destin, pinned on the live call): the
       shell header IS the network's #ddTopBar — same pieces, same
       order, same clothes: bell slot (bell + WORLD seat themselves
       in .dd-top-left), crest, the wordmark as <strong>/<small>
       (DISMUKES RECRUITING over DD TRADE NETWORK), Friends, Messages,
       Language, Menu. At phone width the wordmark takes its own row
       under the icons, exactly like the network (app-shell.css,
       Dec 27 canonical block). The old shell variant — wordmark
       squeezed inline in a smaller stack, no Messages, no Language —
       is gone. Messages/Language are doors into the network, where
       those buttons live; every control here answers its tap. */
    shell.innerHTML =
      '<div class="dd-top-left"></div>' +
      '<img class="dd-top-logo" src="/assets/site/logo.webp" alt="Dismukes Recruiting logo">' +
      '<a class="dd-wordmark" href="/network/" aria-label="Dismukes Recruiting — DD Trade Network">' +
      '<strong>DISMUKES <em>RECRUITING</em></strong>' +
      '<small>DD TRADE NETWORK</small></a>' +
      '<a class="dd-top-friends" href="/network/?tab=people" aria-label="Friends — the people of the network"><span aria-hidden="true">👷</span><small>Friends</small></a>' +
      '<a class="dd-top-messages" href="/network/?tab=messages" aria-label="Messages"><span aria-hidden="true">✉️</span><small>Messages</small></a>' +
      '<a class="dd-top-lang" href="/network/" aria-label="Language / Idioma"><span aria-hidden="true">🌐</span></a>' +
      '<a class="dd-top-menu" href="/network/?tab=doors" aria-label="Menu — all doors">☰</a>';
    document.body.insertBefore(shell, document.body.firstChild);
    return shell;
  }

  /* Dec 24, 2026 (Destin): a COMMAND CENTER seat on the bottom bar,
     owner-only. It is appended ONLY after the saved session's own
     network profile answers kind === "owner" — guests and members
     never get the element at all, not greyed out, not present. */
  /* Dec 24, 2026 (Destin): Command Center is NOT a bottom-bar door — it lives inside Me on the network. The shell bar never carries it. */

  /* Dec 24, 2026 (Destin): "Take the world off the bottom bar and put
     it up in the top bar — on the left, like a little world floating
     up there." A LITTLE world (~48px) at the top-left of the header,
     right beside the bell — still a live joystick ball (drag spins it,
     flick keeps the spin; world-ball.js), and a clean tap still opens
     /globe/ in door mode. If a page has no header slot at all, it
     floats fixed at the top-left. */
  function mountWorldTop() {
    if (document.querySelector(".worldTop")) return;
    var a = document.createElement("a");
    a.className = "worldTop";
    a.href = "/globe/?door=1";
    a.setAttribute("aria-label", "World — open the globe. Drag it to spin it.");
    a.innerHTML = '<span class="worldTopBall" aria-hidden="true">🌍</span>' +
      '<span class="worldTopLab" aria-hidden="true">WORLD</span>';
    var bell = document.getElementById("ddBell");
    var slot = document.querySelector("#ddTopShell .dd-top-left");
    var header = document.querySelector(".topbar-in");
    if (bell && bell.parentNode) bell.parentNode.insertBefore(a, bell.nextSibling);
    else if (slot) slot.appendChild(a);
    else if (header) header.insertBefore(a, header.firstChild);
    else { a.classList.add("worldTopFixed"); document.body.appendChild(a); }
    /* Some pages (the home page) load this shell BEFORE their header
       exists in the parse — if the world had to float fixed, retry
       the header placement once the DOM is whole so it lands IN the
       top bar, left side, instead of covering the logo. */
    if (a.classList.contains("worldTopFixed")) {
      document.addEventListener("DOMContentLoaded", function () {
        var b2 = document.getElementById("ddBell");
        var s2 = document.querySelector("#ddTopShell .dd-top-left");
        var h2 = document.querySelector(".topbar-in");
        if (b2 && b2.parentNode) { b2.parentNode.insertBefore(a, b2.nextSibling); a.classList.remove("worldTopFixed"); }
        else if (s2) { s2.appendChild(a); a.classList.remove("worldTopFixed"); }
        else if (h2) { h2.insertBefore(a, h2.firstChild); a.classList.remove("worldTopFixed"); }
      });
    }
    if (!window.__ddWorldBallLoaded) {
      window.__ddWorldBallLoaded = true;
      var s = document.createElement("script");
      s.src = "/assets/site/world-ball.js?v=20261224-worldup";
      s.defer = true;
      document.head.appendChild(s);
    }
  }

  /* Dec 24, 2026 THE SONG RIDES (Destin): "when you go to click
     other places, still play." The Doors play button's song —
     "Drops of Jupiter" by Train — leaves a session note (song +
     seconds in, in sessionStorage) as it plays. Every page wearing
     this chrome picks the song back up at the same spot when it
     loads, under a small chip that is HIS control on every page:
     tap it to stop the song anywhere; if the browser holds the
     sound until a tap, the chip says TAP and one tap brings the
     song in. The player is a hidden streamer — AUDIO ONLY, parked
     off-screen; no video ever shows anywhere. Not on /globe/: the
     record there is its own player. Within one page nothing cuts
     the song; across pages it resumes at the same seconds. */
  var RIDE_KEY = "ddSongRide", RIDE_LEN = 262;
  var ridePlayer = null, rideReady = false, rideChip = null, rideTick = null, rideConfirmed = false, rideWant = false;
  function rideRead() {
    try {
      var r = JSON.parse(sessionStorage.getItem(RIDE_KEY) || "null");
      if (r && r.on && r.vid) {
        var est = (r.t || 0) + (Date.now() - (r.at || 0)) / 1000;
        if (est < RIDE_LEN) return { vid: r.vid, name: r.name || "Drops of Jupiter — Train", est: est };
      }
    } catch (e) {}
    return null;
  }
  function rideSave(t) {
    var r = rideRead(); if (!r) return;
    try { sessionStorage.setItem(RIDE_KEY, JSON.stringify({ vid: r.vid, name: r.name, t: t || 0, at: Date.now(), on: true })); } catch (e) {}
  }
  function rideClear() { try { sessionStorage.removeItem(RIDE_KEY); } catch (e) {} }
  function rideStop() {
    rideWant = false; rideClear();
    if (rideTick) { clearInterval(rideTick); rideTick = null; }
    if (ridePlayer && rideReady) { try { ridePlayer.pauseVideo(); } catch (e) {} }
    var w = document.getElementById("ddRideWrap");
    if (w && w.parentNode) w.parentNode.removeChild(w);
    rideChip = null;
    var h = document.getElementById("ddRideHolder");
    if (h && h.parentNode) h.parentNode.removeChild(h);
    ridePlayer = null; rideReady = false;
  }
  function rideChipLabel() {
    if (!rideChip) return;
    rideChip.textContent = rideConfirmed ? "🎵 Drops of Jupiter — ⏹ STOP" : "🎵 ▶ TAP — THE SONG RIDES ON";
  }
  function rideCreatePlayer(vid, est) {
    if (ridePlayer || !window.YT || !YT.Player) return;
    ridePlayer = new YT.Player("ddRidePlayer", {
      width: 104, height: 58, videoId: vid,
      playerVars: { rel: 0, playsinline: 1, autoplay: 1 },
      events: {
        onReady: function () {
          rideReady = true;
          try { var f = ridePlayer.getIframe(); if (f) f.setAttribute("allow", "autoplay; encrypted-media; picture-in-picture"); } catch (e) {}
          if (rideWant) { try { if (est > 2) ridePlayer.seekTo(est, true); ridePlayer.playVideo(); } catch (e) {} }
        },
        onStateChange: function (e) {
          if (e.data === 1) {
            rideConfirmed = true; rideChipLabel();
            if (rideTick) clearInterval(rideTick);
            rideTick = setInterval(function () {
              if (ridePlayer && rideReady) { try { rideSave(ridePlayer.getCurrentTime() || 0); } catch (err) {} }
            }, 2000);
          }
          if (e.data === 0) rideStop();
        },
        onError: function () { rideChipLabel(); }
      }
    });
  }
  function rideMount() {
    if (/^\/globe(\/|$)/.test(location.pathname)) return;
    var r = rideRead();
    if (!r) return;
    rideWant = true;
    var holder = document.createElement("div");
    holder.id = "ddRideHolder";
    holder.setAttribute("aria-hidden", "true");
    holder.style.cssText = "position:fixed;left:-9999px;top:0;width:104px;height:58px;overflow:hidden;pointer-events:none";
    holder.innerHTML = '<div id="ddRidePlayer"></div>';
    document.body.appendChild(holder);
    var wrap = document.createElement("div");
    wrap.id = "ddRideWrap";
    wrap.style.cssText = "position:fixed;top:92px;right:8px;z-index:9997;display:flex;gap:6px;align-items:center";
    rideChip = document.createElement("button");
    rideChip.type = "button";
    rideChip.id = "ddRideChip";
    rideChip.style.cssText = "min-height:44px;padding:8px 13px;" +
      "border:2px solid #FF6A00;border-radius:999px;background:#000;color:#fff;font:900 12.5px Arial,sans-serif;cursor:pointer";
    rideChip.textContent = "🎵 Drops of Jupiter — ⏹ STOP";
    rideChip.setAttribute("aria-label", "The song is riding — tap to stop it, or tap to bring it in if the browser is holding it");
    rideChip.addEventListener("click", function () {
      if (rideConfirmed) { rideStop(); return; }
      /* Held by the browser until a tap: this tap IS the gesture. */
      if (ridePlayer && rideReady) { try { ridePlayer.playVideo(); } catch (e) {} }
      else if (!ridePlayer) rideCreatePlayer(r.vid, r.est);
    });
    var rideX = document.createElement("button");
    rideX.type = "button";
    rideX.id = "ddRideX";
    rideX.textContent = "✕";
    rideX.setAttribute("aria-label", "End the song ride — stop the song for good");
    rideX.style.cssText = "min-height:44px;min-width:44px;padding:8px;border:2px solid #FF6A00;border-radius:999px;" +
      "background:#000;color:#fff;font:900 13px Arial,sans-serif;cursor:pointer";
    rideX.addEventListener("click", function () { rideStop(); });
    wrap.appendChild(rideChip);
    wrap.appendChild(rideX);
    document.body.appendChild(wrap);
    setTimeout(rideChipLabel, 3500);
    if (window.YT && YT.Player) { rideCreatePlayer(r.vid, r.est); return; }
    if (!window.__ddRideApiLoading) {
      window.__ddRideApiLoading = true;
      var tag = document.createElement("script");
      tag.src = "https://www.youtube.com/iframe_api";
      document.head.appendChild(tag);
      var prev = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = function () { if (prev) prev(); if (rideWant && !ridePlayer) rideCreatePlayer(r.vid, r.est); };
    }
  }

  function mount() {
    rideMount();
    if (/\/network\/?$/.test(location.pathname) || document.getElementById("appTabs")) return;
    mountBar();
    mountTopShell();
    mountBell();
    mountWorldTop();
  }
  window.DDAppShellMount = mount;
  if (!window.__ddBellClock) {
    window.__ddBellClock = setInterval(function () {
      if (!document.hidden && document.getElementById("ddBell")) loadBellCount();
    }, 60000);
    window.addEventListener("pageshow", function () {
      if (document.getElementById("ddBell")) loadBellCount();
    });
  }
  mount();
})();
