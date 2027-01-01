/* DD Chat TABLES — SEE IT WORK layer (prepared Jan 1, 2027).
   Owner's order: the Tables room gets the senses treatment —
   "showing you when you're in there how it works. Not just
   emoji and some words." Every table in the room gains a
   working demonstration box:
   - pieces with a real live input (the microphone) run LIVE;
   - pieces with a real live door elsewhere in DD Chat (the
     Wi-Fi bands, visible light) get a button that walks there;
   - every other piece gets a runnable in-page demonstration
     built only from the table's own bundled published data
     (window.DD_TABLES) and real math — nothing faked, nothing
     fetched, no dead controls. Where the browser can't do a
     thing, the box says so in plain words.
   ADDITIVE ONLY: this file touches no existing element's
   behavior; it appends demo boxes and listens. Every builder
   is wrapped so one failure can never break the room. */
(function(){
  "use strict";
  var D = window.DD_TABLES;
  if (!D) return;
  function $(id){ return document.getElementById(id); }
  function el(tag, cls, txt){ var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function say(t){ try { if (typeof speak === "function") speak(t); } catch(e){} }
  function bz(){ try { if (typeof buzz === "function") buzz(); } catch(e){} }
  function nav(name){ var b = document.querySelector('[data-nav="' + name + '"]'); if (b) b.click(); }
  function box(head, teach){
    var b = el("div", "tlbox");
    b.appendChild(el("div", "tlhead", head));
    if (teach) b.appendChild(el("p", "tlteach", teach));
    return b;
  }
  function chip(label, fn){
    var c = el("button", "tlchip", label);
    c.addEventListener("click", function(){ bz(); fn(); });
    return c;
  }

  /* ---------- injected styles (square demo boxes) ---------- */
  try {
    var st = el("style");
    st.textContent =
      ".tlbox{border:2px solid var(--amber,#f5a623);border-radius:14px;padding:12px;margin:14px 0;background:rgba(255,255,255,.04)}" +
      ".tlhead{font-weight:900;font-size:17px;letter-spacing:.4px;margin-bottom:6px}" +
      ".tlteach{font-size:15px;line-height:1.45;margin:0 0 10px;white-space:pre-line}" +
      ".tlchip{display:inline-block;margin:3px;padding:9px 12px;border-radius:10px;border:2px solid var(--amber,#f5a623);background:transparent;color:inherit;font-weight:800;font-size:15px;cursor:pointer}" +
      ".tlchip.sel{background:var(--amber,#f5a623);color:#111}" +
      ".tlcv{display:block;width:100%;max-width:340px;margin:8px auto;border-radius:10px;background:#0b1020}" +
      ".tlread{font-size:16px;line-height:1.5;white-space:pre-line;margin-top:8px}" +
      ".tlrow{display:flex;flex-wrap:wrap;gap:2px;justify-content:center}" +
      ".ptcell.tldim{opacity:.18}" +
      ".tlbig{font-size:30px;font-weight:900;text-align:center}" +
      "input.tlrange{width:100%;margin:10px 0}";
    document.head.appendChild(st);
  } catch(e){}

  /* ---------- CPU mercy (Jan 1, 2027 — TABLES TAP FIX) ----------
     The demo animations below used to repaint forever, even with
     their table scrolled far off screen — three endless paint
     loops taxing the same weak processor that has to answer a
     man's taps. Now a loop only paints while its own canvas is
     actually on screen; off screen it sleeps and checks back a
     few times a second. Same pictures, same motion — the loops
     just stop eating taps they are not part of. */
  var tlWatch = (function(){
    if (!("IntersectionObserver" in window)) return function(){ return true; };
    var seen = new Map();
    var io = new IntersectionObserver(function(es){
      es.forEach(function(e){ seen.set(e.target, e.isIntersecting); });
    }, { rootMargin: "60px" });
    return function(elm){
      if (!seen.has(elm)) { seen.set(elm, false); io.observe(elm); }
      return !!seen.get(elm);
    };
  })();

  /* ================= PERIODIC TABLE =================
     Shows how the table works three ways:
     1) FAMILY LIGHT-UP — tap a family, its members stay lit
        and the rest dim: the table's colors ARE the families.
     2) IN YOUR LIFE — lights only the elements a person meets
        every day (the data's own meetEveryday flags).
     3) BUILD THE ATOM — for the tapped element, draws its
        electrons in their shells (standard teaching fill
        order; the electron COUNT is always exact). */
  try {
    var ptPanel = $("tp-periodic"), ptCard = $("ptCard");
    if (ptPanel && ptCard) {
      var ptBox = box("▶ SEE IT WORK — THE TABLE IS FAMILIES",
        "The colors are not decoration — each color is one family, kin by how their atoms behave. Tap a family and watch its members stay lit across the whole table.");
      var famRow = el("div", "tlrow");
      var lifeBtn = chip("🏠 ONLY WHAT'S IN YOUR LIFE", function(){
        clearPtDim(); lifeBtn.classList.add("sel");
        document.querySelectorAll(".ptcell").forEach(function(c){
          var i = parseInt(c.getAttribute("data-el"), 10);
          if (!D.meetEveryday[i]) c.classList.add("tldim");
        });
        ptRead("Lit up: only the elements you meet every day — in your body, your food, your tools, your phone. The rest of the table is real too; it just doesn't come to your house.");
      });
      var allBtn = chip("🌍 THE WHOLE TABLE", function(){ clearPtDim(); allBtn.classList.add("sel"); ptRead("All 118 elements lit — the whole table."); });
      function clearPtDim(){
        document.querySelectorAll(".ptcell.tldim").forEach(function(c){ c.classList.remove("tldim"); });
        famRow.querySelectorAll(".tlchip").forEach(function(c){ c.classList.remove("sel"); });
        lifeBtn.classList.remove("sel"); allBtn.classList.remove("sel");
      }
      D.familyNames.forEach(function(fn, fi){
        famRow.appendChild(chip(fn.toUpperCase(), function(){
          clearPtDim();
          document.querySelectorAll(".ptcell").forEach(function(c){
            var i = parseInt(c.getAttribute("data-el"), 10);
            if (D.families[i] !== fi) c.classList.add("tldim");
          });
          var n = D.families.filter(function(f){ return f === fi; }).length;
          ptRead(fn + " — " + n + " elements lit. Kin by behavior: they react alike, bond alike, and sit together on the table for that reason.");
        }));
      });
      ptBox.appendChild(famRow);
      var btnRow = el("div", "tlrow"); btnRow.appendChild(lifeBtn); btnRow.appendChild(allBtn);
      ptBox.appendChild(btnRow);
      var ptReadEl = el("div", "tlread", "Tap a family above — or tap any element on the table and its atom gets built below.");
      ptBox.appendChild(ptReadEl);
      function ptRead(t){ ptReadEl.textContent = t; }
      /* atom builder */
      ptBox.appendChild(el("div", "tlhead", "⚛️ BUILD THE ATOM"));
      ptBox.appendChild(el("p", "tlteach", "Tap any element on the table. Its atom is drawn here: the middle holds its protons (that count IS the element), and its electrons ride in shells — filled in the standard teaching order. A few heavy elements shuffle an electron or two between shells; the counts are always exact. Neutrons change by isotope — that's the Isotopes table's story."));
      var atomCv = el("canvas", "tlcv"); atomCv.width = 340; atomCv.height = 340;
      ptBox.appendChild(atomCv);
      var atomRead = el("div", "tlread", "No element picked yet — tap one on the table.");
      ptBox.appendChild(atomRead);
      ptCard.parentNode.insertBefore(ptBox, ptCard.nextSibling);
      var AUF = [["1s",2,1],["2s",2,2],["2p",6,2],["3s",2,3],["3p",6,3],["4s",2,4],["3d",10,3],["4p",6,4],["5s",2,5],["4d",10,4],["5p",6,5],["6s",2,6],["4f",14,4],["5d",10,5],["6p",6,6],["7s",2,7],["5f",14,5],["6d",10,6],["7p",6,7]];
      function shellsFor(z){
        var left = z, byShell = {}, order = [];
        for (var k = 0; k < AUF.length && left > 0; k++){
          var take = Math.min(AUF[k][1], left), sh = AUF[k][2];
          if (!(sh in byShell)) { byShell[sh] = 0; order.push(sh); }
          byShell[sh] += take; left -= take;
        }
        return order.sort(function(a,b){ return a-b; }).map(function(s){ return byShell[s]; });
      }
      function drawAtom(i){
        var z = i + 1, shells = shellsFor(z);
        var ctx = atomCv.getContext("2d"); if (!ctx) return;
        ctx.clearRect(0, 0, 340, 340);
        var cx = 170, cy = 170, maxR = 150, step = maxR / Math.max(shells.length, 1);
        ctx.strokeStyle = "rgba(255,255,255,.35)"; ctx.lineWidth = 1.5;
        shells.forEach(function(n, si){
          var r = step * (si + 1) * 0.92 + 14;
          ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
          ctx.fillStyle = "#7fd4ff";
          for (var e2 = 0; e2 < n; e2++){
            var a = (Math.PI * 2) * (e2 / n) - Math.PI / 2;
            ctx.beginPath(); ctx.arc(cx + r * Math.cos(a), cy + r * Math.sin(a), 4.5, 0, Math.PI * 2); ctx.fill();
          }
        });
        ctx.fillStyle = D.familyColors[D.families[i]] || "#f5a623";
        ctx.beginPath(); ctx.arc(cx, cy, 26, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#111"; ctx.font = "900 17px sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
        ctx.fillText(D.symbols[i], cx, cy - 8);
        ctx.font = "800 12px sans-serif";
        ctx.fillText(z + " p", cx, cy + 11);
        atomRead.textContent = D.names[i] + " — " + z + " protons, " + z + " electrons in " + shells.length + " shell" + (shells.length > 1 ? "s" : "") + " (" + shells.join(" · ") + "). Change the proton count and it stops being " + D.names[i] + " at all — that is what an element IS.";
      }
      document.addEventListener("click", function(ev){
        var c = ev.target && ev.target.closest ? ev.target.closest(".ptcell") : null;
        if (c) drawAtom(parseInt(c.getAttribute("data-el"), 10));
      });
      var cb2 = $("ptCarbonBtn");
      if (cb2) cb2.addEventListener("click", function(){ drawAtom(5); });
    }
  } catch(e){}

  /* ================= SPECTRUM TABLE =================
     Shows the wave itself: an animated drawing whose
     wavelength follows the band picked — long slow waves at
     the radio end, tight fast waves at the gamma end. The
     drawing compares the bands; the real numbers stay on
     each band's own card. Bands with a live door in DD Chat
     (Wi-Fi -> FREE WAVES, visible light -> SENSES) get a
     button that walks to the live room. */
  try {
    var spPanel = $("tp-spectrum"), spFace = $("spFace");
    if (spPanel && spFace) {
      var spBox = box("▶ SEE IT WORK — THE WAVE ITSELF",
        "Every band on this table is the same kind of wave — only its length changes. Tap a band below and its wave is drawn here: radio waves sprawl, gamma waves are packed tight. Drawn to compare the bands, not to scale — the true numbers are on each band's card.");
      var spCv = el("canvas", "tlcv"); spCv.width = 340; spCv.height = 120;
      spBox.appendChild(spCv);
      var spRead = el("div", "tlread", "No band picked yet — tap one below.");
      spBox.appendChild(spRead);
      var spLive = el("div", "tlrow");
      spBox.appendChild(spLive);
      spFace.parentNode.insertBefore(spBox, spFace.nextSibling);
      /* screen wavelength per band, log-spaced across the 11
         bands (pixels per full wave) — comparison only. */
      var SP_WL = [340, 300, 262, 226, 205, 190, 158, 118, 82, 46, 22];
      var SP_LIVE = { 3: ["waves", "📡 SEE THIS ONE LIVE — FREE WAVES reads the Wi-Fi and radio waves around this phone right now."],
                      4: ["waves", "📡 SEE THIS ONE LIVE — FREE WAVES reads this band around this phone right now."],
                      5: ["waves", "📡 SEE THIS ONE LIVE — FREE WAVES reads this band around this phone right now."],
                      7: ["senses", "👁️ SEE THIS ONE LIVE — the SENSES room's sight door reads the light falling on this phone right now."] };
      var spBand = -1, spPhase = 0;
      function spDraw(){
        if (!tlWatch(spCv)) { setTimeout(function(){ requestAnimationFrame(spDraw); }, 350); return; }
        var ctx = spCv.getContext("2d"); if (!ctx) return;
        ctx.clearRect(0, 0, 340, 120);
        ctx.strokeStyle = "rgba(255,255,255,.25)";
        ctx.beginPath(); ctx.moveTo(0, 60); ctx.lineTo(340, 60); ctx.stroke();
        if (spBand < 0) { requestAnimationFrame(spDraw); return; }
        var wl = SP_WL[spBand];
        ctx.strokeStyle = "#7fd4ff"; ctx.lineWidth = 3; ctx.beginPath();
        for (var x = 0; x <= 340; x += 2){
          var y = 60 + 34 * Math.sin((x / wl) * Math.PI * 2 + spPhase);
          if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.stroke();
        spPhase += 0.02 + (10 - spBand) * 0.012; /* higher bands wiggle faster — comparison only */
        requestAnimationFrame(spDraw);
      }
      requestAnimationFrame(spDraw);
      document.addEventListener("click", function(ev){
        var r = ev.target && ev.target.closest ? ev.target.closest(".bandrow") : null;
        if (!r) return;
        var i = parseInt(r.getAttribute("data-band"), 10);
        spBand = i;
        var nm = r.querySelector("span:nth-child(2)");
        spRead.textContent = (nm ? nm.textContent : "Band " + (i + 1)) + " — watch the wave above. " +
          (i <= 2 ? "Long and lazy — a wave like this can sprawl wider than a town." :
           i <= 6 ? "Middle-length — the waves your house and phone talk on." :
           i === 7 ? "The one sliver your eyes are built for — every color lives in this band." :
                     "Short and fierce — packed so tight the wave is smaller than an atom is wide.");
        spLive.innerHTML = "";
        if (SP_LIVE[i]) {
          (function(dest, label){
            spLive.appendChild(chip(label.split(" — ")[0], function(){ nav(dest); }));
            spLive.appendChild(el("p", "tlteach", label));
          })(SP_LIVE[i][0], SP_LIVE[i][1]);
        }
      });
    }
  } catch(e){}

  /* ================= TABLE x COMBINE =================
     Shows the meeting: the two picked elements stand on a
     stage as chips; when they meet, the product they make
     appears between them. The verdict itself still comes
     from the room's own answer card (real bundled chemistry,
     or its plain NO CARD) — the stage only shows it. */
  try {
    var cbAns = $("cbAnswer"), cbA = $("cbA"), cbB = $("cbB"), cbGo = $("cbGo");
    if (cbAns && cbA && cbB && cbGo) {
      var cbBox = box("▶ SEE IT WORK — WATCH THEM MEET",
        "Pick two elements above and tap the green button. The two stand here face to face — and what they make, when the table truly knows, appears between them.");
      var stage = el("div", "tlrow");
      var chipA = el("span", "tlchip"), chipB = el("span", "tlchip"), plus = el("span", "tlchip", "+"), arrow = el("span", "tlchip", "→"), chipP = el("span", "tlchip");
      chipP.classList.add("sel");
      stage.appendChild(chipA); stage.appendChild(plus); stage.appendChild(chipB); stage.appendChild(arrow); stage.appendChild(chipP);
      cbBox.appendChild(stage);
      cbBox.appendChild(el("p", "tlteach", "The famous nine meetings — one tap each:"));
      var CB_PROD = { "11-17": "🧂 TABLE SALT", "1-8": "💧 WATER", "8-26": "🟠 RUST", "6-8": "💨 CARBON DIOXIDE", "1-17": "🧪 HYDROCHLORIC ACID", "8-20": "🧱 QUICKLIME", "29-30": "🎺 BRASS", "24-26": "🔪 STAINLESS STEEL", "8-14": "🏖️ SILICA — SAND & GLASS" };
      var quick = el("div", "tlrow");
      Object.keys(CB_PROD).forEach(function(k){
        var p = k.split("-"), z1 = +p[0], z2 = +p[1];
        quick.appendChild(chip(D.symbols[z1 - 1] + " + " + D.symbols[z2 - 1], function(){
          cbA.value = String(z1 - 1); cbB.value = String(z2 - 1); cbGo.click();
        }));
      });
      cbBox.appendChild(quick);
      cbAns.parentNode.insertBefore(cbBox, cbAns.nextSibling);
      function paintStage(){
        var z1 = parseInt(cbA.value, 10) + 1, z2 = parseInt(cbB.value, 10) + 1;
        chipA.textContent = D.symbols[z1 - 1] + " · " + D.names[z1 - 1];
        chipB.textContent = D.symbols[z2 - 1] + " · " + D.names[z2 - 1];
        var key = Math.min(z1, z2) + "-" + Math.max(z1, z2);
        var ans = cbAns.textContent || "";
        if (CB_PROD[key] && z1 !== z2) chipP.textContent = CB_PROD[key];
        else if (ans.indexOf("FAMILY RULE") === 0) chipP.textContent = "📜 THE FAMILY RULE BELOW";
        else chipP.textContent = "❓ THE TABLE DOESN'T GUESS";
      }
      cbGo.addEventListener("click", function(){ setTimeout(paintStage, 30); });
      cbA.addEventListener("change", paintStage);
      cbB.addEventListener("change", paintStage);
      paintStage();
    }
  } catch(e){}

  /* ================= shelf demo helpers ================= */
  function shelfBox(key, head, teach){
    var sec = $("shelf-sec-" + key);
    if (!sec) return null;
    var b = box(head, teach);
    var headEl = sec.querySelector(".wallhead");
    if (headEl && headEl.nextSibling) sec.insertBefore(b, headEl.nextSibling);
    else sec.insertBefore(b, sec.firstChild);
    return b;
  }

  /* ================= ISOTOPES =================
     1) THE VALLEY, DRAWN — every stable isotope in the data
        plotted as a dot: protons across, neutrons up. The
        band the dots make IS the valley of stability.
     2) CARBON-14 DECAY, RUN — 1,000 atoms; each tap steps
        5,730 years and half of what is left decays, exactly
        the published half-life math. */
  try {
    var isoBox = shelfBox("iso", "▶ SEE IT WORK — THE VALLEY AND THE CLOCK",
      "Top drawing: every stable isotope in this table, plotted by its protons and neutrons — the narrow band they make is the valley of stability. Below it: carbon-14's clock, run by your own tap.");
    if (isoBox) {
      var vCv = el("canvas", "tlcv"); vCv.width = 340; vCv.height = 240;
      isoBox.appendChild(vCv);
      (function drawValley(){
        var ctx = vCv.getContext("2d"); if (!ctx) return;
        ctx.clearRect(0, 0, 340, 240);
        ctx.strokeStyle = "rgba(255,255,255,.3)"; ctx.lineWidth = 1;
        ctx.strokeRect(28, 8, 304, 210);
        ctx.fillStyle = "rgba(255,255,255,.75)"; ctx.font = "11px sans-serif"; ctx.textAlign = "left";
        ctx.fillText("neutrons ↑", 32, 20);
        ctx.textAlign = "right"; ctx.fillText("protons →", 328, 232);
        ctx.fillStyle = "#7fd4ff";
        var maxZ = 92, maxN = 150;
        for (var z = 1; z <= 92; z++){
          var st = D.nuStable[z - 1]; if (!st) continue;
          st.split(",").forEach(function(m){
            var A = parseInt(m, 10), N = A - z;
            var x = 28 + (z / maxZ) * 304, y = 218 - (N / maxN) * 210;
            ctx.fillRect(x - 1.5, y - 1.5, 3, 3);
          });
        }
      })();
      isoBox.appendChild(el("div", "tlhead", "⏳ RUN THE CARBON-14 CLOCK"));
      isoBox.appendChild(el("p", "tlteach", "1,000 carbon-14 atoms. Half-life 5,730 years: every tap, 5,730 years pass and half of what is left is gone — never all of it, always half. That steady halving is the whole clock that dates old wood and bone."));
      var dCv = el("canvas", "tlcv"); dCv.width = 340; dCv.height = 190;
      isoBox.appendChild(dCv);
      var dRead = el("div", "tlread", "");
      var dRow = el("div", "tlrow");
      var atoms = [], years = 0;
      function resetDecay(){
        atoms = []; years = 0;
        for (var i = 0; i < 1000; i++) atoms.push(1);
        paintDecay();
      }
      function paintDecay(){
        var ctx = dCv.getContext("2d"); if (!ctx) return;
        ctx.clearRect(0, 0, 340, 190);
        var alive = 0;
        atoms.forEach(function(a, i){
          var x = 8 + (i % 40) * 8.2, y = 8 + Math.floor(i / 40) * 7.2;
          ctx.fillStyle = a ? "#ffd54f" : "rgba(255,255,255,.14)";
          ctx.fillRect(x, y, 5, 5);
          if (a) alive++;
        });
        dRead.textContent = years.toLocaleString("en-US") + " years passed · " + alive + " of 1,000 atoms left (" + (alive / 10).toFixed(1) + "%)." +
          (alive <= 125 && alive > 0 ? " Three halvings gone — a sample this old reads about " + years.toLocaleString("en-US") + " years since the living thing died." : "");
      }
      dRow.appendChild(chip("⏩ STEP 5,730 YEARS", function(){
        years += 5730;
        var aliveIdx = [];
        atoms.forEach(function(a, i){ if (a) aliveIdx.push(i); });
        var half = Math.floor(aliveIdx.length / 2);
        for (var k = 0; k < half; k++) atoms[aliveIdx[k]] = 0;
        paintDecay();
      }));
      dRow.appendChild(chip("↺ START OVER", resetDecay));
      isoBox.appendChild(dRow);
      isoBox.appendChild(dRead);
      resetDecay();
    }
  } catch(e){}

  /* ================= DEEP TIME =================
     THE ONE-YEAR SQUEEZE — Earth's whole 4,600 million years
     pressed into one calendar year; each period's start lands
     on its true date in that year (real math from the table's
     own published start ages). */
  try {
    var deepBox = shelfBox("deep", "▶ SEE IT WORK — ONE YEAR FOR THE WHOLE EARTH",
      "Press all of Earth's story into a single year: the Earth forms on January 1, and today is December 31 at midnight. Tap a chip — its true start date in that squeezed year shows how late (or early) it really came.");
    if (deepBox) {
      var dRead2 = el("div", "tlread", "Tap a period chip.");
      var dRow2 = el("div", "tlrow");
      var MONTHS = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
      var DAYS = [31,28,31,30,31,30,31,31,30,31,30,31];
      function squeeze(startMya){
        var frac = (4600 - startMya) / 4600; /* 0 = Earth's birth, 1 = today */
        var day = Math.min(364, Math.floor(frac * 365)), m = 0;
        while (day >= DAYS[m]) { day -= DAYS[m]; m++; }
        return MONTHS[m] + " " + (day + 1);
      }
      D.dtNames.forEach(function(nm, i){
        dRow2.appendChild(chip(nm.replace(" Period", "").replace(" Era", "").replace(" Eon", ""), function(){
          var t = nm + " began " + Number(D.dtStart[i]).toLocaleString("en-US") + " million years ago. In the one-year squeeze: " + squeeze(D.dtStart[i]) + ". " + D.dtLine[i];
          dRead2.textContent = t; say(t);
        }));
      });
      deepBox.appendChild(dRow2);
      deepBox.appendChild(dRead2);
      deepBox.appendChild(el("p", "tlteach", "Feel that squeeze: everything with shells, legs and eyes arrives after mid-November — and human beings show up in the last hours of December 31. That lateness IS deep time."));
    }
  } catch(e){}

  /* ================= STARS =================
     THE DIAGRAM, DRAWN — the published Hertzsprung-Russell
     chart itself: heat runs right-to-left (as published),
     brightness climbs; the seven classes plotted on the main
     sequence with the Sun marked. Tap a class point to hear
     its card. Positions follow the published diagram's
     pattern; the Sun's facts are the card's own. */
  try {
    var starBox = shelfBox("stars", "▶ SEE IT WORK — THE STAR CHART, DRAWN",
      "Astronomers sort every star on this one chart: how hot across, how bright up. Most stars — ours too — live on the long diagonal, the main sequence. Tap a plotted class.");
    if (starBox) {
      var hCv = el("canvas", "tlcv"); hCv.width = 340; hCv.height = 260;
      starBox.appendChild(hCv);
      var hRead = el("div", "tlread", "The Sun is marked ☀ — class G, dead middle. Not the biggest, not the brightest: a plain middle star, which is exactly why it lasts.");
      starBox.appendChild(hRead);
      var PTS = [];
      (function drawHR(){
        var ctx = hCv.getContext("2d"); if (!ctx) return;
        ctx.clearRect(0, 0, 340, 260);
        ctx.strokeStyle = "rgba(255,255,255,.3)"; ctx.strokeRect(30, 10, 290, 220);
        ctx.fillStyle = "rgba(255,255,255,.7)"; ctx.font = "11px sans-serif"; ctx.textAlign = "left";
        ctx.fillText("brighter ↑", 34, 24);
        ctx.textAlign = "right"; ctx.fillText("← hotter · cooler →", 316, 246);
        ctx.strokeStyle = "rgba(127,212,255,.5)"; ctx.lineWidth = 7;
        ctx.beginPath(); ctx.moveTo(48, 205); ctx.lineTo(300, 42); ctx.stroke();
        ctx.lineWidth = 1; ctx.fillStyle = "rgba(255,255,255,.55)"; ctx.font = "10px sans-serif"; ctx.textAlign = "left";
        ctx.fillText("WHITE DWARFS", 36, 224); ctx.fillText("GIANTS", 215, 60); ctx.fillText("SUPERGIANTS", 200, 22); ctx.fillText("MAIN SEQUENCE", 120, 150);
        var COL = ["#9ecbff","#cfe4ff","#ffffff","#fff3c4","#ffd54f","#ffb74d","#ff8a65"];
        for (var i = 0; i < 7; i++){
          var x = 292 - i * 40, y = 52 + i * 26;
          PTS.push({ x: x, y: y, i: i });
          ctx.fillStyle = COL[i];
          ctx.beginPath(); ctx.arc(x, y, 10, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = "#111"; ctx.font = "900 12px sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
          ctx.fillText(D.hrClass[i], x, y);
          if (D.hrClass[i] === "G") {
            ctx.fillStyle = "#ffd54f"; ctx.font = "15px sans-serif";
            ctx.fillText("☀", x + 16, y - 14);
          }
        }
        ctx.textBaseline = "alphabetic";
      })();
      hCv.addEventListener("click", function(ev){
        var r = hCv.getBoundingClientRect();
        var x = (ev.clientX - r.left) * (340 / r.width), y = (ev.clientY - r.top) * (260 / r.height);
        for (var k = 0; k < PTS.length; k++){
          var p = PTS[k], dx = x - p.x, dy = y - p.y;
          if (dx * dx + dy * dy <= 24 * 24) {
            bz();
            var t = "Class " + D.hrClass[p.i] + " — " + D.hrTemp[p.i] + ". " + D.hrLine[p.i];
            hRead.textContent = t; say(t);
            return;
          }
        }
      });
    }
  } catch(e){}

  /* ================= WIND (BEAUFORT) =================
     THE SCENE, MOVING — a tree, a flag and the sea, animated
     at the picked number's strength: sway, flutter and wave
     height all follow the number. The scale's own published
     land and sea words for that number print under the scene
     while it moves — the picture illustrates the words; the
     words are the scale. */
  try {
    var windBox = shelfBox("wind", "▶ SEE IT WORK — THE WIND, SHOWN",
      "Pick a number and watch the scene: the tree's sway, the flag and the sea all take that number's strength. Under the scene, the scale's own published words for that exact wind — on land and at sea.");
    if (windBox) {
      var wCv = el("canvas", "tlcv"); wCv.width = 340; wCv.height = 170;
      windBox.appendChild(wCv);
      var wRow = el("div", "tlrow");
      var wRead = el("div", "tlread", "Pick a wind number.");
      var wNum = 0, wT = 0;
      for (var wi = 0; wi <= 12; wi++){
        (function(n){
          wRow.appendChild(chip(String(n), function(){
            wNum = n;
            wRow.querySelectorAll(".tlchip").forEach(function(c){ c.classList.toggle("sel", c.textContent === String(n)); });
            var t = n + " · " + D.bfName[n] + " — " + (D.bfHi[n] >= 200 ? D.bfLo[n] + " mph and up" : D.bfLo[n] + "–" + D.bfHi[n] + " mph") + ".\nOn land: " + D.bfLand[n] + "\nAt sea: " + D.bfSea[n];
            wRead.textContent = t; say(t);
          }));
        })(wi);
      }
      windBox.appendChild(wRow);
      windBox.appendChild(wRead);
      (function wDraw(){
        if (!tlWatch(wCv)) { setTimeout(function(){ requestAnimationFrame(wDraw); }, 350); return; }
        var ctx = wCv.getContext("2d");
        if (ctx) {
          wT += 0.03 + wNum * 0.012;
          ctx.clearRect(0, 0, 340, 170);
          ctx.fillStyle = "#12233f"; ctx.fillRect(0, 0, 340, 118);
          /* sea */
          ctx.strokeStyle = "#4db6ac"; ctx.lineWidth = 2.5; ctx.beginPath();
          var amp = 1 + wNum * 1.15;
          for (var x = 0; x <= 340; x += 4){
            var y = 128 + Math.sin(x * 0.05 + wT * 2.2) * amp + Math.sin(x * 0.013 - wT) * amp * 0.5;
            if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
          }
          ctx.stroke();
          ctx.fillStyle = "rgba(77,182,172,.25)"; ctx.lineTo(340, 170); ctx.lineTo(0, 170); ctx.closePath(); ctx.fill();
          /* tree */
          var sway = Math.sin(wT * (1 + wNum * 0.35)) * (wNum * 1.6);
          ctx.strokeStyle = "#8d6e63"; ctx.lineWidth = 6;
          ctx.beginPath(); ctx.moveTo(60, 128); ctx.quadraticCurveTo(60 + sway * 0.4, 95, 60 + sway, 66); ctx.stroke();
          ctx.fillStyle = "#43a047";
          ctx.beginPath(); ctx.arc(60 + sway, 54, 22 + Math.sin(wT * 2) * wNum * 0.35, 0, Math.PI * 2); ctx.fill();
          /* flag pole + flag */
          ctx.strokeStyle = "#cfd8dc"; ctx.lineWidth = 3;
          ctx.beginPath(); ctx.moveTo(270, 128); ctx.lineTo(270, 40); ctx.stroke();
          var fl = Math.sin(wT * (2 + wNum)) * (2 + wNum * 1.1);
          var stretch = 8 + wNum * 3.4;
          ctx.fillStyle = "#e53935";
          ctx.beginPath(); ctx.moveTo(270, 40);
          ctx.quadraticCurveTo(270 + stretch * 0.6, 40 + fl, 270 + stretch, 46 + fl * 1.4);
          ctx.quadraticCurveTo(270 + stretch * 0.6, 52 + fl, 270, 58);
          ctx.closePath(); ctx.fill();
          /* smoke from a chimney at 0-1, streaks at gale */
          if (wNum >= 8) {
            ctx.strokeStyle = "rgba(255,255,255,.5)"; ctx.lineWidth = 2;
            for (var s = 0; s < 3; s++){
              var sy = 30 + s * 26 + Math.sin(wT * 3 + s) * 3;
              ctx.beginPath(); ctx.moveTo(120 + ((wT * 60 + s * 90) % 180), sy); ctx.lineTo(150 + ((wT * 60 + s * 90) % 180), sy); ctx.stroke();
            }
          }
        }
        requestAnimationFrame(wDraw);
      })();
    }
  } catch(e){}

  /* ================= HARDNESS (MOHS) =================
     THE SCRATCH TEST, RUN — the scale is a comparison, so
     the demo compares: pick two minerals, tap SCRATCH, and
     the harder one marks the softer — the real rule of the
     scale, computed from the table's own order. */
  try {
    var mohsBox = shelfBox("mohs", "▶ SEE IT WORK — THE SCRATCH TEST",
      "This scale is not a ruler — it's a contest. A mineral scratches every mineral softer than it and gets scratched by every harder one. Pick two and run the test.");
    if (mohsBox) {
      var mA = 6, mB = 2; /* quartz vs calcite to open */
      function mRow(label, get, set){
        var wrap = el("div");
        wrap.appendChild(el("p", "tlteach", label));
        var row = el("div", "tlrow");
        D.mohsMineral.forEach(function(mn, i){
          var c = chip((i + 1) + " " + mn, function(){
            set(i);
            row.querySelectorAll(".tlchip").forEach(function(x, xi){ x.classList.toggle("sel", xi === get()); });
          });
          if (i === get()) c.classList.add("sel");
          row.appendChild(c);
        });
        wrap.appendChild(row);
        return wrap;
      }
      mohsBox.appendChild(mRow("FIRST MINERAL:", function(){ return mA; }, function(i){ mA = i; }));
      mohsBox.appendChild(mRow("SECOND MINERAL:", function(){ return mB; }, function(i){ mB = i; }));
      var mCv = el("canvas", "tlcv"); mCv.width = 340; mCv.height = 90;
      mohsBox.appendChild(mCv);
      var mRead = el("div", "tlread", "Quartz (7) against calcite (3) is set — tap SCRATCH.");
      mohsBox.appendChild(chip("✏️ SCRATCH!", function(){
        var ctx = mCv.getContext("2d");
        if (ctx) {
          ctx.clearRect(0, 0, 340, 90);
          ctx.fillStyle = "#37474f"; ctx.fillRect(20, 15, 300, 60);
          ctx.strokeStyle = "#eceff1"; ctx.lineWidth = 2;
          var prog = 0;
          (function line(){
            prog += 14;
            ctx.beginPath(); ctx.moveTo(30, 45);
            ctx.lineTo(30 + Math.min(prog, 280), 45 + Math.sin(prog * 0.2) * 3); ctx.stroke();
            if (prog < 280) requestAnimationFrame(line);
          })();
        }
        var t;
        if (mA === mB) t = D.mohsMineral[mA] + " against itself — about even. Same hardness can mark each other a little; the scale calls it a draw.";
        else {
          var hard = Math.max(mA, mB), soft = Math.min(mA, mB);
          t = D.mohsMineral[hard] + " (" + (hard + 1) + ") scratches " + D.mohsMineral[soft] + " (" + (soft + 1) + ") — and " + D.mohsMineral[soft] + " cannot scratch back. That one-way mark is the whole scale: a mineral's number is just the list of what it beats.";
          if (D.mohsTester[hard]) t += " " + D.mohsTester[hard];
        }
        mRead.textContent = t; say(t);
      }));
      mohsBox.appendChild(mRead);
    }
  } catch(e){}

  /* ================= pH =================
     THE STRIP, LIVE — the real 0-to-14 gradient with a
     slider: drag, and the substances in the table whose
     published range holds that number light up in the
     readout. Tap a substance chip and the marker jumps to
     its range. */
  try {
    var phBox = shelfBox("ph", "▶ SEE IT WORK — THE ACID STRIP",
      "One strip, 0 to 14: red end eats metal, purple end eats skin, 7 in the middle is plain water. Drag the slider and watch which of the table's substances live at that number.");
    if (phBox) {
      var pCv = el("canvas", "tlcv"); pCv.width = 340; pCv.height = 46;
      phBox.appendChild(pCv);
      var pSlider = el("input", "tlrange");
      pSlider.type = "range"; pSlider.min = "0"; pSlider.max = "14"; pSlider.step = "0.1"; pSlider.value = "7";
      phBox.appendChild(pSlider);
      var pRead = el("div", "tlread", "");
      function paintPh(){
        var v = parseFloat(pSlider.value);
        var ctx = pCv.getContext("2d"); if (!ctx) return;
        var grad = ctx.createLinearGradient(8, 0, 332, 0);
        grad.addColorStop(0, "#e53935"); grad.addColorStop(0.25, "#fb8c00"); grad.addColorStop(0.5, "#43a047"); grad.addColorStop(0.75, "#3949ab"); grad.addColorStop(1, "#6a1b9a");
        ctx.clearRect(0, 0, 340, 46);
        ctx.fillStyle = grad; ctx.fillRect(8, 14, 324, 16);
        ctx.fillStyle = "#fff"; ctx.font = "10px sans-serif"; ctx.textAlign = "center";
        for (var n = 0; n <= 14; n += 2) ctx.fillText(String(n), 8 + (n / 14) * 324, 44);
        var mx = 8 + (v / 14) * 324;
        ctx.fillStyle = "#ffffff"; ctx.beginPath();
        ctx.moveTo(mx, 2); ctx.lineTo(mx - 6, 12); ctx.lineTo(mx + 6, 12); ctx.closePath(); ctx.fill();
        var here = [];
        for (var i = 0; i < D.phName.length; i++) if (v >= D.phLo[i] && v <= D.phHi[i]) here.push(D.phName[i]);
        var band = v < 6.6 ? "acid side" : (v > 7.4 ? "alkaline (base) side" : "about neutral");
        pRead.textContent = "pH " + v.toFixed(1) + " — " + band + "." + (here.length ? " Living at this number on the table: " + here.join(", ") + "." : " Nothing on the table sits exactly here — the strip is honest about the gaps too.");
      }
      pSlider.addEventListener("input", paintPh);
      var pRow = el("div", "tlrow");
      D.phName.forEach(function(nm, i){
        pRow.appendChild(chip(nm, function(){
          pSlider.value = String((D.phLo[i] + D.phHi[i]) / 2);
          paintPh();
          say(nm + " — pH " + (D.phLo[i] === D.phHi[i] ? String(D.phLo[i]) : D.phLo[i] + " to " + D.phHi[i]) + ".");
        }));
      });
      phBox.appendChild(pRow);
      phBox.appendChild(pRead);
      paintPh();
    }
  } catch(e){}

  /* ================= SOUND (DECIBEL LADDER) =================
     LIVE — the one shelf table with a true live input: the
     microphone. The meter is the phone's own dBFS (a level
     against the phone's top), named as exactly that on its
     face — the table's own dbFace honesty line. It never
     claims a true sound-pressure dB. */
  try {
    var sndBox = shelfBox("sound", "▶ SEE IT WORK — HEAR THE ROOM, LIVE",
      "This table has a live door: the microphone. Tap LISTEN and the needle reads this room right now. The reading is dBFS — a level against this phone's own top, NOT a true sound-pressure decibel; no phone mic can give that without calibration, and this box won't pretend. The ladder beside it stays the published yardstick.");
    if (sndBox) {
      var sCv = el("canvas", "tlcv"); sCv.width = 340; sCv.height = 90;
      sndBox.appendChild(sCv);
      var sBig = el("div", "tlbig", "— dBFS");
      sndBox.appendChild(sBig);
      var sRead = el("div", "tlread", "Not listening yet.");
      var sndStream = null, sndCtx = null, sndOn = false;
      var sBtn = chip("🎙 LISTEN — LIVE MIC", function(){
        if (sndOn) {
          sndOn = false;
          try { sndStream && sndStream.getTracks().forEach(function(t){ t.stop(); }); } catch(e){}
          try { sndCtx && sndCtx.close(); } catch(e){}
          sBtn.textContent = "🎙 LISTEN — LIVE MIC";
          sRead.textContent = "Stopped. The mic is off — nothing is recorded or kept; the needle only ever showed the room while you watched.";
          return;
        }
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
          sRead.textContent = "CAN'T TELL — this browser gives no microphone road, so this box can't listen here.";
          return;
        }
        navigator.mediaDevices.getUserMedia({ audio: true }).then(function(stream){
          sndStream = stream;
          var AC = window.AudioContext || window.webkitAudioContext;
          sndCtx = new AC();
          var src = sndCtx.createMediaStreamSource(stream);
          var an = sndCtx.createAnalyser(); an.fftSize = 2048; src.connect(an);
          sndOn = true; sBtn.textContent = "⏹ STOP LISTENING";
          sRead.textContent = "Listening — talk, clap, make noise and watch the needle. A whisper rides low; a shout pins it near the top.";
          var buf = new Float32Array(an.fftSize);
          (function tick(){
            if (!sndOn) return;
            an.getFloatTimeDomainData(buf);
            var sum = 0, i;
            for (i = 0; i < buf.length; i++) sum += buf[i] * buf[i];
            var rms = Math.sqrt(sum / buf.length);
            var dbfs = rms > 0 ? 20 * Math.log10(rms) : -90;
            sBig.textContent = Math.round(dbfs) + " dBFS";
            var ctx = sCv.getContext("2d");
            if (ctx) {
              ctx.clearRect(0, 0, 340, 90);
              ctx.fillStyle = "rgba(255,255,255,.15)"; ctx.fillRect(10, 34, 320, 22);
              var w = Math.max(0, Math.min(1, (dbfs + 60) / 60)) * 320;
              ctx.fillStyle = dbfs > -8 ? "#e53935" : (dbfs > -24 ? "#ffb300" : "#43a047");
              ctx.fillRect(10, 34, w, 22);
              ctx.fillStyle = "#fff"; ctx.font = "11px sans-serif"; ctx.textAlign = "left";
              ctx.fillText("quiet −60", 10, 26); ctx.textAlign = "right"; ctx.fillText("phone's top 0", 330, 26);
              ctx.textAlign = "left"; ctx.fillText("The needle is real sound, right now — nothing recorded.", 10, 78);
            }
            requestAnimationFrame(tick);
          })();
        }).catch(function(){
          sRead.textContent = "CAN'T TELL — the microphone said no. Allow the mic for this page (lock by the address bar → Site settings → Microphone → Allow), then tap LISTEN again.";
        });
      });
      sndBox.appendChild(sBtn);
      sndBox.appendChild(sRead);
    }
  } catch(e){}

  /* ================= QUAKES =================
     THE SHAKE, SHOWN — a little house on its ground; pick a
     magnitude or a Mercalli number and the scene shakes at
     that strength (amplitude follows the picked rung) while
     the table's own published line for that rung prints.
     The picture illustrates the published descriptions —
     the words are the scale. */
  try {
    var qBox = shelfBox("quakes", "▶ SEE IT WORK — FEEL THE SHAKE",
      "Two tables, one shake: the instrument's number, and what a person feels. Pick either one and the little house takes that shake while the scale's own words print under it.");
    if (qBox) {
      var qCv = el("canvas", "tlcv"); qCv.width = 340; qCv.height = 150;
      qBox.appendChild(qCv);
      var qRead = el("div", "tlread", "Pick a shake.");
      var qAmp = 0, qUntil = 0;
      function shake(amp, text){
        qAmp = amp; qUntil = performance.now() + 1600;
        qRead.textContent = text; say(text);
      }
      qBox.appendChild(el("p", "tlteach", "MAGNITUDE — WHAT THE INSTRUMENT SAYS:"));
      var qRowM = el("div", "tlrow");
      D.magBand.forEach(function(b, i){
        qRowM.appendChild(chip(b, function(){
          shake(1 + i * 2.4, "Magnitude " + b + ". " + D.magLine[i]);
        }));
      });
      qBox.appendChild(qRowM);
      qBox.appendChild(el("p", "tlteach", "MODIFIED MERCALLI — WHAT A PERSON FEELS:"));
      var qRowF = el("div", "tlrow");
      D.merRoman.forEach(function(rn, i){
        qRowF.appendChild(chip(rn, function(){
          shake(0.6 + i * 1.15, "Mercalli " + rn + ". " + D.merLine[i]);
        }));
      });
      qBox.appendChild(qRowF);
      qBox.appendChild(qRead);
      (function qDraw(){
        if (!tlWatch(qCv)) { setTimeout(function(){ requestAnimationFrame(qDraw); }, 350); return; }
        var ctx = qCv.getContext("2d");
        if (ctx) {
          var now = performance.now();
          var a = now < qUntil ? qAmp * (0.4 + Math.random() * 0.6) : 0;
          var dx = (Math.random() - 0.5) * 2 * a, dy = (Math.random() - 0.5) * a;
          ctx.clearRect(0, 0, 340, 150);
          ctx.fillStyle = "#12233f"; ctx.fillRect(0, 0, 340, 150);
          ctx.strokeStyle = "#8d6e63"; ctx.lineWidth = 3;
          ctx.beginPath(); ctx.moveTo(0, 122);
          for (var x = 0; x <= 340; x += 17) ctx.lineTo(x, 122 + (a ? (Math.random() - 0.5) * a : 0));
          ctx.stroke();
          /* house */
          ctx.save(); ctx.translate(150 + dx, 62 + dy);
          ctx.fillStyle = "#ffca28"; ctx.fillRect(-32, 0, 64, 60);
          ctx.fillStyle = "#e53935";
          ctx.beginPath(); ctx.moveTo(-40, 0); ctx.lineTo(0, -28); ctx.lineTo(40, 0); ctx.closePath(); ctx.fill();
          ctx.fillStyle = "#4e342e"; ctx.fillRect(-9, 26, 18, 34);
          ctx.fillStyle = "#b3e5fc"; ctx.fillRect(-26, 12, 12, 12); ctx.fillRect(14, 12, 12, 12);
          ctx.restore();
          if (qAmp >= 9 && now < qUntil) {
            ctx.strokeStyle = "rgba(255,255,255,.7)"; ctx.lineWidth = 1.5;
            ctx.beginPath(); ctx.moveTo(118, 122); ctx.lineTo(130, 134); ctx.lineTo(142, 124); ctx.lineTo(156, 138); ctx.stroke();
          }
        }
        requestAnimationFrame(qDraw);
      })();
    }
  } catch(e){}
})();
