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
  /* Dec 31, 2026 PHONE-VERDICT FIX — STALE-CODE SELF-CHECK.
     Pages are served with Cache-Control: max-age=600 and the
     service worker only intercepts navigations, so a tab can sit
     on an older copy of this file than the site now carries (the
     owner's "still stops" verdict landed four minutes after the
     deep fix shipped — an already-open tab never sees new code).
     This copy asks the site, cache-free, what build it should be;
     if the site has moved on, it reloads ONCE per build (guard in
     sessionStorage) and the fresh page arrives with fresh code.
     Checked on load and whenever the page comes back to view. */
  var DD_SHELL_BUILD = "20261231-latency1";
  (function () {
    try {
      if (!("fetch" in window)) return;
      var check = function () {
        fetch("/assets/site/build-stamp.json", { cache: "no-store" })
          .then(function (r) { return r.ok ? r.json() : null; })
          .then(function (j) {
            if (!j || !j.build || j.build === DD_SHELL_BUILD) return;
            try {
              if (sessionStorage.getItem("ddShellReloadedFor") === j.build) return;
              sessionStorage.setItem("ddShellReloadedFor", j.build);
            } catch (e) { return; }
            location.reload();
          }).catch(function () {});
      };
      check();
      document.addEventListener("visibilitychange", function () { if (!document.hidden) check(); });
    } catch (e) {}
  })();
  var path = location.pathname;
  if (/\/network\/?$/.test(path) || document.getElementById("appTabs")) return;

  var tabsLeft = [
    ["home", "🏠", "Home", "/", "Home — Dismukes Recruiting"],
    ["feed", "📰", "Feed", "/network/?tab=feed", "Feed — DD Trade Network"],
    ["games", "🎮", "Games", "/games.html", "Games — the Break Room"],
    ["bid", "🏛️", "Bid", "/bid/rooms/", "Bid — all the bid rooms"],
    ["music", "🎵", "Music", "/music/", "Music — the DD Music door"]
  ];
  var tabsRight = [
    ["doors", "🚪", "Doors", "/network/?tab=doors", "Doors — all our doors"],
    ["market", "🏷️", "<span class='dd-rooms'><span>Rooms</span><span>Market</span></span>", "/marketplace/", "Marketplace"],
    ["hawk", "🦅", "Hawks", "/hawks/", "Hawks — one page, all the hawks"],
    ["me", "🤠", "Me", "/network/?tab=me", "Me — my profile"]
  ];

  function activeTab(p) {
    if (p === "/" || p === "/index.html") return "home";
    if (/^\/(bid|bid-barn|bid-board|all-boards-pass)(\/|$)/.test(p)) return "bid";
    if (/^\/music(\/|$)/.test(p)) return "music";
    /* Dec 31, 2026: Stays folded into the Marketplace — the stays
       pages light the Market door now. */
    if (/^\/per-diem-stays(\/|$)/.test(p)) return "market";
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
         🛏️ Rooms, 🚪 Doors, 🏷️ Market, 🦅 Hawks, 🤠 Me.
         Dec 31, 2026 (Destin): the BED is OUT of the bar — Rooms /
         Per Diem Stays folded into the Marketplace (a wide Stays
         door stands on /marketplace/) — and 🎵 Music takes the
         bed's seat: 🏠 Home, 📰 Feed, 🎮 Games, 🏛️ Bid, 🎵 Music,
         🚪 Doors, 🏷️ Market, 🦅 Hawks, 🤠 Me. */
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
    /* Dec 29, 2026 (Destin): the old Home exemption is DEAD. His word:
       the homepage carries the exact Feed-picture bar like every
       other page — bell, screwdriver, envelope, WORLD dead center,
       People, key/Ready Light seat, hamburger, name line + boot.
       The homepage's own Dec 24 bar (globe left, language globe, no
       screwdriver) was removed from index.html in the same run; its
       song / read-aloud / books controls live on as a strip of page
       content under the bar, not as bar pieces. */
    if (!document.body) return null;
    var shell = document.createElement("div");
    shell.id = "ddTopShell";
    /* Dec 29, 2026 BANNER UNIFY (Destin): the shell header IS the
       network's #ddTopBar, piece for piece — the exact same top
       banner on every page the bottom row leads to. Same seats,
       same order, same clothes: bell top-left, the people's
       screwdriver beside it, the WORLD globe in the EXACT CENTER
       (it seats in .dd-top-center and app-shell.css centers it on
       the bar; the ball itself is untouched), crest, Friends (the
       profile seat), Destin's gold MY TOOLS key — built ONLY for
       the owner by mountShellOwnerKey, in nobody else's bar at
       all — and the hamburger at the far right. The name banner
       is the network's slim one-line row under the icons
       (DISMUKES RECRUITING · DD TRADE NETWORK). The envelope
       (Messages) and the blue wireframe globe (Language) are OFF
       this row, exactly like the network since Dec 29: both live
       in the network's hamburger menu. The screwdriver opens the
       people's TOOLS panel (mountShellTools) — the same three
       tiles as the network's panel: Hand Tools, Marketplace,
       My Profile — Ready Light. Every control answers its tap. */
    shell.innerHTML =
      '<div class="dd-top-left"></div>' +
      '<button class="dd-top-tools" type="button" aria-haspopup="dialog" aria-expanded="false" aria-label="Tools — the people\'s tools"><span class="tools-ico" aria-hidden="true"><svg viewBox="0 0 48 48" aria-hidden="true" focusable="false"><g transform="rotate(45 24 24)"><path d="M22.2 10.5 L25.8 10.5 L24.9 4.2 L23.1 4.2 Z" fill="#C9CED6"/><path d="M24 10.5 L24 22" stroke="#C9CED6" stroke-width="4.5" stroke-linecap="round"/><rect x="19" y="23" width="10" height="19" rx="5" fill="#FF6A00"/><path d="M20.6 30 h6.8 M20.6 35.5 h6.8" stroke="#000" stroke-opacity=".3" stroke-width="2"/></g></svg></span><small>Tools</small></button>' +
      '<a class="dd-top-msgs" href="/network/?tab=messages" aria-label="Messages"><span aria-hidden="true">✉️</span><small>Messages</small></a>' +
      '<img class="dd-top-logo" src="/assets/site/logo.webp" alt="Dismukes Recruiting logo">' +
      '<div class="dd-top-center"></div>' +
      '<a class="dd-top-friends" href="/network/?tab=people" aria-label="People — the network\'s people"><span aria-hidden="true">👷</span><small>People</small></a>' +
      '<span class="dd-top-keyslot"></span>' +
      '<a class="dd-top-menu" href="/network/?tab=doors" aria-label="Menu — all doors">☰</a>' +
      '<a class="dd-wordmark" href="/network/" aria-label="Dismukes Recruiting — DD Trade Network">' +
      '<img class="dd-rider-mark" src="/assets/site/dd-rider-mark-white.png" alt="" aria-hidden="true">' +
      '<strong>DISMUKES <em>RECRUITING</em></strong>' +
      '<small>DD TRADE NETWORK</small></a>';
    document.body.insertBefore(shell, document.body.firstChild);
    return shell;
  }

  /* Dec 29, 2026 BANNER UNIFY: the people's TOOLS panel for shell
     pages — the same three tiles the network's own panel holds
     (Hand Tools, Marketplace, My Profile — Ready Light), nothing
     of Destin's in it. Built once, opened by the shell bar's
     screwdriver. */
  function mountShellTools() {
    var btn = document.querySelector("#ddTopShell .dd-top-tools");
    if (!btn || document.getElementById("ddShellToolsPanel")) return;
    var panel = document.createElement("div");
    panel.id = "ddShellToolsPanel";
    panel.className = "dd-shell-panel";
    panel.hidden = true;
    panel.setAttribute("role", "dialog");
    panel.setAttribute("aria-modal", "true");
    panel.setAttribute("aria-label", "Tools — the people's tools");
    panel.innerHTML =
      '<button class="viewer-close" type="button">✕ CLOSE TOOLS</button>' +
      '<h2 class="tools-h"><svg viewBox="0 0 48 48" aria-hidden="true" focusable="false"><g transform="rotate(45 24 24)"><path d="M22.2 10.5 L25.8 10.5 L24.9 4.2 L23.1 4.2 Z" fill="#C9CED6"/><path d="M24 10.5 L24 22" stroke="#C9CED6" stroke-width="4.5" stroke-linecap="round"/><rect x="19" y="23" width="10" height="19" rx="5" fill="#FF6A00"/><path d="M20.6 30 h6.8 M20.6 35.5 h6.8" stroke="#000" stroke-opacity=".3" stroke-width="2"/></g></svg> TOOLS</h2>' +
      '<p class="small">Your tools — the ones for everybody in the network. One tap each — no hunting.</p>' +
      '<div class="tools-grid">' +
      '<a class="tool-tile" href="/network/?tab=feed"><span class="tt-ico" aria-hidden="true">🪛</span><span class="tt-name">HAND TOOLS</span></a>' +
      '<a class="tool-tile" href="/marketplace/"><span class="tt-ico" aria-hidden="true">🏷️</span><span class="tt-name">MARKETPLACE</span></a>' +
      '<a class="tool-tile" href="/network/?tab=me"><span class="tt-ico" aria-hidden="true">🤠</span><span class="tt-name">MY PROFILE — READY LIGHT</span></a>' +
      '</div>';
    document.body.appendChild(panel);
    function open() { panel.hidden = false; btn.setAttribute("aria-expanded", "true"); }
    function close() { panel.hidden = true; btn.setAttribute("aria-expanded", "false"); }
    btn.addEventListener("click", function (e) {
      e.stopPropagation();
      if (panel.hidden) open(); else close();
    });
    panel.querySelector(".viewer-close").addEventListener("click", close);
  }

  /* Dec 29, 2026 BANNER UNIFY: Destin's gold MY TOOLS key for
     shell pages — the same gate as the network's ddOwnerToolsGate.
     The key and its panel are built ONLY after the saved session's
     own network profile answers kind === "owner" (the same
     network_profiles row the network reads). Guests and members
     never get the elements at all — not hidden, not greyed out:
     absent. No new login, no password: the saved phone-key
     session is the only identity checked. */
  function tableGet(session, path) {
    return fetch(API + "/rest/v1/" + path, {
      headers: { apikey: PUBLIC_KEY, Authorization: "Bearer " + session.access_token }
    }).then(function (r) {
      if (r.status === 401) { var e = new Error("auth"); e.auth = true; throw e; }
      if (!r.ok) throw new Error("table");
      return r.json();
    });
  }
  function mountShellOwnerKey() {
    var slot = document.querySelector("#ddTopShell .dd-top-keyslot");
    if (!slot || document.getElementById("ddShellMyToolsBtn")) return;
    liveSession(false).then(function (session) {
      if (!session) return null;
      var q = "network_profiles?select=kind&owner_id=eq." +
        encodeURIComponent(session.user.id);
      return tableGet(session, q).catch(function (e) {
        if (!e || !e.auth) throw e;
        return liveSession(true).then(function (fresh) {
          if (!fresh) return null;
          return tableGet(fresh, q);
        });
      });
    }).then(function (rows) {
      if (!rows || !rows.length || rows[0].kind !== "owner") return;
      if (document.getElementById("ddShellMyToolsBtn")) return;
      var btn = document.createElement("button");
      btn.id = "ddShellMyToolsBtn";
      btn.className = "dd-top-key";
      btn.type = "button";
      btn.setAttribute("aria-haspopup", "dialog");
      btn.setAttribute("aria-expanded", "false");
      btn.setAttribute("aria-label", "My tools — Destin's own boards, only on the owner's screen");
      btn.innerHTML = '<span aria-hidden="true">🔑</span><small>My Tools</small>';
      slot.appendChild(btn);
      var panel = document.createElement("div");
      panel.id = "ddShellMyToolsPanel";
      panel.className = "dd-shell-panel";
      panel.hidden = true;
      panel.setAttribute("role", "dialog");
      panel.setAttribute("aria-modal", "true");
      panel.setAttribute("aria-label", "My tools — Destin's owner boards");
      panel.innerHTML =
        '<button class="viewer-close" type="button">✕ CLOSE MY TOOLS</button>' +
        '<h2 class="tools-h">🔑 MY TOOLS</h2>' +
        '<p class="small">Destin’s boards. This panel only exists on the owner’s screen — nobody else ever sees it.</p>' +
        '<div class="tools-grid">' +
        '<a class="tool-tile" href="/call-board/"><span class="tt-ico" aria-hidden="true">📞</span><span class="tt-name">CALL BOARD</span></a>' +
        '<a class="tool-tile" href="/pipeline/"><span class="tt-ico" aria-hidden="true">🧭</span><span class="tt-name">PIPELINE</span></a>' +
        '<a class="tool-tile" href="/deadlines/"><span class="tt-ico" aria-hidden="true">⏰</span><span class="tt-name">DEADLINES BOARD</span></a>' +
        '<a class="tool-tile" href="/pitch-tracker/"><span class="tt-ico" aria-hidden="true">🎯</span><span class="tt-name">PITCH TRACKER</span></a>' +
        '<a class="tool-tile" href="/toolkit/"><span class="tt-ico" aria-hidden="true">🧰</span><span class="tt-name">BUSINESS TOOLKIT</span></a>' +
        '<a class="tool-tile" href="/bid-board/"><span class="tt-ico" aria-hidden="true">📋</span><span class="tt-name">BID BOARD</span></a>' +
        '<a class="tool-tile" href="/boards/"><span class="tt-ico" aria-hidden="true">🚪</span><span class="tt-name">ALL BOARDS</span></a>' +
        '<a class="tool-tile" href="/match-board/"><span class="tt-ico" aria-hidden="true">🎯</span><span class="tt-name">MATCH BOARD — OWNER</span></a>' +
        '<a class="tool-tile" href="/vendor-doors/"><span class="tt-ico" aria-hidden="true">🚪</span><span class="tt-name">VENDOR DOORS</span></a>' +
        '<a class="tool-tile" href="/my-hawk/"><span class="tt-ico" aria-hidden="true">🦅</span><span class="tt-name">MY HAWK</span></a>' +
        '<a class="tool-tile" href="/command-center/"><span class="tt-ico" aria-hidden="true">🎛️</span><span class="tt-name">COMMAND CENTER</span></a>' +
        '<a class="tool-tile" href="/send-the-buzz/"><span class="tt-ico" aria-hidden="true">📣</span><span class="tt-name">SEND THE BUZZ</span></a>' +
        '</div>';
      document.body.appendChild(panel);
      function open() { panel.hidden = false; btn.setAttribute("aria-expanded", "true"); }
      function close() { panel.hidden = true; btn.setAttribute("aria-expanded", "false"); }
      btn.addEventListener("click", function (e) {
        e.stopPropagation();
        if (panel.hidden) open(); else close();
      });
      panel.querySelector(".viewer-close").addEventListener("click", close);
    }).catch(function () { /* no key: the bar stays the people's bar */ });
  }

  /* Dec 29, 2026 (Destin): the people's seat is the READY LIGHT —
     "Yeah, the ready light." Where the owner's gold key sits
     (between Friends and the hamburger), everybody who is NOT the
     owner gets the Ready Light instead: the same round button,
     showing THEIR OWN ready state — lit green when their Ready
     Light is on, dim when it is off — and a tap flips it. It is
     wired to the one ready state that already lives on their
     profile (network_profiles.ready_to_work, flipped through the
     same network_set_ready RPC the profile's own big toggle uses):
     one state, two switches, never two flags. Default off; only
     the person themselves flips it — this button only ever touches
     the signed-in person's own row. Guests (no saved session) get
     the same seat as a door: its tap goes to the sign-in / join
     door (the Me door, where the Ready Light itself lives). The
     owner never sees this button — he gets the gold key — and
     nobody ever sees both: the owner check runs first and this
     mount does nothing at all for the owner's row. Profiles with
     no Ready Light on them (companies) get the HIRING LIGHT in
     this same seat instead (mountShellHiringLight, below). */
  function rpcPost(session, fn, body) {
    return fetch(API + "/rest/v1/rpc/" + fn, {
      method: "POST",
      headers: { apikey: PUBLIC_KEY, Authorization: "Bearer " + session.access_token, "Content-Type": "application/json" },
      body: JSON.stringify(body || {})
    }).then(function (r) {
      if (r.status === 401) { var e = new Error("auth"); e.auth = true; throw e; }
      if (!r.ok) throw new Error("rpc");
      return r;
    });
  }
  function mountShellReadyLight() {
    var slot = document.querySelector("#ddTopShell .dd-top-keyslot");
    if (!slot || slot.querySelector(".dd-top-ready")) return;
    function paintReady(elm, on) {
      elm.classList.toggle("dd-ready-on", !!on);
      elm.setAttribute("aria-pressed", on ? "true" : "false");
      elm.innerHTML = '<span aria-hidden="true">' + (on ? "🟢" : "⚪") + '</span><small>Ready</small>';
      elm.setAttribute("aria-label", on ? "Ready Light — yours is ON. Tap to turn it off." : "Ready Light — yours is OFF. Tap to turn it on.");
    }
    liveSession(false).then(function (session) {
      if (!session) {
        var a = document.createElement("a");
        a.className = "dd-top-ready";
        a.href = "/network/?tab=me";
        a.setAttribute("aria-label", "Ready Light — sign in or join to turn yours on");
        a.innerHTML = '<span aria-hidden="true">⚪</span><small>Ready</small>';
        slot.appendChild(a);
        return null;
      }
      var q = "network_profiles?select=kind,ready_to_work&owner_id=eq." +
        encodeURIComponent(session.user.id);
      function getRows(s) { return tableGet(s, q); }
      return getRows(session).catch(function (e) {
        if (!e || !e.auth) throw e;
        return liveSession(true).then(function (fresh) {
          if (!fresh) return null;
          return getRows(fresh);
        });
      }).then(function (rows) {
        if (!rows || !rows.length) return;
        var row = rows[0];
        if (row.kind === "owner") return;
        if (row.kind !== "worker") return;
        var btn = document.createElement("button");
        btn.type = "button";
        btn.className = "dd-top-ready";
        paintReady(btn, !!row.ready_to_work);
        slot.appendChild(btn);
        var busy = false;
        btn.addEventListener("click", function () {
          if (busy) return;
          busy = true; btn.disabled = true;
          var next = !btn.classList.contains("dd-ready-on");
          liveSession(false).then(function (s) {
            if (!s) throw new Error("auth");
            return rpcPost(s, "network_set_ready", { p_ready: next }).catch(function (e) {
              if (!e || !e.auth) throw e;
              return liveSession(true).then(function (fresh) {
                if (!fresh) throw new Error("auth");
                return rpcPost(fresh, "network_set_ready", { p_ready: next });
              });
            }).then(function () {
              return getRows(s).catch(function () { return null; });
            }).then(function (freshRows) {
              if (freshRows && freshRows.length) paintReady(btn, !!freshRows[0].ready_to_work);
              else paintReady(btn, next);
            });
          }).catch(function () { /* the server state did not change; the light keeps its last true state */ })
          .then(function () { busy = false; btn.disabled = false; });
        });
      });
    }).catch(function () { /* no seat filler: the bar stays as it was */ });
  }

  /* Dec 24, 2026 (Destin): a COMMAND CENTER seat on the bottom bar,
     owner-only. It is appended ONLY after the saved session's own
     network profile answers kind === "owner" — guests and members
     never get the element at all, not greyed out, not present. */
  /* Dec 24, 2026 (Destin): Command Center is NOT a bottom-bar door — it lives inside Me on the network. The shell bar never carries it. */

  /* Dec 29, 2026 (Destin): the HIRING LIGHT — the company's seat on
     shell pages, mirroring the Ready Light mount above. Where the
     owner gets the gold key and a worker gets the Ready Light, a
     company gets this seat instead: a door showing THEIR OWN hiring
     state (network_profiles.hiring_open — lit green when ON, dim
     when OFF), and its tap takes them into the network at Find a
     Crew / My Picks (/network/?door=handshake — the network opens
     the crew door for a company arriving on that link). The flip
     switches live in the network (Company Profile + Find a Crew);
     this seat only ever reads the signed-in company's own row.
     Guests get nothing here — the Ready mount already paints the
     sign-in door for them — and the owner/worker checks in the
     other mounts keep the seat single: nobody ever sees two. */
  function mountShellHiringLight() {
    var slot = document.querySelector("#ddTopShell .dd-top-keyslot");
    if (!slot || slot.querySelector(".dd-top-hiring")) return;
    liveSession(false).then(function (session) {
      if (!session) return null;
      var q = "network_profiles?select=kind,hiring_open&owner_id=eq." +
        encodeURIComponent(session.user.id);
      return tableGet(session, q).catch(function (e) {
        if (!e || !e.auth) throw e;
        return liveSession(true).then(function (fresh) {
          if (!fresh) return null;
          return tableGet(fresh, q);
        });
      }).then(function (rows) {
        if (!rows || !rows.length) return;
        var row = rows[0];
        if (row.kind !== "company") return;
        if (slot.querySelector(".dd-top-hiring")) return;
        var on = !!row.hiring_open;
        var a = document.createElement("a");
        a.className = "dd-top-hiring" + (on ? " dd-hiring-on" : "");
        a.href = "/network/?door=handshake";
        a.setAttribute("aria-label", on
          ? "Hiring Light — yours is ON. Tap to go to Find a Crew."
          : "Hiring Light — yours is OFF. Tap to go to Find a Crew — the switch is there and on your company profile.");
        a.innerHTML = '<span aria-hidden="true">' + (on ? "🟢" : "⚪") + '</span><small>Hiring</small>';
        slot.appendChild(a);
      });
    }).catch(function () { /* no seat filler: the bar stays as it was */ });
  }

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
    /* Dec 29, 2026 BANNER UNIFY (Destin): on shell pages the world
       seats in the CENTER slot of the unified top bar — dead
       center, like the network. The ball itself is untouched. */
    var center = document.querySelector("#ddTopShell .dd-top-center");
    if (center) center.appendChild(a);
    else if (bell && bell.parentNode) bell.parentNode.insertBefore(a, bell.nextSibling);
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

  /* Dec 31, 2026 THE MUSIC RIDES (Destin, live call): "when you exit
     out of it the music don't keep playing." The music door leaves a
     session note (song + queue + seconds in, sessionStorage key
     ddMusicRide) while a song plays. Every shell page picks it back
     up as a SMALL piece in the top-left corner, just under the top
     bar: the album picture with a play/pause button riding on it —
     play and pause happen right there; tapping the picture goes to
     the music door and opens the full player. A page load can leave
     a short gap, and the browser may hold the sound until one tap:
     then the piece wears its orange HELD face with a ▶ — never a
     silent dead player, never a lie about a song that isn't
     sounding. The piece never sits on the bottom bar and never
     covers the top bar: its seat is measured off the real top bar
     on every page.
     Dec 31, 2026 (later) EVERY SONG RIDES (Destin, live phone):
     "I played a song, clicked home, it stopped and the little thing
     went away — every button stops it." Two holes closed here.
     (1) YouTube-shelf songs used to be left out of the note on
     purpose, so most songs he could tap died with the music page
     and no piece ever appeared. They ride now: the shell carries a
     hidden YouTube streamer (the same off-screen pattern as the
     Doors song ride above) and picks the video up at the same
     seconds. (2) A fresh page's play() can be held by the browser
     until a tap — the first tap ANYWHERE on the new page now brings
     a held song in, and the piece stays on screen the whole time.
     The phone's pull-down / lock-screen controls (Media Session)
     are wired to whichever engine is sounding — the audio element
     or the YouTube streamer — so pause/play/next there move the
     real song, not a picture of one. */
  var MR_KEY = "ddMusicRide";
  var mrAudio = null, mrCard = null, mrState = null, mrTick = null, mrPlaying = false;
  var mrBooted = false; /* this page's element came from the head boot */
  var mrYt = null, mrYtReady = false, mrYtWant = null;
  /* Dec 31, 2026 SHADE-CARD PASS — THE ANCHOR. When a YouTube song
     rides, the only sounding element lives in YouTube's cross-origin
     iframe, and the media session Chrome promotes to the phone's
     pull-down shade is the iframe's — our title, art and buttons are
     not guaranteed to be its face. The anchor is a native <audio>
     element in OUR document that plays a silent loop in lockstep
     with the streamer: it starts only when the streamer reports it
     is REALLY playing (state 1) and stops the moment it pauses or
     ends, so it never fakes a session for a silent song. With a
     native element playing, Chrome anchors OUR session — our
     metadata, our next/previous — to the system card. */
  var mrAnchor = null;
  function mrAnchorEl() {
    if (!mrAnchor) {
      mrAnchor = document.createElement("audio");
      mrAnchor.id = "ddMusicRideAnchor";
      mrAnchor.src = "/assets/site/silence-2s.mp3";
      mrAnchor.loop = true;
      mrAnchor.preload = "auto";
      mrAnchor.setAttribute("aria-hidden", "true");
      document.body.appendChild(mrAnchor);
    }
    return mrAnchor;
  }
  function mrAnchorSync(on) {
    try {
      var a = mrAnchorEl();
      if (on) { var p = a.play(); if (p && p.catch) p.catch(function () {}); }
      else a.pause();
    } catch (e) {}
  }
  function mrIsYt(t) { return !!(t && t.engine === "yt" && t.id); }
  /* Dec 31, 2026 DEEP FIX (mirrors the door): the ride note lives
     in localStorage now, not sessionStorage — a fresh tab used to
     find NO song at all. The note carries tab (random id per page
     load) and hb (heartbeat, refreshed by every save): a fresh
     heartbeat means a live tab owns the ride, and this page then
     holds HELD-only (mrYielded) — it never writes the owner's
     note and never sounds over it. A deliberate play here is a
     takeover: mrDoPlay un-yields and its save claims the note,
     and the old owner's tick sees the claim and goes quiet. A
     note older than 30 minutes is cleared, never restored. A
     legacy session note is adopted once. */
  /* the tab id is per TAB, kept in sessionStorage under the key
     all three copies share: it survives same-tab navigation (the
     ride through every page stays this page's own) and a tab
     discard, while a different tab always holds a different id */
  var MR_TAB = (function () { try { var t = sessionStorage.getItem("ddRideTab");
    if (!t) { t = "t" + Math.random().toString(36).slice(2, 10) + Date.now().toString(36); sessionStorage.setItem("ddRideTab", t); }
    return t; } catch (e) { return "t" + Math.random().toString(36).slice(2, 10) + Date.now().toString(36); } })();
  var mrYielded = false;
  var mrLastClaim = 0; /* stamp of the last deliberate play (mrDoPlay) — mrSave's foreign-claim guard reads it */
  function mrPeek() {
    try { return JSON.parse(localStorage.getItem(MR_KEY) || "null"); } catch (e) { return null; }
  }
  function mrForeign(s) { return !!(s && s.tab && s.tab !== MR_TAB && s.hb && (Date.now() - s.hb) < 10000); }
  function mrRead() {
    var s = mrPeek();
    if (!s) {
      try { var old = JSON.parse(sessionStorage.getItem(MR_KEY) || "null");
        if (old) { s = old; try { localStorage.setItem(MR_KEY, JSON.stringify(s)); sessionStorage.removeItem(MR_KEY); } catch (e) {} } } catch (e) {}
    }
    if (s && s.at && (Date.now() - s.at) > 30 * 60 * 1000) { try { localStorage.removeItem(MR_KEY); } catch (e) {} return null; }
    return (s && s.track && (s.track.url || mrIsYt(s.track))) ? s : null;
  }
  function mrSave(patch) {
    if (!mrState) return;
    if (mrYielded) {
      /* not my note: the only write allowed is the door-trip flag,
         and it keeps the owner's stamps */
      if (patch && patch.openNP) {
        mrState = Object.assign({}, mrState, patch, { at: Date.now() });
        try { localStorage.setItem(MR_KEY, JSON.stringify(mrState)); } catch (e) {}
      }
      return;
    }
    /* TAKEOVER FIX (Dec 31, third cut — trap-proven, rig probe9):
       never stomp a live foreign claim. The kill chain: a survivor
       tab's deliberate play claimed the note and sounded; the dying
       owner's pagehide save landed AFTER the claim, re-owning the
       note with a fresh heartbeat; the survivor's own tick then read
       its sounding song as foreign and paused it — and no watch was
       left to re-adopt, so the page sat HELD forever and even the
       tap rescue refused (yielded). Rule (mirrors the door's
       rideWrite): if the stored note now belongs to another tab
       with a fresh heartbeat, it is not ours to write — unless this
       save IS the deliberate reclaim (mrDoPlay stamped mrLastClaim
       within the gesture window). A sounding page with no fresh
       gesture goes quiet instead of fighting the claim; a silent
       page writes nothing. */
    var stored = mrPeek();
    if (stored && stored.tab && stored.tab !== MR_TAB && stored.hb && (Date.now() - stored.hb) < 10000
        && (Date.now() - mrLastClaim) > 1500) {
      var soundingNow = mrIsYt(mrState.track) ? !!(mrPlaying && mrYt && mrYtReady)
        : !!(mrAudio && !mrAudio.paused);
      if (soundingNow) {
        if (mrIsYt(mrState.track)) { if (mrYt && mrYtReady) { try { mrYt.pauseVideo(); } catch (e) {} } if (mrAnchor) mrAnchorSync(false); }
        else if (mrAudio) { try { mrAudio.pause(); } catch (e) {} }
        mrPlaying = false; mrFace();
      }
      return;
    }
    mrState = Object.assign({}, mrState, patch || {}, { at: Date.now(), tab: MR_TAB, hb: Date.now() });
    try { localStorage.setItem(MR_KEY, JSON.stringify(mrState)); } catch (e) {}
  }
  function mrSeat() {
    var bar = document.getElementById("ddTopShell");
    var h = bar ? Math.round(bar.getBoundingClientRect().height) : 96;
    if (mrCard && h > 40 && h < 200) mrCard.style.top = (h + 6) + "px";
  }
  function mrFace() {
    if (!mrCard || !mrState) return;
    var play = mrCard.querySelector(".dd-mcard-play");
    if (play) {
      play.textContent = mrPlaying ? "⏸" : "▶";
      play.setAttribute("aria-label", (mrPlaying ? "Pause: " : "Play: ") + (mrState.track.title || "song"));
    }
    mrCard.classList.toggle("held", !!(mrState.playing && !mrPlaying));
    try { navigator.mediaSession.playbackState = mrPlaying ? "playing" : "paused"; } catch (e) {}
  }
  /* Dec 31, 2026 SHADE-CARD PASS (owner's real phone overruled the
     sandbox checks: handlers registered + metadata set, yet NO card
     in his pull-down shade). Two gaps closed here. (1) ARTWORK: the
     session used to claim sizes:"512x512" for whatever art a track
     carried — Archive art is a thumbnail and YouTube's is 120x90, so
     Chrome could throw the picture away; the array now leads with
     the track's own art (no size claim) and always carries our two
     verified icons at their true sizes, so the card always has a
     real 512 face. (2) POSITION: setPositionState now reports the
     real duration/position on the tick, so the session reads as a
     living player, not a bare registration. */
  function mrArtwork(t) {
    var list = [];
    /* Cast art (Jan 1, 2027): a track whose only art is the shared DD
       logo placeholder — or no art at all — rides with the cast
       picture (him + Cowboy DD + the dog) on the shade card; a
       track's own artwork still leads. Same rule as the music
       page's doorArtwork. */
    if (t.art && t.art !== "/assets/site/dd-logo.webp") list.push({ src: t.art });
    else list.push({ src: location.origin + "/assets/site/dd-cast-1024.jpg", sizes: "1024x1024", type: "image/jpeg" });
    list.push({ src: location.origin + "/assets/site/cowboy-icon-192.png", sizes: "192x192", type: "image/png" });
    list.push({ src: location.origin + "/assets/site/cowboy-icon-512.png", sizes: "512x512", type: "image/png" });
    return list;
  }
  function mrPosState() {
    if (!("mediaSession" in navigator) || !navigator.mediaSession.setPositionState || !mrState) return;
    try {
      var d = 0;
      if (mrIsYt(mrState.track)) { if (mrYt && mrYtReady) { try { d = mrYt.getDuration() || 0; } catch (e) {} } if (!d) d = mrState.dur || 0; }
      else if (mrAudio) d = mrAudio.duration || 0;
      if (d && isFinite(d) && d > 0) navigator.mediaSession.setPositionState({ duration: d, position: Math.min(Math.max(0, mrPos()), d), playbackRate: 1 });
    } catch (e) {}
  }
  function mrMeta() {
    if (!("mediaSession" in navigator) || !mrState) return;
    try {
      var t = mrState.track;
      navigator.mediaSession.metadata = new MediaMetadata({ title: t.title, artist: t.artist || "", album: "DD Music", artwork: mrArtwork(t) });
      navigator.mediaSession.setActionHandler("play", function () { mrDoPlay(); });
      navigator.mediaSession.setActionHandler("pause", function () { mrDoPause(); });
      navigator.mediaSession.setActionHandler("nexttrack", function () { mrStep(1); });
      navigator.mediaSession.setActionHandler("previoustrack", function () { mrStep(-1); });
    } catch (e) {}
  }
  function mrBuild() {
    if (!mrCard || !mrState) return;
    var t = mrState.track, art = mrCard.querySelector(".dd-mcard-art"),
        img = art.querySelector("img"), em = art.querySelector(".dd-mcard-emoji");
    if (t.art) { img.src = t.art; img.style.display = "block"; em.style.display = "none"; }
    else { img.style.display = "none"; em.style.display = "flex"; em.textContent = t.engine === "archive" ? "🎙️" : (t.engine === "audius" ? "🎧" : "🎵"); }
    art.setAttribute("aria-label", "Open the music player — " + (t.title || "song"));
    mrMeta(); mrFace();
  }
  function mrPos() {
    if (!mrState) return 0;
    if (mrIsYt(mrState.track)) {
      if (mrYt && mrYtReady) { try { return mrYt.getCurrentTime() || 0; } catch (e) {} }
      return mrState.pos || 0;
    }
    return mrAudio ? (mrAudio.currentTime || 0) : (mrState.pos || 0);
  }
  function mrTickStart() {
    if (mrTick) clearInterval(mrTick);
    mrTick = setInterval(function () {
      if (!mrState) return;
      if (mrForeign(mrPeek())) {
        /* another tab claimed the ride: go quiet WITHOUT touching
           its note (no playing:false from us — it isn't our pause
           to record). mrYielded also muzzles mrSave, so the pause
           events this fires can't stomp the claim back. */
        mrYielded = true;
        if (mrTick) { clearInterval(mrTick); mrTick = null; }
        if (mrIsYt(mrState.track)) { if (mrYt && mrYtReady) { try { mrYt.pauseVideo(); } catch (e) {} } if (mrAnchor) mrAnchorSync(false); }
        else if (mrAudio) { try { mrAudio.pause(); } catch (e) {} }
        mrPlaying = false; mrFace();
        mrArmWatch(); /* TAKEOVER FIX (third cut): a tick-yield must arm the stale-heartbeat watch too — yielding used to be a dead end: no watch, rescue refused while yielded, HELD forever after the claimant died */
        return;
      }
      if (mrIsYt(mrState.track)) { if (mrPlaying) mrSave({ pos: mrPos(), playing: true }); }
      else if (mrAudio && !mrAudio.paused) mrSave({ pos: mrAudio.currentTime || 0, playing: true });
      if (mrPlaying) mrPosState();
    }, 2000);
  }
  /* TAKEOVER FIX (third cut): the stale-heartbeat watch, factored
     out of the mount path so a tick-yield can arm it too. While
     yielded: if the ride is cleared, the card goes away; when the
     owner's heartbeat goes stale (owner tab gone), adopt the ride
     — still HELD until a tap, because this page earned no autoplay
     trust either; the tap rescue then claims it for real. */
  var mrWatch = null;
  function mrArmWatch() {
    if (mrWatch || !mrCard) return;
    mrWatch = setInterval(function () {
      var s = mrPeek();
      if (!s || !s.track) { if (mrCard) mrCard.hidden = true; mrState = null; clearInterval(mrWatch); mrWatch = null; return; }
      if (!mrForeign(s)) { mrYielded = false; mrState = mrRead(); clearInterval(mrWatch); mrWatch = null; if (mrState) mrBuild(); return; }
      if (mrState && !!s.playing !== !!mrState.playing) { mrState = s; mrBuild(); }
    }, 2000);
  }
  function mrEst() {
    if (!mrState) return 0;
    var t = mrState.pos || 0;
    /* LATENCY PASS (Dec 31): advance the estimate ONLY while the
       owner's heartbeat is fresh — the tick refreshes it every
       ~2 s while the song sounds, so a fresh heartbeat means the
       song really was moving until ~now. Once the heartbeat is
       stale the song stopped at the last reported place; adding
       the whole dead interval on top invented seconds nobody
       heard (a fresh tab's takeover landed ~4.6 s past true). */
    if (mrState.playing && mrState.at && mrState.hb && (Date.now() - mrState.hb) <= 4000) t += (Date.now() - mrState.at) / 1000;
    return t;
  }
  function mrAudioEl() {
    if (!mrAudio) {
      /* PHONE-VERDICT FIX: adopt the head boot's element when it
         is already carrying this song — never start a second one. */
      var boot = window.__ddRideBoot;
      var bOk = false;
      if (boot && boot.audio && mrState && mrState.track) { try { bOk = new URL(boot.url, location.href).href === new URL(mrState.track.url, location.href).href; } catch (e) { bOk = boot.url === mrState.track.url; } } /* BG-PLAY PASS, SECOND CUT (Dec 31): resolved-URL comparison — the same song can be spelled absolute on one page and root-relative on another; a strict === once made the door kill a good boot and reload the file (trap-proven) */
      if (bOk) {
        mrAudio = boot.audio; mrBooted = true; window.__ddRideBoot = null;
      } else {
        mrAudio = document.createElement("audio");
        mrAudio.id = "ddMusicRideAudio";
        mrAudio.preload = "auto";
      }
      mrAudio.addEventListener("ended", function () { mrStep(1, true); });
      mrAudio.addEventListener("error", function () { if (mrState && !mrIsYt(mrState.track)) mrStep(1, true); });
      mrAudio.addEventListener("pause", function () {
        /* BACKGROUND-PLAY RESTORE (Dec 31, owner: "make the songs
           play just like they was when we first built the music"):
           a 'pause' EVENT is not a user pause. The phone itself
           pauses this element when the app is switched away from,
           frozen, or loses audio focus — this handler used to
           save playing:false for ANY pause, which poisoned the
           ride note: every page (and the return rescue) then read
           "he paused it" and the song never came back. Now the
           event only saves the place and tells the truth on the
           face (HELD); the note's playing flag is INTENT, written
           false ONLY by mrDoPause — the card button and the
           shade's pause, the deliberate stops. On return, the
           pageshow/visibility rescue sees the intent still true
           and brings the song back at the saved seconds. */
        if (mrPlaying && mrState && !mrIsYt(mrState.track)) { mrPlaying = false; mrSave({ pos: mrAudio.currentTime || 0 }); mrFace(); }
      });
      document.body.appendChild(mrAudio);
    }
    return mrAudio;
  }
  function mrAudioStart() {
    if (!mrState || mrIsYt(mrState.track)) return;
    var a = mrAudioEl();
    /* PHONE-VERDICT FIX: if the head boot already has this song
       loading or sounding on this element, do NOT re-set src (that
       restarts the fetch — the stutter) and do not re-seek a song
       that is already sounding at the right place. */
    /* §11.5 (Jan 1, 2027): resolved-URL comparison, exactly as
       mrAudioEl makes it above — the raw src ATTRIBUTE keeps the
       spelling the boot set, so a strict === against the note's
       spelling could call the same song "different" and re-set src
       on the adopted boot element: a reload that restarts the
       stream at 0. a.src (the property) is the resolved URL. */
    var bootedSame = false;
    if (mrBooted) { try { bootedSame = new URL(a.src || "", location.href).href === new URL(mrState.track.url, location.href).href; } catch (e) { bootedSame = a.getAttribute("src") === mrState.track.url; } }
    if (!bootedSame) a.src = mrState.track.url;
    var seek = function () {
      if (bootedSame && !a.paused) {
        var bd = a.duration || 0, be = mrEst();
        if (bd && be < bd - 0.5 && Math.abs((a.currentTime || 0) - be) > 4) { try { a.currentTime = Math.max(0, be); } catch (e) {} }
        mrPlaying = true; mrFace(); mrTickStart(); mrPosState(); return;
      }
      var d = a.duration || 0, est = mrEst();
      if (d && est >= d - 0.5) { mrStep(1, true); return; }
      try { a.currentTime = Math.max(0, est); } catch (e) {}
      if (mrState.playing) {
        var p = a.play();
        if (p && p.then) p.then(function () { mrPlaying = true; mrFace(); mrTickStart(); mrPosState(); }).catch(function () { mrPlaying = false; mrFace(); });
        else { mrPlaying = true; mrFace(); mrTickStart(); mrPosState(); }
      }
    };
    if (a.readyState >= 1) seek();
    else {
      a.addEventListener("loadedmetadata", function h() { a.removeEventListener("loadedmetadata", h); seek(); });
      /* a slow file's metadata can hold the song hostage for seconds:
         'canplay' is early enough to start honestly, so try there too */
      a.addEventListener("canplay", function c() { a.removeEventListener("canplay", c); if (!mrPlaying && mrState && mrState.playing && !mrIsYt(mrState.track)) seek(); });
    }
  }
  function mrYtApi(cb) {
    if (window.YT && YT.Player) { cb(); return; }
    if (!window.__ddMrYtLoading) {
      window.__ddMrYtLoading = true;
      var tag = document.createElement("script");
      tag.src = "https://www.youtube.com/iframe_api";
      document.head.appendChild(tag);
    }
    var prev = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = function () { if (prev) prev(); cb(); };
  }
  function mrYtStart() {
    if (!mrState || !mrIsYt(mrState.track)) return;
    mrYtWant = { vid: String(mrState.track.id), est: mrEst(), play: !!mrState.playing };
    if (mrYt && mrYtReady) {
      try {
        mrYt.loadVideoById({ videoId: mrYtWant.vid, startSeconds: Math.max(0, mrYtWant.est) });
        if (!mrYtWant.play) { var t = setInterval(function () { if (mrYt && mrYtReady) { try { mrYt.pauseVideo(); } catch (e) {} } clearInterval(t); }, 600); }
      } catch (e) {}
      return;
    }
    if (mrYt) return; /* still warming up; onReady honours mrYtWant */
    var holder = document.getElementById("ddMusicRideYtHolder");
    if (!holder) {
      holder = document.createElement("div");
      holder.id = "ddMusicRideYtHolder";
      holder.setAttribute("aria-hidden", "true");
      holder.style.cssText = "position:fixed;left:-9999px;top:0;width:104px;height:58px;overflow:hidden;pointer-events:none";
      holder.innerHTML = '<div id="ddMusicRideYt"></div>';
      document.body.appendChild(holder);
    }
    mrYtApi(function () {
      if (mrYt || !mrYtWant) return;
      mrYt = new YT.Player("ddMusicRideYt", {
        width: 104, height: 58, videoId: mrYtWant.vid,
        playerVars: { rel: 0, playsinline: 1 },
        events: {
          onReady: function () {
            mrYtReady = true;
            try { var f = mrYt.getIframe(); if (f) f.setAttribute("allow", "autoplay; encrypted-media; picture-in-picture"); } catch (e) {}
            if (!mrYtWant) return;
            try {
              if (mrYtWant.est > 2) mrYt.seekTo(mrYtWant.est, true);
              if (mrYtWant.play) mrYt.playVideo(); else mrYt.pauseVideo();
            } catch (e) {}
          },
          onStateChange: function (e) {
            if (!mrState || !mrIsYt(mrState.track)) return;
            if (e.data === 1) { mrPlaying = true; mrSave({ playing: true }); mrFace(); mrTickStart(); mrAnchorSync(true); }
            else if (e.data === 2) { mrAnchorSync(false); if (mrPlaying) { mrPlaying = false; mrSave({ pos: mrPos() }); mrFace(); } }
            else if (e.data === 0) { mrAnchorSync(false); mrStep(1, true); }
          },
          onError: function () { if (mrState && mrIsYt(mrState.track)) mrStep(1, true); }
        }
      });
    });
  }
  function mrStart() {
    if (!mrState || mrYielded) return; /* a live tab owns the ride: stay held, hands off */
    if (mrIsYt(mrState.track)) {
      if (mrAudio) { try { mrAudio.pause(); } catch (e) {} }
      mrYtStart();
    } else {
      if (mrYt && mrYtReady) { try { mrYt.pauseVideo(); } catch (e) {} }
      if (mrAnchor) mrAnchorSync(false);
      mrAudioStart();
    }
  }
  function mrDoPlay() {
    if (!mrState) return;
    mrYielded = false; /* a deliberate play is a takeover: the save below claims the note */
    mrLastClaim = Date.now(); /* the claim is deliberate: mrSave's foreign-claim guard lets this write stand */
    /* TAKEOVER FIX (third cut): claim with the note's CURRENT state,
       not this page's mount-time snapshot — a held page's snapshot
       froze the song's place where it was when the page loaded
       (probe9: claimed at pos 10.4 while the note's true place was
       42.5). If the stored note is not already ours, re-read it
       before the claim writes. */
    var pk = mrPeek();
    if (pk && pk.track && pk.tab !== MR_TAB) { var fresh = mrRead(); if (fresh) { mrState = fresh; mrBuild(); } }
    mrSave({ playing: true });
    if (mrIsYt(mrState.track)) {
      if (mrYt && mrYtReady) { try { mrYt.playVideo(); } catch (e) {} }
      else mrYtStart();
      return;
    }
    var a = mrAudioEl();
    if (a.paused) {
      /* TAKEOVER FIX (third cut): if the element still carries a
         DIFFERENT song than the (just refreshed) note — the owner
         advanced the queue while this page sat held — start it
         through the full start path instead of playing the stale
         file under the new song's name. */
      var wantU = "", haveU = "";
      try { wantU = new URL(mrState.track.url, location.href).href; } catch (e) { wantU = mrState.track.url || ""; }
      try { haveU = new URL(a.getAttribute("src") || "", location.href).href; } catch (e) { haveU = a.getAttribute("src") || ""; }
      if (!a.src || (haveU && wantU && haveU !== wantU)) { mrAudioStart(); return; }
      var p = a.play();
      if (p && p.then) p.then(function () { mrPlaying = true; mrFace(); mrTickStart(); mrPosState(); }).catch(function () { mrFace(); });
      else { mrPlaying = true; mrFace(); mrTickStart(); mrPosState(); }
    }
  }
  function mrDoPause() {
    if (!mrState) return;
    if (mrIsYt(mrState.track)) { if (mrYt && mrYtReady) { try { mrYt.pauseVideo(); } catch (e) {} } if (mrAnchor) mrAnchorSync(false); mrPlaying = false; mrSave({ pos: mrPos(), playing: false }); mrFace(); return; }
    if (mrAudio) { try { mrAudio.pause(); } catch (e) {} }
    /* a deliberate pause writes the intent itself — the element's
       'pause' event no longer does (see mrAudioEl). */
    mrPlaying = false; mrSave({ pos: mrPos(), playing: false }); mrFace();
  }
  function mrPlay() { mrDoPlay(); }
  function mrStep(dir, fromEnd) {
    if (!mrState) return;
    var q = mrState.queue || [], qi = (mrState.qi || 0) + dir;
    if (qi >= 0 && qi < q.length && q[qi] && (q[qi].url || mrIsYt(q[qi]))) {
      mrSave({ track: q[qi], qi: qi, pos: 0, playing: true });
      mrState = mrRead(); mrBuild(); mrStart();
    } else if (dir > 0) {
      /* the line is done: the piece goes away, the note is cleared */
      if (mrTick) { clearInterval(mrTick); mrTick = null; }
      if (mrAudio) { try { mrAudio.pause(); } catch (e) {} }
      if (mrAnchor) mrAnchorSync(false);
      if (mrYt && mrYtReady) { try { mrYt.stopVideo(); } catch (e) {} }
      mrPlaying = false;
      if (!mrYielded) { try { localStorage.removeItem(MR_KEY); } catch (e) {} }
      mrState = null;
      if (mrCard) mrCard.hidden = true;
    }
  }
  function musicRideMount() {
    if (/^\/music(\/|$)/.test(location.pathname)) return; /* the door wears its own piece */
    if (document.getElementById("ddMusicCard")) return;
    mrState = mrRead();
    if (!mrState) return;
    mrYielded = mrForeign(mrState); /* a live tab owns this ride: the card shows HELD and keeps hands off */
    if (mrYielded && window.__ddRideBoot) { try { window.__ddRideBoot.kill(); } catch (e) {} } /* a yielded page never leaves the head boot sounding over the owner */
    mrCard = document.createElement("div");
    mrCard.id = "ddMusicCard";
    mrCard.className = "dd-mcard";
    mrCard.setAttribute("aria-label", "Music player");
    mrCard.innerHTML = '<button type="button" class="dd-mcard-skip dd-mcard-prev" aria-label="Previous song">⏮</button><span class="dd-mcard-core"><button type="button" class="dd-mcard-art" aria-label="Open the music player"><img alt="" style="display:none"><span class="dd-mcard-emoji" aria-hidden="true">🎵</span></button><button type="button" class="dd-mcard-play" aria-label="Play or pause">▶</button></span><button type="button" class="dd-mcard-skip dd-mcard-next" aria-label="Next song">⏭</button>';
    document.body.appendChild(mrCard);
    mrSeat();
    window.addEventListener("resize", mrSeat);
    mrCard.querySelector(".dd-mcard-art").addEventListener("click", function () {
      mrSave({ pos: mrPos(), openNP: 1 });
      location.href = "/music/";
    });
    /* Dec 31, 2026 SHADE-BUTTON PASS (shade check 1's one real
       defect): a tap on a HELD card's ▶ could undo itself. The
       tap's pointerdown starts the song — through the rescue
       below, or through the arrival's own still-pending start
       attempt, which the tap's activation lets through — and by
       the time the same tap's click reaches this button the
       playing flag has flipped, so the click read "playing" and
       toggled the song straight back off. Fix: every gesture
       (pointerdown/keydown) is stamped with whether the card was
       held at that instant; a click belonging to a held-card
       gesture is a RESUME, never a toggle — it just makes sure
       the song is sounding. A deliberate later tap carries its
       own gesture (stamped not-held, because the song is
       sounding by then), so pausing still works. */
    var mrPdSeq = 0, mrHeldPd = -1, mrHeldAt = 0;
    mrCard.querySelector(".dd-mcard-play").addEventListener("click", function (e) {
      if (mrHeldPd === mrPdSeq && (e.timeStamp - mrHeldAt) < 1000) {
        mrHeldPd = -1;
        if (!mrPlaying) mrDoPlay();
        return;
      }
      if (mrPlaying) mrDoPause(); else mrDoPlay();
    });
    /* Dec 31, 2026 (Destin, live call): skip buttons ON the card —
       previous on one side of the little album picture, next on the
       other, up by the play button. They call the very same mrStep
       the pull-down shade's next/previous handlers call, so the card
       and the shade can never disagree about the queue. */
    mrCard.querySelector(".dd-mcard-prev").addEventListener("click", function () { mrStep(-1); });
    mrCard.querySelector(".dd-mcard-next").addEventListener("click", function () { mrStep(1); });
    window.addEventListener("pagehide", function () { if (mrState) mrSave({ pos: mrPos() }); });
    /* Freeze survival: a frozen page may never see pagehide —
       save the song's place at the freeze and at the moment the
       page goes hidden, so a thaw or a return resumes exactly
       where the song was. */
    document.addEventListener("freeze", function () { if (mrState) mrSave({ pos: mrPos() }); });
    document.addEventListener("visibilitychange", function () { if (document.hidden && mrState) mrSave({ pos: mrPos() }); });
    /* Held by the browser until a tap? The first tap anywhere on the
       page is that tap — bring a held song in instead of leaving him
       to hunt for the little button. Only fires while the note says
       the song should be sounding and it isn't. */
    var rescue = function (e) {
      var gestured = !!(e && (e.type === "pointerdown" || e.type === "keydown"));
      if (gestured) {
        mrPdSeq++;
        /* stamp the gesture for the ▶ button (see above): was
           the card held when this gesture landed? */
        if (mrState && mrState.playing && !mrPlaying) { mrHeldPd = mrPdSeq; mrHeldAt = e.timeStamp; }
      }
      if (!mrYielded && mrState && mrState.playing && !mrPlaying) mrDoPlay();
    };
    window.addEventListener("pointerdown", rescue, true);
    window.addEventListener("keydown", rescue, true);
    /* Dec 31, 2026 SHADE-CARD PASS: a held song also gets retried
       when the page resurfaces (back/forward-cache restore, tab
       switch back) — some browsers grant the start on the return
       even when they held it on the arrival. Same guard as the tap
       rescue: only while the note says the song should be sounding
       and it isn't. */
    window.addEventListener("pageshow", rescue);
    /* FREEZE/THAW FIX (third cut): a thawed page fires no pageshow
       and, in several browsers, no visibilitychange — the lifecycle
       'resume' event is the thaw signal. Same guard as every
       rescue: only a held song whose note still says playing
       comes back. */
    document.addEventListener("resume", function () { rescue(); });
    document.addEventListener("visibilitychange", function () { if (!document.hidden) rescue(); });
    /* FOURTH CUT (Jan 1, 2027): the app-switch return. Coming back
       to the browser/app from another app fires window focus even
       when the page was never frozen, discarded or re-shown in a
       way the events above catch — and on the owner's phone that
       return is exactly where the song stayed dead. Same guard as
       every rescue: only a held song whose note still says
       playing comes back; a deliberate pause is never touched. */
    window.addEventListener("focus", function () { rescue(); });
    /* FIFTH CUT (§11, Jan 1, 2027): the watchdog, ported from the
       music door (fourth cut) to every shell page — the games hub
       above all. §10's rig found the hole by name: coming BACK
       from DD Job Go to the hub sat silent past the whole watch
       window, because the hub had the event rescues above but no
       watchdog, and a back-return can arrive carrying no event
       the rescues answer and no activation the first play()
       attempt can spend. Every 2.5 s, while this page is on
       screen, re-read the note fresh — if the intent still says
       the song should be sounding, no live foreign tab owns the
       ride, the note's current track is the native track this
       page is holding, and the element sits paused, run the same
       rescue the taps and return events use. It needs no event,
       no tap and no thaw signal: it is the floor under all the
       handlers above, so whichever way the phone brings this
       page back, a held song is retried within one tick — and a
       retry that lands the moment the browser grants the page
       any activation at all. The discipline is the claim's own:
       a deliberate pause lives in the note as playing:false and
       is never touched; a live foreign owner's ride is never
       stolen (a yielded page leaves re-adoption to mrArmWatch,
       exactly as before); a note that has moved on to another
       track is left to the event rescues and the tap. The
       YouTube engine stays out — its iframe takes the event
       rescues above, not a timer (the door's rule). */
    setInterval(function () {
      try {
        if (document.hidden) return;
        if (!mrState || mrYielded) return;
        var n = mrPeek();
        if (!n || !n.playing || mrForeign(n)) return;
        if (mrIsYt(n.track) || mrPlaying) return;
        var nt = (n.queue && n.queue.length) ? n.queue[Math.min(Math.max(0, n.qi || 0), n.queue.length - 1)] : n.track;
        if (!nt || mrIsYt(nt) || !nt.url || !mrState.track) return;
        /* same-song test, §8 rules: the note's track snap and its
           queue snaps spell one song two ways (absolute vs
           root-relative URL — the trap that once made the door
           kill a good boot, and that muzzled this watchdog's first
           cut: rig probe showed ZERO play() calls in 9 s because
           the raw strings never matched). Same song = same engine
           + id (the door's own test), or the same RESOLVED url. */
        var sameSong = (nt.engine === mrState.track.engine && String(nt.id) === String(mrState.track.id));
        if (!sameSong) { try { sameSong = new URL(nt.url, location.href).href === new URL(mrState.track.url, location.href).href; } catch (e) {} }
        if (!sameSong) return;
        if (!mrAudio || !mrAudio.paused) return;
        rescue();
      } catch (e) {}
    }, 2500);
    if (mrYielded) mrArmWatch();
    mrBuild();
    mrStart();
    mrTabMount();
  }

  /* Jan 1, 2027 ~3:36 PM — THE MUSIC EMOJI IS THE PLAY BUTTON
     (the owner's final word, live call): "No, we don't even need
     a placement. When you pick a song in there and you come out
     to go to another room, the damn music emoji is the play
     button. Please do that." + "So just rip all the other
     placements out for the music." And his correction seconds
     later (~3:37 PM): "Oh double tap it you skip songs."
     So the square this file used to build (both of its seats —
     the top-right corner, then one seat left of the menu) is
     RIPPED OUT, and the mini-bar ordered and superseded in the
     same breath was never built. The top bar carries NO music
     control at all and nothing sits above the bottom bar. The
     Music seat in the bottom bar IS the control while a song is
     on the ride: one tap plays/pauses right there (it presses
     this page's own ride-card play button, so a pause here is
     the ride's deliberate pause — and the card's held-gesture
     stamp keeps a tap that wakes a held song from toggling it
     straight back off), a double-tap SKIPS to the next song
     (the card's own next button — the same mrStep the pull-down
     shade's next calls), and the tab's face tells the truth
     (the note rides as a green pause glyph while sounding, an
     orange play glyph while held). With no song on the ride the
     tab is just the Music tab and walks to /music/ like always.
     The ride card's face stays hidden — it is the engine, never
     a placement; its hide rule rides in the style below. */
  var mrTabWired = false;
  function mrTabMount() {
    if (/^\/music(\/|$)/.test(location.pathname)) return; /* the door wears its own player */
    if (!document.getElementById("ddTabMusicStyle")) {
      var st = document.createElement("style");
      st.id = "ddTabMusicStyle";
      st.textContent = "#ddMusicCard{display:none!important} /* the card face never shows — it is the ride's engine and control surface; the bottom bar's Music tab is the only face */"
        + "#ddAppTabs a.dd-tab-riding>span:first-child{font-weight:900;color:#39FF14}"
        + "#ddAppTabs a.dd-tab-riding.held>span:first-child{color:#FF6A00}"
        + "#ddAppTabs a.dd-tab-riding{-webkit-tap-highlight-color:transparent}"
        + "#ddAppTabs a[data-dd-tab=\"music\"]{touch-action:none} /* the seat takes the slide-up itself — the browser must not turn it into a scroll first */";
      (document.head || document.documentElement).appendChild(st);
    }
    if (mrTabWired) return;
    mrTabWired = true;
    var tab = null, ico = null, homeLabel = null;
    function findTab() {
      if (tab) return tab;
      var nav = document.getElementById("ddAppTabs") || document.getElementById("appTabs");
      if (!nav) return null;
      var cand = nav.querySelector('a[data-dd-tab="music"]');
      if (!cand) { var as = nav.querySelectorAll("a"); for (var i = 0; i < as.length; i++) { try { if (new URL(as[i].href, location.href).pathname === "/music/") { cand = as[i]; break; } } catch (e) {} } }
      if (cand) { tab = cand; ico = tab.querySelector("span"); homeLabel = tab.getAttribute("aria-label"); }
      return tab;
    }
    function read() { try { return JSON.parse(localStorage.getItem(MR_KEY) || "null"); } catch (e) { return null; } }
    function riding(s) { return !!(s && s.track && (s.track.url || mrIsYt(s.track)) && !(s.at && (Date.now() - s.at) > 30 * 60 * 1000)); /* a song is on the ride, playing OR paused — the ride's own 30-minute rule */ }
    /* Jan 1, 2027 ~4:35 PM — THE DOOR CAN'T BE HELD HOSTAGE (owner,
       live phone): "not letting me in music door at all." The tab
       used to trust the NOTE alone: any note younger than 30
       minutes made every tap a toggle. But the note's stamps are
       refreshed by every save the engine makes — pagehide, freeze,
       the watchdog's retries, even the tap itself (mrDoPlay saves)
       — so a song whose file is gone (404), whose element died,
       or that ended while the page was frozen keeps a forever-
       fresh note, and every tap pokes the corpse instead of
       opening the room. GENUINE is now judged off the living
       engine, never the note's say-so: a live foreign tab's fresh
       heartbeat (it owns a real element over there), or THIS
       page's engine actually standing — the audio element with
       no error, a real source, not ended, and either sounding
       or loaded enough to play. A paused element still fetching
       gets a few seconds' grace to prove itself; past that it
       is called what it is. */
    var loadKey = null, loadSince = 0;
    function genuine(s) {
      if (!riding(s)) return false;
      if (mrForeign(s)) return true; /* a live tab owns this ride — its heartbeat is proof of life */
      if (mrIsYt(s.track)) {
        if (mrYt && mrYtReady) return true; /* the streamer is up on this page */
        var an = document.getElementById("ddMusicRideAnchor");
        if (an && !an.error && an.networkState !== 3 && !an.ended && (!an.paused || an.readyState >= 2)) return true; /* the shade anchor is carrying the song */
        return false; /* no living YouTube engine here: the note is a claim, not a ride */
      }
      var a = document.getElementById("ddMusicRideAudio");
      if (!a) return false; /* no element on this page: nothing is riding here */
      if (a.error || a.networkState === 3 || a.ended) return false; /* dead file, no source, or the song is over and the note outlived it */
      if (!a.paused || a.readyState >= 2) { loadKey = null; return true; } /* sounding, or loaded and playable */
      var k = a.currentSrc || a.src || "";
      if (loadKey !== k) { loadKey = k; loadSince = Date.now(); }
      return (Date.now() - loadSince) < 6000; /* paused and still fetching: a few seconds to prove itself */
    }
    /* Bury a corpse: silence every engine piece on this page,
       clear the note, and put the engine itself down (mrState
       null — its pagehide/watchdog saves all guard on mrState,
       so the note can't resurrect on the way out). The tap that
       found the corpse is then left alone to walk through the
       door like any plain tab tap. */
    function killCorpse() {
      try { if (mrTick) { clearInterval(mrTick); mrTick = null; } } catch (e) {}
      try { if (mrAudio) mrAudio.pause(); } catch (e) {}
      var a = document.getElementById("ddMusicRideAudio"); if (a) { try { a.pause(); } catch (e) {} }
      var an = document.getElementById("ddMusicRideAnchor"); if (an) { try { an.pause(); } catch (e) {} }
      try { if (mrAnchor) mrAnchor.pause(); } catch (e) {}
      try { if (mrYt && mrYtReady) mrYt.stopVideo(); } catch (e) {}
      try { if (window.__ddRideBoot && window.__ddRideBoot.kill) window.__ddRideBoot.kill(); } catch (e) {}
      try { localStorage.removeItem(MR_KEY); } catch (e) {}
      mrState = null; mrPlaying = false; mrYielded = false;
      if (mrCard) mrCard.hidden = true;
    }
    function sounding() {
      var a = document.getElementById("ddMusicRideAudio");
      if (a) return !a.paused && !a.ended;
      var an = document.getElementById("ddMusicRideAnchor");
      if (an) return !an.paused && !an.ended;
      return null; /* engine not sounding here — trust the note's intent */
    }
    function sync() {
      if (!findTab()) return;
      var s = read();
      if (!genuine(s)) {
        if (tab.classList.contains("dd-tab-riding")) { tab.classList.remove("dd-tab-riding"); tab.classList.remove("held"); if (ico) ico.textContent = "🎵"; if (homeLabel) tab.setAttribute("aria-label", homeLabel); }
        return;
      }
      var snd = sounding();
      var held = (snd === false) || (snd === null && !(s && s.playing));
      if (ico) ico.textContent = held ? "▶" : "⏸";
      tab.classList.add("dd-tab-riding");
      tab.classList.toggle("held", held);
      tab.setAttribute("aria-label", (held ? "Play: " : "Pause: ") + (s.track.title || "song") + (s.track.artist ? " — " + s.track.artist : "") + ". Double-tap to skip to the next song.");
    }
    function togglePlay() {
      var play = document.querySelector("#ddMusicCard .dd-mcard-play");
      if (play) { play.click(); setTimeout(sync, 150); setTimeout(sync, 700); return; }
      var a = document.getElementById("ddMusicRideAudio") || document.getElementById("ddMusicRideAnchor");
      if (a) {
        if (a.paused) { var p = a.play(); if (p && p.catch) p.catch(function () {}); }
        else { try { a.pause(); } catch (e) {} }
        setTimeout(sync, 150); setTimeout(sync, 700);
      }
    }
    function skipNext() {
      var nx = document.querySelector("#ddMusicCard .dd-mcard-next");
      if (nx) { nx.click(); setTimeout(sync, 150); setTimeout(sync, 700); return; }
      mrStep(1);
      setTimeout(sync, 150); setTimeout(sync, 700);
    }
    var tapTimer = null;
    var slideAt = 0;
    document.addEventListener("click", function (e) {
      if (!findTab()) return;
      var t = e.target;
      if (t !== tab && !(tab.contains && tab.contains(t))) return;
      if (Date.now() - slideAt < 700) { e.preventDefault(); e.stopPropagation(); return; } /* the click a slide-up leaves behind — the door is already opening */
      var s = read();
      if (!riding(s)) return; /* no song on the ride: the tab is just the Music tab — let it walk */
      if (!genuine(s)) { killCorpse(); sync(); return; } /* a corpse never holds the door: bury it and let this tap walk */
      e.preventDefault();
      if (tapTimer) { clearTimeout(tapTimer); tapTimer = null; skipNext(); return; }
      tapTimer = setTimeout(function () { tapTimer = null; togglePlay(); }, 280);
    }, true);
    document.addEventListener("keydown", function (e) {
      if (!findTab()) return;
      if (document.activeElement !== tab) return;
      if (e.key !== "Enter" && e.key !== " ") return;
      var s = read();
      if (!riding(s)) return;
      if (!genuine(s)) { killCorpse(); sync(); return; } /* let the key walk through the door */
      e.preventDefault();
      togglePlay();
    }, true);
    /* Jan 1, 2027 ~4:37 PM — SLIDE UP ON THE SEAT OPENS THE ROOM
       (owner, live call): "Slide up on it and it takes you to the
       music room — and one tap pauses, two tap skips." The slide
       lives ONLY on the Music seat (his correction minutes later:
       "It's that only emoji it does that… You tap other emojis on
       the bar to go other places" — every other seat keeps its own
       room, even mid-ride; no bar-wide capture, no screen-wide
       capture). The slide works in EVERY state — riding, held,
       corpse note, no note at all — and is never swallowed by the
       tap timers: the moment the finger has clearly slid up, any
       pending toggle is cancelled, a corpse (if that's what's
       standing) is buried, and the door opens. */
    var pStart = null;
    document.addEventListener("pointerdown", function (e) {
      if (!findTab()) return;
      var t = e.target;
      if (t !== tab && !(tab.contains && tab.contains(t))) return;
      pStart = { x: e.clientX, y: e.clientY, fired: false };
    }, true);
    document.addEventListener("pointermove", function (e) {
      if (!pStart || pStart.fired) return;
      var dy = e.clientY - pStart.y, dx = e.clientX - pStart.x;
      if (dy <= -36 && Math.abs(dx) <= 60) {
        pStart.fired = true;
        slideAt = Date.now();
        if (tapTimer) { clearTimeout(tapTimer); tapTimer = null; }
        var s = read();
        if (riding(s) && !genuine(s)) { killCorpse(); sync(); }
        location.href = "/music/";
      }
    }, true);
    document.addEventListener("pointerup", function () { pStart = null; }, true);
    document.addEventListener("pointercancel", function () { pStart = null; }, true);
    window.addEventListener("storage", function (e) { if (e.key === MR_KEY) sync(); });
    setInterval(sync, 1000);
    sync();
  }

  /* Dec 31, 2026 BAR INVARIANT (Destin, live call): "The bottom bar
     stays. To everywhere you go." Doors that reach this shell through
     back-bar.js alone (the legacy game pages are the proven case)
     never linked app-shell.css, so the bar mounted UNSTYLED —
     position:static, sitting in the page flow on a 1008px-wide
     layout — and scrolled away with the page. The shell now heals
     itself: if the shell stylesheet is not in the document, the
     shell loads it. One bar, pinned and complete, on every door
     that carries this script. */
  function ensureShellCss() {
    if (document.querySelector('link[href*="app-shell.css"]')) return;
    if (!document.head) return;
    var l = document.createElement("link");
    l.rel = "stylesheet";
    l.href = "/assets/site/app-shell.css?v=20261231-skip1";
    document.head.appendChild(l);
  }

  function mount() {
    rideMount();
    if (/\/network\/?$/.test(location.pathname) || document.getElementById("appTabs")) {
      /* Jan 1, 2027 MUSIC HUNT FIX: pages that carry their own
         static shell (the homepage, the games hub) used to return
         here BEFORE the music ride ever mounted — no card, no
         engine, and the homepage's own now-playing pill pressed a
         play button that did not exist on the page, so its tap
         fell back to leaving for the music door instead of
         pausing the song in place. The ride mounts on these
         pages too (it still excludes the music door itself,
         which wears its own player). */
      musicRideMount();
      mrTabMount();
      return;
    }
    ensureShellCss();
    mountBar();
    mountTopShell();
    mountBell();
    mountWorldTop();
    mountShellTools();
    mountShellOwnerKey();
    mountShellReadyLight();
    mountShellHiringLight();
    musicRideMount();
    mrTabMount();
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
  /* Jan 1, 2027 MUSIC HUNT FIX: a page opened BEFORE the music
     started (no ride note at mount, so no card and no pill) used
     to stay music-less for its whole visit even while a song
     played in another tab. When the ride note lands, mount the
     ride here too — the mount guards (existing card, the music
     door itself) keep it to one ride per page. */
  window.addEventListener("storage", function (e) {
    if (e.key === MR_KEY && !document.getElementById("ddMusicCard")) musicRideMount();
  });
})();

/* Jan 1, 2027 — VISIT CITY LOGGER loader. Pulls in the shared visit
   beacon (/assets/site/visit-log.js) once per page so visits record
   their city beside GoatCounter. The beacon guards itself against
   double-firing on pages that load more than one shared file.
   Fails silent: a blocked or missing beacon changes nothing. */
(function () {
  try {
    if (window.__ddVisitLogLoaded) return;
    window.__ddVisitLogLoaded = true;
    var s = document.createElement("script");
    s.src = "/assets/site/visit-log.js?v=20270101-1";
    s.async = true;
    (document.head || document.documentElement).appendChild(s);
  } catch (e) {}
})();
