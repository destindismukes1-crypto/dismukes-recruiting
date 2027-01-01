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
   the site. When they first get on there." */
(function () {
  var DONE_KEY = "dd-access-card-done";
  var STATE_KEY = "dd-access-card-states";
  var cardEl = null, rowEls = {}, walking = false;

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
    return "Not asked yet";
  }

  function queryPerm(name) {
    return new Promise(function (resolve) {
      if (!navigator.permissions || !navigator.permissions.query) { resolve(null); return; }
      navigator.permissions.query({ name: name }).then(function (st) { resolve(st.state); }, function () { resolve(null); });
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
      if (item.id === "camera" && !(navigator.mediaDevices && navigator.mediaDevices.getUserMedia)) { setRow(item.id, "na"); return null; }
      if (item.id === "microphone" && !(navigator.mediaDevices && navigator.mediaDevices.getUserMedia)) { setRow(item.id, "na"); return null; }
      return queryPerm(item.perm).then(function (state) {
        if (state) setRow(item.id, state);
        else if (saved[item.id]) setRow(item.id, saved[item.id]);
        else setRow(item.id, "prompt");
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
    if (state === "denied") {
      var item = null;
      for (var i = 0; i < ITEMS.length; i++) if (ITEMS[i].id === id) item = ITEMS[i];
      row.fixEl.hidden = false;
      row.fixEl.textContent = "Your browser has this turned off for this site, and a website can't ask again on its own. To turn it on: tap the address bar up top → Site settings → " + (item ? item.fix : "Permissions") + " → Allow. Then come back here.";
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

  /* The walk. Order matters:
     1. Motion FIRST — iOS only grants it when requestPermission is
        called synchronously inside the tap, before any await.
     2. Camera + microphone in ONE getUserMedia ask; tracks stopped
        the second it answers. Nothing is recorded.
     3. Location.  4. Notifications. */
  function walk() {
    if (walking) return;
    walking = true;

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
      var any = false, granted = false;
      return Promise.all([
        Promise.resolve(motionPromise).then(function (r) { if (r) { any = true; if (r === "granted") granted = true; } }, function () {}),
        Promise.resolve(orientPromise).then(function (r) { if (r) { any = true; if (r === "granted") granted = true; } }, function () {})
      ]).then(function () {
        if (!any) {
          if (window.DeviceOrientationEvent || window.DeviceMotionEvent) setRow("motion", "ready");
          else setRow("motion", "na");
        } else setRow("motion", granted ? "granted" : "denied");
      });
    }

    /* --- 2. Camera + mic, one ask --- */
    function askCamMic() {
      if (!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia)) {
        setRow("camera", "na"); setRow("microphone", "na");
        return Promise.resolve();
      }
      return Promise.all([queryPerm("camera"), queryPerm("microphone")]).then(function (states) {
        if (states[0] === "denied" && states[1] === "denied") {
          setRow("camera", "denied"); setRow("microphone", "denied");
          return null;
        }
        return navigator.mediaDevices.getUserMedia({ video: true, audio: true }).then(function (stream) {
          stream.getTracks().forEach(function (t) { try { t.stop(); } catch (e) {} });
          setRow("camera", "granted"); setRow("microphone", "granted");
        }, function (err) {
          /* The combined ask failed — read each one's true state. */
          return Promise.all([queryPerm("camera"), queryPerm("microphone")]).then(function (after) {
            var denied = err && err.name === "NotAllowedError";
            setRow("camera", after[0] || (denied ? "denied" : "prompt"));
            setRow("microphone", after[1] || (denied ? "denied" : "prompt"));
          });
        });
      });
    }

    /* --- 3. Location --- */
    function askLocation() {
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
              function (err) { fin(function () { setRow("location", err && err.code === 1 ? "denied" : "prompt"); }); },
              { timeout: 8000, maximumAge: 600000 }
            );
          } catch (e) { fin(function () { setRow("location", "prompt"); }); }
          setTimeout(function () { fin(function () {}); }, 9000);
        });
      });
    }

    /* --- 4. Notifications --- */
    function askNotifications() {
      if (!("Notification" in window)) { setRow("notifications", "na"); return Promise.resolve(); }
      if (Notification.permission === "granted") { setRow("notifications", "granted"); return Promise.resolve(); }
      if (Notification.permission === "denied") { setRow("notifications", "denied"); return Promise.resolve(); }
      try {
        return Promise.resolve(Notification.requestPermission()).then(function (r) {
          setRow("notifications", r === "granted" ? "granted" : (r === "denied" ? "denied" : "prompt"));
        }, function () { setRow("notifications", "prompt"); });
      } catch (e) {
        try { Notification.requestPermission(function (r) { setRow("notifications", r === "granted" ? "granted" : (r === "denied" ? "denied" : "prompt")); }); } catch (e2) {}
        return Promise.resolve();
      }
    }

    settleMotion()
      .then(askCamMic)
      .then(askLocation)
      .then(askNotifications)
      .then(function () { refreshStates(); markDone(); walking = false; },
            function () { markDone(); walking = false; });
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
