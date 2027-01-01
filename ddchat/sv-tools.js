/* ================= SURVIVAL SENSE TOOLS (Dec 27, 2026) =================
   The SURVIVAL door's app-gated tiles used to answer a tap with a
   paragraph of words. The owner's order: "I want the senses VISIBLE
   — where you see what they're doing. Mostly the visual." So in the
   app each tile now OPENS a tool whose face is a lamp, a needle, a
   gauge, an arc — words cut down to short labels. Every tool tries
   the real hardware road FIRST (torch, compass, motion, location,
   battery, camera, magnet sensor). A road this window truly can't
   reach shows the tool's frame with an honest CAN'T TELL — never an
   invented number. Looks are looks; a reading is real or it says so. */
(function(){
  "use strict";
  function $(id){ return document.getElementById(id); }
  function el(html){ var d = document.createElement("div"); d.innerHTML = html; return d.firstElementChild; }
  function bz(){ if (typeof window.buzz === "function") window.buzz(); }
  function say(t){ if (typeof window.speak === "function") window.speak(t); }
  var POINTS = ["N","NNE","NE","ENE","E","ESE","SE","SSE","S","SSW","SW","WSW","W","WNW","NW","NNW"];
  function point(deg){ return POINTS[Math.floor((((deg % 360) + 360) % 360) / 22.5 + 0.5) % 16]; }
  function pad(n){ return (n < 10 ? "0" : "") + n; }
  function clock(d){ var h = d.getHours(); return ((h + 11) % 12 + 1) + ":" + pad(d.getMinutes()) + (h < 12 ? " AM" : " PM"); }
  function lsGet(k){ try { return localStorage.getItem("ddsv_" + k); } catch(e){ return null; } }
  function lsSet(k, v){ try { localStorage.setItem("ddsv_" + k, v); } catch(e){} }

  /* ---------- one-time styles ---------- */
  var css = [
    ".svstage{display:none;background:var(--panel);border:2px solid var(--green-bright);border-radius:18px;padding:14px 12px 16px;margin:10px 0 4px}",
    ".svstage.on{display:block}",
    ".svs-head{display:flex;align-items:center;gap:10px;margin-bottom:8px}",
    ".svs-ic{font-size:30px;line-height:1}",
    ".svs-name{font-size:20px;font-weight:800;letter-spacing:.3px;flex:1}",
    ".svs-x{background:var(--card2);width:46px;height:46px;border-radius:14px;font-size:20px;font-weight:800}",
    ".svs-big{font-size:46px;font-weight:800;text-align:center;line-height:1.1;margin:6px 0}",
    ".svs-mid{font-size:24px;font-weight:800;text-align:center;margin:4px 0}",
    ".svs-lab{font-size:14px;font-weight:700;color:var(--muted);text-align:center;letter-spacing:.6px;margin:2px 0}",
    ".svs-ct{font-size:21px;font-weight:800;color:var(--amber);text-align:center;margin:8px 0}",
    ".svs-btn{display:block;width:100%;min-height:62px;font-size:20px;font-weight:800;background:var(--card2);border-radius:16px;margin:8px 0;padding:10px}",
    ".svs-btn.green{background:var(--green)}",
    ".svs-btn.red{background:var(--red-deep)}",
    ".svs-row{display:flex;gap:10px}.svs-row .svs-btn{flex:1}",
    ".svs-in{width:100%;font-size:20px;padding:12px;border-radius:14px;border:2px solid var(--card2);background:var(--dark);color:var(--light);margin:6px 0}",
    ".svs-log{font-size:15px;color:var(--muted);text-align:center;min-height:20px;margin:4px 0;white-space:pre-line}",
    ".svs-lamp{width:190px;height:190px;border-radius:50%;margin:10px auto;background:radial-gradient(circle at 50% 42%,#3a463e,#20261f 70%);border:3px solid var(--card2);display:flex;align-items:center;justify-content:center;font-size:64px;font-weight:800;color:#101412;transition:background .05s}",
    ".svs-lamp.lit{background:radial-gradient(circle at 50% 42%,#ffffff,#ffeeb0 55%,#e8a33d 100%);border-color:var(--amber)}",
    ".svs-lampwide{width:100%;height:230px;border-radius:18px}",
    ".svs-bar{height:26px;background:var(--dark);border-radius:13px;overflow:hidden;margin:8px 0;border:2px solid var(--card2)}",
    ".svs-fill{height:100%;background:var(--green-bright);width:0%}",
    ".svs-gauge{position:relative;height:30px;background:var(--dark);border:2px solid var(--card2);border-radius:15px;margin:10px 0}",
    ".svs-mark{position:absolute;top:-6px;width:6px;height:38px;background:var(--amber);border-radius:3px}",
    ".svs-batt{height:52px;border:3px solid var(--muted);border-radius:12px;position:relative;margin:10px 4px}",
    ".svs-battfill{position:absolute;top:4px;left:4px;bottom:4px;background:var(--green-bright);border-radius:7px}",
    ".svs-bars{display:flex;gap:8px;align-items:flex-end;justify-content:center;height:120px;margin:10px 0}",
    ".svs-sbar{width:38px;background:var(--card2);border-radius:8px 8px 0 0}",
    ".svs-video{width:100%;border-radius:14px;background:#000;display:block}",
    ".svs-dot{width:26px;height:26px;border-radius:50%;display:inline-block;vertical-align:-5px;margin-right:8px}",
    ".svs-svg{display:block;margin:4px auto;max-width:100%}"
  ].join("\n");
  var st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);

  /* ---------- the stage (one panel, moved under the tapped category) ---------- */
  var stage = el('<div class="svstage" id="svStage"><div class="svs-head"><span class="svs-ic"></span><span class="svs-name"></span><button class="svs-x" aria-label="Close tool">✕</button></div><div class="svs-body"></div></div>');
  var body = stage.querySelector(".svs-body");
  var cleanups = [];
  function onCleanup(fn){ cleanups.push(fn); }
  function teardown(){
    cleanups.forEach(function(fn){ try { fn(); } catch(e){} });
    cleanups = [];
    body.innerHTML = "";
  }
  stage.querySelector(".svs-x").addEventListener("click", function(){ bz(); teardown(); stage.classList.remove("on"); });

  /* ---------- shared compass heading (one listener for every tool) ---------- */
  var HDG = { deg: null };
  function onOrient(ev){
    var h = null;
    if (typeof ev.webkitCompassHeading === "number") h = ev.webkitCompassHeading;
    else if (ev.alpha != null) h = (360 - ev.alpha) % 360;
    if (h != null && !isNaN(h)) HDG.deg = h;
  }
  window.addEventListener("deviceorientationabsolute", onOrient, true);
  window.addEventListener("deviceorientation", onOrient, true);
  function orientPermission(){
    if (typeof DeviceOrientationEvent !== "undefined" && DeviceOrientationEvent.requestPermission)
      return DeviceOrientationEvent.requestPermission().catch(function(){});
    return Promise.resolve();
  }
  function motionPermission(){
    if (typeof DeviceMotionEvent !== "undefined" && DeviceMotionEvent.requestPermission)
      return DeviceMotionEvent.requestPermission().catch(function(){});
    return Promise.resolve();
  }

  /* ---------- shared camera torch ---------- */
  function openCamStream(){
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return Promise.reject(new Error("no camera road"));
    return navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" }, audio: false });
  }
  function torchCapable(track){ try { var c = track.getCapabilities && track.getCapabilities(); return !!(c && c.torch); } catch(e){ return false; } }
  function torchSet(track, on){
    try { return track.applyConstraints({ advanced: [{ torch: !!on }] }); } catch(e){ return Promise.reject(e); }
  }
  function stopStream(s){ if (s) s.getTracks().forEach(function(t){ try { t.stop(); } catch(e){} }); }

  /* Jan 1, 2027 (owner's phone report — "the light ain't
     working"): every camera-denial face in this file used to
     give ONE fix — "tap the lock by the address bar" — but
     inside the app there IS no address bar, so the light
     dead-ended on instructions for a window he isn't in. Now
     the denial names both roads plain, and the Chrome road is
     a real tappable door (the game's proven intent:// pattern
     with the https fallback) right in the tool. The SCREEN
     road already works everywhere with no asking at all. */
  var CHROME_INTENT = "intent://dismukesrecruiting.com/ddchat/#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url=https%3A%2F%2Fdismukesrecruiting.com%2Fddchat%2F;end";
  function camOffText(tail){
    return "🔒 THE CAMERA IS OFF FOR THIS PAGE — the back light rides the camera. " +
      "GOT AN ADDRESS BAR? Tap the 🔒 lock by it → Site settings → Camera → Allow, then tap 🔦 LED LIGHT again. " +
      "NO ADDRESS BAR — you're inside the app? That window can't ask. Tap 📷 OPEN IN CHROME below — the back light works there. " +
      "Or tap " + tail + " — it works right here, no asking.";
  }
  function addChromeDoor(bodyEl){
    if (!bodyEl || bodyEl.querySelector(".svs-chromedoor")) return;
    var wrap = document.createElement("div");
    wrap.className = "svs-chromedoor";
    var b = document.createElement("button");
    b.className = "svs-btn green";
    b.style.cssText = "min-height:80px;font-size:20px;margin-top:10px;width:100%";
    b.innerHTML = "📷 OPEN IN CHROME<br><span style=\"font-size:15px\">THE BACK LIGHT WORKS THERE</span>";
    b.addEventListener("click", function(){ bz(); window.location.href = CHROME_INTENT; });
    wrap.appendChild(b);
    bodyEl.appendChild(wrap);
  }

  /* ---------- shared location ---------- */
  function getFix(){
    return new Promise(function(res, rej){
      if (!navigator.geolocation) { rej(new Error("no location road")); return; }
      navigator.geolocation.getCurrentPosition(res, rej, { enableHighAccuracy: true, timeout: 15000, maximumAge: 30000 });
    });
  }
  function haversineM(a, b, c, d){
    var R = 6371000, rad = Math.PI / 180;
    var x = (c - a) * rad, y = (d - b) * rad;
    var h = Math.sin(x / 2) * Math.sin(x / 2) + Math.cos(a * rad) * Math.cos(c * rad) * Math.sin(y / 2) * Math.sin(y / 2);
    return 2 * R * Math.asin(Math.sqrt(h));
  }
  function bearingDeg(a, b, c, d){
    var rad = Math.PI / 180, y = Math.sin((d - b) * rad) * Math.cos(c * rad);
    var x = Math.cos(a * rad) * Math.sin(c * rad) - Math.sin(a * rad) * Math.cos(c * rad) * Math.cos((d - b) * rad);
    return ((Math.atan2(y, x) / rad) + 360) % 360;
  }
  function distLabel(m){
    if (m == null || isNaN(m)) return "—";
    if (m < 1000) return Math.round(m) + " m";
    return (m / 1000).toFixed(1) + " km · " + (m / 1609.34).toFixed(1) + " mi";
  }

  /* ---------- compass dial (SVG string; needle group id fixed — one stage only) ---------- */
  function dialSvg(){
    var ticks = "", i, a, rad, x1, y1, x2, y2, big;
    for (i = 0; i < 72; i++) {
      a = i * 5; rad = a * Math.PI / 180; big = a % 30 === 0;
      x1 = 100 + 84 * Math.sin(rad); y1 = 100 - 84 * Math.cos(rad);
      x2 = 100 + (big ? 72 : 78) * Math.sin(rad); y2 = 100 - (big ? 72 : 78) * Math.cos(rad);
      ticks += '<line x1="' + x1.toFixed(1) + '" y1="' + y1.toFixed(1) + '" x2="' + x2.toFixed(1) + '" y2="' + y2.toFixed(1) + '" stroke="#A5B2A8" stroke-width="' + (big ? 2.4 : 1) + '"/>';
    }
    return '<svg class="svs-svg" width="250" height="250" viewBox="0 0 200 200">' +
      '<circle cx="100" cy="100" r="96" fill="#1E2621" stroke="#2E3B32" stroke-width="3"/>' +
      '<g class="svs-rose">' + ticks +
      '<text x="100" y="30" fill="#E8A33D" font-size="19" font-weight="800" text-anchor="middle">N</text>' +
      '<text x="174" y="107" fill="#F0F5F0" font-size="16" font-weight="800" text-anchor="middle">E</text>' +
      '<text x="100" y="184" fill="#F0F5F0" font-size="16" font-weight="800" text-anchor="middle">S</text>' +
      '<text x="26" y="107" fill="#F0F5F0" font-size="16" font-weight="800" text-anchor="middle">W</text>' +
      '<polygon points="100,44 108,100 92,100" fill="#E8A33D"/>' +
      '<polygon points="100,156 108,100 92,100" fill="#5c6a5f"/></g>' +
      '<circle cx="100" cy="100" r="7" fill="#F0F5F0"/></svg>';
  }
  function paintDial(svgEl, deg){
    var rose = svgEl.querySelector(".svs-rose");
    if (rose) rose.setAttribute("transform", "rotate(" + (-deg) + " 100 100)");
  }
  function compassFace(extraHtml){
    var wrap = el('<div><div class="svs-dialbox">' + dialSvg() + '</div>' +
      '<div class="svs-big svs-deg">—</div><div class="svs-lab">MAGNETIC · TRUE NORTH: CAN\'T TELL HERE</div>' +
      '<div class="svs-ct svs-wait" style="display:none">CAN\'T TELL<br><span style="font-size:15px;color:var(--muted)">this window hears no compass — turn the phone, or allow motion</span></div>' +
      (extraHtml || "") + '</div>');
    var degEl = wrap.querySelector(".svs-deg"), waitEl = wrap.querySelector(".svs-wait"), svg = wrap.querySelector("svg");
    var permBtn = wrap.querySelector(".svs-perm");
    var t0 = Date.now(), iv = setInterval(function(){
      if (HDG.deg != null) {
        waitEl.style.display = "none";
        if (permBtn) permBtn.style.display = "none";
        degEl.textContent = Math.round(HDG.deg) + "° " + point(HDG.deg);
        paintDial(svg, HDG.deg);
      } else if (Date.now() - t0 > 4000) {
        waitEl.style.display = "block";
      }
    }, 150);
    onCleanup(function(){ clearInterval(iv); });
    return wrap;
  }

  /* ================= BLINK LINK — talk in light ================= */
  var MORSE = { A:".-", B:"-...", C:"-.-.", D:"-..", E:".", F:"..-.", G:"--.", H:"....", I:"..", J:".---", K:"-.-", L:".-..", M:"--", N:"-.", O:"---", P:".--.", Q:"--.-", R:".-.", S:"...", T:"-", U:"..-", V:"...-", W:".--", X:"-..-", Y:"-.--", Z:"--..", "1":".----", "2":"..---", "3":"...--", "4":"....-", "5":".....", "6":"-....", "7":"--...", "8":"---..", "9":"----.", "0":"-----", ".":".-.-.-", "?":"..--..", "/":"-..-." };
  function toolBlink(bodyEl){
    /* Dec 29, 2026 (Destin's design): the person PICKS the light —
       the back LED or the front screen — from two big picture
       buttons. Nothing is picked for them and nothing swaps in
       silence: if the LED is picked and this phone won't hand
       over the back light, the face says so plain and the SCREEN
       button is right there. Before this, the tool grabbed the
       camera on open and quietly flashed the screen alone when
       the torch didn't answer — his words: "the blink link don't
       even work… it's just using the front screen." */
    bodyEl.innerHTML = '<div class="svs-lamp"></div>' +
      '<div class="svs-lab svs-mode">PICK YOUR LIGHT 👇</div>' +
      '<div class="svs-row"><button class="svs-btn svs-led" style="min-height:84px;font-size:21px">🔦<br>LED LIGHT</button>' +
      '<button class="svs-btn svs-scr" style="min-height:84px;font-size:21px">📱<br>SCREEN</button></div>' +
      '<input class="svs-in" maxlength="40" placeholder="WORDS TO FLASH">' +
      '<div class="svs-row"><button class="svs-btn green svs-send">💡 FLASH IT</button><button class="svs-btn red svs-sos">SOS</button></div>' +
      '<button class="svs-btn svs-stop">■ STOP</button>';
    var lamp = bodyEl.querySelector(".svs-lamp"), mode = bodyEl.querySelector(".svs-mode"),
        input = bodyEl.querySelector(".svs-in"), timers = [], stream = null, track = null,
        pick = null, sending = false;
    function lampOn(on, ch){
      lamp.classList.toggle("lit", on);
      lamp.textContent = on && ch ? ch : "";
      if (pick === "led" && track) torchSet(track, on).catch(function(){});
    }
    function later(fn, ms){ timers.push(setTimeout(fn, ms)); }
    function stop(){
      timers.forEach(clearTimeout); timers = []; sending = false; lampOn(false);
    }
    bodyEl.querySelector(".svs-led").addEventListener("click", function(){
      bz();
      if (pick === "led") return;
      mode.textContent = "ASKING THE PHONE FOR THE BACK LIGHT…";
      openCamStream().then(function(s){
        var tr = s.getVideoTracks()[0];
        if (tr && torchCapable(tr)) {
          stream = s; track = tr; pick = "led";
          mode.textContent = "LIGHT: 🔦 LED — THE BACK LIGHT";
          say("Back light ready.");
        } else {
          stopStream(s);
          mode.textContent = "THIS PHONE DIDN'T HAND OVER THE BACK LIGHT IN THIS WINDOW. 📱 SCREEN is the light this phone gives here — tap it. Or open this page in Chrome (door below) — Chrome usually gets the back light.";
          addChromeDoor(bodyEl);
          say("The back light could not be reached on this phone.");
        }
      }).catch(function(){
        mode.textContent = camOffText("📱 SCREEN");
        addChromeDoor(bodyEl);
        say("The camera is not allowed on this page.");
      });
    });
    bodyEl.querySelector(".svs-scr").addEventListener("click", function(){
      bz();
      if (track) { torchSet(track, false).catch(function(){}); }
      stopStream(stream); stream = null; track = null;
      pick = "screen";
      mode.textContent = "LIGHT: 📱 SCREEN";
    });
    function send(text){
      stop();
      if (!pick) { mode.textContent = "👆 PICK A LIGHT FIRST — 🔦 LED LIGHT or 📱 SCREEN"; return; }
      text = (text || "").toUpperCase().replace(/[^A-Z0-9 .?\/]/g, "");
      if (!text) { input.focus(); return; }
      sending = true; say("Flashing " + text);
      var unit = 190, t = 60;
      text.split("").forEach(function(ch){
        if (ch === " ") { t += unit * 4; return; }
        var code = MORSE[ch]; if (!code) return;
        code.split("").forEach(function(sym){
          var dur = sym === "." ? unit : unit * 3;
          later(function(){ lampOn(true, ch); }, t);
          later(function(){ lampOn(false); }, t + dur);
          t += dur + unit;
        });
        t += unit * 2;
      });
      later(function(){ sending = false; }, t);
    }
    bodyEl.querySelector(".svs-send").addEventListener("click", function(){ bz(); send(input.value); });
    bodyEl.querySelector(".svs-sos").addEventListener("click", function(){ bz(); send("SOS"); });
    bodyEl.querySelector(".svs-stop").addEventListener("click", function(){ bz(); stop(); });
    onCleanup(function(){ stop(); stopStream(stream); });
  }

  /* ================= FLASHLIGHT — a steady light that stays on =================
     Jan 1, 2027 (survival toolkit room): BLINK LINK talks in
     light, but a person in the dark first needs a plain light
     that just STAYS on. Same honest light-pick as Blink Link —
     the person picks the back LED or the screen, nothing swaps
     in silence. LED rides the camera torch where the phone
     hands it over; the screen road is a big white panel, and it
     asks the phone to stay awake while it burns. */
  function toolTorch(bodyEl){
    bodyEl.innerHTML = '<div class="svs-lamp svs-lampwide"></div>' +
      '<div class="svs-lab svs-mode">PICK YOUR LIGHT 👇</div>' +
      '<div class="svs-row"><button class="svs-btn svs-led" style="min-height:84px;font-size:21px">🔦<br>LED LIGHT</button>' +
      '<button class="svs-btn svs-scr" style="min-height:84px;font-size:21px">📱<br>SCREEN</button></div>' +
      '<button class="svs-btn green svs-toggle" style="min-height:88px;font-size:23px">💡 LIGHT ON</button>' +
      '<div class="svs-log svs-note"></div>';
    var lamp = bodyEl.querySelector(".svs-lamp"), mode = bodyEl.querySelector(".svs-mode"),
        note = bodyEl.querySelector(".svs-note"), toggle = bodyEl.querySelector(".svs-toggle");
    var stream = null, track = null, pick = null, on = false, wake = null;
    function setOn(next){
      on = next;
      lamp.classList.toggle("lit", on && pick === "screen");
      toggle.textContent = on ? "■ LIGHT OFF" : "💡 LIGHT ON";
      toggle.classList.toggle("red", on);
      toggle.classList.toggle("green", !on);
      if (pick === "led" && track) torchSet(track, on).catch(function(){});
      if (pick === "screen") {
        if (on && navigator.wakeLock && navigator.wakeLock.request) {
          navigator.wakeLock.request("screen").then(function(w){ wake = w; }).catch(function(){});
        } else if (!on && wake) { try { wake.release(); } catch(e){} wake = null; }
      }
    }
    bodyEl.querySelector(".svs-led").addEventListener("click", function(){
      bz();
      if (pick === "led") return;
      mode.textContent = "ASKING THE PHONE FOR THE BACK LIGHT…";
      openCamStream().then(function(s){
        var tr = s.getVideoTracks()[0];
        if (tr && torchCapable(tr)) {
          stream = s; track = tr; pick = "led";
          mode.textContent = "LIGHT: 🔦 LED — THE BACK LIGHT";
          note.textContent = "";
          say("Back light ready.");
        } else {
          stopStream(s);
          mode.textContent = "THIS PHONE DIDN'T HAND OVER THE BACK LIGHT IN THIS WINDOW. 📱 SCREEN is the light this phone gives here — tap it. Or open this page in Chrome (door below) — Chrome usually gets the back light.";
          addChromeDoor(bodyEl);
          say("The back light could not be reached on this phone.");
        }
      }).catch(function(){
        mode.textContent = camOffText("📱 SCREEN");
        addChromeDoor(bodyEl);
        say("The camera is not allowed on this page.");
      });
    });
    bodyEl.querySelector(".svs-scr").addEventListener("click", function(){
      bz();
      if (on) setOn(false);
      if (track) { torchSet(track, false).catch(function(){}); }
      stopStream(stream); stream = null; track = null;
      pick = "screen";
      mode.textContent = "LIGHT: 📱 SCREEN";
      note.textContent = "Turn the screen brightness all the way up for the most light.";
    });
    toggle.addEventListener("click", function(){
      bz();
      if (!pick) { mode.textContent = "👆 PICK A LIGHT FIRST — 🔦 LED LIGHT or 📱 SCREEN"; return; }
      setOn(!on);
      say(on ? "Light on." : "Light off.");
    });
    onCleanup(function(){
      if (track) torchSet(track, false).catch(function(){});
      stopStream(stream);
      if (wake) { try { wake.release(); } catch(e){} }
    });
  }

  /* ================= COMPASS ================= */
  function toolCompass(bodyEl){
    bodyEl.innerHTML = "";
    bodyEl.appendChild(compassFace('<button class="svs-btn svs-perm">🧭 TURN ON THE COMPASS</button>'));
    bodyEl.querySelector(".svs-perm").addEventListener("click", function(){ bz(); orientPermission(); });
  }

  /* ================= LIGHT COMPASS — dial + the light ================= */
  function toolLightCompass(bodyEl){
    bodyEl.innerHTML = "";
    bodyEl.appendChild(compassFace('<div class="svs-row"><button class="svs-btn svs-led" style="min-height:84px;font-size:21px">🔦<br>LED LIGHT</button>' +
      '<button class="svs-btn svs-scr" style="min-height:84px;font-size:21px">📱<br>SCREEN LIGHT</button></div>' +
      '<div class="svs-lab svs-lmode">LIGHT: OFF — PICK A LIGHT 👆</div>'));
    var ledBtn = bodyEl.querySelector(".svs-led"), scrBtn = bodyEl.querySelector(".svs-scr"), lab = bodyEl.querySelector(".svs-lmode");
    var stream = null, track = null, ledOn = false, white = false;
    function screenLight(onOff){
      white = onOff;
      document.body.style.background = onOff ? "#ffffff" : "";
      scrBtn.innerHTML = onOff ? "📱<br>SCREEN OFF" : "📱<br>SCREEN LIGHT";
      if (onOff) lab.textContent = "LIGHT: 📱 SCREEN (WHITE)";
    }
    function ledOff(sayIt){
      if (track && ledOn) torchSet(track, false).catch(function(){});
      ledOn = false;
      ledBtn.innerHTML = "🔦<br>LED LIGHT";
      if (sayIt) lab.textContent = "LIGHT: OFF";
    }
    /* Dec 29, 2026 (Destin's design): two lights, two buttons —
       the back LED or the front screen, the person's pick. The
       old single LIGHT button quietly swapped to the white
       screen whenever the torch failed; now a failed LED says
       so on its face and never swaps in silence. */
    ledBtn.addEventListener("click", function(){
      bz();
      if (ledOn) { ledOff(true); return; }
      if (track) {
        torchSet(track, true).then(function(){
          if (white) screenLight(false);
          ledOn = true; ledBtn.innerHTML = "🔦<br>LED OFF";
          lab.textContent = "LIGHT: 🔦 LED — THE BACK LIGHT";
        }).catch(function(){ lab.textContent = "THE BACK LIGHT DIDN'T ANSWER. 📱 SCREEN LIGHT is right there."; });
        return;
      }
      lab.textContent = "ASKING THE PHONE FOR THE BACK LIGHT…";
      openCamStream().then(function(s){
        var tr = s.getVideoTracks()[0];
        if (tr && torchCapable(tr)) {
          stream = s; track = tr;
          torchSet(track, true).then(function(){
            if (white) screenLight(false);
            ledOn = true; ledBtn.innerHTML = "🔦<br>LED OFF";
            lab.textContent = "LIGHT: 🔦 LED — THE BACK LIGHT";
          }).catch(function(){ lab.textContent = "THE BACK LIGHT DIDN'T ANSWER. 📱 SCREEN LIGHT is right there."; });
        } else {
          stopStream(s);
          lab.textContent = "THIS PHONE DIDN'T HAND OVER THE BACK LIGHT IN THIS WINDOW. 📱 SCREEN is the light this phone gives here — tap it. Or open this page in Chrome (door below) — Chrome usually gets the back light.";
          addChromeDoor(bodyEl);
        }
      }).catch(function(){
        lab.textContent = camOffText("📱 SCREEN LIGHT");
        addChromeDoor(bodyEl);
      });
    });
    scrBtn.addEventListener("click", function(){
      bz();
      if (white) { screenLight(false); lab.textContent = "LIGHT: OFF"; return; }
      if (ledOn) ledOff(false);
      screenLight(true);
    });
    onCleanup(function(){ if (white) screenLight(false); if (track && ledOn) torchSet(track, false).catch(function(){}); stopStream(stream); });
  }

  /* ================= HOME ARROW ================= */
  function toolHome(bodyEl){
    bodyEl.innerHTML = '<div style="text-align:center"><svg class="svs-svg svs-arrow" width="190" height="190" viewBox="0 0 200 200">' +
      '<circle cx="100" cy="100" r="94" fill="#1E2621" stroke="#2E3B32" stroke-width="3"/>' +
      '<g class="svs-ag"><polygon points="100,26 122,128 100,106 78,128" fill="#1DB954"/></g>' +
      '<circle cx="100" cy="100" r="6" fill="#F0F5F0"/></svg></div>' +
      '<div class="svs-big svs-dist">—</div><div class="svs-lab svs-amode">NO HOME SAVED</div>' +
      '<button class="svs-btn green svs-save">🏠 SAVE THIS PLACE AS HOME</button>' +
      '<div class="svs-ct svs-wait" style="display:none">CAN\'T TELL<br><span style="font-size:15px;color:var(--muted)">this window can\'t get a location fix</span></div>';
    var distEl = bodyEl.querySelector(".svs-dist"), mode = bodyEl.querySelector(".svs-amode"),
        waitEl = bodyEl.querySelector(".svs-wait"), ag = bodyEl.querySelector(".svs-ag"), watchId = null;
    var home = null;
    try { home = JSON.parse(lsGet("home") || "null"); } catch(e){}
    function paint(pos){
      if (!home || !pos) return;
      var d = haversineM(pos.coords.latitude, pos.coords.longitude, home.lat, home.lon);
      var b = bearingDeg(pos.coords.latitude, pos.coords.longitude, home.lat, home.lon);
      distEl.textContent = distLabel(d);
      var rel = HDG.deg != null ? b - HDG.deg : b;
      ag.setAttribute("transform", "rotate(" + rel + " 100 100)");
      mode.textContent = HDG.deg != null ? "HOME — FOLLOW THE ARROW" : "HOME — ARROW POINTS NORTH-UP (NO COMPASS)";
    }
    function startWatch(){
      if (!navigator.geolocation) { waitEl.style.display = "block"; return; }
      watchId = navigator.geolocation.watchPosition(function(p){ waitEl.style.display = "none"; paint(p); },
        function(){ waitEl.style.display = "block"; }, { enableHighAccuracy: true, maximumAge: 15000 });
      var iv = setInterval(function(){
        if (home && HDG.deg != null && navigator.geolocation) navigator.geolocation.getCurrentPosition(paint, function(){}, { maximumAge: 20000 });
      }, 1000);
      onCleanup(function(){ clearInterval(iv); });
    }
    if (home) { mode.textContent = "HOME SAVED — FINDING YOU…"; startWatch(); }
    bodyEl.querySelector(".svs-save").addEventListener("click", function(){
      bz();
      getFix().then(function(p){
        home = { lat: p.coords.latitude, lon: p.coords.longitude };
        lsSet("home", JSON.stringify(home));
        mode.textContent = "HOME SAVED HERE";
        say("Home saved.");
        if (watchId == null) startWatch(); else paint(p);
      }).catch(function(){ waitEl.style.display = "block"; });
    });
    onCleanup(function(){ if (watchId != null && navigator.geolocation) navigator.geolocation.clearWatch(watchId); });
  }

  /* ================= SUN MAP — the sun's whole day ================= */
  /* Sun math rides senses-web.js's own export when it loaded; the
     compact copy below is the same published approximation, used
     only if that file did not load — same math, never invented. */
  function sunCalc(date, lat, lon){
    if (window.DDSunAltAz) return window.DDSunAltAz(date, lat, lon);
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
    var t = doy + (hrs - lngHour) / 24;
    var M = (0.9856 * t) - 3.289;
    var L = (M + 1.916 * Math.sin(M * rad) + 0.020 * Math.sin(2 * M * rad) + 282.634) % 360;
    var RA = Math.atan(0.91764 * Math.tan(L * rad)) / rad;
    RA = (RA + (Math.floor(L / 90) * 90 - Math.floor(RA / 90) * 90)) / 15;
    var sinDec = 0.39782 * Math.sin(L * rad), cosDec = Math.cos(Math.asin(sinDec));
    var rsH = riseSet(true), ssH = riseSet(false);
    var noonUTC = (rsH != null && ssH != null) ? (rsH + ssH) / 2 : 12 - lngHour;
    var H = ((hrs - noonUTC) * 15) % 360;
    if (H > 180) H -= 360; if (H < -180) H += 360;
    var sinAlt = sinDec * Math.sin(lat * rad) + cosDec * Math.cos(lat * rad) * Math.cos(H * rad);
    var alt = Math.asin(sinAlt) / rad;
    var cosAz = (sinDec - sinAlt * Math.sin(lat * rad)) / (Math.cos(alt * rad) * Math.cos(lat * rad));
    cosAz = Math.max(-1, Math.min(1, cosAz));
    var az = Math.acos(cosAz) / rad;
    if (H > 0) az = 360 - az;
    return { alt: alt, az: az, sunrise: rsH, sunset: ssH };
  }
  function localClock(utcH){
    if (utcH == null || isNaN(utcH)) return "—";
    if (window.DDLocalClock) return window.DDLocalClock(utcH);
    var d = new Date(); d.setUTCHours(Math.floor(utcH), Math.round((utcH % 1) * 60), 0, 0);
    return clock(d);
  }
  function toolSun(bodyEl){
    bodyEl.innerHTML = '<div class="svs-sunbox"></div><div class="svs-big svs-read">—</div>' +
      '<button class="svs-btn green svs-find">📍 FIND ME</button>' +
      '<div class="svs-ct svs-wait" style="display:none">CAN\'T TELL<br><span style="font-size:15px;color:var(--muted)">the sun\'s road needs your place — allow location</span></div>';
    var box = bodyEl.querySelector(".svs-sunbox"), read = bodyEl.querySelector(".svs-read"), waitEl = bodyEl.querySelector(".svs-wait");
    function paint(lat, lon){
      var now = new Date(), cur = sunCalc(now, lat, lon);
      var W = 320, Hh = 200, horizon = 148, pts = "", i, hh, s, x, y;
      for (i = 0; i <= 48; i++) {
        hh = i / 2;
        var d = new Date(now.getFullYear(), now.getMonth(), now.getDate(), Math.floor(hh), (hh % 1) * 60);
        var dd = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate(), d.getHours(), d.getMinutes()));
        s = sunCalc(dd, lat, lon);
        x = 10 + (hh / 24) * (W - 20);
        y = horizon - Math.max(-18, Math.min(75, s.alt)) / 75 * (horizon - 18);
        pts += (i === 0 ? "M" : "L") + x.toFixed(1) + "," + y.toFixed(1) + " ";
      }
      var nx = 10 + ((now.getHours() + now.getMinutes() / 60) / 24) * (W - 20);
      var ny = horizon - Math.max(-18, Math.min(75, cur.alt)) / 75 * (horizon - 18);
      var up = cur.alt >= 0;
      box.innerHTML = '<svg class="svs-svg" width="320" height="200" viewBox="0 0 320 200">' +
        '<rect x="0" y="' + horizon + '" width="320" height="' + (Hh - horizon) + '" fill="#141a16"/>' +
        '<line x1="0" y1="' + horizon + '" x2="320" y2="' + horizon + '" stroke="#A5B2A8" stroke-width="2"/>' +
        '<path d="' + pts + '" fill="none" stroke="#E8A33D" stroke-width="3"/>' +
        '<circle cx="' + nx.toFixed(1) + '" cy="' + ny.toFixed(1) + '" r="11" fill="' + (up ? "#FFD75E" : "#5c6a5f") + '" stroke="#101412" stroke-width="2"/>' +
        '<text x="12" y="192" fill="#A5B2A8" font-size="13">↑ ' + localClock(cur.sunrise) + '</text>' +
        '<text x="308" y="192" fill="#A5B2A8" font-size="13" text-anchor="end">↓ ' + localClock(cur.sunset) + '</text></svg>';
      read.textContent = up ? Math.round(cur.alt) + "° UP · " + point(cur.az) : "BELOW THE HORIZON";
      say(up ? "The sun is " + Math.round(cur.alt) + " degrees up." : "The sun is below the horizon.");
    }
    function find(){
      getFix().then(function(p){ waitEl.style.display = "none"; paint(p.coords.latitude, p.coords.longitude); })
        .catch(function(){ waitEl.style.display = "block"; });
    }
    bodyEl.querySelector(".svs-find").addEventListener("click", function(){ bz(); find(); });
    find();
  }

  /* ================= STORM WATCH — flash to thunder, timed by your tap ================= */
  function toolStorm(bodyEl){
    bodyEl.innerHTML = '<div class="svs-big svs-dist">⛈</div>' +
      '<div class="svs-lab svs-state">TAP FLASH WHEN YOU SEE IT</div>' +
      '<div class="svs-gauge"><div class="svs-mark" style="left:0%;display:none"></div></div>' +
      '<div class="svs-row"><button class="svs-btn green svs-flash" style="min-height:84px;font-size:22px">⚡ SAW THE FLASH</button>' +
      '<button class="svs-btn svs-bang" style="min-height:84px;font-size:22px">🔊 HEARD THE THUNDER</button></div>' +
      '<div class="svs-mid svs-lean"></div><div class="svs-log svs-hist"></div>';
    var distEl = bodyEl.querySelector(".svs-dist"), state = bodyEl.querySelector(".svs-state"),
        mark = bodyEl.querySelector(".svs-mark"), leanEl = bodyEl.querySelector(".svs-lean"), hist = bodyEl.querySelector(".svs-hist");
    var t0 = null, tick = null, strikes = [];
    function stopTick(){ if (tick) { clearInterval(tick); tick = null; } }
    bodyEl.querySelector(".svs-flash").addEventListener("click", function(){
      bz(); stopTick(); t0 = Date.now();
      state.textContent = "COUNTING… TAP THUNDER WHEN YOU HEAR IT";
      tick = setInterval(function(){ distEl.textContent = ((Date.now() - t0) / 1000).toFixed(1) + "s"; }, 100);
      say("Flash seen. Counting.");
    });
    bodyEl.querySelector(".svs-bang").addEventListener("click", function(){
      bz();
      if (t0 == null) { state.textContent = "TAP FLASH FIRST — THEN THUNDER"; return; }
      stopTick();
      var sec = (Date.now() - t0) / 1000; t0 = null;
      var m = sec * 343;
      strikes.push(m); if (strikes.length > 4) strikes.shift();
      distEl.textContent = distLabel(m);
      mark.style.display = "block";
      mark.style.left = "calc(" + Math.min(97, m / 20000 * 100) + "% - 3px)";
      state.textContent = "SOUND CRAWLS — LIGHT IS INSTANT. THE GAP IS THE DISTANCE.";
      if (strikes.length >= 2) {
        var a = strikes[strikes.length - 2], b = strikes[strikes.length - 1];
        leanEl.textContent = b < a * 0.85 ? "⬇ CLOSING IN" : b > a * 1.15 ? "⬆ MOVING OFF" : "➡ HOLDING";
      }
      hist.textContent = strikes.map(function(s){ return distLabel(s); }).join("  ·  ");
      say("Thunder. The storm is about " + distLabel(m) + " away.");
    });
    onCleanup(stopTick);
  }

  /* ================= RAIN GLASS — the barometer ================= */
  function toolRain(bodyEl){
    function arcPath(cx, cy, r, a0, a1){
      var p = function(a){ var r2 = a * Math.PI / 180; return (cx + r * Math.cos(r2)).toFixed(1) + "," + (cy + r * Math.sin(r2)).toFixed(1); };
      return "M" + p(a0) + " A" + r + "," + r + " 0 0 1 " + p(a1);
    }
    bodyEl.innerHTML = '<svg class="svs-svg" width="280" height="180" viewBox="0 0 280 180">' +
      '<path d="' + arcPath(140, 150, 105, 180, 240) + '" fill="none" stroke="#4a7fb5" stroke-width="17"/>' +
      '<path d="' + arcPath(140, 150, 105, 240, 300) + '" fill="none" stroke="#A5B2A8" stroke-width="17"/>' +
      '<path d="' + arcPath(140, 150, 105, 300, 360) + '" fill="none" stroke="#E8A33D" stroke-width="17"/>' +
      '<text x="48" y="60" fill="#F0F5F0" font-size="15" font-weight="800">RAIN</text>' +
      '<text x="140" y="26" fill="#F0F5F0" font-size="15" font-weight="800" text-anchor="middle">CHANGE</text>' +
      '<text x="232" y="60" fill="#F0F5F0" font-size="15" font-weight="800">FAIR</text>' +
      '<g class="svs-needle"><polygon points="140,58 145,150 135,150" fill="#F0F5F0"/></g>' +
      '<circle cx="140" cy="150" r="8" fill="#F0F5F0"/></svg>' +
      '<div class="svs-big svs-hpa">—</div><div class="svs-mid svs-trend"></div>' +
      '<div class="svs-ct svs-wait">CAN\'T TELL<br><span style="font-size:15px;color:var(--muted)">this window hears no pressure sensor</span></div>';
    var hpaEl = bodyEl.querySelector(".svs-hpa"), trendEl = bodyEl.querySelector(".svs-trend"),
        waitEl = bodyEl.querySelector(".svs-wait"), needle = bodyEl.querySelector(".svs-needle");
    function paintTrend(){
      var hist = [];
      try { hist = JSON.parse(lsGet("press") || "[]"); } catch(e){}
      if (hist.length < 2) { trendEl.textContent = "TREND: STILL LEARNING"; return; }
      var first = hist[0], last = hist[hist.length - 1], hrs = (last.t - first.t) / 3600000;
      if (hrs < 0.75) { trendEl.textContent = "TREND: STILL LEARNING"; return; }
      var per3 = (last.p - first.p) / hrs * 3;
      trendEl.textContent = per3 < -1.6 ? "⬇ FALLING — RAIN LEANS IN" : per3 > 1.6 ? "⬆ RISING — FAIR LEANS IN" : "➡ STEADY";
    }
    function paint(p){
      /* Dec 29, 2026: Chrome's PressureSensor is the COMPUTER's
         pressure, not the air's — its readings carry no numeric
         pressure at all. A reading that isn't a number is no
         reading: the CAN'T TELL face stays up, nothing NaN-born
         is ever painted. */
      if (typeof p !== "number" || isNaN(p)) { waitEl.style.display = "block"; return; }
      hpaEl.textContent = Math.round(p) + " hPa";
      var ang = Math.max(-88, Math.min(88, (p - 1000) / 50 * 88));
      needle.setAttribute("transform", "rotate(" + ang + " 140 150)");
      waitEl.style.display = "none";
      paintTrend();
    }
    var sensor = null;
    try {
      if ("PressureSensor" in window) {
        sensor = new PressureSensor({ frequency: 1 });
        sensor.addEventListener("reading", function(){
          paint(sensor.pressure);
          var hist = [];
          try { hist = JSON.parse(lsGet("press") || "[]"); } catch(e){}
          if (!hist.length || Date.now() - hist[hist.length - 1].t > 600000) {
            hist.push({ t: Date.now(), p: sensor.pressure });
            hist = hist.filter(function(h){ return Date.now() - h.t < 86400000; });
            lsSet("press", JSON.stringify(hist));
          }
        });
        sensor.addEventListener("error", function(){ waitEl.style.display = "block"; });
        sensor.start();
      }
    } catch(e){ sensor = null; }
    onCleanup(function(){ if (sensor) try { sensor.stop(); } catch(e){} });
  }

  /* ================= POWER CLOCK — the battery's slope ================= */
  function toolPower(bodyEl){
    bodyEl.innerHTML = '<div class="svs-batt"><div class="svs-battfill"></div></div>' +
      '<div class="svs-big svs-pct">—</div><div class="svs-mid svs-est"></div><div class="svs-lab svs-note"></div>' +
      '<div class="svs-ct svs-wait" style="display:none">CAN\'T TELL<br><span style="font-size:15px;color:var(--muted)">this window can\'t read the battery</span></div>';
    var fill = bodyEl.querySelector(".svs-battfill"), pct = bodyEl.querySelector(".svs-pct"),
        est = bodyEl.querySelector(".svs-est"), note = bodyEl.querySelector(".svs-note"), waitEl = bodyEl.querySelector(".svs-wait");
    if (!navigator.getBattery) { waitEl.style.display = "block"; return; }
    navigator.getBattery().then(function(b){
      function sample(){
        var hist = [];
        try { hist = JSON.parse(lsGet("batt") || "[]"); } catch(e){}
        hist.push({ t: Date.now(), lvl: b.level, chg: b.charging });
        hist = hist.slice(-40);
        lsSet("batt", JSON.stringify(hist));
        return hist;
      }
      function paint(){
        var lv = Math.round(b.level * 100);
        fill.style.width = "calc(" + lv + "% - 8px)";
        fill.style.background = lv <= 20 ? "var(--red)" : "var(--green-bright)";
        pct.textContent = lv + "%" + (b.charging ? " ⚡" : "");
        var hist = sample();
        if (b.charging) {
          est.textContent = (b.chargingTime && isFinite(b.chargingTime)) ? "FULL IN ABOUT " + Math.round(b.chargingTime / 3600 * 10) / 10 + " H" : "CHARGING";
          note.textContent = "";
          return;
        }
        var run = hist.filter(function(h){ return !h.chg; });
        if (run.length >= 2) {
          var f = run[0], l = run[run.length - 1], span = (l.t - f.t) / 1000, drop = f.lvl - l.lvl;
          if (span >= 180 && drop >= 0.01) {
            var hrsLeft = l.lvl / (drop / (span / 3600));
            var hh = Math.floor(hrsLeft), mm = Math.round((hrsLeft - hh) * 60);
            est.textContent = "ABOUT " + hh + " H " + pad(mm) + " M LEFT";
            note.textContent = "A LEAN FROM THE SLOPE — NOT A PROMISE";
            return;
          }
        }
        est.textContent = "STILL LEARNING THE SLOPE";
        note.textContent = "KEEP IT OPEN — THE SLOPE SHOWS ITSELF";
      }
      paint();
      b.addEventListener("levelchange", paint);
      b.addEventListener("chargingchange", paint);
      var iv = setInterval(paint, 60000);
      onCleanup(function(){ clearInterval(iv); b.removeEventListener("levelchange", paint); b.removeEventListener("chargingchange", paint); });
    }).catch(function(){ waitEl.style.display = "block"; });
  }

  /* ================= SIGNAL TOUCH — the radio, honestly ================= */
  function toolSignal(bodyEl){
    var bars = "", i;
    for (i = 1; i <= 5; i++) bars += '<div class="svs-sbar" style="height:' + (i * 22) + 'px"></div>';
    var conn = (navigator.connection && navigator.connection.effectiveType) ? navigator.connection.effectiveType.toUpperCase() : null;
    bodyEl.innerHTML = '<div class="svs-bars">' + bars + '</div>' +
      '<div class="svs-ct">CAN\'T TELL</div>' +
      '<div class="svs-lab">THIS WINDOW CAN\'T READ THE RADIO' + (conn ? '<br>RIDING A ' + conn + ' WAVE — THE WAVE KIND IS ALL IT CAN SEE' : '') + '</div>';
  }

  /* ================= NIGHT WATCH — the eye in the dark ================= */
  function toolNight(bodyEl){
    bodyEl.innerHTML = '<video class="svs-video" playsinline muted style="display:none"></video>' +
      '<canvas width="96" height="72" style="display:none"></canvas>' +
      '<div class="svs-mid" style="margin-top:10px"><span class="svs-dot" style="background:#5c6a5f"></span><span class="svs-state">OPENING THE EYE…</span></div>' +
      '<button class="svs-btn green svs-open">👁 OPEN THE EYE</button>' +
      '<div class="svs-log svs-events"></div>' +
      '<div class="svs-ct svs-wait" style="display:none">CAN\'T TELL<br><span style="font-size:15px;color:var(--muted)">the camera would not open in this window</span></div>';
    var video = bodyEl.querySelector(".svs-video"), cv = bodyEl.querySelector("canvas"),
        dot = bodyEl.querySelector(".svs-dot"), state = bodyEl.querySelector(".svs-state"),
        events = bodyEl.querySelector(".svs-events"), waitEl = bodyEl.querySelector(".svs-wait");
    var stream = null, iv = null, prev = null, prevMean = null, lastEvent = 0, log = [];
    function note(txt){
      log.unshift(clock(new Date()) + " — " + txt);
      log = log.slice(0, 5);
      events.textContent = log.join("\n");
    }
    function setState(color, txt){ dot.style.background = color; state.textContent = txt; }
    function start(){
      openCamStream().then(function(s){
        stream = s; video.srcObject = s; video.style.display = "block"; video.play();
        setState("#1DB954", "ALL QUIET");
        var cx = cv.getContext("2d", { willReadFrequently: true });
        iv = setInterval(function(){
          if (video.readyState < 2) return;
          cx.drawImage(video, 0, 0, 96, 72);
          var d = cx.getImageData(0, 0, 96, 72).data, n = 96 * 72, i, sum = 0, diff = 0;
          var lum = new Float32Array(n);
          for (i = 0; i < n; i++) { var L = 0.299 * d[i * 4] + 0.587 * d[i * 4 + 1] + 0.114 * d[i * 4 + 2]; lum[i] = L; sum += L; if (prev) diff += Math.abs(L - prev[i]); }
          var mean = sum / n;
          if (prev) {
            var md = diff / n, now = Date.now();
            if (now - lastEvent > 2000) {
              if (md > 9) { setState("#D93A2B", "MOVEMENT — THE PICTURE CHANGED"); note("MOVEMENT"); lastEvent = now; }
              else if (prevMean != null && Math.abs(mean - prevMean) > 14) { setState("#E8A33D", "LIGHT CHANGED"); note("LIGHT CHANGED"); lastEvent = now; }
              else setState("#1DB954", "ALL QUIET");
            }
          }
          prevMean = mean; prev = lum;
        }, 600);
      }).catch(function(){ waitEl.style.display = "block"; setState("#5c6a5f", "THE EYE IS SHUT"); });
    }
    bodyEl.querySelector(".svs-open").addEventListener("click", function(){ bz(); start(); });
    onCleanup(function(){ if (iv) clearInterval(iv); stopStream(stream); });
  }

  /* ================= QUAKE SENSE — the seismograph ================= */
  function toolQuake(bodyEl){
    bodyEl.innerHTML = '<canvas class="svs-svg" width="320" height="110" style="background:#141a16;border-radius:12px"></canvas>' +
      '<div class="svs-big svs-now">—</div><div class="svs-lab">SHAKE RIGHT NOW · m/s²</div>' +
      '<div class="svs-mid svs-max">HARDEST BUMP: —</div>' +
      '<button class="svs-btn svs-perm">🌎 TURN ON MOTION</button>' +
      '<div class="svs-ct svs-wait" style="display:none">CAN\'T TELL<br><span style="font-size:15px;color:var(--muted)">this window hears no motion — allow motion, then tap again</span></div>';
    var cv = bodyEl.querySelector("canvas"), cx = cv.getContext("2d"),
        nowEl = bodyEl.querySelector(".svs-now"), maxEl = bodyEl.querySelector(".svs-max"), waitEl = bodyEl.querySelector(".svs-wait");
    var buf = [], max = 0, seen = false, t0 = Date.now();
    function onMotion(ev){
      var a = ev.accelerationIncludingGravity;
      if (!a || a.x == null) return;
      seen = true; waitEl.style.display = "none";
      var m = Math.sqrt(a.x * a.x + a.y * a.y + a.z * a.z);
      var dev = Math.abs(m - 9.81);
      buf.push(dev); if (buf.length > 160) buf.shift();
      nowEl.textContent = dev.toFixed(1);
      if (dev > max) { max = dev; maxEl.textContent = "HARDEST BUMP: " + max.toFixed(1) + " · " + clock(new Date()); if (dev > 3.5) say("Bump! " + max.toFixed(1)); }
      cx.clearRect(0, 0, 320, 110);
      cx.strokeStyle = "#2E3B32"; cx.beginPath(); cx.moveTo(0, 55); cx.lineTo(320, 55); cx.stroke();
      cx.strokeStyle = "#1DB954"; cx.lineWidth = 2; cx.beginPath();
      buf.forEach(function(v, i){ var x = i * 2, y = 55 - Math.min(52, v * 9); if (i === 0) cx.moveTo(x, y); else cx.lineTo(x, y); });
      cx.stroke(); cx.lineWidth = 1;
    }
    window.addEventListener("devicemotion", onMotion);
    var permBtn = bodyEl.querySelector(".svs-perm");
    var seenIv = setInterval(function(){ if (seen && permBtn) { permBtn.style.display = "none"; clearInterval(seenIv); } }, 400);
    onCleanup(function(){ clearInterval(seenIv); });
    var chk = setTimeout(function(){ if (!seen) waitEl.style.display = "block"; }, 4000);
    bodyEl.querySelector(".svs-perm").addEventListener("click", function(){ bz(); motionPermission(); });
    onCleanup(function(){ window.removeEventListener("devicemotion", onMotion); clearTimeout(chk); });
  }

  /* ================= METAL SENSE — watch the field bend ================= */
  function toolMetal(bodyEl){
    bodyEl.innerHTML = '<div class="svs-big svs-ut">—</div><div class="svs-lab">EARTH\'S FIELD · µT</div>' +
      '<div class="svs-gauge"><div class="svs-fill svs-mfill" style="width:0%"></div><div class="svs-mark svs-base" style="display:none"></div></div>' +
      '<div class="svs-mid svs-bend"></div>' +
      '<button class="svs-btn green svs-cal">🧲 CALIBRATE — AWAY FROM METAL</button>' +
      '<div class="svs-ct svs-wait">CAN\'T TELL<br><span style="font-size:15px;color:var(--muted)">this window hears no magnet sensor</span></div>';
    var ut = bodyEl.querySelector(".svs-ut"), fill = bodyEl.querySelector(".svs-mfill"),
        base = bodyEl.querySelector(".svs-base"), bend = bodyEl.querySelector(".svs-bend"), waitEl = bodyEl.querySelector(".svs-wait");
    var sensor = null, baseline = null, cur = null;
    function paint(v){
      cur = v;
      ut.textContent = Math.round(v);
      fill.style.width = Math.min(100, v / 120 * 100) + "%";
      waitEl.style.display = "none";
      if (baseline != null) {
        base.style.display = "block";
        base.style.left = "calc(" + Math.min(97, baseline / 120 * 100) + "% - 3px)";
        var dev = Math.abs(v - baseline);
        bend.textContent = dev > 12 ? "⚠ FIELD BENDING — METAL NEAR" : "FIELD STEADY";
        bend.style.color = dev > 12 ? "var(--amber)" : "";
      }
    }
    try {
      if ("Magnetometer" in window) {
        sensor = new Magnetometer({ frequency: 10 });
        sensor.addEventListener("reading", function(){ paint(Math.sqrt(sensor.x * sensor.x + sensor.y * sensor.y + sensor.z * sensor.z)); });
        sensor.addEventListener("error", function(){ waitEl.style.display = "block"; });
        sensor.start();
      }
    } catch(e){ sensor = null; }
    bodyEl.querySelector(".svs-cal").addEventListener("click", function(){ bz(); if (cur != null) { baseline = cur; paint(cur); say("Calibrated."); } });
    onCleanup(function(){ if (sensor) try { sensor.stop(); } catch(e){} });
  }

  /* ================= the registry + the door ================= */
  var TOOLS = {
    "BLINK LINK": toolBlink,
    "FLASHLIGHT": toolTorch,
    "COMPASS": toolCompass,
    "LIGHT COMPASS": toolLightCompass,
    "HOME ARROW": toolHome,
    "SUN MAP": toolSun,
    "STORM WATCH": toolStorm,
    "RAIN GLASS": toolRain,
    "POWER CLOCK": toolPower,
    "SIGNAL TOUCH": toolSignal,
    "NIGHT WATCH": toolNight,
    "QUAKE SENSE": toolQuake,
    "METAL SENSE": toolMetal
  };
  window.DDSvTool = {
    open: function(name, icon, anchor){
      var fn = TOOLS[name];
      if (!fn) return false;
      teardown();
      stage.querySelector(".svs-ic").textContent = icon || "";
      stage.querySelector(".svs-name").textContent = name;
      if (anchor && anchor.parentNode) anchor.parentNode.insertBefore(stage, anchor.nextSibling);
      else if (!stage.parentNode) { var sv = $("scr-survival"); if (sv) sv.appendChild(stage); }
      stage.classList.add("on");
      fn(body);
      setTimeout(function(){ stage.scrollIntoView({ block: "nearest" }); }, 60);
      return true;
    },
    /* Dec 29, 2026: the survival item page's BACK runs this —
       the tool's own cleanups fire (camera off, timers dead)
       and the stage leaves the page with its person. */
    close: function(){
      teardown();
      stage.classList.remove("on");
      if (stage.parentNode) stage.parentNode.removeChild(stage);
    }
  };
})();
