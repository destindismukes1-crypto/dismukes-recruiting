/* Dec 24, 2026 (Destin): "The world at the bottom — the bar. The world
   could move. You're spinning it like a joystick. Make it like that."
   The bar's WORLD ball is a LIVE ball: drag it and the Earth spins with
   your finger like a trackball; flick it and it keeps spinning, easing
   out on its own. A plain TAP (no drag) still opens /globe/ in door
   mode — a drag never triggers the open.
   Cheap on a moto g play: one small canvas, the world's own earth
   texture (/globe/earth.webp) wrapped and shaded, rAF only while the
   ball is turning. If the texture can't load, the 🌍 stays as it was. */
(function () {
  var TEX = "/globe/earth.webp";
  var balls = [];
  var raf = 0;

  function makeBall(span) {
    if (span.__ddLiveBall) return;
    span.__ddLiveBall = true;
    var cv = document.createElement("canvas");
    cv.className = "worldBallCv";
    cv.setAttribute("aria-hidden", "true");
    span.appendChild(cv);
    var st = {
      span: span, cv: cv, ctx: cv.getContext("2d"),
      rot: Math.random() * 6.28, vel: 0.12, dragging: false,
      lastX: 0, lastT: 0, moved: 0, downT: 0, ready: false,
    };
    balls.push(st);
    if (window.IntersectionObserver) {
      new IntersectionObserver(function (es) {
        es.forEach(function (en) { st.visible = en.isIntersecting; if (en.isIntersecting) kick(); });
      }, { rootMargin: "60px" }).observe(span);
    }
    var img = new Image();
    img.onload = function () { st.img = img; st.ready = true; kick(); };
    img.onerror = function () { cv.remove(); };
    img.src = TEX;
    wire(st);
  }

  function draw(st) {
    var ctx = st.ctx, cv = st.cv;
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    /* size follows the seat: 48px in the top bar, big in the Doors view */
    var S = Math.round((st.span.clientWidth || 48) * dpr);
    if (cv.width !== S) { cv.width = S; cv.height = S; st.geom = null; }
    var R = S / 2;
    ctx.clearRect(0, 0, S, S);
    if (!st.ready) return;
    /* Dec 24, 2026 WORLD UPGRADE (Destin: "Upgrade the world —
       the world up there top spinning"): a REAL ball now, not
       a flat picture sliding sideways. Each vertical strip of
       the disc samples the texture through sphere math: the
       middle columns show the ground wide, the edge columns
       squeeze it thin (foreshortening), and every strip is
       only as tall as the ball is at that column — so the
       earth CURVES as it turns. The strip table depends only
       on the ball's size, so it is built once per size and
       reused; a frame is ~44 small draws on a 96px canvas. */
    if (!st.geom) {
      var strips = [], sw = Math.max(2, Math.round(S / 44));
      for (var x = 0; x < S; x += sw) {
        var nx = ((x + sw / 2) - R) / R;
        if (nx < -1) nx = -1; if (nx > 1) nx = 1;
        var lam = Math.asin(nx);                       /* this column's longitude */
        var cosL = Math.max(0.16, Math.cos(lam));
        var h = Math.sqrt(Math.max(0, 1 - nx * nx)) * S;
        strips.push({
          x: x, w: sw, lam: lam, cosL: cosL,
          dLam: (sw / R) / cosL,                       /* texture width this column covers */
          h: h, top: (S - h) / 2
        });
      }
      st.geom = strips;
    }
    var iw = st.img.naturalWidth, ih = st.img.naturalHeight;
    var base = ((st.rot / (Math.PI * 2)) % 1 + 1) % 1;
    ctx.save();
    ctx.beginPath(); ctx.arc(R, R, R - 1, 0, Math.PI * 2); ctx.clip();
    st.geom.forEach(function (sp) {
      var u = base + sp.lam / (Math.PI * 2);
      u = ((u % 1) + 1) % 1;
      var srcW = Math.min(iw / 2, iw * sp.dLam / (Math.PI * 2));
      var sx = u * iw - srcW / 2;
      var sH = ih * sp.cosL, sy = (ih - sH) / 2;
      ctx.drawImage(st.img, sx, sy, srcW, sH, sp.x, sp.top, sp.w + 1, sp.h);
      if (sx < 0) ctx.drawImage(st.img, sx + iw, sy, srcW, sH, sp.x, sp.top, sp.w + 1, sp.h);        /* seam: the column wraps to the texture's far edge */
      if (sx + srcW > iw) ctx.drawImage(st.img, sx - iw, sy, srcW, sH, sp.x, sp.top, sp.w + 1, sp.h);
    });
    /* sphere shading: light top-left, dark rim — sells the ball */
    var g = ctx.createRadialGradient(R * 0.72, R * 0.62, R * 0.2, R, R, R * 1.05);
    g.addColorStop(0, "rgba(255,255,255,0.20)");
    g.addColorStop(0.55, "rgba(0,0,0,0)");
    g.addColorStop(1, "rgba(0,0,0,0.55)");
    ctx.fillStyle = g; ctx.fillRect(0, 0, S, S);
    ctx.restore();
  }

  /* Dec 24, 2026 (Destin): "Make the fucking world at the top spin." The
     ball now turns ON ITS OWN, slow and continuous — a flick still spins
     it faster and eases back down to the idle turn, never to a stop.
     rAF pauses by itself when the tab is hidden, so no battery burn
     in the background. One small canvas per ball; cheap on his moto. */
  var IDLE = 0.0022; /* rad/frame ≈ one full turn in ~48 seconds */
  function tick() {
    raf = 0;
    var alive = false;
    balls.forEach(function (st) {
      if (!st.ready || st.visible === false) return;   /* off-screen balls rest — no battery spent on a ball nobody can see */
      if (!st.dragging) {
        st.rot += st.vel;
        st.vel += (IDLE - st.vel) * 0.03; /* ease flick speed back to the idle turn */
      }
      draw(st); alive = true;
    });
    if (alive) kick();
  }
  function kick() { if (!raf) raf = requestAnimationFrame(tick); }

  function wire(st) {
    var a = st.span.closest("a");
    if (!a || a.__ddBallWired) return;
    a.__ddBallWired = true;
    var pid = null;
    a.addEventListener("pointerdown", function (e) {
      pid = e.pointerId;
      st.dragging = true; st.moved = 0; st.vel = 0;
      st.lastX = e.clientX; st.lastT = performance.now(); st.downT = st.lastT;
      try { a.setPointerCapture(pid); } catch (err) {}
    });
    a.addEventListener("pointermove", function (e) {
      if (!st.dragging || e.pointerId !== pid) return;
      var dx = e.clientX - st.lastX;
      var now = performance.now(), dt = Math.max(1, now - st.lastT);
      st.lastX = e.clientX; st.lastT = now;
      st.moved += Math.abs(dx);
      st.rot += dx * 0.011;
      st.vel = (dx * 0.011) / dt * 16.7; /* per-frame velocity for the flick */
      draw(st);
    });
    function end(e) {
      if (e.pointerId !== pid) return;
      st.dragging = false; pid = null;
      if (st.moved > 7) {
        /* it was a spin, not a tap: swallow the click that follows */
        a.__ddSuppressClick = true;
        setTimeout(function () { a.__ddSuppressClick = false; }, 350);
        kick(); /* momentum takes it from here */
      } else {
        st.vel = 0.12; kick();
      }
    }
    a.addEventListener("pointerup", end);
    a.addEventListener("pointercancel", end);
    a.addEventListener("click", function (e) {
      if (a.__ddSuppressClick) { e.preventDefault(); e.stopPropagation(); }
    }, true);
    /* test hook: the rig reads spin state here */
    window.__ddBallState = window.__ddBallState || [];
    window.__ddBallState.push(st);
  }

  function init() {
    document.querySelectorAll(".worldTopBall").forEach(makeBall);
    balls.forEach(function (st) { draw(st); });
    kick();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
