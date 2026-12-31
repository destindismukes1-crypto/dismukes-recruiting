/* ============================================================
   PUT IT ON YOUR HOME SCREEN — one pattern for the whole
   house (DD Chat, the Trade Network, the Join door).
   Destin's order, Dec 22, 2026: "Make it easier than that
   for iPhone people and for the network."
   What it does, on any door that includes this file:
   - A slim strip at the top offers the home screen, in
     plain words. Closing it is remembered — it does not
     nag on the next visit. The door's own "PUT IT ON MY
     HOME SCREEN" button can always bring the guide back.
   - SHOW ME opens a guided overlay: one step at a time,
     big words, a picture for each step, and an arrow that
     points at the real button's home.
   - iPhone people inside another app's browser (Messenger,
     Facebook, Instagram) CANNOT add to the home screen from
     in there — that is where they get stuck — so their
     first card is the way OUT: open in Safari, or copy the
     link and paste it into Safari.
   - Android/Chrome gets the real one-tap install prompt
     when the browser offers it.
   - A QR square in the guide lets a person hand the door
     to the person standing next to them: point a camera,
     the door opens.
   THE HONEST LIMIT, built into the words below: Apple does
   not let any website put itself on an iPhone home screen.
   The last taps — Share, then "Add to Home Screen", then
   "Add" — are always the person's own. Everything around
   those taps is what this file makes easy.
   LATE DEC 22 — EVEN EASIER (Destin: "make it easier for
   them to put it on their home screen for both, and
   upgrade both"): on Android, when the browser is holding
   a real one-tap install offer, the strip's own button
   fires it directly — the guide card in between is gone.
   Once a phone says the app was installed, the strip and
   every home-screen button on the page go away for good;
   inside the installed app they never show at all, so no
   button ever sits dead.
   ============================================================ */
(function(){
  "use strict";
  /* ---------- INSTANT UPDATE (Dec 27, 2026 — Destin's order:
     updates reach the network of people "without them having
     to do anything") ----------
     Defined FIRST, before every early return below, so it is
     available in the browser, in the installed home-screen app,
     and inside the native app shell alike.
     Each door's page calls DDVersionWatch(door, BUILT) with the
     stamp it was built with. The watcher fetches /version.json
     fresh — on load, and again every time the page comes back
     into view — with cache:"no-store" and a cache-busting query,
     so it never reads a cached copy. If the live stamp is newer
     than the running page's stamp, the page reloads itself ONCE
     to the fresh version: no taps, no prompts, no dialogs.
     Loop guard: the one reload is remembered per stamp in
     sessionStorage; if the stamp still mismatches after that
     reload (a stale copy somewhere in between), it stops and
     shows nothing — it never loops. If sessionStorage is
     unavailable it fails closed (no reload at all) rather than
     risk a loop.
     HOW FUTURE PUSHES BUMP THE STAMP: when you change
     network/index.html or ddchat/index.html, raise that door's
     number in /version.json AND the matching number in the
     page's own DDVersionWatch(...) call, in the same commit.
     Stamp shape: YYYYMMDD + a 2-digit count for the day
     (2026122701 = first bump on Dec 27, 2026). */
  window.DDVersionWatch = function (key, built) {
    if (window.__ddVersionWatchOn) return;
    window.__ddVersionWatchOn = true;
    built = Number(built) || 0;
    var GUARD = "ddvw_tried_" + key;
    function tried(live) {
      try { return sessionStorage.getItem(GUARD) === String(live); }
      catch (e) { return true; }  /* no storage: fail closed, never loop */
    }
    function mark(live) {
      try { sessionStorage.setItem(GUARD, String(live)); } catch (e) {}
    }
    function check() {
      var p;
      try { p = fetch("/version.json?ts=" + Date.now(), { cache: "no-store" }); }
      catch (e) { return; }
      p.then(function (r) { return r && r.ok ? r.json() : null; })
       .then(function (v) {
         if (!v) return;
         var live = Number(v[key]) || 0;
         if (live > built && !tried(live)) { mark(live); location.reload(); }
       })
       .catch(function () {});
    }
    check();
    document.addEventListener("visibilitychange", function () {
      if (document.visibilityState === "visible") check();
    });
    window.addEventListener("pageshow", function (e) { if (e.persisted) check(); });
  };

  if (window.DDApp) return;               /* inside the app already */
  var script = document.currentScript;
  var door = (script && script.getAttribute("data-door")) || "ddchat";
  var appName = (script && script.getAttribute("data-name")) || "DD Chat";
  var pageUrl = (script && script.getAttribute("data-url")) || location.href.split("#")[0];
  var qrSrc = "/assets/qr-" + door + ".png";
  var LS_KEY = "ddhs_dismissed_" + door;

  var ua = navigator.userAgent || "";
  var isIOS = /iphone|ipad|ipod/i.test(ua) ||
    (/macintosh/i.test(ua) && navigator.maxTouchPoints > 1);
  var isStandalone = (window.matchMedia &&
    window.matchMedia("(display-mode: standalone)").matches) ||
    window.navigator.standalone === true;
  var inApp = /(FBAN|FBAV|FB_IAB|Instagram|Messenger|CriOS|FxiOS|EdgiOS|Twitter|Line\/|Snapchat|TikTok)/i.test(ua);
  var isAndroid = /android/i.test(ua);
  if (isStandalone) {
    /* Already on the home screen: no install button anywhere
       on the page may sit there dead. */
    var hst = document.createElement("style");
    hst.textContent = ".dd-homescreen-btn{display:none!important}";
    document.head.appendChild(hst);
    window.DDHomeScreen = { open: function(){} };
    return;
  }

  var deferredInstall = null;
  var stripGo = null;      /* the strip's action button, once painted */
  function stripGoPaint(){
    if (!stripGo) return;
    stripGo.textContent = deferredInstall ? "PUT IT ON MY HOME SCREEN" : "SHOW ME";
  }
  window.addEventListener("beforeinstallprompt", function(e){
    e.preventDefault(); deferredInstall = e; stripGoPaint();
  });
  window.addEventListener("appinstalled", function(){
    /* The phone itself said "installed" — believe it, and
       take every install ask on the page down for good. */
    try { localStorage.setItem(LS_KEY, "1"); } catch(e){}
    dismissed = true;
    if (strip) { strip.remove(); strip = null; }
    document.documentElement.classList.add("ddhs-done");
  });

  /* ---------- styles (self-contained, house colors) ---------- */
  var css = ""
  + ".ddhs-strip{position:relative;z-index:60;display:flex;align-items:center;gap:10px;"
  + "background:linear-gradient(135deg,#0E5C27,#168C3C);color:#fff;padding:10px 12px;"
  + "box-sizing:border-box;max-width:100%;"
  + "font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;"
  + "box-shadow:0 2px 10px rgba(0,0,0,.35)}"
  /* Dec 31, 2026 (Destin's bar run): the strip's ✕ was clipped off
     the right edge of the phone — the .go button's nowrap text plus
     the words plus the ✕ could not fit 360px, and flex pushed the
     ✕ out of the screen. The words now shrink (min-width:0) and the
     button wraps its label instead of shoving anything off-screen:
     every piece of the strip stays on the phone, ✕ included. */
  + ".ddhs-strip .t{flex:1;min-width:0;font-size:15.5px;line-height:1.3;font-weight:600}"
  + ".ddhs-strip button{border:none;border-radius:999px;font-family:inherit;cursor:pointer}"
  + ".ddhs-strip .go{background:#fff;color:#0E5C27;font-weight:800;font-size:15px;padding:9px 14px;flex:0 1 auto;text-align:center;line-height:1.15}"
  + ".ddhs-strip .x{background:rgba(0,0,0,.25);color:#fff;font-size:16px;width:34px;height:34px;flex:0 0 auto}"
  + ".ddhs-ov{position:fixed;inset:0;z-index:200;background:rgba(6,10,7,.93);display:none;"
  + "font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#F0F5F0;"
  + "overflow-y:auto;padding:22px 16px 40px}"
  + ".ddhs-ov.on{display:block}"
  + ".ddhs-card{max-width:560px;margin:0 auto;background:#1E2621;border:1px solid rgba(255,255,255,.08);"
  + "border-radius:20px;padding:22px 18px;box-shadow:0 8px 30px rgba(0,0,0,.5)}"
  + ".ddhs-k{font-size:13px;font-weight:800;letter-spacing:.12em;color:#7ED491}"
  + ".ddhs-h{font-size:25px;font-weight:800;margin:6px 0 8px;line-height:1.2}"
  + ".ddhs-p{font-size:17.5px;line-height:1.45;color:#D7E2D8;margin:0 0 14px}"
  + ".ddhs-ic{display:flex;justify-content:center;padding:8px 0 16px}"
  + ".ddhs-ic svg{width:76px;height:76px}"
  + ".ddhs-btn{display:block;width:100%;padding:16px;border:none;border-radius:16px;cursor:pointer;"
  + "font-family:inherit;font-size:19px;font-weight:800;background:linear-gradient(135deg,#168C3C,#0E5C27);color:#fff;margin:0 0 10px}"
  + ".ddhs-btn.ghost{background:#2E3B32;color:#F0F5F0}"
  + ".ddhs-qr{display:block;margin:6px auto 12px;width:190px;height:190px;background:#fff;border-radius:14px;padding:8px;box-sizing:border-box}"
  + ".ddhs-arrow{position:fixed;left:50%;bottom:8px;transform:translateX(-50%);z-index:210;"
  + "font-size:52px;color:#1DB954;display:none;animation:ddhsbounce 1s ease-in-out infinite;"
  + "text-shadow:0 2px 12px rgba(0,0,0,.6);pointer-events:none}"
  + ".ddhs-arrow.on{display:block}"
  + "@keyframes ddhsbounce{0%,100%{transform:translateX(-50%) translateY(0)}50%{transform:translateX(-50%) translateY(12px)}}"
  + "html.ddhs-done .dd-homescreen-btn{display:none!important}";
  var st = document.createElement("style"); st.textContent = css;
  document.head.appendChild(st);

  /* ---------- the strip ---------- */
  var dismissed = false;
  try { dismissed = localStorage.getItem(LS_KEY) === "1"; } catch(e){}
  var strip = null;
  function paintStrip(){
    if (strip || dismissed) return;
    if (!isIOS && !isAndroid) return;      /* phones only */
    strip = document.createElement("div");
    strip.className = "ddhs-strip";
    var words = (isIOS && inApp)
      ? "📲 You're inside another app's browser — it can't add to the home screen. SHOW ME shows the way into Safari."
      : "📲 Put " + appName + " on your home screen — like an app, no store.";
    strip.innerHTML = '<div class="t">' + words + '</div>' +
      '<button class="go" type="button">SHOW ME</button>' +
      '<button class="x" type="button" aria-label="Close">✕</button>';
    stripGo = strip.querySelector(".go");
    stripGoPaint();
    stripGo.addEventListener("click", function(){
      /* Android holding a real install offer: the strip tap
         IS the install — no guide card standing in between. */
      if (deferredInstall) {
        var offer = deferredInstall; deferredInstall = null; stripGoPaint();
        offer.prompt();
        offer.userChoice.then(function(){}, function(){});
        return;
      }
      openGuide();
    });
    strip.querySelector(".x").addEventListener("click", function(){
      try { localStorage.setItem(LS_KEY, "1"); } catch(e){}
      dismissed = true; strip.remove(); strip = null;
    });
    document.body.insertBefore(strip, document.body.firstChild);
  }

  /* ---------- the guided overlay ---------- */
  var ov = document.createElement("div"); ov.className = "ddhs-ov";
  var arrow = document.createElement("div"); arrow.className = "ddhs-arrow";
  arrow.textContent = "⬇";
  document.body.appendChild(ov); document.body.appendChild(arrow);
  function closeGuide(){
    ov.classList.remove("on"); arrow.classList.remove("on");
  }
  function remember(){ try { localStorage.setItem(LS_KEY, "1"); } catch(e){} dismissed = true;
    if (strip) { strip.remove(); strip = null; } }
  var SHARE_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="#7ED491" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12 15V4"/><path d="M7.5 8L12 3.5L16.5 8"/><path d="M5 13v7h14v-7"/></svg>';
  var PLUS_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="#7ED491" stroke-width="1.7" stroke-linecap="round"><rect x="4" y="4" width="16" height="16" rx="4"/><path d="M12 8.5v7M8.5 12h7"/></svg>';
  var CHECK_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="#7ED491" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4.5 12.5l5 5L19.5 7"/></svg>';
  var DOTS_SVG = '<svg viewBox="0 0 24 24" fill="#7ED491"><circle cx="12" cy="5" r="2.2"/><circle cx="12" cy="12" r="2.2"/><circle cx="12" cy="19" r="2.2"/></svg>';
  function card(html){ ov.innerHTML = '<div class="ddhs-card">' + html + '</div>'; }
  function copyLink(btn){
    function done(){ btn.textContent = "✓ LINK COPIED — NOW OPEN SAFARI AND PASTE IT"; }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(pageUrl).then(done, function(){ fallback(); });
    } else fallback();
    function fallback(){
      var ta = document.createElement("textarea");
      ta.value = pageUrl; ta.style.position = "fixed"; ta.style.opacity = "0";
      document.body.appendChild(ta); ta.select();
      try { document.execCommand("copy"); done(); } catch(e){ btn.textContent = pageUrl; }
      ta.remove();
    }
  }
  function qrBlock(){
    return '<div class="ddhs-k">HANDING IT TO SOMEBODY?</div>' +
      '<p class="ddhs-p">Let them point their phone camera at this square — this same door opens for them.</p>' +
      '<img class="ddhs-qr" src="' + qrSrc + '" alt="A square code that opens this page">';
  }
  function stepSafari1(){
    card('<div class="ddhs-k">STEP 1 OF 3</div>' +
      '<div class="ddhs-h">Tap the Share button</div>' +
      '<div class="ddhs-ic">' + SHARE_SVG + '</div>' +
      '<p class="ddhs-p">It is the square with the arrow pointing up. On an iPhone it sits at the <b>bottom of Safari, in the middle</b> — the green arrow below is pointing at it.</p>' +
      '<button class="ddhs-btn" id="gNext">I SEE IT — NEXT</button>' +
      '<button class="ddhs-btn ghost" id="gClose">NOT NOW</button>');
    arrow.classList.add("on");
    ov.querySelector("#gNext").addEventListener("click", stepSafari2);
    ov.querySelector("#gClose").addEventListener("click", closeGuide);
  }
  function stepSafari2(){
    arrow.classList.remove("on");
    card('<div class="ddhs-k">STEP 2 OF 3</div>' +
      '<div class="ddhs-h">Scroll down, tap “Add to Home Screen”</div>' +
      '<div class="ddhs-ic">' + PLUS_SVG + '</div>' +
      '<p class="ddhs-p">The Share list slides up. Run your finger up it a little — <b>“Add to Home Screen”</b> sits partway down, with a plus sign beside it.</p>' +
      '<button class="ddhs-btn" id="gNext">GOT IT — NEXT</button>' +
      '<button class="ddhs-btn ghost" id="gBack">BACK</button>');
    ov.querySelector("#gNext").addEventListener("click", stepSafari3);
    ov.querySelector("#gBack").addEventListener("click", stepSafari1);
  }
  function stepSafari3(){
    card('<div class="ddhs-k">STEP 3 OF 3</div>' +
      '<div class="ddhs-h">Tap “Add” up in the corner</div>' +
      '<div class="ddhs-ic">' + CHECK_SVG + '</div>' +
      '<p class="ddhs-p">Done. ' + appName + ' now sits on your home screen like an app. Tap its picture and you are in — full screen, and on an iPhone this is also what lets it buzz you when a message comes in.</p>' +
      '<button class="ddhs-btn" id="gDone">DONE</button>' + qrBlock());
    ov.querySelector("#gDone").addEventListener("click", function(){ remember(); closeGuide(); });
  }
  function stepEscape(){
    card('<div class="ddhs-k">FIRST — GET TO SAFARI</div>' +
      '<div class="ddhs-h">This app’s browser can’t do it</div>' +
      '<p class="ddhs-p">You opened this page inside another app (Messenger, Facebook, Instagram…). Those browsers have no “Add to Home Screen” — that is the wall, not you.</p>' +
      '<p class="ddhs-p"><b>Way one:</b> tap the <b>•••</b> menu or the Share button in this app and choose <b>“Open in Safari”</b> or <b>“Open in Browser.”</b></p>' +
      '<p class="ddhs-p"><b>Way two:</b> copy the link below, open <b>Safari</b>, and paste it in the address bar.</p>' +
      '<button class="ddhs-btn" id="gCopy">COPY THE LINK</button>' +
      '<button class="ddhs-btn" id="gNext">I’M IN SAFARI — SHOW ME THE STEPS</button>' +
      '<button class="ddhs-btn ghost" id="gClose">NOT NOW</button>');
    ov.querySelector("#gCopy").addEventListener("click", function(){ copyLink(this); });
    ov.querySelector("#gNext").addEventListener("click", stepSafari1);
    ov.querySelector("#gClose").addEventListener("click", closeGuide);
  }
  function stepAndroidPrompt(){
    card('<div class="ddhs-k">ONE TAP</div>' +
      '<div class="ddhs-h">Put ' + appName + ' on your home screen</div>' +
      '<p class="ddhs-p">Your browser can do this in one tap. Tap the button, then tap <b>“Install”</b> — done. ' + appName + ' sits on your home screen like an app.</p>' +
      '<button class="ddhs-btn" id="gInstall">PUT IT ON MY HOME SCREEN</button>' +
      '<button class="ddhs-btn ghost" id="gClose">NOT NOW</button>' + qrBlock());
    ov.querySelector("#gInstall").addEventListener("click", function(){
      if (!deferredInstall) { stepAndroidMenu(); return; }
      deferredInstall.prompt();
      deferredInstall.userChoice.then(function(){
        deferredInstall = null; remember(); closeGuide();
      });
    });
    ov.querySelector("#gClose").addEventListener("click", closeGuide);
  }
  function stepAndroidMenu(){
    card('<div class="ddhs-k">TWO TAPS</div>' +
      '<div class="ddhs-h">The three-dot menu does it</div>' +
      '<div class="ddhs-ic">' + DOTS_SVG + '</div>' +
      '<p class="ddhs-p">Tap the <b>three dots</b> at the top corner of your browser, then tap <b>“Add to Home screen”</b> or <b>“Install app.”</b> Done — ' + appName + ' sits on your home screen like an app.</p>' +
      '<button class="ddhs-btn" id="gDone">DONE</button>' + qrBlock());
    ov.querySelector("#gDone").addEventListener("click", function(){ remember(); closeGuide(); });
  }
  function openGuide(){
    ov.classList.add("on");
    if (isIOS && inApp) stepEscape();
    else if (isIOS) stepSafari1();
    else if (deferredInstall) stepAndroidPrompt();
    else stepAndroidMenu();
  }
  window.DDHomeScreen = { open: openGuide };
  /* the door's own button, wherever a page puts one */
  document.querySelectorAll(".dd-homescreen-btn").forEach(function(b){
    b.addEventListener("click", openGuide);
  });
  if (document.readyState === "loading")
    document.addEventListener("DOMContentLoaded", paintStrip);
  else paintStrip();
})();
