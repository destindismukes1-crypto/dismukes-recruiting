/* DD FULLSCREEN — shared helper (owner order, Jan 1 2027):
   EVERY game goes TRUE FULL SCREEN in its own orientation when entered.
   Sideways games full screen sideways; upright games full screen upright.
   Usage: DDFullscreen.init({orientation:"landscape"|"portrait",
     buttons:["#startBtn",...],   // taps that engage fullscreen
     tap:"#stage",                // optional: first tap on this element engages
     stage:"#game-stage"})        // optional: element to fullscreen (default: whole page)
   Browsers only grant fullscreen from a user tap, so the game's own
   START tap is the hook. Orientation lock is attempted inside fullscreen
   and silently skipped where the platform doesn't offer it (e.g. iPhone
   Safari) — the rotate hint covers landscape games on coarse pointers. */
(function () {
  "use strict";
  if (window.DDFullscreen) return;

  var CSS = [
    "*,*::before,*::after{-webkit-tap-highlight-color:transparent!important}",
    "#ddFsExit{position:fixed;top:calc(8px + env(safe-area-inset-top,0px));right:8px;z-index:100001;width:42px;height:42px;border-radius:50%;border:2px solid rgba(255,255,255,.75);background:rgba(0,0,0,.55);color:#fff;font-size:19px;font-weight:900;line-height:1;display:none;align-items:center;justify-content:center;cursor:pointer;opacity:.6;padding:0}",
    "#ddFsExit:active{opacity:1}",
    ".dd-fs-stage{position:relative}",
    ".dd-fs-stage #ddFsExit{position:absolute}",
    "#ddFsRotate{position:fixed;inset:0;z-index:100000;display:none;align-items:center;justify-content:center;pointer-events:none}",
    ".dd-fs-stage #ddFsRotate{position:absolute}",
    "#ddFsRotate .dd-fs-rot-card{background:rgba(3,14,8,.88);color:#39FF14;border:3px solid #39FF14;border-radius:16px;padding:22px 26px;font:900 21px Arial,sans-serif;text-align:center;line-height:1.5;letter-spacing:.5px}"
  ].join("\n");

  var styleDone = false;
  function injectStyle() {
    if (styleDone) return; styleDone = true;
    var s = document.createElement("style");
    s.id = "dd-fs-helper-style";
    s.textContent = CSS;
    (document.head || document.documentElement).appendChild(s);
  }

  function fsEl() {
    return document.fullscreenElement || document.webkitFullscreenElement || null;
  }
  function isFs() { return !!fsEl(); }

  function lock(o) {
    try {
      if (screen.orientation && screen.orientation.lock) {
        var r = screen.orientation.lock(o);
        if (r && r.catch) r.catch(function () {});
      }
    } catch (e) {}
  }

  function engage(target, orientation) {
    var el = target || document.documentElement;
    if (isFs()) {
      if (fsEl() === el) { lock(orientation); return; }
      // A different element is fullscreen (shouldn't happen) — leave it alone.
      return;
    }
    var done = false;
    function after() { if (!done) { done = true; lock(orientation); } }
    try {
      if (el.requestFullscreen) {
        var p = null;
        try { p = el.requestFullscreen({ navigationUI: "hide" }); }
        catch (e1) { p = null; }
        if (p && p.then) { p.then(after, function () { retryPlain(); }); }
        else if (p === undefined) { setTimeout(after, 60); }
        else { setTimeout(after, 60); }
      } else { retryPlain(); }
    } catch (e2) { retryPlain(); }
    function retryPlain() {
      try {
        if (el.requestFullscreen) {
          var p2 = el.requestFullscreen();
          if (p2 && p2.then) p2.then(after, function () {});
          else setTimeout(after, 60);
          return;
        }
      } catch (e3) {}
      try {
        if (el.webkitRequestFullscreen) { el.webkitRequestFullscreen(); setTimeout(after, 60); }
      } catch (e4) {}
    }
  }

  function init(opts) {
    opts = opts || {};
    var orientation = opts.orientation === "landscape" ? "landscape" : "portrait";
    injectStyle();

    var stage = null;
    if (opts.stage) {
      stage = typeof opts.stage === "string" ? document.querySelector(opts.stage) : opts.stage;
    }
    var mount = stage || document.body;
    if (stage) stage.classList.add("dd-fs-stage");

    var xb = document.createElement("button");
    xb.id = "ddFsExit";
    xb.type = "button";
    xb.setAttribute("aria-label", "Exit full screen");
    xb.textContent = "✕";
    xb.addEventListener("click", function (ev) {
      ev.stopPropagation();
      try {
        var p = document.exitFullscreen && document.exitFullscreen();
        if (p && p.catch) p.catch(function () {});
      } catch (e) {}
    });
    mount.appendChild(xb);

    var hint = document.createElement("div");
    hint.id = "ddFsRotate";
    hint.innerHTML = "<div class=\"dd-fs-rot-card\">&#8635;<br>TURN YOUR PHONE<br>SIDEWAYS</div>";
    mount.appendChild(hint);

    function sync() {
      var on = isFs() && (!stage || fsEl() === stage || fsEl() === document.documentElement);
      document.documentElement.classList.toggle("dd-fs-on", on);
      xb.style.display = on ? "flex" : "none";
      var coarse = false;
      try { coarse = window.matchMedia("(pointer:coarse)").matches; } catch (e) {}
      var wrong = orientation === "landscape" && window.innerHeight > window.innerWidth;
      hint.style.display = (on && coarse && wrong) ? "flex" : "none";
    }
    document.addEventListener("fullscreenchange", sync);
    document.addEventListener("webkitfullscreenchange", sync);
    window.addEventListener("resize", sync);
    window.addEventListener("orientationchange", sync);
    sync();

    var hooked = false;
    (opts.buttons || []).forEach(function (sel) {
      var nodes = [];
      try { nodes = document.querySelectorAll(sel); } catch (e) {}
      Array.prototype.forEach.call(nodes, function (b) {
        b.addEventListener("click", function () { engage(stage, orientation); });
        hooked = true;
      });
    });
    // Delegated capture-phase matching: covers buttons a game builds or
    // rebuilds after this script ran, and clicks a game stops bubbling.
    var sels = (opts.buttons || []).filter(function (s) { return typeof s === "string" && s; });
    if (sels.length) {
      document.addEventListener("click", function (e) {
        if (isFs()) return;
        var t = e.target;
        if (!t || !t.closest) return;
        for (var i = 0; i < sels.length; i++) {
          var hit = null;
          try { hit = t.closest(sels[i]); } catch (err) {}
          if (hit) { engage(stage, orientation); return; }
        }
      }, true);
      hooked = true;
    }
    if (opts.tap) {
      var t = typeof opts.tap === "string" ? document.querySelector(opts.tap) : opts.tap;
      if (t) {
        t.addEventListener("pointerdown", function () { if (!isFs()) engage(stage, orientation); });
        hooked = true;
      }
    }
    if (!hooked) {
      // Last resort: the first tap anywhere asks for fullscreen
      // (capture phase, so a game that stops propagation can't starve it).
      document.addEventListener("pointerdown", function () {
        if (!isFs()) engage(stage, orientation);
      }, true);
    }
    return { engage: function () { engage(stage, orientation); } };
  }

  injectStyle();
  window.DDFullscreen = { init: init, engage: function (o) { engage(null, o || "portrait"); } };
})();
