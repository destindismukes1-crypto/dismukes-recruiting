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
    if (/^\/(bid|bid-barn|all-boards-pass)(\/|$)/.test(p)) return "bid";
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
    shell.innerHTML =
      '<div class="dd-top-left"></div>' +
      '<img class="dd-top-logo" src="/assets/site/logo.webp" alt="Dismukes Recruiting logo">' +
      '<a class="dd-wordmark" href="/network/" aria-label="Dismukes Recruiting — DD Trade Network">' +
      '<span class="dd-wm-stack">' +
      '<span class="dd-wm-top">DISMUKES <em>RECRUITING</em></span>' +
      '<span class="dd-wm-sub">DD TRADE NETWORK</span></span></a>' +
      '<a class="dd-top-friends" href="/network/?tab=people" aria-label="Friends — the people of the network"><span aria-hidden="true">👷</span><small>Friends</small></a>' +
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

  function mount() {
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
