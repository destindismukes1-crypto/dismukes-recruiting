/* DD Access Ask — little entry strip (owner's order, Jan 1 2027):
   "Ask for as soon as you come in but it's not a big ass card — little one."
   One slim strip on entry, one shared file for all entry pages.
   - Shows once per visitor until answered (set up OR dismissed), then stays gone.
   - Never a modal, never a backdrop, never blocks the page: it is only as big as itself.
   - "Set it up" runs the REAL browser permission asks, every one raced against a
     clock so a swallowed ask can never wedge the button (the old big card's bug).
   - States shown are the true states: read from the Permissions API where it
     exists, otherwise from what the asks themselves answered. A hard browser
     denial is named as blocked, with the plain fix steps. Nothing is ever
     claimed granted that was not. */
(function () {
  "use strict";
  if (window.DDASK) return;

  var DONE_KEY = "dd-access-ask-done";
  var STATE_KEY = "dd-access-ask-states";

  var ITEMS = [
    { key: "camera", icon: "📷", name: "Camera", forWhat: "DD Job Go", perm: "camera" },
    { key: "location", icon: "📍", name: "Location", forWhat: "DD Earth, GPS + DD Job Go", perm: "geolocation" },
    { key: "mic", icon: "🎤", name: "Microphone", forWhat: "DD Chat talk + the senses", perm: "microphone" },
    { key: "motion", icon: "🧭", name: "Motion / facing", forWhat: "the compass + senses", perm: null },
    { key: "notifications", icon: "🔔", name: "Notifications", forWhat: "site alerts", perm: "notifications" }
  ];

  function lsGet(k) { try { return window.localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { window.localStorage.setItem(k, v); } catch (e) {} }
  function isDone() { return lsGet(DONE_KEY) === "1"; }
  function setDone() { lsSet(DONE_KEY, "1"); }
  function loadStates() { try { return JSON.parse(lsGet(STATE_KEY) || "{}"); } catch (e) { return {}; } }
  function saveStates(s) { try { lsSet(STATE_KEY, JSON.stringify(s)); } catch (e) {} }

  /* Race a promise against a clock; resolves {value} / {error} / {timedOut:true}. */
  function race(p, ms) {
    return new Promise(function (resolve) {
      var settled = false;
      var t = setTimeout(function () {
        if (settled) return; settled = true; resolve({ timedOut: true });
      }, ms);
      Promise.resolve(p).then(function (v) {
        if (settled) return; settled = true; clearTimeout(t); resolve({ value: v });
      }, function (e) {
        if (settled) return; settled = true; clearTimeout(t); resolve({ error: e });
      });
    });
  }

  /* Permissions API state for one item: "on" | "denied" | "prompt" | null (can't tell). */
  function permState(permName) {
    if (!permName || !navigator.permissions || !navigator.permissions.query) return Promise.resolve(null);
    return race(navigator.permissions.query({ name: permName }), 3000).then(function (r) {
      if (r.timedOut || r.error || !r.value) return null;
      if (r.value.state === "granted") return "on";
      if (r.value.state === "denied") return "denied";
      return "prompt";
    }).catch(function () { return null; });
  }

  function stopStream(s) {
    try { s.getTracks().forEach(function (tr) { try { tr.stop(); } catch (e) {} }); } catch (e) {}
  }

  /* One getUserMedia ask, raced. A stream that arrives late (after the clock)
     is stopped on arrival — nothing is ever left recording. */
  function gum(constraints, ms) {
    return new Promise(function (resolve) {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return resolve("na");
      var settled = false;
      var timer = setTimeout(function () {
        if (settled) return; settled = true; resolve("noanswer");
      }, ms);
      navigator.mediaDevices.getUserMedia(constraints).then(function (stream) {
        stopStream(stream);
        if (settled) return;
        settled = true; clearTimeout(timer); resolve("on");
      }, function (err) {
        if (settled) return;
        settled = true; clearTimeout(timer);
        if (err && err.name === "NotAllowedError") return resolve("denied");
        if (err && (err.name === "NotFoundError" || err.name === "OverconstrainedError" || err.name === "NotReadableError")) return resolve("na");
        resolve("noanswer");
      });
    });
  }

  /* Motion/orientation: MUST be called synchronously inside the tap handler
     (iOS only honours it there). Returns a promise of the state. */
  function askMotion() {
    var ps = [];
    try {
      if (typeof DeviceMotionEvent !== "undefined" && typeof DeviceMotionEvent.requestPermission === "function") ps.push(DeviceMotionEvent.requestPermission());
    } catch (e) {}
    try {
      if (typeof DeviceOrientationEvent !== "undefined" && typeof DeviceOrientationEvent.requestPermission === "function") ps.push(DeviceOrientationEvent.requestPermission());
    } catch (e) {}
    if (!ps.length) return Promise.resolve("ready");
    return race(Promise.all(ps), 5000).then(function (r) {
      if (r.timedOut) return "noanswer";
      if (r.error) return "denied";
      var vals = r.value || [];
      return vals.indexOf("denied") >= 0 ? "denied" : "on";
    });
  }
  function motionNeedsAsk() {
    try { if (typeof DeviceMotionEvent !== "undefined" && typeof DeviceMotionEvent.requestPermission === "function") return true; } catch (e) {}
    try { if (typeof DeviceOrientationEvent !== "undefined" && typeof DeviceOrientationEvent.requestPermission === "function") return true; } catch (e) {}
    return false;
  }

  function askGeo() {
    return new Promise(function (resolve) {
      if (!navigator.geolocation) return resolve("na");
      var settled = false;
      var timer = setTimeout(function () {
        if (settled) return; settled = true; resolve("noanswer");
      }, 11000);
      try {
        navigator.geolocation.getCurrentPosition(function () {
          if (settled) return; settled = true; clearTimeout(timer); resolve("on");
        }, function (err) {
          if (settled) return; settled = true; clearTimeout(timer);
          resolve(err && err.code === 1 ? "denied" : "noanswer");
        }, { timeout: 9000, maximumAge: 600000 });
      } catch (e) {
        if (settled) return; settled = true; clearTimeout(timer); resolve("noanswer");
      }
    });
  }

  function askNotif() {
    if (!("Notification" in window)) return Promise.resolve("na");
    if (Notification.permission === "granted") return Promise.resolve("on");
    if (Notification.permission === "denied") return Promise.resolve("denied");
    var p;
    try { p = Notification.requestPermission(); } catch (e) { return Promise.resolve("noanswer"); }
    return race(p, 10000).then(function (r) {
      if (r.timedOut) return "noanswer";
      var v = (r && r.value) || Notification.permission;
      return v === "granted" ? "on" : (v === "denied" ? "denied" : "noanswer");
    });
  }

  /* ---------- the strip ---------- */

  var root = null, mainRow = null, setupBtn = null, sumRow = null, detBox = null;
  var walking = false, placeTimer = null, hideTimer = null;

  var CSS = [
    "#ddAsk{position:fixed;left:10px;right:10px;z-index:9500;max-width:560px;margin:0 auto;",
    "background:rgba(13,17,20,.97);color:#fff;border:1px solid rgba(255,255,255,.22);border-radius:14px;",
    "box-shadow:0 8px 28px rgba(0,0,0,.55);padding:8px 10px;",
    "font:14px/1.35 -apple-system,system-ui,'Segoe UI',Roboto,sans-serif;}",
    "@media (min-width:640px){#ddAsk{left:50%;right:auto;width:540px;transform:translateX(-50%);}}",
    "#ddAsk .row{display:flex;align-items:center;gap:8px;}",
    "#ddAsk .txt{flex:1 1 auto;min-width:0;font-size:13.5px;}",
    "#ddAsk .txt b{font-weight:700;}",
    "#ddAsk .go{flex:0 0 auto;background:#22c55e;color:#04150a;border:0;border-radius:10px;",
    "font:700 14px/1 -apple-system,system-ui,sans-serif;padding:11px 14px;cursor:pointer;min-height:40px;}",
    "#ddAsk .go[disabled]{opacity:.55;cursor:default;}",
    "#ddAsk .x{flex:0 0 auto;background:transparent;color:#fff;border:0;font-size:17px;line-height:1;",
    "width:34px;height:40px;cursor:pointer;padding:0;}",
    "#ddAsk .sum{display:none;margin-top:6px;font-size:12.5px;color:#d7dee3;cursor:pointer;}",
    "#ddAsk .sum .chip{white-space:nowrap;margin-right:7px;}",
    "#ddAsk .det{display:none;margin-top:7px;border-top:1px solid rgba(255,255,255,.16);padding-top:7px;",
    "max-height:42vh;overflow:auto;font-size:12.5px;}",
    "#ddAsk .det .it{margin:0 0 7px;}",
    "#ddAsk .det .fix{color:#ffd479;}",
    "#ddAsk .st-on{color:#7ee2a0;}#ddAsk .st-denied{color:#ff9c9c;}#ddAsk .st-noanswer{color:#ffd479;}#ddAsk .st-na,#ddAsk .st-ready{color:#aeb9c0;}"
  ].join("");

  function stateWord(st) {
    if (st === "on") return "On";
    if (st === "denied") return "Blocked";
    if (st === "noanswer") return "No answer";
    if (st === "na") return "Not on this phone";
    if (st === "ready") return "Ready";
    return "Not asked yet";
  }
  function fixText(item, st) {
    if (st === "denied") return "The browser has this blocked. Tap the address bar → Site settings → " + item.name + " → Allow, then come back here.";
    if (st === "noanswer") return "We asked, but no answer came back — that happens inside some apps' own browsers. Open this site in Chrome or Safari and tap Set it up there.";
    if (st === "na") return "This phone or browser doesn't offer it here.";
    return "";
  }

  function build() {
    if (root) return root;
    var style = document.createElement("style");
    style.textContent = CSS;
    document.head.appendChild(style);
    root = document.createElement("div");
    root.id = "ddAsk";
    root.setAttribute("role", "region");
    root.setAttribute("aria-label", "Turn on access");
    root.innerHTML =
      '<div class="row" id="ddAskMain">' +
        '<div class="txt">📷📍🎤🧭🔔 <b>Turn on access</b> so DD Chat, DD Job Go &amp; DD Earth work the second you tap them.</div>' +
        '<button class="go" id="ddAskGo" type="button">Set it up</button>' +
        '<button class="x" id="ddAskX" type="button" aria-label="Not now">✕</button>' +
      '</div>' +
      '<div class="sum" id="ddAskSum"></div>' +
      '<div class="det" id="ddAskDet"></div>';
    document.body.appendChild(root);
    mainRow = root.querySelector("#ddAskMain");
    setupBtn = root.querySelector("#ddAskGo");
    sumRow = root.querySelector("#ddAskSum");
    detBox = root.querySelector("#ddAskDet");
    setupBtn.addEventListener("click", walk);
    root.querySelector("#ddAskX").addEventListener("click", function () { setDone(); hide(); });
    sumRow.addEventListener("click", function () {
      detBox.style.display = detBox.style.display === "block" ? "none" : "block";
    });
    place();
    return root;
  }

  /* Sit just above whatever already lives at the bottom of the page — the
     bottom bar (#ddAppTabs / #appTabs), the music mini-player (.dd-mcard),
     DD Chat's own input bar — so the strip never covers a control. A full
     scan finds the tallest bottom-anchored bar (run a few times after show,
     for bars that render late); the light re-check then just re-measures
     the known elements while the strip is up. */
  var bottomEl = null;
  function scanBottom() {
    var vh = window.innerHeight || 700, vw = window.innerWidth || 390, best = 0;
    if (!document.body) return;
    var els = document.body.querySelectorAll("*");
    for (var i = 0; i < els.length; i++) {
      var el = els[i];
      if (el === root || (root && root.contains(el))) continue;
      var cs;
      try { cs = window.getComputedStyle(el); } catch (e) { continue; }
      if (cs.position !== "fixed") continue;
      var r = el.getBoundingClientRect();
      if (r.height >= 24 && r.height <= 280 && r.width >= vw * 0.4 && r.bottom >= vh - 4 && r.top >= 0) {
        if (vh - r.top > best) { best = vh - r.top; bottomEl = el; }
      }
    }
  }
  function place() {
    if (!root) return;
    var off = 10, vh = window.innerHeight || 700;
    ["#ddAppTabs", "#appTabs", ".dd-mcard"].forEach(function (sel) {
      var el = document.querySelector(sel);
      if (!el) return;
      var r = el.getBoundingClientRect();
      if (r.height > 0 && r.bottom > vh * 0.5 && r.top < vh) off = Math.max(off, vh - r.top + 8);
    });
    if (bottomEl && document.contains(bottomEl)) {
      var br = bottomEl.getBoundingClientRect();
      if (br.height > 0 && br.bottom >= vh - 4) off = Math.max(off, vh - br.top + 8);
    }
    root.style.bottom = off + "px";
  }

  function show() {
    build();
    root.style.display = "block";
    scanBottom();
    place();
    setTimeout(function () { scanBottom(); place(); }, 1200);
    setTimeout(function () { scanBottom(); place(); }, 3500);
    if (placeTimer) clearInterval(placeTimer);
    placeTimer = setInterval(place, 800);
    var st = loadStates();
    if (st && Object.keys(st).length) renderSummary(st);
  }
  function hide() {
    if (placeTimer) { clearInterval(placeTimer); placeTimer = null; }
    if (hideTimer) { clearTimeout(hideTimer); hideTimer = null; }
    if (root) root.style.display = "none";
  }

  function renderSummary(states) {
    var html = "", det = "", allGood = true;
    ITEMS.forEach(function (item) {
      var st = states[item.key] || "prompt";
      if (st !== "on" && st !== "ready" && st !== "na") allGood = false;
      html += '<span class="chip">' + item.icon + ' <span class="st-' + st + '">' + stateWord(st) + "</span></span>";
      var fix = fixText(item, st);
      det += '<p class="it">' + item.icon + " <b>" + item.name + "</b> — for " + item.forWhat +
        ': <span class="st-' + st + '">' + stateWord(st) + "</span>" +
        (fix ? '<br><span class="fix">' + fix + "</span>" : "") + "</p>";
    });
    sumRow.innerHTML = html + '<span style="text-decoration:underline">details</span>';
    sumRow.style.display = "block";
    detBox.innerHTML = det;
    return allGood;
  }

  function setBusy(label) {
    setupBtn.disabled = true;
    setupBtn.textContent = label;
  }

  function walk() {
    if (walking) return;
    walking = true;
    detBox.style.display = "none";
    var motionP = askMotion(); /* synchronously inside the tap — iOS requires it */
    setBusy("Asking…");
    var states = {};
    (async function () {
      try {
        /* Camera + mic: if the browser already hard-blocks both, it would
           swallow the ask silently — don't fire it, say so plainly. */
        var camApi = await permState("camera");
        var micApi = await permState("microphone");
        if (camApi === "denied" && micApi === "denied") {
          states.camera = "denied"; states.mic = "denied";
        } else {
          setBusy("Camera + mic…");
          var both = await gum({ video: true, audio: true }, 12000);
          if (both === "on") {
            states.camera = "on"; states.mic = "on";
          } else {
            setBusy("Camera…");
            states.camera = await gum({ video: true }, 10000);
            setBusy("Microphone…");
            states.mic = await gum({ audio: true }, 10000);
          }
        }
        setBusy("Location…");
        states.location = await askGeo();
        setBusy("Notifications…");
        states.notifications = await askNotif();
        states.motion = await motionP;
        /* Firmer truth wins: a granted/denied from the Permissions API beats
           anything softer; an ask's own answer beats a stale "not asked". */
        var perms = { camera: "camera", mic: "microphone", location: "geolocation", notifications: "notifications" };
        for (var k in perms) {
          var api = await permState(perms[k]);
          if (api === "on" || api === "denied") states[k] = api;
        }
      } catch (e) {
        /* Whatever we truly got stands; unasked items stay "not asked yet". */
        ITEMS.forEach(function (item) { if (!states[item.key]) states[item.key] = "prompt"; });
      }
      walking = false;
      setupBtn.disabled = false;
      setupBtn.textContent = "Set it up";
      saveStates(states);
      setDone();
      var allGood = renderSummary(states);
      if (allGood) {
        sumRow.innerHTML = "✅ All set — everything's on. " + sumRow.innerHTML;
        hideTimer = setTimeout(hide, 5000);
      }
    })();
  }

  /* On entry: if everything askable is already on, never show — no nagging.
     Otherwise show the little strip once, until it is answered. */
  function entryCheck() {
    if (isDone()) return;
    var names = ["camera", "microphone", "geolocation", "notifications"];
    Promise.all(names.map(permState)).then(function (vals) {
      var anyPromptOrDenied = vals.some(function (v) { return v === "denied" || v === "prompt"; });
      var anyGranted = vals.some(function (v) { return v === "on"; });
      /* Silent-done only when the browser can actually report states, every
         reportable one is granted, and no iOS motion ask is outstanding.
         Anything else — including a browser that reports nothing — gets the
         little strip once; it is one tap to dismiss and then it is gone. */
      if (!anyPromptOrDenied && anyGranted && !motionNeedsAsk()) { setDone(); return; }
      show();
    }).catch(function () { show(); });
  }

  window.DDASK = { open: function () { show(); } };
  window.DDACCESS = window.DDASK; /* the old card's reopen name, kept working */

  function boot() {
    if (window.location.hash === "#access") { show(); return; }
    setTimeout(entryCheck, 700);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
