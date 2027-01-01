/* ================= v7.12.0 WEB DD SENSES (slot 94) =================
   The TABLES door lands on one room, DD SENSES: every sense in
   DD Chat, each reading live off what a web page can truly reach —
   sensors, mic, camera, battery, place, feeds, sky math — with
   THE TEST at the top. What a browser cannot read says CAN'T TELL
   and why, exactly like the app. Nothing is faked. Man's voice
   through the page's own speak(). */
(function(){
  "use strict";
  function $(id){ return document.getElementById(id); }
  window.__ddSensesAlive = true; /* the page's load watchdog reads this */
  /* Dec 27, 2026 dedupe: the senses live in ONE panel now — the
     SENSES door's playground. (They used to be copied into the
     TABLES room and the SURVIVAL room too — three doors, one
     room; the owner called it. TABLES and SURVIVAL now carry a
     single door tile each, pointing here.) One engine, one
     shared state S: painting is class-based (.sw-cards /
     .sw-rows / .sw-status) and the controls (.sw-run / .sw-mic /
     .sw-cam / .sw-read / .sw-video / .sw-canvas) are wired by
     class, so the one room always shows the live senses. */
  function all(sel){ return Array.prototype.slice.call(document.querySelectorAll(sel)); }
  function setAll(sel, fn){ all(sel).forEach(fn); }
  var W = 0, CT = 1; // WORKING, CAN'T TELL
  var S = {
    light: null, mag: null,
    mic: { on:false, level:null, pitch:null, band:null },
    cam: { on:false, lum:null, hex:null, colorName:null, glow:null, edges:null },
    g: null, tilt: null, steady: null, heading: null,
    steps: 0, stepTimes: [], stepArm: false, lastStep: 0,
    magLo: null, magHi: null, lightLo: null, camDark: null,
    pressure: null, pressLo: null, pressHi: null, battT: null,
    code: null, tag: null, line0: null, look: "PLAIN", pulse: null,
    batt: null, battChg: null,
    loc: null, conn: null,
    feeds: { uv:null, aqi:null, kp:null, airT:null, alerts:null, tides:null, tidesWhy:null },
    feedsStarted: false
  };
  /* Jan 1, 2027 (owner's phone report): which sense families this
     window has BLOCKED — a permission refused, a road missing, a
     motion sensor that never answered. A blocked family's tiles
     carry the OPEN IN CHROME door (see doorFor below): the one
     move that fixes it when the window itself can't ask. */
  S.blocked = {};
  var COMPASS = ["N","NNE","NE","ENE","E","ESE","SE","SSE","S","SSW","SW","WSW","W","WNW","NW","NNW"];
  function compass(deg){ return COMPASS[Math.floor((((deg % 360) + 360) % 360) / 22.5 + 0.5) % 16]; }
  function fmt(n, d){ return n == null || isNaN(n) ? "—" : Number(n).toFixed(d == null ? 1 : d); }

  /* ---------- sky math (the standard sun/moon approximations) ---------- */
  function sunAltAz(date, lat, lon){
    var rad = Math.PI / 180;
    var start = Date.UTC(date.getUTCFullYear(), 0, 0);
    var doy = Math.floor((date.getTime() - start) / 86400000);
    var hrs = date.getUTCHours() + date.getUTCMinutes() / 60;
    var lngHour = lon / 15;
    function riseSet(isRise){
      var t = doy + ((isRise ? 6 : 18) - lngHour) / 24;
      var M = (0.9856 * t) - 3.289;
      var L = (M + 1.916 * Math.sin(M * rad) + 0.020 * Math.sin(2 * M * rad) + 282.634) % 360;
      var RA = Math.atan(0.91764 * Math.tan(L * rad)) / rad;
      RA = (RA + (Math.floor(L / 90) * 90 - Math.floor(RA / 90) * 90)) / 15;
      var sinDec = 0.39782 * Math.sin(L * rad), cosDec = Math.cos(Math.asin(sinDec));
      var cosH = (Math.cos(90.833 * rad) - sinDec * Math.sin(lat * rad)) / (cosDec * Math.cos(lat * rad));
      if (cosH > 1 || cosH < -1) return null;
      var H = isRise ? 360 - Math.acos(cosH) / rad : Math.acos(cosH) / rad;
      var T = H / 15 + RA - 0.06571 * t - 6.622;
      return ((T - lngHour) % 24 + 24) % 24;
    }
    // altitude/azimuth via hour angle at the current UTC hour
    var t = doy + (hrs - lngHour) / 24;
    var M = (0.9856 * t) - 3.289;
    var L = (M + 1.916 * Math.sin(M * rad) + 0.020 * Math.sin(2 * M * rad) + 282.634) % 360;
    var RA = Math.atan(0.91764 * Math.tan(L * rad)) / rad;
    RA = (RA + (Math.floor(L / 90) * 90 - Math.floor(RA / 90) * 90)) / 15;
    var sinDec = 0.39782 * Math.sin(L * rad), cosDec = Math.cos(Math.asin(sinDec));
    /* Dec 27, 2026 (sv-tools round): the hour angle used to be
       (hrs + lngHour - RA) * 15, which sat ~6.3 hours off — it put
       the sun 30° UP at local midnight and -77° at solar noon,
       while this same function's rise/set hours were right. An
       arc drawn off it was fake data. The hour angle now anchors
       on the day's own solar noon — the midpoint of the rise/set
       hours computed above — so altitude, azimuth and the
       rise/set hours agree with each other by construction. */
    var rsH = riseSet(true), ssH = riseSet(false);
    var noonUTC = (rsH != null && ssH != null) ? (rsH + ssH) / 2 : 12 - lngHour;
    var H = ((hrs - noonUTC) * 15) % 360;
    if (H > 180) H -= 360; if (H < -180) H += 360;
    var sinAlt = sinDec * Math.sin(lat * rad) + cosDec * Math.cos(lat * rad) * Math.cos(H * rad);
    var alt = Math.asin(sinAlt) / rad;
    var cosAz = (sinDec - sinAlt * Math.sin(lat * rad)) / (Math.cos(alt * rad) * Math.cos(lat * rad));
    cosAz = Math.max(-1, Math.min(1, cosAz));
    var az = Math.acos(cosAz) / rad;
    if (H > 0) az = 360 - az; // afternoon: the sun has crossed south
    return { alt: alt, az: az, sunrise: rsH, sunset: ssH };
  }
  function moonAge(date){
    var synodic = 29.530588853;
    var known = Date.UTC(2000, 0, 6, 18, 14) / 86400000;
    var days = date.getTime() / 86400000 - known;
    return ((days % synodic) + synodic) % synodic;
  }
  function moonIllum(date){ var a = moonAge(date); return (1 - Math.cos(2 * Math.PI * a / 29.530588853)) / 2; }
  function utcToLocalClock(utcH){
    if (utcH == null) return "—";
    var d = new Date(); d.setUTCHours(Math.floor(utcH), Math.round((utcH % 1) * 60), 0, 0);
    var h = d.getHours(), m = d.getMinutes();
    return ((h + 11) % 12 + 1) + ":" + (m < 10 ? "0" : "") + m + (h < 12 ? " AM" : " PM");
  }
  function colorName(r, g, b){
    var mx = Math.max(r, g, b), mn = Math.min(r, g, b), v = mx / 255, s = mx ? (mx - mn) / mx : 0;
    if (v < 0.08) return "BLACK";
    if (s < 0.12) return v > 0.85 ? "WHITE" : "GRAY";
    var h;
    if (mx === r) h = ((g - b) / (mx - mn)) % 6; else if (mx === g) h = (b - r) / (mx - mn) + 2; else h = (r - g) / (mx - mn) + 4;
    h *= 60; if (h < 0) h += 360;
    if (h < 15 || h >= 345) return v < 0.5 && s > 0.5 ? "BROWN-RED" : "RED";
    if (h < 45) return "ORANGE"; if (h < 70) return "YELLOW"; if (h < 160) return "GREEN";
    if (h < 200) return "CYAN"; if (h < 255) return "BLUE"; if (h < 290) return "PURPLE";
    return "PINK";
  }

  /* ---------- live sources ---------- */
  try {
    if ("AmbientLightSensor" in window) {
      var als = new AmbientLightSensor();
      als.addEventListener("reading", function(){ S.light = als.illuminance; if (S.lightLo == null || als.illuminance < S.lightLo) S.lightLo = als.illuminance; });
      als.addEventListener("error", function(){ S.light = null; });
      als.start();
    }
  } catch (e) { /* no light sensor road on this browser */ }
  try {
    if ("Magnetometer" in window) {
      var mg = new Magnetometer({ frequency: 5 });
      mg.addEventListener("reading", function(){ S.mag = Math.sqrt(mg.x * mg.x + mg.y * mg.y + mg.z * mg.z); S.blocked.mag = false; if (S.magLo == null || S.mag < S.magLo) S.magLo = S.mag; if (S.magHi == null || S.mag > S.magHi) S.magHi = S.mag; });
      mg.addEventListener("error", function(){ S.mag = null; S.blocked.mag = true; });
      mg.start();
      /* Jan 1, 2027 — the owner's magnetic ruling: the magnetic
         field is a first-class sense, never a dead tile. A window
         can carry the Magnetometer name and still never hand
         over one reading (the app window is exactly that). If no
         reading has landed a few seconds after boot, the family
         is blocked HERE and its tiles say so, with the door. */
      setTimeout(function(){ if (S.mag == null && !S.blocked.mag) { S.blocked.mag = true; try { paintCards(); if (tested) paintTest(); } catch (e) {} } }, 4500);
    } else { S.blocked.mag = true; }
  } catch (e) { S.blocked.mag = true; }
  try {
    /* Dec 29, 2026: try every pressure road the browser offers —
       the generic-sensor Barometer where it exists, and
       PressureSensor — but only a reading that carries a real
       numeric pressure counts (Chrome's PressureSensor is the
       computer's pressure and carries none, so its readings are
       ignored and the sense stays honestly CAN'T TELL). */
    var PSC = ("Barometer" in window) ? window.Barometer : (("PressureSensor" in window) ? window.PressureSensor : null);
    if (PSC) {
      var br = new PSC({ frequency: 1 });
      br.addEventListener("reading", function(){ if (typeof br.pressure !== "number" || isNaN(br.pressure)) return; S.pressure = br.pressure; if (S.pressLo == null || br.pressure < S.pressLo) S.pressLo = br.pressure; if (S.pressHi == null || br.pressure > S.pressHi) S.pressHi = br.pressure; });
      br.addEventListener("error", function(){ S.pressure = null; });
      br.start();
    }
  } catch (e) { /* no pressure road on this browser */ }

  var gWin = [];
  window.addEventListener("devicemotion", function(ev){
    var a = ev.accelerationIncludingGravity;
    if (!a || a.x == null) return;
    var m = Math.sqrt(a.x * a.x + a.y * a.y + a.z * a.z);
    S.g = m;
    gWin.push(m); if (gWin.length > 40) gWin.shift();
    if (gWin.length >= 8) {
      var mn = Math.min.apply(null, gWin), mx = Math.max.apply(null, gWin);
      S.steady = (mx - mn) < 0.35;
    }
    /* Dec 29, 2026 (senses restore): a step is a real peak in
       the pull — rises past the line, falls back under it, not
       twice in the same third of a second. Counted only while
       this page is open, and the face says exactly that. */
    if (m > 12.6 && !S.stepArm && Date.now() - S.lastStep > 300) S.stepArm = true;
    else if (m < 10.6 && S.stepArm) {
      S.stepArm = false; S.steps++; S.lastStep = Date.now();
      S.stepTimes.push(S.lastStep); if (S.stepTimes.length > 240) S.stepTimes.shift();
    }
    if (ev.rotationRate) { /* present on some browsers; tilt comes from orientation */ }
  });
  function onOrient(ev){
    var h = null;
    if (typeof ev.webkitCompassHeading === "number") h = ev.webkitCompassHeading;
    else if (ev.absolute && ev.alpha != null) h = (360 - ev.alpha) % 360;
    else if (ev.alpha != null) h = (360 - ev.alpha) % 360;
    if (h != null) S.heading = h;
    if (ev.beta != null && ev.gamma != null) {
      S.tilt = Math.sqrt(ev.beta * ev.beta + ev.gamma * ev.gamma);
      S.beta = ev.beta; S.gamma = ev.gamma; /* the stage's bubble rides the raw lean */
    }
  }
  window.addEventListener("deviceorientationabsolute", onOrient, true);
  window.addEventListener("deviceorientation", onOrient, true);

  if (navigator.getBattery) navigator.getBattery().then(function(b){
    function up(){ S.batt = Math.round(b.level * 100); S.battChg = b.charging; S.battT = b.charging ? b.chargingTime : b.dischargingTime; }
    up(); b.addEventListener("levelchange", up); b.addEventListener("chargingchange", up);
  }).catch(function(){});
  if (navigator.connection) {
    var cn = navigator.connection;
    S.conn = cn.effectiveType || null;
  }
  if (navigator.geolocation) {
    navigator.geolocation.watchPosition(function(p){
      S.loc = { lat: p.coords.latitude, lon: p.coords.longitude, acc: p.coords.accuracy,
                speed: p.coords.speed, alt: p.coords.altitude };
      S.locWhy = null;
      /* Jan 1, 2027: the FIRST place fix starts the feeds by
         itself. Before this, the feeds only started from a test
         run that happened to land after the fix — on a first
         open the place and feed senses sat on "not answered
         yet" until the room was reopened or the test re-run,
         and the room felt dead. The flag was always here for
         exactly this; now it is wired. */
      if (!S.feedsStarted) { S.feedsStarted = true; fetchFeeds(); }
    }, function(err){
      /* Dec 29, 2026: a refusal is a fact the room can say —
         the place senses read this instead of a bare CAN'T TELL. */
      if (err && err.code === 1) S.blocked.loc = true;
      S.locWhy = err && err.code === 1
        ? "location is off for this page — allow it (lock by the address bar → Site settings → Location → Allow), then run the test again"
        : "the phone hasn't placed you yet";
    }, { enableHighAccuracy: false, maximumAge: 60000 });
  }

  /* Dec 29, 2026 (Destin): a refused permission must not
     dead-end on the browser's raw "not allowed." One plain,
     picture-led instruction for allowing it, in the room where
     the person is standing, and the same START button is the
     tap to try again. (Before this, mic and camera refusals
     fired a bare alert() and the sense just stayed dead.) */
  /* Jan 1, 2027 (owner's phone report — "all my senses ain't
     working… why does it keep saying CAN'T TELL"): the room's
     only fix used to be "tap the lock by the address bar" —
     but inside the app there IS no address bar, and an app
     window that never answers permission asks leaves every
     camera/mic/location sense on CAN'T TELL with instructions
     for a window he isn't in. The door out is the game's
     proven one: open this same page in Chrome, where the asks
     can be answered. Blocked tiles carry the door ON the tile;
     the permission card carries it too. */
  function inAppWindow(){
    try { if (typeof IN_APP !== "undefined" && IN_APP) return true; } catch (e) {}
    var ua = navigator.userAgent || "";
    return /; wv\)/.test(ua) || /DDChat/i.test(ua);
  }
  var CHROME_URL = "intent://dismukesrecruiting.com/ddchat/#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url=https%3A%2F%2Fdismukesrecruiting.com%2Fddchat%2F;end";
  function openInChrome(){ window.location.href = CHROME_URL; }
  function doorBtn(){
    return '<button class="sw-startbtn sw-doorbtn" type="button" data-chrome-door="1">📷 OPEN IN CHROME — IT CAN ASK THERE</button>';
  }
  var MIC_SENSES = { "SOUND LEVEL":1, "SOUND SIGHT":1, "SOUND MAP":1, "VOICE WEATHER":1, "SOUND INTO LIGHT":1, "PUMP'S ECHO":1, "BODY PANEL":1, "LOUDEST PITCH":1 };
  var CAM_SENSES = { "LIGHT":1, "SIGHT":1, "COLOR OF THE DAY":1, "GLOW READER":1, "BUILDER'S EYE":1, "CAMERA LOOKS":1, "IR LOOK":1, "FINGERTIP PULSE":1, "DARK HUNT":1, "NIGHT WATCH":1, "PROXIMITY":1, "CODE SIGHT":1, "SIGN READER":1 };
  var LOC_SENSES = { "WHERE I STAND":1, "SPEED":1, "SUN MAP":1, "MOONLIGHT":1, "THE FOUR CLOCKS":1, "SOLUNAR":1, "TIDES (ESTIMATE)":1, "TRUE TIDES":1, "UV + AIR":1, "TEMPERATURE":1, "STORM DOOR":1, "NORTHERN LIGHTS × MAGNETS":1, "CLIMB":1, "POLARIS FINDER":1, "OVERHEAD NOW":1, "HOME ARROW":1, "THE SUN":1, "THE MOON":1 };
  var MOTION_SENSES = { "GRAVITY":1, "QUAKE SENSE":1, "PLUMB TRUE":1, "HEADING":1, "THE HORIZON":1, "STILLNESS":1, "STEADY HAND":1, "STEPS & PACE":1, "PACE DRUM":1, "LIGHT COMPASS":1, "WALK-THE-LINE":1, "STEPS":1 };
  var MAG_SENSES = { "EARTH'S FIELD":1, "METAL SENSE":1, "FIELD TRAIL":1, "FIELD TONE":1, "TOUCH FIELD":1 };
  function doorFor(nm){
    if (MIC_SENSES[nm] && S.blocked.mic && !S.mic.on) return doorBtn();
    if (CAM_SENSES[nm] && S.blocked.cam && !S.cam.on) return doorBtn();
    if (LOC_SENSES[nm] && S.blocked.loc && !S.loc) return doorBtn();
    if (MOTION_SENSES[nm] && S.blocked.motion && S.g == null && S.heading == null) return doorBtn();
    if (MAG_SENSES[nm] && S.blocked.mag && S.mag == null) return doorBtn();
    return "";
  }
  document.addEventListener("click", function(ev){
    var d = ev.target && ev.target.closest ? ev.target.closest("[data-chrome-door]") : null;
    if (!d) return;
    ev.preventDefault(); ev.stopPropagation();
    if (typeof buzz === "function") buzz();
    openInChrome();
  }, true);

  function permHelp(panel, kind){
    var host = document.querySelector("#scr-senses .swpanel") || document.body;
    var box = host.querySelector(".sw-permhelp");
    if (!box) {
      box = document.createElement("div");
      box.className = "sw-permhelp card";
      box.style.cssText = "text-align:left;border:3px solid var(--amber,#E8A33D);font-size:18px";
      host.insertBefore(box, host.children[2] || null);
    }
    var isCam = kind === "camera";
    var steps = "<p style=\"margin:8px 0\">In a browser window, turn it on:</p>" +
      "<p style=\"margin:4px 0\">1️⃣ Tap the 🔒 lock by the address bar up top</p>" +
      "<p style=\"margin:4px 0\">2️⃣ Site settings → " + (isCam ? "Camera" : "Microphone") + " → Allow</p>" +
      "<p style=\"margin:8px 0\">3️⃣ Come back and tap " + (isCam ? "👁 START THE EYE" : "🎙 START LISTENING") + " again</p>";
    box.innerHTML = "<div style=\"font-weight:900;font-size:20px\">" + (isCam ? "👁 THE CAMERA IS OFF FOR THIS PAGE" : "🎙 THE MIC IS OFF FOR THIS PAGE") + "</div>" +
      (inAppWindow()
        ? "<p style=\"margin:8px 0\">You're reading this <b>inside the app</b> — and this window can't ask the phone for the " + (isCam ? "camera" : "mic") + ". The ask never reaches you, so the senses sit on CAN'T TELL. Open this same page in Chrome and the ask works there:</p>" +
          doorBtn() + steps
        : steps +
          "<p style=\"margin:8px 0\">Or open this page in Chrome — the ask works there too:</p>" +
          doorBtn());
    box.scrollIntoView({ block: "center" });
  }
  function permGone(){
    var host = document.querySelector("#scr-senses .swpanel") || document.body;
    var box = host.querySelector(".sw-permhelp");
    if (box) box.remove();
  }
  function swStatus(msg){
    setAll(".sw-status", function(el){ el.textContent = msg; });
  }

  /* mic — tap to start, like the app */
  var micCtx = null, micAn = null, micTimer = null;
  function micStart(){
    if (S.mic.on) return;
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { S.blocked.mic = "noroad"; swStatus("CAN'T TELL — this browser gives the page no microphone road at all."); permHelp(null, "mic"); if (tested) { paintTest(); paintCards(); } return; }
    navigator.mediaDevices.getUserMedia({ audio: true }).then(function(stream){
      S.blocked.mic = null;
      permGone();
      micCtx = new (window.AudioContext || window.webkitAudioContext)();
      var src = micCtx.createMediaStreamSource(stream);
      micAn = micCtx.createAnalyser(); micAn.fftSize = 2048;
      src.connect(micAn);
      S.mic.on = true; setAll(".sw-mic", function(b){ b.textContent = "🎙 LISTENING — LIVE"; });
      var buf = new Float32Array(micAn.fftSize), fbuf = new Uint8Array(micAn.frequencyBinCount);
      micTimer = setInterval(function(){
        micAn.getFloatTimeDomainData(buf);
        var sum = 0, i; for (i = 0; i < buf.length; i++) sum += buf[i] * buf[i];
        var rms = Math.sqrt(sum / buf.length);
        S.mic.level = rms > 0 ? 20 * Math.log10(rms) : -90;
        micAn.getByteFrequencyData(fbuf);
        var sr = micCtx.sampleRate, best = -1, bestV = 0;
        var shares = [0, 0, 0, 0], tot = 0;
        for (i = 1; i < fbuf.length; i++) {
          var f = i * sr / micAn.fftSize, v = fbuf[i];
          if (f >= 50 && f <= 4000 && v > bestV) { bestV = v; best = f; }
          var band = f < 200 ? 0 : f < 1600 ? 1 : f < 6400 ? 2 : 3;
          shares[band] += v; tot += v;
        }
        S.mic.pitch = bestV > 40 ? best : null;
        if (tot > 0) {
          var bi = 0; for (i = 1; i < 4; i++) if (shares[i] > shares[bi]) bi = i;
          S.mic.band = ["BASS", "VOICE", "TOP", "AIR"][bi];
        }
      }, 250);
    }).catch(function(err){
      S.blocked.mic = (err && err.name) || "denied";
      if (err && err.name === "NotAllowedError") permHelp(null, "mic");
      else swStatus("The mic didn't start (" + ((err && err.name) || "no answer") + ") — tap 🎙 START LISTENING to try again.");
      if (tested) { paintTest(); paintCards(); }
    });
  }

  /* camera — tap to start, like the app. The preview opens
     in the panel the tap came from (slot 96 multi-panel). */
  var camTimer = null;
  function camStart(panel){
    if (S.cam.on) return;
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { S.blocked.cam = "noroad"; swStatus("CAN'T TELL — this browser gives the page no camera road at all."); permHelp(null, "camera"); if (tested) { paintTest(); paintCards(); } return; }
    navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" }, audio: false }).then(function(stream){
      S.blocked.cam = null;
      permGone();
      var v = (panel && panel.querySelector(".sw-video")) || document.querySelector(".sw-video");
      v.srcObject = stream; v.style.display = "block"; v.play();
      S.cam.on = true; setAll(".sw-cam", function(b){ b.textContent = "👁 THE EYE IS OPEN — LIVE"; });
      var cv = (panel && panel.querySelector(".sw-canvas")) || document.querySelector(".sw-canvas"), cx = cv.getContext("2d", { willReadFrequently: true });
      camTimer = setInterval(function(){
        if (v.readyState < 2) return;
        cx.drawImage(v, 0, 0, 96, 72);
        var d = cx.getImageData(0, 0, 96, 72).data;
        var n = 96 * 72, sr = 0, sg = 0, sb = 0, sl = 0, bright = 0, i;
        var lum = new Float32Array(n);
        for (i = 0; i < n; i++) {
          var r = d[i * 4], g = d[i * 4 + 1], b = d[i * 4 + 2];
          sr += r; sg += g; sb += b;
          var L = 0.299 * r + 0.587 * g + 0.114 * b; lum[i] = L; sl += L;
          if (L > 235) bright++;
        }
        var edges = 0;
        for (var y = 0; y < 72; y++) for (var x = 1; x < 96; x++) {
          if (Math.abs(lum[y * 96 + x] - lum[y * 96 + x - 1]) > 42) edges++;
        }
        var ar = Math.round(sr / n), ag = Math.round(sg / n), ab = Math.round(sb / n);
        S.cam.lum = sl / n / 2.55;
        S.cam.red = ar;
        if (S.camDark == null || S.cam.lum < S.camDark) S.camDark = S.cam.lum;
        S.redHist = S.redHist || [];
        S.redHist.push([Date.now(), ar]);
        while (S.redHist.length && Date.now() - S.redHist[0][0] > 16000) S.redHist.shift();
        if (S.redHist.length > 24) {
          var vs = S.redHist.map(function(p){ return p[1]; });
          var mean = vs.reduce(function(a, b){ return a + b; }, 0) / vs.length;
          var peaks = [];
          for (var pi = 1; pi < vs.length - 1; pi++) {
            if (vs[pi] > mean + 1.2 && vs[pi] >= vs[pi - 1] && vs[pi] > vs[pi + 1]) peaks.push(S.redHist[pi][0]);
          }
          var ivs = [];
          for (var pj = 1; pj < peaks.length; pj++) { var iv = peaks[pj] - peaks[pj - 1]; if (iv > 330 && iv < 1500) ivs.push(iv); }
          if (ivs.length >= 4) {
            ivs.sort(function(a, b){ return a - b; });
            S.pulse = Math.round(60000 / ivs[Math.floor(ivs.length / 2)]);
            if (S.pulse < 40 || S.pulse > 180) S.pulse = null;
          }
        }
        if (window.BarcodeDetector && !S.codeBusy) {
          S.codeBusy = true;
          try {
            var bd = new BarcodeDetector();
            bd.detect(v).then(function(cs){
              if (cs && cs.length && cs[0].rawValue) S.code = String(cs[0].rawValue).slice(0, 60);
              S.codeBusy = false;
            }).catch(function(){ S.codeBusy = false; });
          } catch (e) { S.codeBusy = false; }
        }
        S.cam.hex = "#" + [ar, ag, ab].map(function(x){ return ("0" + x.toString(16)).slice(-2); }).join("");
        S.cam.colorName = colorName(ar, ag, ab);
        S.cam.glow = bright / n * 100;
        S.cam.edges = edges / n * 100;
      }, 500);
    }).catch(function(err){
      S.blocked.cam = (err && err.name) || "denied";
      if (err && err.name === "NotAllowedError") permHelp(null, "camera");
      else swStatus("The eye didn't open (" + ((err && err.name) || "no answer") + ") — tap 👁 START THE EYE to try again.");
      if (tested) { paintTest(); paintCards(); }
    });
  }

  /* feeds — the same public roads the app reads */
  function fetchFeeds(){
    if (!S.loc) return;
    var lat = S.loc.lat, lon = S.loc.lon;
    fetch("https://air-quality-api.open-meteo.com/v1/air-quality?latitude=" + lat + "&longitude=" + lon + "&hourly=uv_index,us_aqi&forecast_days=1")
      .then(function(r){ return r.json(); }).then(function(j){
        var h = new Date().getHours();
        if (j.hourly && j.hourly.uv_index) S.feeds.uv = j.hourly.uv_index[h];
        if (j.hourly && j.hourly.us_aqi) S.feeds.aqi = j.hourly.us_aqi[h];
        feedLanded();
      }).catch(function(){});
    fetch("https://services.swpc.noaa.gov/products/noaa-planetary-k-index.json")
      .then(function(r){ return r.json(); }).then(function(j){
        /* Jan 1, 2027 fix: NOAA changed this product's shape —
           it now answers a list of objects ({time_tag, Kp, ...}),
           not rows. The old read (last row, field [1]) landed on
           nothing and parseFloat gave NaN, and NaN slipped past
           the != null checks — the sense showed WORKING with
           "Kp —", a broken number wearing a working mark. Read
           the Kp field (either shape), and only a real finite
           number counts; anything else stays "not answered". */
        if (j && j.length) {
          for (var ki = j.length - 1; ki >= 0; ki--) {
            var e = j[ki], v = (e && typeof e === "object" && !Array.isArray(e)) ? parseFloat(e.Kp) : (Array.isArray(e) ? parseFloat(e[1]) : NaN);
            if (isFinite(v)) { S.feeds.kp = v; break; }
          }
        }
        feedLanded();
      }).catch(function(){});
    /* Jan 1, 2027: when a feed answer lands, repaint the room —
       before this, a landed feed waited for the next 8-second
       cycle (or forever, on a first open) and the senses that
       ride it sat on "has not answered yet" looking dead. */
    function feedLanded(){ if (tested) { paintTest(); paintCards(); } }
    fetch("https://api.weather.gov/points/" + lat.toFixed(4) + "," + lon.toFixed(4))
      .then(function(r){ return r.json(); }).then(function(j){
        var props = j.properties; if (!props) return;
        fetch(props.forecastHourly).then(function(r){ return r.json(); }).then(function(f){
          var per = f.properties && f.properties.periods;
          if (per && per.length) S.feeds.airT = per[0].temperature;
          feedLanded();
        }).catch(function(){});
        fetch("https://api.weather.gov/alerts/active?point=" + lat + "," + lon)
          .then(function(r){ return r.json(); }).then(function(a){
            S.feeds.alerts = (a.features || []).length;
            feedLanded();
          }).catch(function(){});
      }).catch(function(){});
    // TRUE TIDES — NOAA's own station list + predictions, the app's road
    fetch("https://api.tidesandcurrents.noaa.gov/mdapi/prod/webapi/stations.json?type=tidepredictions")
      .then(function(r){ return r.json(); }).then(function(j){
        var st = (j.stations || []), best = null, bd = 1e18;
        for (var i = 0; i < st.length; i++) {
          var dLa = st[i].lat - lat, dLo = st[i].lng - lon, d = dLa * dLa + dLo * dLo;
          if (d < bd) { bd = d; best = st[i]; }
        }
        if (!best) { S.feeds.tidesWhy = "NOAA lists no tide station to read"; return; }
        function ymd(dt){ return dt.getFullYear() + ("0" + (dt.getMonth() + 1)).slice(-2) + ("0" + dt.getDate()).slice(-2); }
        var now = new Date(), end = new Date(now.getTime() + 2 * 86400000);
        var url = "https://api.tidesandcurrents.noaa.gov/api/prod/datagetter?product=predictions&application=DDChat&begin_date=" +
          ymd(now) + "&end_date=" + ymd(end) + "&datum=MLLW&station=" + best.id + "&time_zone=lst_ldt&units=english&interval=hilo&format=json";
        fetch(url).then(function(r){ return r.json(); }).then(function(p){
          var preds = (p.predictions || []);
          for (var i = 0; i < preds.length; i++) {
            var t = new Date(preds[i].t.replace(" ", "T"));
            if (t > now) { S.feeds.tides = (preds[i].type === "H" ? "HIGH" : "LOW") + " " + preds[i].v + " ft at " + preds[i].t; feedLanded(); return; }
          }
          S.feeds.tidesWhy = "the station answered with no predictions";
        }).catch(function(){ S.feeds.tidesWhy = "the tide feed did not answer"; });
      }).catch(function(){ S.feeds.tidesWhy = "the tide station list did not load"; });
  }

  /* ---------- the registry: the app's 74, each with its web truth ---------- */
  function need(what){ return [CT, what]; }
  /* Jan 1, 2027: FREE WAVES publishes its own live timings on
     window.DDSigMeasured ({lat, spd, qual, at}) every sample.
     Browsers that won't name their connection (iPhone Safari
     among them) leave the connection senses with nothing real
     to read — the measured timing is a real read this page
     made itself, so the connection family may ride it, named
     as what it is. Stale timings (over 90 s old) don't count. */
  function sigMeasured(){
    var m = null;
    try { m = window.DDSigMeasured || null; } catch (e) { m = null; }
    if (!m || !m.qual || !m.at || Date.now() - m.at > 90000) return null;
    return m;
  }
  function mbars(q){ return q === "STRONG" ? 5 : q === "GOOD" ? 4 : q === "FAIR" ? 2 : q === "WEAK" ? 1 : 0; }
  function sun(){ return S.loc ? sunAltAz(new Date(), S.loc.lat, S.loc.lon) : null; }
  var REG = [
    ["LIGHT", function(){ if (S.light != null) return [W, fmt(S.light, 0) + " lux on the light sensor"]; if (S.cam.on && S.cam.lum != null) return [W, "the eye reads " + fmt(S.cam.lum, 0) + "% bright — the camera stands in (this browser has no light sensor, so this is the eye's estimate, not lux)"]; return need("this browser gives the page no light sensor — tap START THE EYE and the camera stands in with its own brightness read"); }],
    ["SOUND LEVEL", function(){ return S.mic.on ? [W, fmt(S.mic.level, 0) + " dB under full blast (mic live)"] : need("tap START LISTENING — the mic is the owner's tap, like the app"); }],
    ["SOUND SIGHT", function(){ return S.mic.on && S.mic.pitch ? [W, "loudest pitch " + fmt(S.mic.pitch, 0) + " Hz"] : need(S.mic.on ? "no clear pitch in the room right now" : "tap START LISTENING first"); }],
    ["SOUND MAP", function(){ return S.mic.on && S.mic.band ? [W, "the sound leans on " + S.mic.band] : need(S.mic.on ? "not enough sound to map yet" : "tap START LISTENING first"); }],
    ["ECHO SENSE", function(){ return need("a page can't time a sound's round trip — the app can't either"); }],
    ["VOICE WEATHER", function(){ return S.mic.on && S.mic.level != null ? [W, S.mic.level > -25 ? "a loud room" : S.mic.level > -45 ? "a talking-level room" : "a quiet room"] : need("tap START LISTENING first"); }],
    ["BREATH PACER", function(){ return need("a pacer is a guide, not a reading — the app says the same"); }],
    ["SOUND INTO LIGHT", function(){ return S.mic.on && S.mic.band ? [W, S.mic.band + " is driving the light right now"] : need(S.mic.on ? "not enough sound yet" : "tap START LISTENING first"); }],
    ["SOUND OF A PLACE", function(){ return need("one sound can't place a room — the app can't either"); }],
    ["HEARING SWEEP", function(){ return need("a sweep is a minute of tones only the owner starts — never auto-run"); }],
    ["THUNDER COUNTER", function(){ return need("it needs the flash AND the owner tapping — a page can't fake either"); }],
    ["ECHO RANGE", function(){ return need("it needs the owner's clap, timed by hand — never faked"); }],
    ["GRAVITY", function(){ return S.g != null ? [W, fmt(S.g, 2) + " m/s² pulling on this phone"] : need("this browser shares no motion sensor with the page"); }],
    ["QUAKE SENSE", function(){ return S.steady != null ? [W, S.steady ? "the ground under the phone reads STEADY" : "the phone is MOVING"] : need("needs a few seconds of motion readings"); }],
    ["PLUMB TRUE", function(){ return S.tilt != null ? [W, "tilt " + fmt(S.tilt, 0) + "° off upright"] : need("this browser shares no tilt with the page"); }],
    ["EARTH'S FIELD", function(){ return S.mag != null ? [W, fmt(S.mag, 0) + " µT of field at the phone" + (S.heading != null ? " · the needle points " + fmt(S.heading, 0) + "° " + compass(S.heading) : "")] : need("this window gives the page no magnetometer — the field is there, this window won't share it"); }],
    ["METAL SENSE", function(){ return S.mag != null ? [W, "field steady at " + fmt(S.mag, 0) + " µT — a jump would name metal"] : need("needs the field first — no magnetometer road here"); }],
    ["HEADING", function(){ return S.heading != null ? [W, fmt(S.heading, 0) + "° — pointing " + compass(S.heading)] : need("this browser shares no compass heading until motion is allowed"); }],
    ["THE HORIZON", function(){ return S.tilt != null ? [W, "the phone's tilt is the horizon's tilt here: " + fmt(S.tilt, 0) + "°"] : need("needs the tilt first"); }],
    ["STILLNESS", function(){ return S.steady != null ? [W, S.steady ? "STILL" : "MOVING"] : need("needs a few seconds of motion readings"); }],
    ["STEADY HAND", function(){ return S.steady != null ? [W, S.steady ? "rock steady" : "the hand is moving"] : need("needs a few seconds of motion readings"); }],
    ["AIR PRESSURE", function(){ return S.pressure != null ? [W, fmt(S.pressure, 1) + " hPa of air pressure at the phone"] : need("this browser gives the page no pressure sensor — nothing is faked"); }],
    ["RAIN GLASS", function(){ return S.pressure != null ? [W, "the glass since you opened the page: low " + fmt(S.pressLo, 1) + ", high " + fmt(S.pressHi, 1) + ", now " + fmt(S.pressure, 1) + " hPa — a steady glass is settled weather"] : need("a weather glass needs pressure — this browser shares none, so no glass is drawn"); }],
    ["PROXIMITY", function(){ return S.cam.on && S.cam.lum != null ? [W, "no proximity sensor reaches a page — the eye stands in: it reads " + fmt(S.cam.lum, 0) + "% bright, and a covered lens reads near 0"] : need("no proximity sensor reaches a page — the eye can stand in: tap START THE EYE and it reads covered from clear"); }],
    ["STEPS & PACE", function(){ return S.steps > 0 ? [W, S.steps + " step" + (S.steps === 1 ? "" : "s") + " counted by the motion sensor while this page is open"] : need("walk a few steps with this page open — the motion sensor counts them right here"); }],
    ["PACE DRUM", function(){ var n = S.stepTimes.filter(function(t){ return Date.now() - t < 60000; }).length; return n >= 4 ? [W, "your pace right now: about " + n + " steps in the last minute"] : need("the drum reads a walking pace — walk a little with this page open and it beats here"); }],
    ["FIELD TRAIL", function(){ return S.mag != null ? [W, "the field trail since you opened the page: low " + fmt(S.magLo, 0) + " µT, high " + fmt(S.magHi, 0) + " µT, now " + fmt(S.mag, 0) + " µT"] : need("this browser gives the page no magnetometer — no trail is drawn"); }],
    ["DARK HUNT", function(){ if (S.light != null) return [W, "the hunt since you opened the page: darkest read " + fmt(S.lightLo, 0) + " lux, now " + fmt(S.light, 0) + " lux"]; if (S.cam.on && S.camDark != null) return [W, "the hunt by the eye (no light sensor in this browser): darkest read " + fmt(S.camDark, 0) + "% bright, now " + fmt(S.cam.lum, 0) + "%"]; return need("this browser gives the page no light sensor — tap START THE EYE and the hunt rides the eye instead. No hunt is faked"); }],
    ["NIGHT WATCH", function(){ return S.cam.on && S.camDark != null ? [W, "the watch since the eye opened: darkest read " + fmt(S.camDark, 0) + "% bright, now " + fmt(S.cam.lum, 0) + "%"] : need("tap START THE EYE — the watch reads the eye while it runs, right here"); }],
    ["SUN MAP", function(){ var s = sun(); return s ? [W, "sun " + fmt(s.alt, 0) + "° up, bearing " + fmt(s.az, 0) + "° · rises " + utcToLocalClock(s.sunrise) + ", sets " + utcToLocalClock(s.sunset)] : need("needs your place first — allow location"); }],
    ["MOONLIGHT", function(){ return S.loc ? [W, "the moon is " + Math.round(moonIllum(new Date()) * 100) + "% lit, " + fmt(moonAge(new Date()), 1) + " days into its cycle"] : need("needs your place first — allow location"); }],
    ["OVERHEAD NOW", function(){ var s = sun(); return s ? [W, "overhead: the SUN, " + fmt(Math.abs(s.alt), 0) + "° " + (s.alt >= 0 ? "above" : "below") + " the horizon"] : need("needs your place first — allow location"); }],
    ["THE FOUR CLOCKS", function(){ var s = sun(); return s ? [W, "dawn " + utcToLocalClock(s.sunrise) + " · noon high · dusk " + utcToLocalClock(s.sunset)] : need("needs your place first — allow location"); }],
    ["SOLUNAR", function(){ return S.loc ? [W, "moon " + Math.round(moonIllum(new Date()) * 100) + "% lit — the feed windows ride the moon's crossings"] : need("needs your place first — allow location"); }],
    ["TIDES (ESTIMATE)", function(){ return S.loc ? [W, "the moon pulls two highs and two lows a day here — the true heights ride TRUE TIDES"] : need("needs your place first — allow location"); }],
    ["TRUE TIDES", function(){ return S.feeds.tides ? [W, "next tide: " + S.feeds.tides] : need(S.feeds.tidesWhy || "the tide feed has not answered yet"); }],
    ["UV + AIR", function(){ return S.feeds.uv != null ? [W, "UV " + fmt(S.feeds.uv, 1) + (S.feeds.aqi != null ? " · air quality " + Math.round(S.feeds.aqi) + " US AQI" : "")] : need("the sky feed has not answered yet"); }],
    ["NORTHERN LIGHTS × MAGNETS", function(){ return S.feeds.kp != null ? [W, "Earth's Kp is " + fmt(S.feeds.kp, 1) + (S.feeds.kp >= 5 ? " — storm level" : " — quiet") + " · the northern lights are the sun's wind made visible: charged bits blown off the sun ride Earth's magnetic field down near the poles and set the high air glowing. This page reads the field and the storm count — it cannot see the sky, so it never claims the lights are out"] : need("the space-weather feed has not answered yet — the lights are sun-wind sparks riding Earth's magnetic field into the high air near the poles; this page reads the field and the storm count, never the sky"); }],
    ["TEMPERATURE", function(){ return S.feeds.airT != null ? [W, "air outside " + S.feeds.airT + " °F (weather.gov)" + (S.batt != null ? " · phone battery " + S.batt + "%" : "")] : need("the weather feed has not answered yet"); }],
    ["STORM DOOR", function(){ return S.feeds.alerts != null ? [W, S.feeds.alerts === 0 ? "no watches or warnings over you" : S.feeds.alerts + " watch/warning over you"] : need("the weather feed has not answered yet"); }],
    ["CLIMB", function(){ return S.loc && S.loc.alt != null ? [W, "standing " + fmt(S.loc.alt * 3.28084, 0) + " ft up (satellites)"] : need("the satellites gave no height here"); }],
    ["POLARIS FINDER", function(){ return S.loc ? [W, "Polaris stands due north, " + fmt(Math.abs(S.loc.lat), 0) + "° up from your latitude"] : need("needs your place first — allow location"); }],
    ["FREQUENCY", function(){ var c = navigator.connection; if (c && c.effectiveType) return need("a page can't read Wi-Fi or cell frequency — what it can read is your connection: " + c.effectiveType.toUpperCase() + " speed" + (c.downlink ? ", about " + c.downlink + " Mb/s" : "") + " (the bars live in FREE WAVES)"); var m = sigMeasured(); if (m) return need("a page can't read Wi-Fi or cell frequency, and this browser won't name its connection — but this page measured the signal itself in FREE WAVES: " + m.qual + ", answer " + Math.round(m.lat) + " ms" + (m.spd != null ? ", " + (Math.round(m.spd * 10) / 10) + " Mb/s down" : "")); return need("a page can't read Wi-Fi or cell frequency — and this browser doesn't name its connection. Open FREE WAVES (📡 below) and this page times the signal itself, for real"); }],
    ["ONE WAVE", function(){ if (S.conn) return [W, "this page rides a " + S.conn.toUpperCase() + " connection"]; var m = sigMeasured(); return m ? [W, "the browser won't name the connection, so the wave is this page's own FREE WAVES timing: " + m.qual + " (answer " + Math.round(m.lat) + " ms" + (m.spd != null ? " · " + (Math.round(m.spd * 10) / 10) + " Mb/s" : "") + ")"] : need("this browser doesn't name its connection — open FREE WAVES once and this page measures the wave itself"); }],
    ["NETWORK SKY", function(){ return need("a page can't scan the airwaves — no census is faked. Your own connection is read honestly in FREE WAVES"); }],
    ["SIGNAL SONG", function(){ var c = navigator.connection; if (c && c.effectiveType) return [W, "the song is tuned to your connection — " + c.effectiveType.toUpperCase() + (c.downlink ? ", about " + c.downlink + " Mb/s" : "") + ". Tap the card to hear it sung"]; var m = sigMeasured(); return m ? [W, "the song is tuned to this page's own FREE WAVES timing — signal " + m.qual + ". Tap the card to hear it sung"] : need("this browser doesn't name its connection — open FREE WAVES once so this page can time the signal, and the song tunes to that. No song is faked"); }],
    ["SIGNAL TOUCH", function(){ var c = navigator.connection; if (c && c.effectiveType) return navigator.vibrate ? [W, "the buzz follows your connection (" + c.effectiveType.toUpperCase() + ") — tap the card to feel it"] : need("this browser can't buzz — your signal still shows as bars in FREE WAVES"); var m = sigMeasured(); if (m) return navigator.vibrate ? [W, "the buzz follows this page's own FREE WAVES timing — signal " + m.qual + ". Tap the card to feel it"] : need("this browser can't buzz — your signal still shows as bars in FREE WAVES"); return need("this browser doesn't name its connection — open FREE WAVES once so this page can time the signal. No buzz is faked"); }],
    ["YARD RADAR", function(){ return need("a page can't sweep the yard's radios — no sweep is faked. Yard Mode on this page shows your people instead — it's on the FREE WAVES door"); }],
    ["LAND READER", function(){ return need("the land read needs a radio census a page can't take — the place senses read the land honestly here: WHERE I STAND, THE SUN, THE MOON"); }],
    ["BONE & STONE", function(){ return need("no page read can tell bone from stone — nothing is faked"); }],
    ["SIGHT", function(){ return S.cam.on && S.cam.lum != null ? [W, "the eye sees " + fmt(S.cam.lum, 0) + "% bright"] : need("tap START THE EYE — the camera is the owner's tap, like the app"); }],
    ["COLOR OF THE DAY", function(){ return S.cam.on && S.cam.colorName ? [W, S.cam.colorName + " (" + S.cam.hex + ") fills the eye"] : need("tap START THE EYE first"); }],
    ["GLOW READER", function(){ return S.cam.on && S.cam.glow != null ? [W, fmt(S.cam.glow, 1) + "% of the picture is near-white glow"] : need("tap START THE EYE first"); }],
    ["BUILDER'S EYE", function(){ return S.cam.on && S.cam.edges != null ? [W, fmt(S.cam.edges, 1) + "% of the picture is edges and lines"] : need("tap START THE EYE first"); }],
    ["CAMERA LOOKS", function(){ return S.cam.on ? [W, "the looks ride the live eye — tap the card to change the look (now: " + S.look + "). Looks are looks, never readings"] : need("tap START THE EYE — the looks ride the live picture right here"); }],
    ["IR LOOK", function(){ return S.cam.on ? [W, "the IR-style look — a look, not a reading. Tap the card to put it on the eye"] : need("tap START THE EYE first — then the look rides the picture here"); }],
    ["FINGERTIP PULSE", function(){ if (S.pulse) return [W, "the camera's best guess: about " + S.pulse + " beats a minute — a guess from the light in your fingertip, NOT a medical read"]; return S.cam.on ? need("no rhythm read yet — fingertip flat on the lens, hold still, give it ten seconds. A page never fakes a pulse") : need("tap START THE EYE, then hold your fingertip flat on the lens — a page never fakes a pulse"); }],
    ["RED LIGHT", function(){ return [W, "tap the card — the whole screen goes red for night eyes. Tap the red to put it out"]; }],
    ["PUMP'S ECHO", function(){ return S.mic.on ? (S.mic.pitch ? [W, "the hum the mic hears: about " + fmt(S.mic.pitch, 0) + " Hz — the loudest steady pitch in the room"] : [W, "the mic is live — no steady machine hum stands out right now"]) : need("tap START LISTENING — the echo reads a machine's hum off the mic, right here"); }],
    ["CODE SIGHT", function(){ if (S.code) return [W, "the last code the eye read: " + S.code]; return ("BarcodeDetector" in window) ? need("hold a code up to the eye — this page reads codes while the eye runs") : need("this browser has no code reader a page can use — nothing is faked"); }],
    ["SIGN READER", function(){ return need("a page has no sign reader — the eye shows the sign live above; your own eyes read it. Nothing is faked"); }],
    ["BODY PANEL", function(){ var parts = []; if (S.pulse) parts.push("pulse by the eye: about " + S.pulse + " beats a minute (a light guess)"); if (S.mic.on && S.mic.level != null) parts.push("your voice right now: " + fmt(S.mic.level, 0) + " dB" + (S.mic.pitch ? ", strongest pitch " + fmt(S.mic.pitch, 0) + " Hz" : "")); if (parts.length) return [W, parts.join(" · ") + " — the panel's real reads. NOT A MEDICAL TOOL: no blood pressure, no oxygen, nothing clinical lives on a page"]; return need("NOT A MEDICAL TOOL. The panel's real reads ride the eye and the ear: START THE EYE for the fingertip pulse guess, START LISTENING for your voice. Blood pressure itself can't be taken here — see BLOOD PRESSURE"); }],
    ["BLOOD PRESSURE", function(){ return need("CAN'T TELL — a phone page cannot take blood pressure. That takes a cuff squeezing the arm; no camera or sensor here can stand in, and no number is faked." + (S.pulse ? " The nearest real read this page has: your fingertip pulse, about " + S.pulse + " beats a minute — a guess from the light in your fingertip, NOT a medical read." : " The nearest real read: tap START THE EYE, hold a fingertip flat on the lens, and FINGERTIP PULSE guesses your pulse from the light — a guess, NOT a medical read.")); }],
    ["FIELD TONE", function(){ return S.mag != null ? [W, "the tone is pitched by the earth's field — " + fmt(S.mag, 0) + " µT. Tap the card to hear it"] : need("this browser gives the page no magnetometer — no tone is faked"); }],
    ["TOUCH FIELD", function(){ return S.mag != null ? (navigator.vibrate ? [W, "tap the card — the buzz follows the field (" + fmt(S.mag, 0) + " µT)"] : need("this browser can't buzz — the field still reads above")) : need("this browser gives the page no magnetometer"); }],
    ["SUN TONE", function(){ var sn = sun(); return sn ? [W, "the tone is pitched by the sun — " + fmt(sn.alt, 0) + "° up. Tap the card to hear it"] : need("the sun's tone needs your place first — allow location"); }],
    ["LIGHT COMPASS", function(){ return S.heading != null ? [W, "heading " + fmt(S.heading, 0) + "° " + compass(S.heading) + " (compass + light roads together)"] : need("needs the compass first"); }],
    ["ENERGY", function(){ return S.batt != null ? [W, "battery " + S.batt + "%" + (S.battChg ? ", charging" : "")] : need("this browser doesn't share the battery"); }],
    ["POWER CLOCK", function(){ if (S.batt == null) return need("this browser doesn't share the battery"); if (S.battT != null && isFinite(S.battT)) { var h = Math.floor(S.battT / 3600), m = Math.round((S.battT % 3600) / 60); return [W, "battery " + S.batt + "% — the battery's own clock says about " + h + "h " + m + "m " + (S.battChg ? "to full" : "left")]; } return [W, "battery " + S.batt + "% — this browser shares the charge but no time left"]; }],
    ["WHERE I STAND", function(){ return S.loc ? [W, fmt(S.loc.lat, 4) + ", " + fmt(S.loc.lon, 4) + " (±" + fmt(S.loc.acc, 0) + " m)"] : need(S.locWhy || "allow location so the page can place you"); }],
    ["SPEED", function(){ return S.loc ? [W, S.loc.speed ? fmt(S.loc.speed * 2.237, 1) + " mph" : "standing still (no speed read)"] : need("needs your place first — allow location"); }],
    ["WALK-THE-LINE", function(){ if (S.line0 != null && S.heading != null) { var d = ((S.heading - S.line0 + 540) % 360) - 180; return [W, "your line is " + fmt(S.line0, 0) + "° — you are " + fmt(Math.abs(d), 0) + "° off it " + (d > 2 ? "to the right" : d < -2 ? "to the left" : "— walking it true")]; } return need("tap the card to set your line where you stand — then walk and the drift reads here"); }],
    ["HOME ARROW", function(){ var hm = null; try { hm = JSON.parse(localStorage.getItem("ddsv_home") || "null"); } catch (e) {} if (!hm) return need("no home corner saved yet — set it in SURVIVAL › HOME ARROW; this page keeps it too"); if (!S.loc) return need("home is saved on this page — allow location and the arrow reads"); var dy = (hm.lat - S.loc.lat) * 111320, dx = (hm.lon - S.loc.lon) * 111320 * Math.cos(S.loc.lat * Math.PI / 180); var dist = Math.sqrt(dx * dx + dy * dy), brg = (Math.atan2(dx, dy) * 180 / Math.PI + 360) % 360; return [W, "home is " + (dist >= 1000 ? fmt(dist / 1000, 1) + " km" : fmt(dist, 0) + " m") + " that way: " + fmt(brg, 0) + "° " + compass(brg)]; }],
    ["TAG SENSE", function(){ if (S.tag) return [W, "the last tag this page read: " + S.tag]; return ("NDEFReader" in window) ? need("tap the card, then hold a tag to the phone's back — this page can read tags") : need("this browser can't read tags — nothing is faked"); }],
    ["STORM WATCH", function(){ return need("the watch times flash to bang while a page is open — it stands ready in SURVIVAL › STORM WATCH, right here on the web"); }]
  ];

  /* ---------- slot 98: a picture for every sense ----------
     The TEST tiles and the shut-card faces lead with the sense's
     own picture, the way the sound table leads with its speaker. */
  var PIC = {
    "LIGHT":"\u2600\uFE0F","SOUND LEVEL":"\uD83D\uDD0A","SOUND SIGHT":"\uD83C\uDFB5","SOUND MAP":"\uD83D\uDDFA\uFE0F",
    "ECHO SENSE":"\uD83D\uDD09","VOICE WEATHER":"\uD83C\uDF26\uFE0F","BREATH PACER":"\uD83E\uDEC1","SOUND INTO LIGHT":"\uD83D\uDCA1",
    "SOUND OF A PLACE":"\uD83C\uDFE0","HEARING SWEEP":"\uD83D\uDC42","THUNDER COUNTER":"\u26C8\uFE0F","ECHO RANGE":"\uD83D\uDC4F",
    "GRAVITY":"\uD83C\uDF0D","QUAKE SENSE":"\uD83C\uDF0E","PLUMB TRUE":"\uD83D\uDCD0","EARTH'S FIELD":"\uD83E\uDDED",
    "METAL SENSE":"\uD83D\uDD29","AIR PRESSURE":"\uD83C\uDF21\uFE0F","CLIMB":"\uD83E\uDDD7","PROXIMITY":"\uD83D\uDC4B",
    "STEADY HAND":"\u270B","STILLNESS":"\uD83E\uDDD8","THE HORIZON":"\uD83C\uDF05","HEADING":"\uD83E\uDDED",
    "FREQUENCY":"\uD83D\uDCFB","SIGNAL SONG":"\uD83C\uDFB6","SIGNAL TOUCH":"\uD83D\uDCF6","NETWORK SKY":"\uD83D\uDEF0\uFE0F",
    "ONE WAVE":"\u3030\uFE0F","SUN MAP":"\uD83D\uDDFA\uFE0F","POLARIS FINDER":"\u2B50","OVERHEAD NOW":"\uD83D\uDEF0\uFE0F",
    "SOLUNAR":"\uD83C\uDF19","MOONLIGHT":"\uD83C\uDF19","THE FOUR CLOCKS":"\uD83D\uDD50","RAIN GLASS":"\uD83C\uDF27\uFE0F",
    "STORM DOOR":"\uD83C\uDF2A\uFE0F","YARD RADAR":"\uD83D\uDCE1","FIELD TRAIL":"\uD83D\uDC3E","FIELD TONE":"\uD83C\uDFB5",
    "LAND READER":"\uD83C\uDFD4\uFE0F","DARK HUNT":"\uD83C\uDF11","CAMERA LOOKS":"\uD83D\uDCF7","IR LOOK":"\uD83D\uDD34",
    "FINGERTIP PULSE":"\u2764\uFE0F","RED LIGHT":"\uD83D\uDD34","PUMP'S ECHO":"\u2699\uFE0F","CODE SIGHT":"\uD83D\uDCDD",
    "SIGN READER":"\uD83E\uDEA7","BODY PANEL":"\uD83E\uDDCD","BLOOD PRESSURE":"\uD83E\uDE7A","TOUCH FIELD":"\uD83D\uDD90\uFE0F","SUN TONE":"\u2600\uFE0F",
    "LIGHT COMPASS":"\uD83E\uDDED","LOUDEST PITCH":"\uD83C\uDFB5","UV + AIR":"\uD83C\uDF10","ENERGY":"\uD83D\uDD0B","POWER CLOCK":"\u23F0","WHERE I STAND":"\uD83D\uDCCD",
    "SPEED":"\uD83C\uDFCE\uFE0F","WALK-THE-LINE":"\uD83D\uDEB6","HOME ARROW":"\uD83C\uDFE0","TAG SENSE":"\uD83C\uDFF7\uFE0F",
    "STORM WATCH":"\u26C8\uFE0F","SIGHT":"\uD83D\uDC41\uFE0F","COLOR OF THE DAY":"\uD83C\uDFA8","GLOW READER":"\u2728",
    "BUILDER'S EYE":"\uD83D\uDCD0","TEMPERATURE":"\uD83C\uDF21\uFE0F","TRUE TIDES":"\uD83C\uDF0A","PACE DRUM":"\uD83E\uDD41",
    "NIGHT WATCH":"\uD83C\uDF03"
  };
  function picFor(name){ return PIC[name] || "\uD83E\uDD85"; }
  function startKind(name, line){
    var t = name + " " + line;
    if (/START LISTENING/.test(t)) return "mic";
    if (/START THE EYE/.test(t)) return "cam";
    return "";
  }
  function startBtn(kind){
    if (kind === "mic") return '<button class="sw-startbtn" data-start="mic">\uD83C\uDFA4 START</button>';
    if (kind === "cam") return '<button class="sw-startbtn" data-start="cam">\uD83D\uDC41\uFE0F START</button>';
    return "";
  }

  /* ---------- cards ---------- */
  var CARDS = [
    ["☀️ LIGHT", function(){ return S.light != null ? fmt(S.light, 0) + " lux" : null; }],
    ["🔊 SOUND LEVEL", function(){ return S.mic.on ? fmt(S.mic.level, 0) + " dB" : null; }],
    ["🎵 LOUDEST PITCH", function(){ return S.mic.on && S.mic.pitch ? fmt(S.mic.pitch, 0) + " Hz" : null; }],
    ["🌍 GRAVITY", function(){ return S.g != null ? fmt(S.g, 2) + " m/s²" : null; }],
    ["🧭 HEADING", function(){ return S.heading != null ? fmt(S.heading, 0) + "° " + compass(S.heading) : null; }],
    ["🧲 EARTH'S FIELD", function(){ return S.mag != null ? fmt(S.mag, 0) + " µT" : null; }],
    ["☀️ THE SUN", function(){ var s = sun(); return s ? fmt(s.alt, 0) + "° up · " + compass(s.az) : null; }],
    ["🌙 THE MOON", function(){ return S.loc ? Math.round(moonIllum(new Date()) * 100) + "% lit" : null; }],
    ["📍 WHERE I STAND", function(){ return S.loc ? fmt(S.loc.lat, 4) + ", " + fmt(S.loc.lon, 4) : null; }],
    ["🔋 BATTERY", function(){ return S.batt != null ? S.batt + "%" + (S.battChg ? " ⚡" : "") : null; }],
    ["👣 STEPS", function(){ return S.steps > 0 ? S.steps + " steps" : null; }],
    ["👁 SIGHT", function(){ return S.cam.on && S.cam.lum != null ? fmt(S.cam.lum, 0) + "% bright" : null; }],
    ["🎨 COLOR OF THE DAY", function(){ return S.cam.on && S.cam.colorName ? S.cam.colorName + " " + S.cam.hex : null; }],
    ["🌐 UV + AIR", function(){ return S.feeds.uv != null ? "UV " + fmt(S.feeds.uv, 1) : null; }],
    ["🌊 TRUE TIDES", function(){ return S.feeds.tides; }],
    ["🌡 TEMPERATURE", function(){ return S.feeds.airT != null ? S.feeds.airT + " °F outside" : null; }],
    ["🧲 NORTHERN LIGHTS", function(){ return S.feeds.kp != null ? "Kp " + fmt(S.feeds.kp, 1) : null; }]
  ];
  /* Dec 27, 2026 teaching: every card carries one plain HOW line —
     how the reading is really made. It prints on the card, and the
     tap-to-speak listener below reads the whole card out loud,
     HOW line included. Looks stay looks, feeds say they are feeds. */
  var HOW = {
    "LIGHT": "How: the phone's own light sensor, when the browser shares it.",
    "SOUND LEVEL": "How: the microphone hears the room — a best guess, not a meter.",
    "LOUDEST PITCH": "How: the microphone's sound is split into pitches; the strongest one wins.",
    "GRAVITY": "How: the motion sensor feels the pull that holds everything down.",
    "HEADING": "How: the compass sensor points toward magnetic north.",
    "EARTH'S FIELD": "How: the magnet sensor feels the earth's own magnet pull.",
    "THE SUN": "How: figured from the date, the time and your place — sun math, no feed.",
    "THE MOON": "How: figured from the moon's 29½-day cycle — math, no feed.",
    "WHERE I STAND": "How: the phone's location — satellites and towers together.",
    "BATTERY": "How: the phone reports its own charge.",
    "STEPS": "How: the motion sensor feels each step's rise and fall — counted only while this page is open.",
    "SIGHT": "How: the camera looks and the page measures the picture's brightness. A look, not a heat reading.",
    "COLOR OF THE DAY": "How: the camera's picture is averaged to its strongest color. A look only.",
    "UV + AIR": "How: read off a live weather feed — needs the internet.",
    "TRUE TIDES": "How: read off a live tide feed for your shore — needs the internet.",
    "TEMPERATURE": "How: read off a live weather feed for your place — needs the internet.",
    "NORTHERN LIGHTS": "How: the Kp number rides a live space-weather feed — needs the internet. The lights themselves are the sun's wind made visible: charged bits ride Earth's magnetic field down near the poles and set the high air glowing. This page reads the field and the storm count — it cannot see the sky."
  };
  function shareBtn(attr){
    return '<button class="sw-sharebtn" type="button" ' + attr + '>📤 SHARE</button>';
  }
  /* ---------- Dec 30, 2026 (Destin): SHOW THE SENSE WORKING ----------
     Every big card carries a live picture of its own sense at work —
     a bar, a dial, a swatch, a phase — drawn from the SAME real
     reading the number comes from, at the same repaint. No reading,
     no picture: the card says CAN'T TELL and draws nothing fake. */
  function vbar(pct){
    pct = Math.max(0, Math.min(100, pct));
    return '<div class="sw-vbar"><div class="sw-vfill" style="width:' + pct.toFixed(0) + '%"></div></div>';
  }
  function visFor(nm){
    try {
      if (nm === "LIGHT" && S.light != null) return vbar(Math.log10(S.light + 1) / 5 * 100);
      if (nm === "SOUND LEVEL" && S.mic.on && S.mic.level != null) return vbar((S.mic.level + 90) / 90 * 100);
      if (nm === "LOUDEST PITCH" && S.mic.on && S.mic.pitch) {
        var pp = (Math.log10(S.mic.pitch) - Math.log10(50)) / (Math.log10(4000) - Math.log10(50)) * 100;
        return '<div class="sw-vbar"><div class="sw-vmark" style="left:' + Math.max(0, Math.min(100, pp)).toFixed(0) + '%"></div></div>';
      }
      if (nm === "GRAVITY" && S.g != null) return vbar(S.g / 20 * 100);
      if (nm === "HEADING" && S.heading != null) return '<div class="sw-dial"><div class="sw-dialring" style="transform:rotate(' + (-S.heading).toFixed(0) + 'deg)"><span class="sw-dn">N</span><span class="sw-de">E</span><span class="sw-ds">S</span><span class="sw-dwest">W</span></div><span class="sw-dpin">▲</span></div>';
      if (nm === "EARTH'S FIELD" && S.mag != null) return vbar(S.mag);
      if (nm === "THE SUN") {
        var s = sun(); if (!s) return "";
        var sx = Math.max(0, Math.min(100, s.az / 360 * 100)), sy = Math.max(0, Math.min(100, (s.alt + 10)));
        return '<div class="sw-sky"><div class="sw-sundot" style="left:' + sx.toFixed(0) + '%;bottom:' + sy.toFixed(0) + '%"></div></div>';
      }
      if (nm === "THE MOON" && S.loc) {
        var age = moonAge(new Date()), il = moonIllum(new Date()), wax = age < 14.77;
        var off = ((1 - il) * 40 * (wax ? 1 : -1)).toFixed(0);
        return '<div class="sw-moon" style="box-shadow: inset ' + off + 'px 0 0 0 rgba(10,14,12,0.88)"></div>';
      }
      if (nm === "WHERE I STAND" && S.loc) {
        var d = Math.max(14, Math.min(46, 46 - Math.log10(Math.max(1, S.loc.acc)) * 9));
        return '<div class="sw-here"><span class="sw-herering" style="width:' + d.toFixed(0) + 'px;height:' + d.toFixed(0) + 'px"></span><span class="sw-heredot"></span></div>';
      }
      if (nm === "BATTERY" && S.batt != null) return vbar(S.batt);
      if (nm === "STEPS" && S.steps > 0) {
        var dots = ""; for (var di = 0; di < Math.min(S.steps, 12); di++) dots += "●";
        return '<div class="sw-stepdots">' + dots + (S.steps > 12 ? "+" : "") + "</div>";
      }
      if (nm === "SIGHT" && S.cam.on && S.cam.lum != null) return vbar(S.cam.lum);
      if (nm === "COLOR OF THE DAY" && S.cam.on && S.cam.hex) return '<div class="sw-swatch" style="background:' + S.cam.hex + '"></div>';
      if (nm === "UV + AIR" && S.feeds.uv != null) return '<div class="sw-vbar uv"><div class="sw-vmark" style="left:' + Math.min(100, S.feeds.uv / 11 * 100).toFixed(0) + '%"></div></div>';
      if (nm === "TRUE TIDES" && S.feeds.tides) return '<div class="sw-tide">' + (/^HIGH/.test(S.feeds.tides) ? "▲ HIGH TIDE COMING" : "▼ LOW TIDE COMING") + "</div>";
      if (nm === "TEMPERATURE" && S.feeds.airT != null) return vbar((S.feeds.airT + 10) / 120 * 100);
      if (nm === "NORTHERN LIGHTS" && S.feeds.kp != null) return vbar(S.feeds.kp / 9 * 100);
    } catch (e) {}
    return "";
  }
  /* ---------- Jan 1, 2027 (Destin): THE WALL OF SQUARE BOXES ----
     His words on the call: "I want all the senses in the senses
     room to show you a square box of the senses working — how it
     can interact with you, how it shows you the sense works, and
     how it's a tool. Every sense be a tool, and be interacting,
     and teaching." And: "I like the first ones we had and I like
     new ones that we're going to come up with" — originals kept,
     new senses added alongside, never replacing.
     So the room's face is now ONE wall of square boxes, one per
     sense in the registry (the first 17 cards live on as boxes
     among all the rest): picture + name, the live reading big or
     CAN'T TELL plain, a live visual drawn from the SAME reading
     where one honestly exists, the sense's live line (what it is
     picking up right now), and one short teaching line (what it
     is for + how it works). The tap still speaks the sense and
     still does its doings; gated senses carry START in the box;
     the 📤 in the corner shares the moment like the cards did.
     THE TEST below stays the checklist of record. */
  var TEACH = {
    "LIGHT": "Shows the light on you — find dark corners and bright glare.",
    "SOUND LEVEL": "Hears how loud the room is — speak up or hush by it.",
    "SOUND SIGHT": "Names the strongest pitch the ear hears — find the hum in a room.",
    "SOUND MAP": "Tells where the sound leans — bass, voice, top or air.",
    "ECHO SENSE": "Would time a sound's round trip — no page can. It says so.",
    "VOICE WEATHER": "Reads the room's mood in sound — loud, talking, or quiet.",
    "BREATH PACER": "A breathing guide, not a reading — it paces, you breathe.",
    "SOUND INTO LIGHT": "The room's sound drives the light — watch it move as you talk.",
    "SOUND OF A PLACE": "One sound can't name a place — it says so instead of guessing.",
    "HEARING SWEEP": "A tone sweep only you start — never runs on its own.",
    "THUNDER COUNTER": "Counts flash to bang — needs your eyes and your tap together.",
    "ECHO RANGE": "Ranges by your clap, timed by hand — never faked.",
    "GRAVITY": "Feels the pull that holds everything down — a level, a fall alarm.",
    "QUAKE SENSE": "Watches for shaking — steady ground or a moving phone.",
    "PLUMB TRUE": "A plumb line in the phone — check a post, hang it straight.",
    "EARTH'S FIELD": "Feels the earth's own magnet pull — the compass's root.",
    "METAL SENSE": "A jump in the field names metal nearby — a pocket stud-finder.",
    "HEADING": "Points where the phone points — your walking compass.",
    "THE HORIZON": "The phone's lean is the horizon's lean — a pocket level.",
    "STILLNESS": "Says still or moving — a tripod check, a rest check.",
    "STEADY HAND": "Grades a steady hand — for photos, pours and fine work.",
    "AIR PRESSURE": "Weighs the air on you — weather moves it before you feel it.",
    "RAIN GLASS": "The old sailors' glass — pressure's drift leans rain or fair.",
    "PROXIMITY": "Near or far — the eye stands in where no sensor reaches.",
    "STEPS & PACE": "Counts your steps while this page is open — a pocket pedometer.",
    "PACE DRUM": "Beats your walking pace — keep the drum, keep the mile.",
    "FIELD TRAIL": "Keeps the field's low and high since you opened the page.",
    "DARK HUNT": "Hunts the darkest read since you opened the page.",
    "NIGHT WATCH": "Watches the dark through the eye — the darkest read is kept.",
    "SUN MAP": "Draws the sun's road today — plan light and shade by it.",
    "MOONLIGHT": "The moon's lit face tonight — for night work and night walks.",
    "OVERHEAD NOW": "Names what stands over your head, and how high.",
    "THE FOUR CLOCKS": "Dawn, noon and dusk for your ground — the day's own clock.",
    "SOLUNAR": "The moon's feeding windows — the old fisherman's table.",
    "TIDES (ESTIMATE)": "The moon's two highs and two lows a day — the rough shape.",
    "TRUE TIDES": "NOAA's own next tide for your shore — real height, real hour.",
    "UV + AIR": "The sun's bite and the air's dirt — read off the live sky feed.",
    "NORTHERN LIGHTS × MAGNETS": "Earth's Kp — when it storms, the northern lights can show.",
    "TEMPERATURE": "The air outside, from weather.gov for your exact ground.",
    "STORM DOOR": "Watches and warnings over you right now — weather.gov's word.",
    "CLIMB": "How high you stand, by satellite — hills and roofs in feet.",
    "POLARIS FINDER": "The North Star stands over the pole, as high as your latitude.",
    "FREQUENCY": "Names what can be named of your connection — never the radio itself.",
    "ONE WAVE": "The one wave this page rides — named by the phone, or timed by this page.",
    "NETWORK SKY": "A census of the airwaves is beyond a page — it says so.",
    "SIGNAL SONG": "Sings your signal — more bars, more notes. Tap and listen.",
    "SIGNAL TOUCH": "Buzzes your signal into your hand. Tap and feel the bars.",
    "YARD RADAR": "A radio sweep of the yard is beyond a page — it says so.",
    "LAND READER": "Reads the land by place and sky — the honest parts, named.",
    "BONE & STONE": "No page read can tell bone from stone — it says so.",
    "SIGHT": "The eye's brightness — a second pair of eyes on the light.",
    "COLOR OF THE DAY": "The color filling the eye — name a paint, match a shirt.",
    "GLOW READER": "Counts the near-white glow — glare and blown-out light.",
    "BUILDER'S EYE": "Counts edges and lines — how busy a picture is, in numbers.",
    "CAMERA LOOKS": "Looks ride the live eye — plain, heat, night, ghost. Looks, not readings.",
    "IR LOOK": "An infrared-style look — a look only, never a heat reading.",
    "FINGERTIP PULSE": "Guesses your pulse from the light in your fingertip. Not medical.",
    "RED LIGHT": "A full-screen red lamp — keeps your night eyes. Tap it out.",
    "PUMP'S ECHO": "Hears a machine's steady hum — find the pump, the fan, the motor.",
    "CODE SIGHT": "Reads barcodes and QR codes with the eye, where the browser can.",
    "SIGN READER": "The eye shows the sign; your own eyes read it. Nothing faked.",
    "BODY PANEL": "The body's real reads in one panel — pulse and voice. Not medical.",
    "BLOOD PRESSURE": "Blood pressure takes a cuff — this box says so, and shows the pulse guess instead.",
    "FIELD TONE": "Plays the earth's field as a tone — stronger field, higher pitch.",
    "TOUCH FIELD": "Buzzes the earth's field into your hand.",
    "SUN TONE": "Plays the sun's height as a tone — higher sun, higher pitch.",
    "LIGHT COMPASS": "Compass and light together — heading with the light's own check.",
    "ENERGY": "The battery's charge — know your road before it dies.",
    "POWER CLOCK": "The battery's own clock — how long to full, or how long is left.",
    "WHERE I STAND": "Your ground in numbers — read it to anybody who must find you.",
    "SPEED": "Your speed from the satellites — standing still says so.",
    "WALK-THE-LINE": "Set a line, walk, read your drift — a fence-line walker.",
    "HOME ARROW": "Points home from anywhere — distance and bearing, live.",
    "TAG SENSE": "Reads NFC tags where the browser can — tap, then touch a tag.",
    "STORM WATCH": "Times flash to bang in Survival — how far the storm stands."
  };
  var SHORTVAL = {
    "LIGHT": function(){ return S.light != null ? fmt(S.light, 0) + " lux" : (S.cam.on && S.cam.lum != null ? fmt(S.cam.lum, 0) + "% by the eye" : null); },
    "SOUND LEVEL": function(){ return S.mic.on ? fmt(S.mic.level, 0) + " dB" : null; },
    "SOUND SIGHT": function(){ return S.mic.on && S.mic.pitch ? fmt(S.mic.pitch, 0) + " Hz" : null; },
    "GRAVITY": function(){ return S.g != null ? fmt(S.g, 2) + " m/s²" : null; },
    "HEADING": function(){ return S.heading != null ? fmt(S.heading, 0) + "° " + compass(S.heading) : null; },
    "EARTH'S FIELD": function(){ return S.mag != null ? fmt(S.mag, 0) + " µT" : null; },
    "AIR PRESSURE": function(){ return S.pressure != null ? fmt(S.pressure, 0) + " hPa" : null; },
    "SUN MAP": function(){ var s = sun(); return s ? fmt(s.alt, 0) + "° up" : null; },
    "MOONLIGHT": function(){ return S.loc ? Math.round(moonIllum(new Date()) * 100) + "% lit" : null; },
    "WHERE I STAND": function(){ return S.loc ? fmt(S.loc.lat, 3) + ", " + fmt(S.loc.lon, 3) : null; },
    "ENERGY": function(){ return S.batt != null ? S.batt + "%" : null; },
    "STEPS & PACE": function(){ return S.steps > 0 ? S.steps + " steps" : null; },
    "SIGHT": function(){ return S.cam.on && S.cam.lum != null ? fmt(S.cam.lum, 0) + "% bright" : null; },
    "COLOR OF THE DAY": function(){ return S.cam.on && S.cam.colorName ? S.cam.colorName : null; },
    "UV + AIR": function(){ return S.feeds.uv != null ? "UV " + fmt(S.feeds.uv, 1) : null; },
    "TRUE TIDES": function(){ return S.feeds.tides ? S.feeds.tides.split(" at ")[0] : null; },
    "TEMPERATURE": function(){ return S.feeds.airT != null ? S.feeds.airT + " °F" : null; },
    "NORTHERN LIGHTS × MAGNETS": function(){ return S.feeds.kp != null ? "Kp " + fmt(S.feeds.kp, 1) : null; },
    "FINGERTIP PULSE": function(){ return S.pulse ? "♥ " + S.pulse + "/min" : null; },
    "CLIMB": function(){ return S.loc && S.loc.alt != null ? fmt(S.loc.alt * 3.28084, 0) + " ft" : null; },
    "SPEED": function(){ return S.loc ? (S.loc.speed ? fmt(S.loc.speed * 2.237, 1) + " mph" : "standing still") : null; },
    "ONE WAVE": function(){ return S.conn ? S.conn.toUpperCase() : null; }
  };
  var VISMAP = { "SUN MAP": "THE SUN", "MOONLIGHT": "THE MOON", "ENERGY": "BATTERY", "STEPS & PACE": "STEPS", "NORTHERN LIGHTS × MAGNETS": "NORTHERN LIGHTS", "SOUND SIGHT": "LOUDEST PITCH" };
  function tileVis(nm){
    var v = "";
    try { v = visFor(VISMAP[nm] || nm); } catch (e) { v = ""; }
    if (v) return v;
    try {
      if (nm === "PLUMB TRUE" || nm === "THE HORIZON") return S.tilt != null ? vbar(S.tilt / 90 * 100) : "";
      if (nm === "METAL SENSE" || nm === "FIELD TRAIL") return S.mag != null ? vbar(S.mag) : "";
      if (nm === "AIR PRESSURE") return S.pressure != null ? vbar((S.pressure - 870) / 210 * 100) : "";
      if (nm === "GLOW READER") return S.cam.on && S.cam.glow != null ? vbar(S.cam.glow) : "";
      if (nm === "BUILDER'S EYE") return S.cam.on && S.cam.edges != null ? vbar(S.cam.edges) : "";
      if (nm === "NIGHT WATCH" || nm === "PROXIMITY") return S.cam.on && S.cam.lum != null ? vbar(S.cam.lum) : "";
      if (nm === "DARK HUNT") return S.cam.on && S.cam.lum != null ? vbar(100 - S.cam.lum) : "";
      if (nm === "SOUND MAP" || nm === "VOICE WEATHER" || nm === "SOUND INTO LIGHT") return S.mic.on && S.mic.level != null ? vbar((S.mic.level + 90) / 90 * 100) : "";
      if (nm === "SPEED") return S.loc ? vbar(S.loc.speed ? S.loc.speed * 2.237 / 60 * 100 : 0) : "";
      if (nm === "FINGERTIP PULSE") return S.pulse ? '<div class="sw-tide">♥ ' + S.pulse + " a minute — a guess</div>" : "";
      if (nm === "STORM DOOR") return S.feeds.alerts != null ? '<div class="sw-tide">' + (S.feeds.alerts === 0 ? "✓ NOTHING OVER YOU" : "⚠ " + S.feeds.alerts + " OVER YOU") + "</div>" : "";
      /* Jan 1, 2027 (owner, 1:57 PM): SHOWING first — a working
         card must SHOW its sense at work, never sit as a bare
         number. Family fallbacks, every one drawn from the same
         real reading the card's own words come from. No reading,
         no picture — these only run on WORKING cards. */
      if (CAM_SENSES[nm] && S.cam.on && S.cam.lum != null) return vbar(S.cam.lum);
      if (MIC_SENSES[nm] && S.mic.on && S.mic.level != null) return vbar((S.mic.level + 90) / 90 * 100);
      if (MAG_SENSES[nm] && S.mag != null) return vbar(S.mag);
      if ((nm === "WALK-THE-LINE" || nm === "LIGHT COMPASS") && S.heading != null) return visFor("HEADING");
      if (nm === "QUAKE SENSE" && S.g != null) return vbar(Math.abs(S.g - 9.81) / 3 * 100);
      if ((nm === "STILLNESS" || nm === "STEADY HAND") && S.steady != null) return vbar(S.steady ? 100 : 25);
      if (nm === "PACE DRUM") { var pn = S.stepTimes.filter(function(t){ return Date.now() - t < 60000; }).length; if (pn > 0) return vbar(pn / 120 * 100); }
      if (nm === "POWER CLOCK" && S.batt != null) return vbar(S.batt);
      if ((nm === "THE FOUR CLOCKS" || nm === "SUN TONE")) { var sc = sun(); if (sc) return vbar((sc.alt + 10) / 90 * 100); }
      if (nm === "SOLUNAR") return vbar(moonIllum(new Date()) * 100);
      if (nm === "TIDES (ESTIMATE)" && S.loc) return vbar(moonIllum(new Date()) * 100);
      if (nm === "CLIMB" && S.loc && S.loc.alt != null) return vbar(Math.abs(S.loc.alt) / 30 * 100);
      if (nm === "HOME ARROW" && S.loc) {
        var hm2 = null; try { hm2 = JSON.parse(localStorage.getItem("ddsv_home") || "null"); } catch (e) {}
        if (hm2) {
          var dy2 = (hm2.lat - S.loc.lat) * 111320, dx2 = (hm2.lon - S.loc.lon) * 111320 * Math.cos(S.loc.lat * Math.PI / 180);
          var brg2 = (Math.atan2(dx2, dy2) * 180 / Math.PI + 360) % 360;
          return '<div class="sw-dial"><div class="sw-dialring" style="transform:rotate(' + (-brg2).toFixed(0) + 'deg)"><span class="sw-dn">⌂</span></div><span class="sw-dpin">▲</span></div>';
        }
      }
      if (nm === "RED LIGHT") return '<div class="sw-swatch" style="background:#c11212"></div>';
      if (nm === "ONE WAVE" && S.conn) return vbar(S.conn === "4g" ? 100 : S.conn === "3g" ? 66 : S.conn === "2g" ? 33 : 50);
      if (nm === "OVERHEAD NOW") { var so = sun(); if (so) return visFor("THE SUN"); }
      if (nm === "POLARIS FINDER" && S.loc) return vbar(Math.abs(S.loc.lat) / 90 * 100);
      if (nm === "SIGNAL SONG" || nm === "SIGNAL TOUCH") {
        var cc = navigator.connection;
        if (cc && cc.effectiveType) return vbar(cc.effectiveType === "4g" ? 100 : cc.effectiveType === "3g" ? 66 : cc.effectiveType === "2g" ? 33 : 50);
        var mm = null; try { mm = sigMeasured(); } catch (e) {}
        if (mm && mm.qual) return vbar(/STRONG/.test(mm.qual) ? 100 : /GOOD|FAIR/.test(mm.qual) ? 66 : /WEAK|POOR/.test(mm.qual) ? 33 : 50);
      }
    } catch (e) {}
    return "";
  }

  /* ---------- Jan 1, 2027 (owner, 1:57 PM): SENSES WORKING
     TOGETHER — "different phone senses working together."
     Combined survival reads, each labeled with the senses that
     feed it. Every feed is honest: a dead feed makes the whole
     read say CAN'T TELL, name the dead feed plain, and offer
     the one move that fixes it (the Chrome door where the
     surface is the wall). Nothing combined is ever faked from
     a feed that isn't there. ---------- */
  function togDoor(blocked){ return blocked ? doorBtn() : ""; }
  function togCard(title, feeds, body){
    return '<div class="card sw-card sw-togcard"><div class="sw-top"><span class="sw-tname">' + title + '</span></div>' +
      '<div class="sw-togfeeds">FEEDS: ' + feeds + '</div>' + body + '</div>';
  }
  function togCT(title, feeds, why, door){
    return togCard(title, feeds, '<div class="sw-bigval ct">? CAN\'T TELL</div><div style="opacity:.5">' + vbar(0) + '</div><span class="sw-tileline">' + why + '</span>' + (door || ""));
  }
  function paintTogether(){
    var host = document.querySelector("#scr-senses .swpanel") || document.body;
    var wall = host.querySelector(".sw-cards");
    if (!wall) return;
    var wrap = host.querySelector("#swTogether");
    if (!wrap) {
      if (!document.getElementById("swTogStyle")) {
        var st = document.createElement("style"); st.id = "swTogStyle";
        st.textContent = ".sw-togwrap{margin:0 0 10px}.sw-toghead{font-weight:800;font-size:19px;margin:8px 2px}.sw-togsub{font-size:14px;color:var(--muted);margin:0 2px 8px}.sw-togfeeds{font-size:13px;font-weight:700;letter-spacing:.4px;color:var(--amber,#E8A33D);margin:2px 0 6px}";
        document.head.appendChild(st);
      }
      wrap = document.createElement("div");
      wrap.id = "swTogether"; wrap.className = "sw-togwrap";
      wall.parentNode.insertBefore(wrap, wall);
    }
    var cards = "";
    /* 1 — NEEDLE & FIELD: compass + magnet sensor */
    (function(){
      var T = "🧭🧲 NEEDLE & FIELD", F = "compass + magnet sensor";
      if (S.mag == null) cards += togCT(T, F, "the magnet sensor is silent in this window — the needle has no field to ride", togDoor(S.blocked.mag));
      else if (S.heading == null) cards += togCT(T, F, "the field reads " + fmt(S.mag, 0) + " µT, but no compass heading reaches this page yet — allow motion, or run THE TEST", togDoor(S.blocked.motion));
      else cards += togCard(T, F, visFor("HEADING") + '<span class="sw-tileline">pointing <b>' + fmt(S.heading, 0) + "° " + compass(S.heading) + '</b> · the field at your hand is <b>' + fmt(S.mag, 0) + " µT</b> — the needle rides the earth's own field, and both senses agree</span>");
    })();
    /* 2 — WALK LINE: motion + compass */
    (function(){
      var T = "🚶 WALK LINE", F = "motion + compass";
      if (S.g == null && S.tilt == null) cards += togCT(T, F, "the motion sensor shares nothing with this page yet — allow motion, or run THE TEST", togDoor(S.blocked.motion));
      else if (S.heading == null) cards += togCT(T, F, "motion reads, but no compass heading reaches this page yet — allow motion, or run THE TEST", togDoor(S.blocked.motion));
      else cards += togCard(T, F, visFor("HEADING") + '<span class="sw-tileline">facing <b>' + fmt(S.heading, 0) + "° " + compass(S.heading) + '</b>' + (S.tilt != null ? ' · leaning <b>' + fmt(S.tilt, 0) + "°</b> off upright" : "") + (S.steady ? " · phone steady" : "") + " — hold this heading and you walk a straight line</span>");
    })();
    /* 3 — LIGHT & HOUR: light + sun math */
    (function(){
      var T = "🔆 LIGHT & HOUR", F = "light + sun math (needs your place)";
      var s = sun();
      var lv = S.light != null ? S.light : (S.cam.on ? S.cam.lum : null);
      var ltxt = S.light != null ? fmt(S.light, 0) + " lux on the light sensor" : (S.cam.on && S.cam.lum != null ? "the eye reads " + fmt(S.cam.lum, 0) + "% bright" : null);
      if (!s) cards += togCT(T, F, "no sun math without your place — allow location and this read can judge the light by the hour", togDoor(S.blocked.loc));
      else if (lv == null) cards += togCT(T, F, "the sun stands " + fmt(s.alt, 0) + "° up, but no light read reaches this page — tap START THE EYE and the camera stands in", togDoor(S.blocked.cam));
      else {
        var bright = S.light != null ? S.light > 40 : S.cam.lum > 25;
        var msg = s.alt > 0
          ? (bright ? "the light matches the hour — daylight, sun " + fmt(s.alt, 0) + "° up" : "the sun is " + fmt(s.alt, 0) + "° up but the read is dark — you are in shade, cover, or indoors")
          : (bright ? "the sun is down (" + fmt(s.alt, 0) + "°) but the read is bright — this is lamp light, not daylight" : "the sun is down and the read is dark — true night dark");
        cards += togCard(T, F, vbar(S.light != null ? Math.log10(S.light + 1) / 5 * 100 : S.cam.lum) + '<span class="sw-tileline">' + ltxt + " · " + msg + "</span>");
      }
    })();
    /* 4 — STAND & FACE: GPS + compass */
    (function(){
      var T = "📍 STAND & FACE", F = "GPS + compass";
      if (!S.loc) cards += togCT(T, F, "no place fix reaches this page — allow location", togDoor(S.blocked.loc));
      else if (S.heading == null) cards += togCT(T, F, "your place reads (" + fmt(S.loc.lat, 3) + ", " + fmt(S.loc.lon, 3) + "), but no compass heading reaches this page yet — allow motion, or run THE TEST", togDoor(S.blocked.motion));
      else {
        var hm = null; try { hm = JSON.parse(localStorage.getItem("ddsv_home") || "null"); } catch (e) {}
        var extra = "";
        if (hm) {
          var dy = (hm.lat - S.loc.lat) * 111320, dx = (hm.lon - S.loc.lon) * 111320 * Math.cos(S.loc.lat * Math.PI / 180);
          var brg = (Math.atan2(dx, dy) * 180 / Math.PI + 360) % 360;
          var turn = ((brg - S.heading) % 360 + 360) % 360;
          extra = " · home bears <b>" + fmt(brg, 0) + "° " + compass(brg) + "</b> — turn " + (turn <= 180 ? "right " + fmt(turn, 0) : "left " + fmt(360 - turn, 0)) + "° to face it";
        } else {
          var tn = ((0 - S.heading) % 360 + 360) % 360;
          extra = " · north is a turn of <b>" + fmt(tn, 0) + "°</b> from where you face";
        }
        cards += togCard(T, F, visFor("HEADING") + '<span class="sw-tileline">you stand at <b>' + fmt(S.loc.lat, 3) + ", " + fmt(S.loc.lon, 3) + '</b> · facing <b>' + fmt(S.heading, 0) + "° " + compass(S.heading) + "</b>" + extra + "</span>");
      }
    })();
    /* 5 — STORM SKY: space-weather + magnet sensor (the northern light) */
    (function(){
      var T = "🌌 STORM SKY", F = "space-weather (Kp) + magnet sensor";
      if (S.feeds.kp == null) cards += togCT(T, F, "the space-weather feed has not answered yet — the lights are sun-wind sparks riding Earth's magnetic field into the high air near the poles; this page reads the field and the storm count, never the sky", "");
      else if (S.mag == null) cards += togCT(T, F, "Earth's Kp is " + fmt(S.feeds.kp, 1) + ", but the magnet sensor is silent in this window — the field at your hand is half this read", togDoor(S.blocked.mag));
      else cards += togCard(T, F, vbar(S.feeds.kp / 9 * 100) + '<span class="sw-tileline">Earth\'s Kp is <b>' + fmt(S.feeds.kp, 1) + (S.feeds.kp >= 5 ? " — STORM LEVEL" : " — quiet") + '</b> · the field at your hand is <b>' + fmt(S.mag, 0) + " µT</b> — the northern lights ride this field in; " + (S.feeds.kp >= 5 ? "on a clear dark night, look north" : "on a calm count like this they stay far north") + ". This page reads the field and the storm count — it cannot see the sky</span>");
    })();
    wrap.innerHTML = '<div class="sw-toghead">🤝 SENSES WORKING TOGETHER</div>' +
      '<div class="sw-togsub">Survival reads built from two senses at once. Each card names its feeds — a dead feed says so, plain, with the one fix.</div>' + cards;
  }


  /* ---------- Jan 1, 2027 (owner, 3:23 PM): EVERY SENSE A TOOL
     YOU CAN SEE. A CAN'T TELL card still wears its instrument —
     the same dial/gauge, at rest — never an empty box. And the
     wall's instruments re-read every second in place, so a live
     sense is SEEN moving between full repaints. ---------- */
  /* Jan 1, 2027 — audit fix: a long sense name (NORTHERN LIGHTS
     × MAGNETS) spilled past its card and clipped at the edge.
     Tile names and lines shrink and wrap inside their card. */
  (function(){
    if (document.getElementById("swSenseStyle")) return;
    var st = document.createElement("style"); st.id = "swSenseStyle";
    st.textContent = "#scr-senses .sw-top{min-width:0}#scr-senses .sw-tname{min-width:0;white-space:normal;overflow-wrap:anywhere}#scr-senses .sw-tileline{overflow-wrap:anywhere;min-width:0}#scr-senses .sw-card{min-width:0}";
    document.head.appendChild(st);
  })();
  var REGMAP = {}; REG.forEach(function(r){ REGMAP[r[0]] = r[1]; });
  function restVis(nm){
    var inner;
    if (nm === "HEADING" || nm === "LIGHT COMPASS" || nm === "WALK-THE-LINE" || nm === "HOME ARROW") {
      inner = '<div class="sw-dial"><div class="sw-dialring"><span class="sw-dn">N</span><span class="sw-de">E</span><span class="sw-ds">S</span><span class="sw-dwest">W</span></div><span class="sw-dpin">▲</span></div>';
    } else if (nm === "RED LIGHT") {
      inner = '<div class="sw-swatch" style="background:#5a0d0d"></div>';
    } else if (nm === "COLOR OF THE DAY") {
      inner = '<div class="sw-swatch" style="background:#2a332c"></div>';
    } else {
      inner = vbar(0);
    }
    return '<div style="opacity:.5">' + inner + '</div>';
  }
  setInterval(function(){
    try {
      document.querySelectorAll(".sw-card[data-nm]").forEach(function(card){
        var nm = card.getAttribute("data-nm"), fn = REGMAP[nm]; if (!fn) return;
        var slot = card.querySelector(".sw-vizslot"); if (!slot) return;
        var res; try { res = fn(); } catch (e) { return; }
        var want = (res[0] === W) ? tileVis(nm) : restVis(nm);
        if (slot.getAttribute("data-h") !== want) { slot.innerHTML = want; slot.setAttribute("data-h", want); }
        if (res[0] === W) {
          var bv = card.querySelector(".sw-bigval");
          if (bv && !bv.classList.contains("ct")) {
            var sv2 = null; try { sv2 = SHORTVAL[nm] ? SHORTVAL[nm]() : null; } catch (e) {}
            if (sv2 != null && bv.textContent !== sv2) bv.textContent = sv2;
          }
        }
      });
    } catch (e) {}
  }, 1000);

  function paintCards(){
    var html = "";
    REG.forEach(function(r, ri){
      var res; try { res = r[1](); } catch (e) { res = [CT, "the read failed on this page"]; }
      var nm = r[0], working = res[0] === W;
      var sv = null; try { sv = SHORTVAL[nm] ? SHORTVAL[nm]() : null; } catch (e) { sv = null; }
      var kind = working ? "" : startKind(nm, res[1]);
      html += '<div class="card sw-card sw-face2 sw-tile" data-nm="' + nm + '">' +
        '<div class="sw-top"><span class="sw-pic">' + picFor(nm) + '</span><span class="sw-tname">' + nm + '</span>' +
        '<button class="sw-sharebtn sw-tileshare" type="button" data-share-test="' + ri + '">📤</button></div>' +
        (working
          ? (sv != null ? '<div class="sw-bigval">' + sv + "</div>" : "") + '<div class="sw-vizslot">' + tileVis(nm) + "</div>" + '<span class="sw-tileline">' + res[1] + "</span>"
          : '<div class="sw-bigval ct">? CAN\'T TELL</div><div class="sw-vizslot">' + restVis(nm) + '</div><span class="sw-tileline">' + res[1] + "</span>") +
        startBtn(kind) + (working ? "" : doorFor(nm)) +
        (TEACH[nm] ? '<span class="sw-teach">' + TEACH[nm] + "</span>" : "") +
        "</div>";
    });
    setAll(".sw-cards", function(el){ el.innerHTML = html; });
    try { paintTogether(); } catch (e) {}
  }

  /* ---------- tonight's moon (Dec 27, 2026) ----------
     A real delight, figured on the spot with the same synodic
     math THE MOON sense uses — phase name, percent lit, and
     where it is in its 29½-day road. No feed, nothing faked. */
  function moonPhaseName(age){
    if (age < 1.8 || age >= 28.7) return "New Moon";
    if (age < 7.4) return "Waxing Crescent";
    if (age < 9.4) return "First Quarter";
    if (age < 14.8) return "Waxing Gibbous";
    if (age < 16.8) return "Full Moon";
    if (age < 22.1) return "Waning Gibbous";
    if (age < 24.1) return "Last Quarter";
    return "Waning Crescent";
  }
  function paintMoon(){
    var el = $("moonLine");
    if (!el) return;
    var now = new Date();
    var pct = Math.round(moonIllum(now) * 100);
    var age = moonAge(now);
    el.textContent = moonPhaseName(age) + " — " + pct + "% lit, day " +
      fmt(age, 1) + " of 29½. Figured right here — no feed, nothing faked.";
  }

  /* ---------- THE TEST ---------- */
  var tested = false;
  function paintTest(){
    var rows = "", w = 0, ct = 0;
    REG.forEach(function(r, ri){
      var res; try { res = r[1](); } catch (e) { res = [CT, "the read failed on this page"]; }
      if (res[0] === W) w++; else ct++;
      var failed = /read failed/.test(res[1]);
      var kind2 = res[0] === W ? "" : startKind(r[0], res[1]);
      rows += '<div class="sw-trow sw-ttile"><span class="sw-pic">' + picFor(r[0]) + '</span>' +
        '<span class="sw-tmain"><span class="sw-tname">' + r[0] + '</span>' +
        '<span class="sw-tline">' + res[1] + '</span>' + startBtn(kind2) + (res[0] === W ? "" : doorFor(r[0])) +
        (res[0] === W ? shareBtn('data-share-test="' + ri + '"') : '') + '</span>' +
        '<span class="sw-tstat"><span class="sw-mark ' + (res[0] === W ? "ok" : (failed ? "bad" : "ct")) + '">' + (res[0] === W ? "\u2714" : (failed ? "\u2716" : "?")) + '</span>' +
        '<span class="sw-tstate ' + (res[0] === W ? "ok" : (failed ? "bad" : "ct")) + '">' + (res[0] === W ? "WORKING" : (failed ? "READ FAILED" : "CAN\'T TELL")) + '</span></span></div>';
    });
    setAll(".sw-rows", function(el){ el.innerHTML = rows; });
    setAll(".sw-status", function(el){ el.textContent = "THE TEST: " + w + " WORKING · " + ct + " CAN'T TELL — every line read for real, or named plain."; });
  }
  function runTest(){
    if (typeof buzz === "function") buzz();
    if (navigator.geolocation) navigator.geolocation.getCurrentPosition(function(p){
      S.loc = { lat: p.coords.latitude, lon: p.coords.longitude, acc: p.coords.accuracy, speed: p.coords.speed, alt: p.coords.altitude };
      fetchFeeds();
    }, function(){});
    if (typeof DeviceOrientationEvent !== "undefined" && DeviceOrientationEvent.requestPermission) {
      DeviceOrientationEvent.requestPermission().catch(function(){});
    }
    if (typeof DeviceMotionEvent !== "undefined" && DeviceMotionEvent.requestPermission) {
      DeviceMotionEvent.requestPermission().catch(function(){});
    }
    fetchFeeds();
    tested = true;
    paintTest();
    setTimeout(paintTest, 2500);
    setTimeout(paintTest, 7000);
    /* Jan 1, 2027: if the test ran and NO motion or tilt ever
       arrived, this window isn't sharing the phone's motion —
       the motion family's tiles get the Chrome door instead of
       sitting unexplained. (On a phone that shares it, the
       first event lands in well under this window.) */
    setTimeout(function(){
      if (S.g == null && S.heading == null && S.tilt == null && !S.blocked.motion) {
        S.blocked.motion = true; paintTest(); paintCards();
      }
    }, 4500);
  }

  setAll(".sw-run", function(b){ b.addEventListener("click", runTest); });
  /* Dec 31, 2026 fix: one repaint after a START tap wasn't
     enough — the mic/camera state lands after the stream opens
     and the first reading settles, so the rows sat on their old
     "tap START" words for up to the 8-second cycle and the room
     felt dead. A short repaint train now follows each start. */
  function repaintTrain(){ [1200, 3000, 5500].forEach(function(ms){ setTimeout(function(){ if (tested) paintTest(); }, ms); }); }
  setAll(".sw-mic", function(b){ b.addEventListener("click", function(){ if (typeof buzz === "function") buzz(); micStart(); repaintTrain(); }); });
  setAll(".sw-cam", function(b){ b.addEventListener("click", function(){ if (typeof buzz === "function") buzz(); camStart(b.closest(".swpanel")); repaintTrain(); }); });
  setAll(".sw-read", function(b){ b.addEventListener("click", function(){
    if (typeof buzz === "function") buzz();
    if (typeof speak === "function") speak("D D Senses. Every sense in one room. Tap Run the Test and every sense reports plain: working, with its live value — or can't tell, with the reason. Start Listening opens the ear. Start the Eye opens the camera.");
  }); });
  /* ---------- Dec 29, 2026 — SENSE MOMENTS: the spread piece ----------
     The one-page plan's engine: a hook spreads when people can SEND
     it. Every big card carries one SHARE door, and so does every
     TEST row that reads WORKING. The tap builds ONE clean picture
     from the reading the card holds AT THAT TAP — the card's own
     value function is re-run on the spot, never scraped off the
     page, never invented. A card with no reading shares its
     CAN'T TELL plain, with the registry's reason when it has one.
     The phone's own share sheet carries the picture where the
     browser allows it; where that road is shut, the picture opens
     full-screen to be held, saved and sent anywhere. No accounts,
     no server, no sign-in, no keys are touched by any of this. */
  var CARDREG = { "LOUDEST PITCH": "SOUND SIGHT", "THE SUN": "SUN MAP", "THE MOON": "MOONLIGHT",
    "NORTHERN LIGHTS": "NORTHERN LIGHTS × MAGNETS", "BATTERY": "ENERGY", "STEPS": "STEPS & PACE" };
  function regRes(name){
    for (var i = 0; i < REG.length; i++){
      if (REG[i][0] === name){ try { return REG[i][1](); } catch (e) { return [CT, "the read failed on this page"]; } }
    }
    return null;
  }
  function wrapLines(ctx, text, maxW){
    var words = String(text).split(/\s+/), lines = [], cur = "";
    words.forEach(function(wd){
      var t = cur ? cur + " " + wd : wd;
      if (cur && ctx.measureText(t).width > maxW){ lines.push(cur); cur = wd; }
      else cur = t;
    });
    if (cur) lines.push(cur);
    return lines;
  }
  function fitText(ctx, text, maxW, startPx, minPx, maxLines, fontFn){
    var px = startPx, lines = [String(text)];
    while (px >= minPx){
      ctx.font = fontFn(px);
      lines = wrapLines(ctx, text, maxW);
      if (lines.length <= maxLines) break;
      px -= 4;
    }
    return { px: px, lines: lines };
  }
  function drawMoment(pic, name, big, sub, isCT){
    var cv = document.createElement("canvas"); cv.width = 1080; cv.height = 1080;
    var ctx = cv.getContext("2d");
    ctx.fillStyle = "#101412"; ctx.fillRect(0, 0, 1080, 1080);
    var grd = ctx.createLinearGradient(0, 0, 1080, 1080);
    grd.addColorStop(0, "rgba(29,185,84,0.17)"); grd.addColorStop(1, "rgba(29,185,84,0)");
    ctx.fillStyle = grd; ctx.fillRect(0, 0, 1080, 1080);
    ctx.strokeStyle = "#168C3C"; ctx.lineWidth = 10; ctx.strokeRect(26, 26, 1028, 1028);
    ctx.strokeStyle = "rgba(29,185,84,0.55)"; ctx.lineWidth = 3; ctx.strokeRect(48, 48, 984, 984);
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillStyle = "#1DB954";
    ctx.font = "900 46px Arial, sans-serif";
    ctx.fillText("D D   C H A T", 540, 116);
    ctx.font = "290px Arial, sans-serif";
    ctx.fillText(pic, 540, 322);
    ctx.fillStyle = "#FFFFFF";
    ctx.font = "900 60px Arial, sans-serif";
    ctx.fillText(name, 540, 522);
    var bigFit = fitText(ctx, big, 920, 96, 42, 3, function(px){ return "900 " + px + "px Arial, sans-serif"; });
    ctx.font = "900 " + bigFit.px + "px Arial, sans-serif";
    ctx.fillStyle = isCT ? "#FFB02E" : "#FFFFFF";
    var lh = bigFit.px * 1.18, totalH = bigFit.lines.length * lh;
    var y0 = 706 - totalH / 2 + lh / 2;
    bigFit.lines.forEach(function(ln, i){ ctx.fillText(ln, 540, y0 + i * lh); });
    if (sub){
      var subFit = fitText(ctx, sub, 900, 35, 25, bigFit.lines.length >= 3 ? 1 : 2, function(px){ return px + "px Arial, sans-serif"; });
      ctx.font = subFit.px + "px Arial, sans-serif";
      ctx.fillStyle = "#A9BCB0";
      var sy = 706 + totalH / 2 + 22;
      subFit.lines.forEach(function(ln){ sy += subFit.px * 1.22; ctx.fillText(ln, 540, sy); });
    }
    ctx.strokeStyle = "#168C3C"; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(190, 902); ctx.lineTo(890, 902); ctx.stroke();
    ctx.fillStyle = "#E8F5EC";
    ctx.font = "italic 700 41px Arial, sans-serif";
    ctx.fillText("DD Chat sees & hears the world with you.", 540, 944);
    ctx.fillStyle = "#1DB954";
    ctx.font = "900 43px Arial, sans-serif";
    ctx.fillText("dismukesrecruiting.com/ddchat/", 540, 998);
    return cv;
  }
  function showMomentFull(cv){
    var ov = document.createElement("div");
    ov.setAttribute("style", "position:fixed;inset:0;background:rgba(6,10,8,0.97);z-index:100000;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;padding:18px");
    var img = document.createElement("img");
    img.src = cv.toDataURL("image/png");
    img.alt = "Your sense moment picture";
    img.setAttribute("style", "max-width:94%;max-height:72%;border-radius:14px");
    var cap = document.createElement("div");
    cap.setAttribute("style", "color:#fff;font-weight:900;font-size:19px;text-align:center;line-height:1.4");
    cap.textContent = "Hold the picture to save it — then send it anywhere.";
    var cls = document.createElement("div");
    cls.setAttribute("style", "color:#1DB954;font-weight:900;font-size:17px");
    cls.textContent = "TAP ANYWHERE TO CLOSE";
    ov.appendChild(img); ov.appendChild(cap); ov.appendChild(cls);
    ov.addEventListener("click", function(){ ov.remove(); });
    document.body.appendChild(ov);
  }
  function shareMoment(pic, name, big, sub, isCT){
    if (typeof buzz === "function") buzz();
    var cv = drawMoment(pic, name, big, sub, isCT);
    var settled = false;
    function fall(){ if (!settled){ settled = true; showMomentFull(cv); } }
    try {
      if (navigator.share && navigator.canShare && cv.toBlob){
        cv.toBlob(function(blob){
          if (!blob) return fall();
          var f = null;
          try { f = new File([blob], "dd-chat-sense.png", { type: "image/png" }); } catch (e) { return fall(); }
          var data = { files: [f] };
          if (navigator.canShare(data)){
            settled = true;
            navigator.share(data).catch(function(){});
          } else fall();
        }, "image/png");
      } else fall();
    } catch (e) { fall(); }
  }
  /* Capture phase, so a SHARE tap never falls through to the
     tap-to-speak wiring below — the share door is its own door. */
  document.addEventListener("click", function(ev){
    var b = ev.target && ev.target.closest ? ev.target.closest("[data-share-card],[data-share-test]") : null;
    if (!b) return;
    ev.stopPropagation();
    if (b.hasAttribute("data-share-card")){
      var c = CARDS[parseInt(b.getAttribute("data-share-card"), 10)];
      if (!c) return;
      var nm = c[0].replace(/^[^A-Z]+/, "").trim();
      var pic = c[0].split(" ")[0];
      var v = null; try { v = c[1](); } catch (e) { v = null; }
      if (v != null){ shareMoment(pic, nm, v, "", false); return; }
      var rr = regRes(CARDREG[nm] || nm);
      var why = (rr && rr[0] === CT) ? rr[1] : (HOW[nm] ? HOW[nm].replace(/^How: /, "") : "");
      shareMoment(pic, nm, "CAN'T TELL", why, true);
    } else {
      var r = REG[parseInt(b.getAttribute("data-share-test"), 10)];
      if (!r) return;
      var res; try { res = r[1](); } catch (e) { res = [CT, "the read failed on this page"]; }
      if (res[0] === W) shareMoment(picFor(r[0]), r[0], res[1], "", false);
      else if (typeof speakParts === "function") speakParts([r[0], "Can't tell.", res[1]]);
    }
  }, true);

  /* slot 97: TAP-TO-SPEAK — tapping any sense card or THE TEST row
     in the room speaks that card/row's own text
     (name + its current line) through the page's speak(). One
     delegated listener on the document, so the 1.5s card repaint
     (innerHTML) never strips the wiring. */
  var AC = null;
  function tone(f, t0, dur){ try { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); var o = AC.createOscillator(), g = AC.createGain(); o.frequency.value = f; o.type = "sine"; var t = AC.currentTime + (t0 || 0); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.22, t + 0.03); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(g); g.connect(AC.destination); o.start(t); o.stop(t + dur + 0.05); } catch (e) {} }
  function barsOf(c){ if (!c) return 0; var et = c.effectiveType; if (et === "slow-2g") return 1; if (et === "2g") return 2; if (et === "3g") return 3; if (et === "4g") return (typeof c.downlink === "number" && c.downlink >= 8) ? 5 : 4; return 3; }
  var LOOKS = [["PLAIN", ""], ["HEAT", "sepia(0.9) saturate(2.2) hue-rotate(-18deg) contrast(1.1)"], ["NIGHT", "brightness(1.25) hue-rotate(65deg) saturate(1.4)"], ["GHOST", "grayscale(1) contrast(1.25) brightness(1.1)"]];
  function setLook(name){ var v = document.querySelector(".sw-video"); S.look = name; if (v) { var f = ""; LOOKS.forEach(function(L){ if (L[0] === name) f = L[1]; }); v.style.filter = f; } }
  /* Dec 29, 2026 (senses restore): the tap DOES the sense where
     the sense is a doing — songs sing, buzzes buzz, looks ride
     the eye, the red light lights. Returns true when the tap
     was the doing itself (no read-aloud over it). */
  function senseTap(nm){
    /* Dec 31, 2026 fix (iPhone): the motion family (gravity,
       heading, tilt, steps…) can only start after the browser's
       own permission ask, and the ask needs a tap. Until tonight
       only RUN THE TEST and the STEPS row ever asked — a person
       tapping the HEADING or GRAVITY card on an iPhone just heard
       "can't tell" forever and the senses looked dead. Now any
       motion-family tap asks (the tap is the gesture), and the
       room repaints as the first readings land. */
    var MOTION_TAP = { "GRAVITY": 1, "QUAKE SENSE": 1, "STILLNESS": 1, "STEADY HAND": 1, "STEPS & PACE": 1, "PACE DRUM": 1, "PLUMB TRUE": 1, "HEADING": 1, "THE HORIZON": 1, "LIGHT COMPASS": 1, "WALK-THE-LINE": 1 };
    if (MOTION_TAP[nm] && S.heading == null && S.tilt == null) {
      var asked = false;
      if (typeof DeviceOrientationEvent !== "undefined" && DeviceOrientationEvent.requestPermission) { try { DeviceOrientationEvent.requestPermission().catch(function(){}); asked = true; } catch (e) {} }
      if (typeof DeviceMotionEvent !== "undefined" && DeviceMotionEvent.requestPermission) { try { DeviceMotionEvent.requestPermission().catch(function(){}); asked = true; } catch (e) {} }
      if (asked) repaintTrain();
    }
    if (nm === "SIGNAL SONG") { var c = navigator.connection; var b = 0, lift = 0; if (c && c.effectiveType) { b = barsOf(c); lift = (c.downlink || 0) * 8; } else { var m1 = sigMeasured(); if (m1) { b = mbars(m1.qual); lift = m1.spd ? m1.spd * 4 : 0; } } if (!b) return false; for (var i = 0; i < b; i++) tone(300 + i * 120 + lift, i * 0.22, 0.2); return true; }
    if (nm === "SIGNAL TOUCH") { if (navigator.vibrate) { var n = 0; if (navigator.connection && navigator.connection.effectiveType) n = barsOf(navigator.connection); else { var m2 = sigMeasured(); if (m2) n = mbars(m2.qual); } if (n) { var p = []; for (var j = 0; j < n; j++){ p.push(90, 70); } navigator.vibrate(p); return true; } } return false; }
    if (nm === "FIELD TONE") { if (S.mag != null) { tone(140 + S.mag * 4, 0, 0.7); return true; } return false; }
    if (nm === "TOUCH FIELD") { if (S.mag != null && navigator.vibrate) { navigator.vibrate(Math.min(600, 80 + S.mag * 6)); return true; } return false; }
    if (nm === "SUN TONE") { var sn = sun(); if (sn) { tone(220 + Math.max(0, sn.alt) * 6, 0, 0.7); return true; } return false; }
    if (nm === "CAMERA LOOKS") { if (!S.cam.on) return false; var names = LOOKS.map(function(L){ return L[0]; }); setLook(names[(names.indexOf(S.look) + 1) % names.length]); if (tested) paintTest(); return true; }
    if (nm === "IR LOOK") { if (!S.cam.on) return false; var v = document.querySelector(".sw-video"); S.look = "IR"; if (v) v.style.filter = "invert(0.92) hue-rotate(180deg) saturate(2.4) brightness(1.05)"; return true; }
    if (nm === "RED LIGHT") { var rl = document.createElement("div"); rl.setAttribute("style", "position:fixed;inset:0;background:#c40000;z-index:99999;display:flex;align-items:center;justify-content:center;color:#fff;font-weight:900;font-size:20px;text-align:center;padding:20px"); rl.textContent = "🔴 RED LIGHT — TAP TO PUT IT OUT"; rl.addEventListener("click", function(){ rl.remove(); }); document.body.appendChild(rl); return true; }
    if (nm === "TAG SENSE") { if ("NDEFReader" in window) { try { var rd = new NDEFReader(); rd.scan().then(function(){ swStatus("Tag reader is live — hold a tag to the phone's back."); rd.onreading = function(ev){ S.tag = ev.serialNumber || "a tag"; if (tested) paintTest(); }; }).catch(function(){ swStatus("The tag reader didn't start — try the tap again."); }); } catch (e) {} return true; } return false; }
    if (nm === "WALK-THE-LINE") { if (S.heading != null) { S.line0 = S.heading; if (tested) paintTest(); if (typeof speak === "function") speak("Your line is set. Walk, and the drift reads on the card."); return true; } return false; }
    if (nm === "STEPS & PACE") { if (typeof DeviceMotionEvent !== "undefined" && DeviceMotionEvent.requestPermission) { try { DeviceMotionEvent.requestPermission(); } catch (e) {} } return false; }
    return false;
  }
  document.addEventListener("click", function(ev){
    if (ev.target && ev.target.closest && ev.target.closest("[data-start]")) return; // a START tap starts — the start wiring below owns it
    var el = ev.target && ev.target.closest ? (ev.target.closest(".sw-card") || ev.target.closest(".sw-trow")) : null;
    if (!el) return;
    var nmEl = el.querySelector(".sw-tname");
    var nm = nmEl ? nmEl.textContent.replace(/^[^A-Z]+/, "").trim() : "";
    if (nm && senseTap(nm)) return;
    if (typeof buzz === "function") buzz();
    /* Dec 30, 2026: the tap speaks the sense's NAME and its own
       registry line in DD's voice (speakParts) — never the card's
       raw screen text, and never a robot voice. */
    if (typeof speakParts === "function" && nm) {
      var rn = CARDREG[nm] || nm;
      var rr = regRes(rn);
      if (rr) {
        if (rr[0] === W) speakParts([rn, rr[1]]);
        else speakParts([rn, "Can't tell.", rr[1]]);
      }
    }
  });
  /* slot 98: the START faces — one delegated wiring for every
     panel's mic / camera start buttons, on tiles and cards alike. */
  document.addEventListener("click", function(ev){
    var b = ev.target && ev.target.closest ? ev.target.closest("[data-start]") : null;
    if (!b) return;
    if (typeof buzz === "function") buzz();
    var panel = b.closest ? b.closest(".swpanel") : null;
    if (b.getAttribute("data-start") === "mic") micStart();
    else if (b.getAttribute("data-start") === "cam") camStart(panel);
    repaintTrain();
  });

  /* slot 98: THE TEST runs itself when a senses room opens —
     the passive roads (motion, feeds, sky math) answer at once;
     roads that need the owner's own tap (mic, camera, place)
     still wait for that tap and say so on their tile. */
  var autoRanAt = 0;
  function autoTest(){
    var now = Date.now();
    if (now - autoRanAt < 15000) return;
    autoRanAt = now;
    tested = true;
    fetchFeeds();
    paintTest();
    setTimeout(paintTest, 2500);
    setTimeout(paintTest, 7000);
  }
  if (typeof window.show === "function") {
    var showBefore98 = window.show;
    window.show = function(n){
      showBefore98(n);
      if (n === "senses") setTimeout(autoTest, 350);
    };
  }
  if (document.querySelector(".screen.on .swpanel")) setTimeout(autoTest, 600);

  /* Dec 27, 2026: the SURVIVAL door's SUN MAP rides this same
     sun math (one source of truth) — exported for sv-tools.js. */
  window.DDSunAltAz = sunAltAz;
  window.DDLocalClock = utcToLocalClock;

  /* ---------- Dec 30, 2026: THE LIVE STAGE ----------
     One stage under the cards where the senses can be SEEN working
     in the hand: the eye's live picture with its brightness and
     color, the ear's live waveform drawn from the mic's own
     analyser, and a compass dial + bubble that ride the phone's
     real heading and lean. Every stroke is drawn from the live
     stream or sensor — a shut sense shows its shut face, plain. */
  var stageWave = document.querySelector(".sw-wave");
  var stageWx = stageWave ? stageWave.getContext("2d") : null;
  var waveBuf = new Uint8Array(2048);
  function paintStage(){
    var ef = document.querySelector(".sw-eyefill"), el = document.querySelector(".sw-eyeline");
    if (ef && el && S.cam.on && S.cam.lum != null) {
      ef.style.width = S.cam.lum.toFixed(0) + "%";
      el.innerHTML = "Brightness <b>" + fmt(S.cam.lum, 0) + "%</b> · the color right now " +
        '<span class="sw-swatch-inline" style="background:' + (S.cam.hex || "#000") + '"></span> ' +
        (S.cam.colorName || "") + " " + (S.cam.hex || "");
    }
    if (stageWx) {
      var w = stageWave.width, h = stageWave.height;
      stageWx.fillStyle = "#0d120e"; stageWx.fillRect(0, 0, w, h);
      if (micAn && S.mic.on) {
        try {
          micAn.getByteTimeDomainData(waveBuf);
          stageWx.strokeStyle = "#39FF14"; stageWx.lineWidth = 2; stageWx.beginPath();
          var step = Math.floor(waveBuf.length / w);
          for (var x = 0; x < w; x++) {
            var y = (1 - waveBuf[x * step] / 255) * h;
            if (x === 0) stageWx.moveTo(x, y); else stageWx.lineTo(x, y);
          }
          stageWx.stroke();
        } catch (e) {}
        var earl = document.querySelector(".sw-earline");
        if (earl) earl.innerHTML = "Level <b>" + fmt(S.mic.level, 0) + " dB</b>" +
          (S.mic.pitch ? " · loudest pitch <b>" + fmt(S.mic.pitch, 0) + " Hz</b>" : "") +
          (S.mic.band ? " · the sound leans on <b>" + S.mic.band + "</b>" : "");
      }
    }
    var ring = document.querySelector(".sw-ring2"), bub = document.querySelector(".sw-bubble"), cl = document.querySelector(".sw-compline");
    if (ring && S.heading != null) ring.style.transform = "rotate(" + (-S.heading).toFixed(0) + "deg)";
    if (bub && S.gamma != null && S.beta != null) {
      var bx = Math.max(-27, Math.min(27, S.gamma * 0.8)), by = Math.max(-27, Math.min(27, S.beta * 0.8));
      bub.style.transform = "translate(calc(-50% + " + bx.toFixed(0) + "px), calc(-50% + " + by.toFixed(0) + "px))";
    }
    if (cl && (S.heading != null || S.tilt != null)) {
      cl.innerHTML = (S.heading != null ? "Pointing <b>" + fmt(S.heading, 0) + "° " + compass(S.heading) + "</b>" : "") +
        (S.tilt != null ? (S.heading != null ? " · " : "") + "leaning <b>" + fmt(S.tilt, 0) + "°</b> off upright — lay the phone flat and the bubble comes home" : "");
    }
  }
  setInterval(paintStage, 150);

  paintCards();
  paintMoon();
  setInterval(paintMoon, 60000);
  setInterval(paintCards, 3000); /* Jan 1, 2027: the wall holds every sense now — a 3 s beat keeps it live without churning the phone */
  setInterval(function(){ if (tested) paintTest(); }, 8000);
})();
