/* DD Access Entry — NO card, NO strip, no UI of ours (owner's final
   ruling, Jan 1 2027, supersedes the big card and the little strip):
   "Make sure all the permissions are [asked] as soon as they come in and
   they don't have to have a card. All the permissions are still already
   there. They shouldn't ask you for permissions that it already has
   access to."

   How it works, plainly:
   - On entry, each permission's REAL state is read (Permissions API /
     the platform's own state). GRANTED -> never asked, silently used.
     DENIED -> never asked, no nagging.
   - NOT granted yet -> the BROWSER'S OWN prompt is fired at entry, once,
     for that permission only.
   - Some platforms only honour a prompt from a user gesture (iOS motion
     always; camera/mic in some browsers). Whatever could not be asked on
     load is asked once on the visitor's first tap anywhere — still with
     no card, no strip, no element added to the page.
   - Point-of-use prompts inside features (Job Go camera, DD Chat mic…)
     remain the backstop; they only fire when access isn't already there.
   - Asks are raced against a clock so a swallowed ask can never wedge
     anything; a stream opened by an ask is stopped the instant it
     arrives — nothing is ever left recording. */
(function () {
  "use strict";
  if (window.DDENTRY) return;

  var diag = { version: "20270101-entry1", states: {}, askedOnLoad: [], askedOnTap: [] };
  window.DDENTRY = diag;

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

  /* "granted" | "denied" | "prompt" | null (this browser can't tell). */
  function permState(permName) {
    if (!permName || !navigator.permissions || !navigator.permissions.query) return Promise.resolve(null);
    return race(navigator.permissions.query({ name: permName }), 3000).then(function (r) {
      if (r.timedOut || r.error || !r.value) return null;
      return r.value.state; /* granted | denied | prompt */
    }).catch(function () { return null; });
  }

  function stopStream(s) {
    try { s.getTracks().forEach(function (tr) { try { tr.stop(); } catch (e) {} }); } catch (e) {}
  }

  /* One getUserMedia ask, raced. Late streams are stopped on arrival. */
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
        settled = true; clearTimeout(timer); resolve("granted");
      }, function (err) {
        if (settled) return;
        settled = true; clearTimeout(timer);
        if (err && err.name === "NotAllowedError") return resolve("denied");
        if (err && (err.name === "NotFoundError" || err.name === "OverconstrainedError" || err.name === "NotReadableError")) return resolve("na");
        resolve("noanswer");
      });
    });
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
          if (settled) return; settled = true; clearTimeout(timer); resolve("granted");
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
    if (Notification.permission === "granted") return Promise.resolve("granted");
    if (Notification.permission === "denied") return Promise.resolve("denied");
    var p;
    try { p = Notification.requestPermission(); } catch (e) { return Promise.resolve("noanswer"); }
    return race(p, 10000).then(function (r) {
      if (r.timedOut) return "noanswer";
      var v = (r && r.value) || Notification.permission;
      return v === "granted" ? "granted" : (v === "denied" ? "denied" : "noanswer");
    });
  }

  function motionNeedsAsk() {
    try { if (typeof DeviceMotionEvent !== "undefined" && typeof DeviceMotionEvent.requestPermission === "function") return true; } catch (e) {}
    try { if (typeof DeviceOrientationEvent !== "undefined" && typeof DeviceOrientationEvent.requestPermission === "function") return true; } catch (e) {}
    return false;
  }
  /* MUST be called synchronously inside a gesture handler (iOS rule). */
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
      return vals.indexOf("denied") >= 0 ? "denied" : "granted";
    });
  }

  /* asked[key]: "" not asked, "load"/"tap" asked there, result kept in
     diag.states. A "noanswer" on load stays eligible for the one tap ask;
     after the tap ask the key is closed for this page view either way. */
  var asked = { camera: "", mic: "", location: "", notifications: "", motion: "" };
  var tapArmed = false, tapDone = false;

  function needsAsk(state) { return state !== "granted" && state !== "denied"; }

  function runAsks(fromTap) {
    /* Motion first, synchronously, while the gesture is still live. */
    var motionP = null;
    if (fromTap && !asked.motion && motionNeedsAsk()) {
      asked.motion = "tap"; diag.askedOnTap.push("motion");
      motionP = askMotion();
    }
    return (async function () {
      try {
        /* Camera + mic — one combined browser ask when both are missing. */
        var cam = await permState("camera");
        var mic = await permState("microphone");
        diag.states.camera = cam; diag.states.mic = mic;
        var camOpen = needsAsk(cam) && !asked.camera;
        var micOpen = needsAsk(mic) && !asked.mic;
        if (camOpen || micOpen) {
          var where = fromTap ? "tap" : "load";
          if (camOpen) { asked.camera = where; diag[fromTap ? "askedOnTap" : "askedOnLoad"].push("camera"); }
          if (micOpen) { asked.mic = where; diag[fromTap ? "askedOnTap" : "askedOnLoad"].push("mic"); }
          var both = await gum({ video: camOpen, audio: micOpen }, 12000);
          if (both === "granted") {
            if (camOpen) diag.states.camera = "granted";
            if (micOpen) diag.states.mic = "granted";
          } else if (both === "denied") {
            if (camOpen) diag.states.camera = "denied";
            if (micOpen) diag.states.mic = "denied";
          } else if (both === "noanswer" && camOpen && micOpen) {
            /* Combined ask swallowed — try each on its own, once. */
            diag.states.camera = await gum({ video: true }, 10000);
            diag.states.mic = await gum({ audio: true }, 10000);
          }
          /* Firmer truth wins: re-read the platform's own states. */
          var cam2 = await permState("camera");
          var mic2 = await permState("microphone");
          if (cam2) diag.states.camera = cam2;
          if (mic2) diag.states.mic = mic2;
          /* A load-time no-answer may retry once on the first tap. */
          if (!fromTap) {
            if (diag.states.camera !== "granted" && diag.states.camera !== "denied") asked.camera = "";
            if (diag.states.mic !== "granted" && diag.states.mic !== "denied") asked.mic = "";
          }
        }
        /* Location. */
        var geo = await permState("geolocation");
        diag.states.location = geo;
        if (needsAsk(geo) && !asked.location) {
          asked.location = fromTap ? "tap" : "load";
          diag[fromTap ? "askedOnTap" : "askedOnLoad"].push("location");
          diag.states.location = await askGeo();
          var geo2 = await permState("geolocation");
          if (geo2) diag.states.location = geo2;
          if (!fromTap && diag.states.location !== "granted" && diag.states.location !== "denied") asked.location = "";
        }
        /* Notifications. */
        var notif = ("Notification" in window) ? Notification.permission : "na";
        diag.states.notifications = notif === "default" ? "prompt" : notif;
        if (notif === "default" && !asked.notifications) {
          asked.notifications = fromTap ? "tap" : "load";
          diag[fromTap ? "askedOnTap" : "askedOnLoad"].push("notifications");
          diag.states.notifications = await askNotif();
          if (!fromTap && diag.states.notifications !== "granted" && diag.states.notifications !== "denied") asked.notifications = "";
        }
        /* Motion result, if the tap ask fired. */
        if (motionP) diag.states.motion = await motionP;
        else if (!motionNeedsAsk()) diag.states.motion = "ready";
        else if (!diag.states.motion) diag.states.motion = "prompt";
      } catch (e) {
        /* Whatever the platform truly answered stands; nothing is faked. */
      }
      armTapIfNeeded();
    })();
  }

  function anythingLeftForTap() {
    if (motionNeedsAsk() && !asked.motion) return true;
    if (!asked.camera && diag.states.camera !== "granted" && diag.states.camera !== "denied") return true;
    if (!asked.mic && diag.states.mic !== "granted" && diag.states.mic !== "denied") return true;
    if (!asked.location && diag.states.location !== "granted" && diag.states.location !== "denied") return true;
    if (!asked.notifications && diag.states.notifications !== "granted" && diag.states.notifications !== "denied") return true;
    return false;
  }

  function armTapIfNeeded() {
    if (tapArmed || tapDone) return;
    if (!anythingLeftForTap()) return;
    tapArmed = true;
    window.addEventListener("pointerdown", function onFirstTap() {
      window.removeEventListener("pointerdown", onFirstTap);
      tapArmed = false; tapDone = true;
      runAsks(true);
    }, true);
  }

  function boot() {
    setTimeout(function () { runAsks(false); }, 600);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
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
