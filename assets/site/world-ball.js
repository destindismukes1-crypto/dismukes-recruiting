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
    if (cv.width !== S) { cv.width = S; cv.height = S; }
    var R = S / 2;
    ctx.clearRect(0, 0, S, S);
    if (!st.ready) return;
    ctx.save();
    ctx.beginPath(); ctx.arc(R, R, R - 1, 0, Math.PI * 2); ctx.clip();
    /* equirect texture wrapped: draw it twice, offset by the spin */
    var th = S * 1.02, tw = th * 2; /* texture is 2:1 */
    var off = ((st.rot / (Math.PI * 2)) % 1 + 1) % 1;
    var x0 = -off * tw;
    ctx.drawImage(st.img, x0, 0, tw, th);
    ctx.drawImage(st.img, x0 + tw, 0, tw, th);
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
      if (!st.ready) return;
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
