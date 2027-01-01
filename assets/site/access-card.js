/* DD first-visit access card — shared by every entry door.
   One job: the FIRST time a phone lands anywhere on this site, show ONE
   plain card listing everything the phone needs access to for the whole
   site, and let one tap walk the REAL browser permission asks in order.
   Shown once only (localStorage flag, origin-wide). Never a wall: a
   clear "Not now" closes it and the site works as far as the phone
   allows. A website cannot re-ask after a browser-level Deny, so a
   denied row says so plain and shows the address-bar fix steps — it
   never pretends an ask happened when the browser blocked it.
   Owner's order, Dec 31, 2026: "If it's the access, it needs to bring a
   card up for everything the phone needs access to, for everything in
   the site. When they first get on there."
   FIX (Dec 31, live phone failure): the first build's walk had NO
   timeouts. On a browser that swallows the camera/mic ask without ever
   answering (in-app browsers do this), the walk stalled forever at that
   step: later asks never fired, rows never moved, and the button stayed
   "walking" — dead — for every later tap. Every ask is now raced
   against a clock, a refused combined ask falls back to asking camera
   and mic one at a time, an unanswered ask gets its own honest row
   state, and the button always comes back to life. */
(function () {
  var DONE_KEY = "dd-access-card-done";
  var STATE_KEY = "dd-access-card-states";
  var cardEl = null, rowEls = {}, goBtnEl = null, walking = false;

  var ITEMS = [
    { id: "camera", icon: "📷", name: "Camera", whatfor: "for DD Job Go", perm: "camera", fix: "Camera" },
    { id: "location", icon: "📍", name: "Location", whatfor: "for DD Earth, GPS, and DD Job Go", perm: "geolocation", fix: "Location" },
    { id: "microphone", icon: "🎤", name: "Microphone", whatfor: "for talking in DD Chat and the senses", perm: "microphone", fix: "Microphone" },
    { id: "motion", icon: "🧭", name: "Motion — which way you're facing", whatfor: "for the compass and the senses", perm: null, fix: "Motion" },
    { id: "notifications", icon: "🔔", name: "Notifications", whatfor: "so the site can tap you on the shoulder", perm: "notifications", fix: "Notifications" }
  ];

  function done() { try { return localStorage.getItem(DONE_KEY) === "1"; } catch (e) { return false; } }
  function markDone() { try { localStorage.setItem(DONE_KEY, "1"); } catch (e) {} }
  function savedStates() { try { return JSON.parse(localStorage.getItem(STATE_KEY) || "{}") || {}; } catch (e) { return {}; } }
  function saveState(id, state) {
    var s = savedStates(); s[id] = state;
    try { localStorage.setItem(STATE_KEY, JSON.stringify(s)); } catch (e) {}
  }

  function stateLabel(state) {
    if (state === "granted") return "✅ On";
    if (state === "denied") return "🚫 Off — browser blocked it";
    if (state === "ready") return "✅ Ready — no ask needed";
    if (state === "na") return "— Not on this phone";
    if (state === "noanswer") return "⚠️ Asked — no answer came back";
    return "Not asked yet";
  }

  /* Race a promise against a clock. Resolves {ok:true, value} if the
     promise settles in time, {ok:false} if the clock wins. The loser
     promise keeps its handlers attached, so a late answer never turns
     into an unhandled rejection. */
  function raced(promise, ms) {
    return new Promise(function (resolve) {
      var finished = false;
      var timer = setTimeout(function () { if (!finished) { finished = true; resolve({ ok: false }); } }, ms);
      Promise.resolve(promise).then(
        function (v) { if (!finished) { finished = true; clearTimeout(timer); resolve({ ok: true, value: v }); } },
        function (e) { if (!finished) { finished = true; clearTimeout(timer); resolve({ ok: true, error: e }); } }
      );
    });
  }

  function queryPerm(name) {
    if (!navigator.permissions || !navigator.permissions.query) return Promise.resolve(null);
    return raced(navigator.permissions.query({ name: name }), 3000).then(function (r) {
      return (r.ok && !r.error && r.value) ? r.value.state : null;
    });
  }

  function refreshStates() {
    var saved = savedStates();
    var jobs = ITEMS.map(function (item) {
      if (item.id === "motion") {
        if (saved.motion) { setRow(item.id, saved.motion); return null; }
        var needsAsk = (window.DeviceOrientationEvent && typeof DeviceOrientationEvent.requestPermission === "function") ||
                       (window.DeviceMotionEvent && typeof DeviceMotionEvent.requestPermission === "function");
        if (needsAsk) setRow(item.id, "prompt");
        else if (window.DeviceOrientationEvent || window.DeviceMotionEvent) setRow(item.id, "ready");
        else setRow(item.id, "na");
        return null;
      }
      if (item.id === "notifications" && !("Notification" in window)) { setRow(item.id, "na"); return null; }
      if ((item.id === "camera" || item.id === "microphone") && !(navigator.mediaDevices && navigator.mediaDevices.getUserMedia)) { setRow(item.id, "na"); return null; }
      return queryPerm(item.perm).then(function (state) {
        /* A live "prompt" from the Permissions API must not erase an
           answer an actual ask already produced this visit — the ask's
           own outcome is the truer state. Any firmer API state
           (granted/denied) always wins. */
        if (state && state !== "prompt") setRow(item.id, state);
        else if (saved[item.id]) setRow(item.id, saved[item.id]);
        else setRow(item.id, state || "prompt");
      });
    });
    return Promise.all(jobs);
  }

  function setRow(id, state) {
    saveState(id, state);
    var row = rowEls[id];
    if (!row) return;
    row.stateEl.textContent = stateLabel(state);
    row.stateEl.setAttribute("data-state", state);
    var item = null;
    for (var i = 0; i < ITEMS.length; i++) if (ITEMS[i].id === id) item = ITEMS[i];
    if (state === "denied") {
      row.fixEl.hidden = false;
      row.fixEl.textContent = "Your browser has this turned off for this site, and a website can't ask again on its own. To turn it on: tap the address bar up top → Site settings → " + (item ? item.fix : "Permissions") + " → Allow. Then come back here.";
    } else if (state === "noanswer") {
      row.fixEl.hidden = false;
      row.fixEl.textContent = "We asked, but your browser never answered. That happens inside some apps' built-in browsers (like Facebook's or Messenger's). Open dismukesrecruiting.com in Chrome or Safari and tap Set it all up there — or turn this on from the address bar → Site settings.";
    } else {
      row.fixEl.hidden = true;
    }
  }

  function build() {
    if (cardEl) return cardEl;
    var wrap = document.createElement("div");
    wrap.id = "ddAccessCard";
    wrap.setAttribute("role", "dialog");
    wrap.setAttribute("aria-modal", "true");
    wrap.setAttribute("aria-label", "Set up phone access for this site");
    wrap.style.cssText = "position:fixed;inset:0;z-index:13000;background:rgba(0,0,0,.74);display:flex;align-items:flex-end;justify-content:center;padding:0;font-family:system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;";
    var panel = document.createElement("div");
    panel.style.cssText = "background:#0d0d0d;color:#f2f2f2;width:100%;max-width:460px;max-height:92vh;overflow-y:auto;border:2px solid #39FF14;border-bottom:none;border-radius:18px 18px 0 0;padding:20px 18px 26px;box-sizing:border-box;";
    var h = document.createElement("h2");
    h.textContent = "One quick setup for your phone";
    h.style.cssText = "margin:0 0 6px;font-size:21px;line-height:1.25;color:#fff;";
    var p = document.createElement("p");
    p.textContent = "This site uses a few things on your phone. Set them up once, right here, and every door just works after that. Nothing is recorded or sent anywhere by asking — your phone just says yes or no.";
    p.style.cssText = "margin:0 0 14px;font-size:15px;line-height:1.5;color:#d8d8d8;";
    panel.appendChild(h); panel.appendChild(p);

    ITEMS.forEach(function (item) {
      var row = document.createElement("div");
      row.style.cssText = "border:1px solid #2c2c2c;border-radius:12px;padding:12px 12px 10px;margin:0 0 10px;background:#141414;";
      var top = document.createElement("div");
      top.style.cssText = "display:flex;align-items:center;gap:10px;";
      var ic = document.createElement("span");
      ic.textContent = item.icon; ic.setAttribute("aria-hidden", "true");
      ic.style.cssText = "font-size:24px;line-height:1;";
      var nm = document.createElement("div");
      nm.style.cssText = "flex:1;min-width:0;";
      var nmT = document.createElement("strong");
      nmT.textContent = item.name; nmT.style.cssText = "display:block;font-size:16px;color:#fff;";
      var nmW = document.createElement("span");
      nmW.textContent = item.whatfor; nmW.style.cssText = "display:block;font-size:13px;color:#bdbdbd;";
      nm.appendChild(nmT); nm.appendChild(nmW);
      var st = document.createElement("span");
      st.textContent = "Not asked yet";
      st.style.cssText = "font-size:13px;font-weight:700;color:#ffe27a;text-align:right;max-width:40%;";
      top.appendChild(ic); top.appendChild(nm); top.appendChild(st);
      var fix = document.createElement("p");
      fix.hidden = true;
      fix.style.cssText = "margin:10px 0 2px;font-size:13.5px;line-height:1.5;color:#ffb3b3;";
      row.appendChild(top); row.appendChild(fix);
      panel.appendChild(row);
      rowEls[item.id] = { stateEl: st, fixEl: fix };
    });

    var go = document.createElement("button");
    go.type = "button";
    go.textContent = "Set it all up";
    go.style.cssText = "display:block;width:100%;min-height:56px;margin:16px 0 10px;border:none;border-radius:12px;background:#39FF14;color:#04150a;font-size:18px;font-weight:800;cursor:pointer;";
    go.addEventListener("click", walk);
    goBtnEl = go;
    panel.appendChild(go);

    var notNow = document.createElement("button");
    notNow.type = "button";
    notNow.textContent = "Not now";
    notNow.style.cssText = "display:block;width:100%;min-height:52px;border:2px solid #555;border-radius:12px;background:transparent;color:#f2f2f2;font-size:16px;font-weight:700;cursor:pointer;";
    notNow.addEventListener("click", function () { markDone(); close(); });
    panel.appendChild(notNow);

    var fine = document.createElement("p");
    fine.textContent = "You can change any of these later in your browser's site settings. Skipping is fine — the site still works as far as your phone allows.";
    fine.style.cssText = "margin:12px 0 0;font-size:12.5px;line-height:1.5;color:#9a9a9a;text-align:center;";
    panel.appendChild(fine);

    wrap.appendChild(panel);
    wrap.addEventListener("click", function (e) { if (e.target === wrap) { markDone(); close(); } });
    cardEl = wrap;
    return wrap;
  }

  function open() {
    var el = build();
    if (!el.parentNode) document.body.appendChild(el);
    el.style.display = "flex";
    refreshStates();
  }
  function close() { if (cardEl) cardEl.style.display = "none"; }

  function setGo(text, busy) {
    if (!goBtnEl) return;
    goBtnEl.textContent = text;
    goBtnEl.disabled = !!busy;
    goBtnEl.style.opacity = busy ? "0.75" : "1";
  }

  /* One getUserMedia ask, raced against a clock. Resolves an outcome:
     "granted" / "denied" / "noanswer" / "error". Tracks are stopped the
     second a stream arrives — including a late one after a timeout, so
     nothing is ever left recording. */
  function askMedia(constraints, ms) {
    var gum;
    try { gum = navigator.mediaDevices.getUserMedia(constraints); }
    catch (e) { return Promise.resolve("error"); }
    Promise.resolve(gum).then(function (stream) {
      try { stream.getTracks().forEach(function (t) { t.stop(); }); } catch (e) {}
    }, function () {});
    return raced(gum, ms).then(function (r) {
      if (!r.ok) return "noanswer";
      if (r.error) return (r.error && r.error.name === "NotAllowedError") ? "denied" : "error";
      return "granted";
    });
  }

  /* The walk. Order matters:
     1. Motion FIRST — iOS only grants it when requestPermission is
        called synchronously inside the tap, before any await.
     2. Camera + microphone in ONE getUserMedia ask; if that ask is
        refused or never answers, each is asked on its own so its row
        still gets a true state.
     3. Location.  4. Notifications.
     Every step is raced against a clock, and a watchdog guarantees the
     button always comes back — a swallowed ask can never wedge it. */
  function walk() {
    if (walking) return;
    walking = true;
    setGo("Setting up…", true);

    var finished = false;
    function finishWalk() {
      if (finished) return;
      finished = true;
      walking = false;
      markDone();
      setGo("Set it all up", false);
    }
    var watchdog = setTimeout(finishWalk, 60000);

    /* --- 1. Motion, synchronously in the tap --- */
    var motionPromise = null;
    try {
      if (window.DeviceMotionEvent && typeof DeviceMotionEvent.requestPermission === "function") {
        motionPromise = DeviceMotionEvent.requestPermission();
      }
    } catch (e) {}
    var orientPromise = null;
    try {
      if (window.DeviceOrientationEvent && typeof DeviceOrientationEvent.requestPermission === "function") {
        orientPromise = DeviceOrientationEvent.requestPermission();
      }
    } catch (e) {}

    function settleMotion() {
      setGo("Asking about motion…", true);
      var any = false, granted = false;
      return Promise.all([
        raced(motionPromise, 5000).then(function (r) { if (r.ok && !r.error && r.value) { any = true; if (r.value === "granted") granted = true; } }),
        raced(orientPromise, 5000).then(function (r) { if (r.ok && !r.error && r.value) { any = true; if (r.value === "granted") granted = true; } })
      ]).then(function () {
        if (!any) {
          if (window.DeviceOrientationEvent || window.DeviceMotionEvent) setRow("motion", "ready");
          else setRow("motion", "na");
        } else setRow("motion", granted ? "granted" : "denied");
      });
    }

    /* --- 2. Camera + mic --- */
    function askCamMic() {
      setGo("Asking for camera + microphone…", true);
      if (!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia)) {
        setRow("camera", "na"); setRow("microphone", "na");
        return Promise.resolve();
      }
      return Promise.all([queryPerm("camera"), queryPerm("microphone")]).then(function (states) {
        if (states[0] === "denied" && states[1] === "denied") {
          setRow("camera", "denied"); setRow("microphone", "denied");
          return null;
        }
        return askMedia({ video: true, audio: true }, 12000).then(function (outcome) {
          if (outcome === "granted") {
            setRow("camera", "granted"); setRow("microphone", "granted");
            return null;
          }
          /* The combined ask was refused, errored, or never answered —
             ask each on its own so each row still gets its true state. */
          return askMedia({ video: true }, 10000).then(function (camOutcome) {
            setRow("camera", camOutcome === "error" ? (states[0] || "noanswer") : camOutcome);
            return askMedia({ audio: true }, 10000).then(function (micOutcome) {
              setRow("microphone", micOutcome === "error" ? (states[1] || "noanswer") : micOutcome);
            });
          });
        });
      });
    }

    /* --- 3. Location --- */
    function askLocation() {
      setGo("Asking for location…", true);
      return queryPerm("geolocation").then(function (state) {
        if (state === "denied") { setRow("location", "denied"); return null; }
        if (state === "granted") { setRow("location", "granted"); return null; }
        if (!navigator.geolocation) { setRow("location", "na"); return null; }
        return new Promise(function (resolve) {
          var finished = false;
          function fin(fn) { if (!finished) { finished = true; fn(); resolve(); } }
          try {
            navigator.geolocation.getCurrentPosition(
              function () { fin(function () { setRow("location", "granted"); }); },
              function (err) { fin(function () { setRow("location", err && err.code === 1 ? "denied" : (err && err.code === 3 ? "noanswer" : "prompt")); }); },
              { timeout: 8000, maximumAge: 600000 }
            );
          } catch (e) { fin(function () { setRow("location", "prompt"); }); }
          setTimeout(function () { fin(function () { setRow("location", "noanswer"); }); }, 9000);
        });
      });
    }

    /* --- 4. Notifications --- */
    function askNotifications() {
      setGo("Asking about notifications…", true);
      if (!("Notification" in window)) { setRow("notifications", "na"); return Promise.resolve(); }
      if (Notification.permission === "granted") { setRow("notifications", "granted"); return Promise.resolve(); }
      if (Notification.permission === "denied") { setRow("notifications", "denied"); return Promise.resolve(); }
      var ask;
      try { ask = Notification.requestPermission(); }
      catch (e) {
        try { Notification.requestPermission(function (r) { setRow("notifications", r === "granted" ? "granted" : (r === "denied" ? "denied" : "prompt")); }); } catch (e2) {}
        return Promise.resolve();
      }
      return raced(ask, 10000).then(function (r) {
        if (!r.ok) { setRow("notifications", "noanswer"); return; }
        var v = r.value;
        setRow("notifications", v === "granted" ? "granted" : (v === "denied" ? "denied" : "prompt"));
      });
    }

    settleMotion()
      .then(askCamMic)
      .then(askLocation)
      .then(askNotifications)
      .then(function () { return refreshStates(); })
      .then(function () { clearTimeout(watchdog); finishWalk(); },
            function () { clearTimeout(watchdog); finishWalk(); });
  }

  window.DDACCESS = { open: open, close: close };

  function maybeShow() {
    if (window.location.hash === "#access") { open(); return; }
    if (done()) return;
    setTimeout(open, 400);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", maybeShow);
  else maybeShow();
  window.addEventListener("hashchange", function () { if (window.location.hash === "#access") open(); });
})();
