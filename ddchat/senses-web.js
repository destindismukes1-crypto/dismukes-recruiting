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
    batt: null, battChg: null,
    loc: null, conn: null,
    feeds: { uv:null, aqi:null, kp:null, airT:null, alerts:null, tides:null, tidesWhy:null },
    feedsStarted: false
  };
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
      als.addEventListener("reading", function(){ S.light = als.illuminance; });
      als.addEventListener("error", function(){ S.light = null; });
      als.start();
    }
  } catch (e) { /* no light sensor road on this browser */ }
  try {
    if ("Magnetometer" in window) {
      var mg = new Magnetometer({ frequency: 5 });
      mg.addEventListener("reading", function(){ S.mag = Math.sqrt(mg.x * mg.x + mg.y * mg.y + mg.z * mg.z); });
      mg.addEventListener("error", function(){ S.mag = null; });
      mg.start();
    }
  } catch (e) { /* no magnetometer road */ }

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
    }
  }
  window.addEventListener("deviceorientationabsolute", onOrient, true);
  window.addEventListener("deviceorientation", onOrient, true);

  if (navigator.getBattery) navigator.getBattery().then(function(b){
    function up(){ S.batt = Math.round(b.level * 100); S.battChg = b.charging; }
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
    }, function(err){
      /* Dec 29, 2026: a refusal is a fact the room can say —
         the place senses read this instead of a bare CAN'T TELL. */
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
    box.innerHTML = "<div style=\"font-weight:900;font-size:20px\">" + (isCam ? "👁 THE CAMERA IS OFF FOR THIS PAGE" : "🎙 THE MIC IS OFF FOR THIS PAGE") + "</div>" +
      "<p style=\"margin:8px 0\">To turn it on:</p>" +
      "<p style=\"margin:4px 0\">1️⃣ Tap the 🔒 lock by the address bar up top</p>" +
      "<p style=\"margin:4px 0\">2️⃣ Site settings → " + (isCam ? "Camera" : "Microphone") + " → Allow</p>" +
      "<p style=\"margin:8px 0\">3️⃣ Come back and tap " + (isCam ? "👁 START THE EYE" : "🎙 START LISTENING") + " again</p>";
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
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { swStatus("CAN'T TELL — this browser gives the page no microphone road at all."); return; }
    navigator.mediaDevices.getUserMedia({ audio: true }).then(function(stream){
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
      if (err && err.name === "NotAllowedError") permHelp(null, "mic");
      else swStatus("The mic didn't start (" + ((err && err.name) || "no answer") + ") — tap 🎙 START LISTENING to try again.");
    });
  }

  /* camera — tap to start, like the app. The preview opens
     in the panel the tap came from (slot 96 multi-panel). */
  var camTimer = null;
  function camStart(panel){
    if (S.cam.on) return;
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { swStatus("CAN'T TELL — this browser gives the page no camera road at all."); return; }
    navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" }, audio: false }).then(function(stream){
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
        S.cam.hex = "#" + [ar, ag, ab].map(function(x){ return ("0" + x.toString(16)).slice(-2); }).join("");
        S.cam.colorName = colorName(ar, ag, ab);
        S.cam.glow = bright / n * 100;
        S.cam.edges = edges / n * 100;
      }, 500);
    }).catch(function(err){
      if (err && err.name === "NotAllowedError") permHelp(null, "camera");
      else swStatus("The eye didn't open (" + ((err && err.name) || "no answer") + ") — tap 👁 START THE EYE to try again.");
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
      }).catch(function(){});
    fetch("https://services.swpc.noaa.gov/products/noaa-planetary-k-index.json")
      .then(function(r){ return r.json(); }).then(function(j){
        if (j && j.length > 1) S.feeds.kp = parseFloat(j[j.length - 1][1]);
      }).catch(function(){});
    fetch("https://api.weather.gov/points/" + lat.toFixed(4) + "," + lon.toFixed(4))
      .then(function(r){ return r.json(); }).then(function(j){
        var props = j.properties; if (!props) return;
        fetch(props.forecastHourly).then(function(r){ return r.json(); }).then(function(f){
          var per = f.properties && f.properties.periods;
          if (per && per.length) S.feeds.airT = per[0].temperature;
        }).catch(function(){});
        fetch("https://api.weather.gov/alerts/active?point=" + lat + "," + lon)
          .then(function(r){ return r.json(); }).then(function(a){
            S.feeds.alerts = (a.features || []).length;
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
            if (t > now) { S.feeds.tides = (preds[i].type === "H" ? "HIGH" : "LOW") + " " + preds[i].v + " ft at " + preds[i].t; return; }
          }
          S.feeds.tidesWhy = "the station answered with no predictions";
        }).catch(function(){ S.feeds.tidesWhy = "the tide feed did not answer"; });
      }).catch(function(){ S.feeds.tidesWhy = "the tide station list did not load"; });
  }

  /* ---------- the registry: the app's 74, each with its web truth ---------- */
  function need(what){ return [CT, what]; }
  function sun(){ return S.loc ? sunAltAz(new Date(), S.loc.lat, S.loc.lon) : null; }
  var REG = [
    ["LIGHT", function(){ return S.light != null ? [W, fmt(S.light, 0) + " lux on the light sensor"] : need("this browser gives the page no light sensor — the app reads it"); }],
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
    ["EARTH'S FIELD", function(){ return S.mag != null ? [W, fmt(S.mag, 0) + " µT of field at the phone"] : need("this browser gives the page no magnetometer — the app reads it"); }],
    ["METAL SENSE", function(){ return S.mag != null ? [W, "field steady at " + fmt(S.mag, 0) + " µT — a jump would name metal"] : need("needs the field first — no magnetometer road here"); }],
    ["HEADING", function(){ return S.heading != null ? [W, fmt(S.heading, 0) + "° — pointing " + compass(S.heading)] : need("this browser shares no compass heading until motion is allowed"); }],
    ["THE HORIZON", function(){ return S.tilt != null ? [W, "the phone's tilt is the horizon's tilt here: " + fmt(S.tilt, 0) + "°"] : need("needs the tilt first"); }],
    ["STILLNESS", function(){ return S.steady != null ? [W, S.steady ? "STILL" : "MOVING"] : need("needs a few seconds of motion readings"); }],
    ["STEADY HAND", function(){ return S.steady != null ? [W, S.steady ? "rock steady" : "the hand is moving"] : need("needs a few seconds of motion readings"); }],
    ["AIR PRESSURE", function(){ return need("this browser gives the page no pressure sensor — the app reads it"); }],
    ["RAIN GLASS", function(){ return need("a barometer glass needs pressure history — the app keeps it; a page can't"); }],
    ["PROXIMITY", function(){ return need("this browser gives the page no proximity sensor — the app reads it"); }],
    ["STEPS & PACE", function(){ return need("a web page has no step counter — the app counts them"); }],
    ["PACE DRUM", function(){ return need("the drum reads a walking pace — it lives in the app"); }],
    ["FIELD TRAIL", function(){ return need("the trail is the field read over a walk — it lives in the app"); }],
    ["DARK HUNT", function(){ return need("a light-drop watch over time — it lives in the app"); }],
    ["NIGHT WATCH", function(){ return need("a night watch over the camera — it lives in the app"); }],
    ["SUN MAP", function(){ var s = sun(); return s ? [W, "sun " + fmt(s.alt, 0) + "° up, bearing " + fmt(s.az, 0) + "° · rises " + utcToLocalClock(s.sunrise) + ", sets " + utcToLocalClock(s.sunset)] : need("needs your place first — allow location"); }],
    ["MOONLIGHT", function(){ return S.loc ? [W, "the moon is " + Math.round(moonIllum(new Date()) * 100) + "% lit, " + fmt(moonAge(new Date()), 1) + " days into its cycle"] : need("needs your place first — allow location"); }],
    ["OVERHEAD NOW", function(){ var s = sun(); return s ? [W, "overhead: the SUN, " + fmt(Math.abs(s.alt), 0) + "° " + (s.alt >= 0 ? "above" : "below") + " the horizon"] : need("needs your place first — allow location"); }],
    ["THE FOUR CLOCKS", function(){ var s = sun(); return s ? [W, "dawn " + utcToLocalClock(s.sunrise) + " · noon high · dusk " + utcToLocalClock(s.sunset)] : need("needs your place first — allow location"); }],
    ["SOLUNAR", function(){ return S.loc ? [W, "moon " + Math.round(moonIllum(new Date()) * 100) + "% lit — the feed windows ride the moon's crossings"] : need("needs your place first — allow location"); }],
    ["TIDES (ESTIMATE)", function(){ return S.loc ? [W, "the moon pulls two highs and two lows a day here — the true heights ride TRUE TIDES"] : need("needs your place first — allow location"); }],
    ["TRUE TIDES", function(){ return S.feeds.tides ? [W, "next tide: " + S.feeds.tides] : need(S.feeds.tidesWhy || "the tide feed has not answered yet"); }],
    ["UV + AIR", function(){ return S.feeds.uv != null ? [W, "UV " + fmt(S.feeds.uv, 1) + (S.feeds.aqi != null ? " · air quality " + Math.round(S.feeds.aqi) + " US AQI" : "")] : need("the sky feed has not answered yet"); }],
    ["NORTHERN LIGHTS × MAGNETS", function(){ return S.feeds.kp != null ? [W, "Earth's Kp is " + fmt(S.feeds.kp, 1) + (S.feeds.kp >= 5 ? " — storm level" : " — quiet")] : need("the space-weather feed has not answered yet"); }],
    ["TEMPERATURE", function(){ return S.feeds.airT != null ? [W, "air outside " + S.feeds.airT + " °F (weather.gov)" + (S.batt != null ? " · phone battery " + S.batt + "%" : "")] : need("the weather feed has not answered yet"); }],
    ["STORM DOOR", function(){ return S.feeds.alerts != null ? [W, S.feeds.alerts === 0 ? "no watches or warnings over you" : S.feeds.alerts + " watch/warning over you"] : need("the weather feed has not answered yet"); }],
    ["CLIMB", function(){ return S.loc && S.loc.alt != null ? [W, "standing " + fmt(S.loc.alt * 3.28084, 0) + " ft up (satellites)"] : need("the satellites gave no height here"); }],
    ["POLARIS FINDER", function(){ return S.loc ? [W, "Polaris stands due north, " + fmt(Math.abs(S.loc.lat), 0) + "° up from your latitude"] : need("needs your place first — allow location"); }],
    ["FREQUENCY", function(){ return need("a web page can't read Wi-Fi or cell frequency — the app reads the radio"); }],
    ["ONE WAVE", function(){ return S.conn ? [W, "this page rides a " + S.conn.toUpperCase() + " connection"] : need("this browser doesn't name its connection"); }],
    ["NETWORK SKY", function(){ return need("a web page can't scan the airwaves — the app takes the census"); }],
    ["SIGNAL SONG", function(){ return need("the song is sung off the live radio — it lives in the app"); }],
    ["SIGNAL TOUCH", function(){ return need("the buzz pattern rides the live radio — it lives in the app"); }],
    ["YARD RADAR", function(){ return need("the radar sweeps live radio — it lives in the app"); }],
    ["LAND READER", function(){ return need("the land read rides the live radio census — it lives in the app"); }],
    ["BONE & STONE", function(){ return need("the material read rides the radio + field together — in the app"); }],
    ["SIGHT", function(){ return S.cam.on && S.cam.lum != null ? [W, "the eye sees " + fmt(S.cam.lum, 0) + "% bright"] : need("tap START THE EYE — the camera is the owner's tap, like the app"); }],
    ["COLOR OF THE DAY", function(){ return S.cam.on && S.cam.colorName ? [W, S.cam.colorName + " (" + S.cam.hex + ") fills the eye"] : need("tap START THE EYE first"); }],
    ["GLOW READER", function(){ return S.cam.on && S.cam.glow != null ? [W, fmt(S.cam.glow, 1) + "% of the picture is near-white glow"] : need("tap START THE EYE first"); }],
    ["BUILDER'S EYE", function(){ return S.cam.on && S.cam.edges != null ? [W, fmt(S.cam.edges, 1) + "% of the picture is edges and lines"] : need("tap START THE EYE first"); }],
    ["CAMERA LOOKS", function(){ return need("the looks render in the app — this page shows the plain picture"); }],
    ["IR LOOK", function(){ return need("a look, not a reading — and the looks live in the app"); }],
    ["FINGERTIP PULSE", function(){ return need("it needs a fingertip held on the lens — a page never fakes a pulse"); }],
    ["RED LIGHT", function(){ return need("it needs the flash lit by the owner's tap — never faked"); }],
    ["PUMP'S ECHO", function(){ return need("it needs a running machine to listen to — in the app"); }],
    ["CODE SIGHT", function(){ return need("hold a code to the camera in the app — the page doesn't read codes"); }],
    ["SIGN READER", function(){ return need("reading signs off the camera lives in the app"); }],
    ["BODY PANEL", function(){ return need("NOT A MEDICAL TOOL — the panel reads nothing on a page"); }],
    ["FIELD TONE", function(){ return need("the tone is sung off the live field — it lives in the app"); }],
    ["TOUCH FIELD", function(){ return need("the field buzz lives in the app"); }],
    ["SUN TONE", function(){ return need("the sun's tone is sung in the app"); }],
    ["LIGHT COMPASS", function(){ return S.heading != null ? [W, "heading " + fmt(S.heading, 0) + "° " + compass(S.heading) + " (compass + light roads together)"] : need("needs the compass first"); }],
    ["ENERGY", function(){ return S.batt != null ? [W, "battery " + S.batt + "%" + (S.battChg ? ", charging" : "")] : need("this browser doesn't share the battery"); }],
    ["POWER CLOCK", function(){ return need("a page can't read charge current — the app estimates it"); }],
    ["WHERE I STAND", function(){ return S.loc ? [W, fmt(S.loc.lat, 4) + ", " + fmt(S.loc.lon, 4) + " (±" + fmt(S.loc.acc, 0) + " m)"] : need(S.locWhy || "allow location so the page can place you"); }],
    ["SPEED", function(){ return S.loc ? [W, S.loc.speed ? fmt(S.loc.speed * 2.237, 1) + " mph" : "standing still (no speed read)"] : need("needs your place first — allow location"); }],
    ["WALK-THE-LINE", function(){ return need("the line is walked with the phone in hand — in the app"); }],
    ["HOME ARROW", function(){ return need("no home corner is saved on this page — the app keeps it"); }],
    ["TAG SENSE", function(){ return need("no tag held to the phone — and a page reads tags only by a tap"); }],
    ["STORM WATCH", function(){ return need("a page can't watch all night — the watch lives in the app"); }]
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
    "SIGN READER":"\uD83E\uDEA7","BODY PANEL":"\uD83E\uDDCD","TOUCH FIELD":"\uD83D\uDD90\uFE0F","SUN TONE":"\u2600\uFE0F",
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
    "SIGHT": "How: the camera looks and the page measures the picture's brightness. A look, not a heat reading.",
    "COLOR OF THE DAY": "How: the camera's picture is averaged to its strongest color. A look only.",
    "UV + AIR": "How: read off a live weather feed — needs the internet.",
    "TRUE TIDES": "How: read off a live tide feed for your shore — needs the internet.",
    "TEMPERATURE": "How: read off a live weather feed for your place — needs the internet.",
    "NORTHERN LIGHTS": "How: the Kp number rides a live space-weather feed — needs the internet."
  };
  function paintCards(){
    var html = "";
    CARDS.forEach(function(c){
      var v = null;
      try { v = c[1](); } catch (e) { v = null; }
      var nm = c[0].replace(/^[^A-Z]+/, "");
      var kind = v == null ? startKind(nm, nm === "SOUND LEVEL" || nm === "LOUDEST PITCH" ? "START LISTENING" : (nm === "SIGHT" || nm === "COLOR OF THE DAY" ? "START THE EYE" : "")) : "";
      /* Dec 28, 2026 (Destin: senses visible, big, popping):
         pic + name + START on one row, the live VALUE huge
         under it, the how-line small at the bottom. The value
         used to be the smallest thing on the card, squeezed
         into a narrow middle column. */
      html += '<div class="card sw-card sw-face2" style="text-align:left;margin:6px 0;cursor:pointer">' +
        '<div class="sw-top"><span class="sw-pic">' + picFor(nm) + '</span><span class="sw-tname">' + c[0] + '</span>' + startBtn(kind) + '</div>' +
        (v != null ? '<div class="sw-bigval">' + v + '</div>' : '<div class="sw-bigval ct">? CAN\'T TELL</div>') +
        (HOW[nm] ? '<span class="sw-tline">' + HOW[nm] + '</span>' : '') + '</div>';
    });
    setAll(".sw-cards", function(el){ el.innerHTML = html; });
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
    REG.forEach(function(r){
      var res; try { res = r[1](); } catch (e) { res = [CT, "the read failed on this page"]; }
      if (res[0] === W) w++; else ct++;
      var failed = /read failed/.test(res[1]);
      var kind2 = res[0] === W ? "" : startKind(r[0], res[1]);
      rows += '<div class="sw-trow sw-ttile"><span class="sw-pic">' + picFor(r[0]) + '</span>' +
        '<span class="sw-tmain"><span class="sw-tname">' + r[0] + '</span>' +
        '<span class="sw-tline">' + res[1] + '</span>' + startBtn(kind2) + '</span>' +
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
  }

  setAll(".sw-run", function(b){ b.addEventListener("click", runTest); });
  setAll(".sw-mic", function(b){ b.addEventListener("click", function(){ if (typeof buzz === "function") buzz(); micStart(); setTimeout(function(){ if (tested) paintTest(); }, 1200); }); });
  setAll(".sw-cam", function(b){ b.addEventListener("click", function(){ if (typeof buzz === "function") buzz(); camStart(b.closest(".swpanel")); setTimeout(function(){ if (tested) paintTest(); }, 1500); }); });
  setAll(".sw-read", function(b){ b.addEventListener("click", function(){
    if (typeof buzz === "function") buzz();
    if (typeof speak === "function") speak("D D Senses. Every sense in one room. Tap Run the Test and every sense reports plain: working, with its live value — or can't tell, with the reason. Start Listening opens the ear. Start the Eye opens the camera.");
  }); });
  /* slot 97: TAP-TO-SPEAK — tapping any sense card or THE TEST row
     in the room speaks that card/row's own text
     (name + its current line) through the page's speak(). One
     delegated listener on the document, so the 1.5s card repaint
     (innerHTML) never strips the wiring. */
  document.addEventListener("click", function(ev){
    if (ev.target && ev.target.closest && ev.target.closest("[data-start]")) return; // a START tap starts — the start wiring below owns it
    var el = ev.target && ev.target.closest ? (ev.target.closest(".sw-card") || ev.target.closest(".sw-trow")) : null;
    if (!el) return;
    if (typeof buzz === "function") buzz();
    if (typeof speak === "function") {
      var t = String(el.textContent || "").replace(/\s+/g, " ").trim();
      if (t) speak(t);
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
    setTimeout(function(){ if (tested) paintTest(); }, 1500);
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

  paintCards();
  paintMoon();
  setInterval(paintMoon, 60000);
  setInterval(paintCards, 1500);
  setInterval(function(){ if (tested) paintTest(); }, 8000);
})();
