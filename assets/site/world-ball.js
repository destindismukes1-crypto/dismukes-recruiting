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
      pitch: 0, velP: 0,                       /* Dec 24, 2026 FULL-DIRECTION SPIN: the up/down tumble */
      lastX: 0, lastY: 0, lastT: 0, moved: 0, downT: 0, downX: 0, downY: 0, ready: false,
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

  /* Dec 24, 2026 FULL-DIRECTION SPIN (Destin, live call: "I want
     to be able to go up and down with it, not just spin it
     sideways. I want to be able to spin that bitch up, down,
     sideways too."): the ball now TUMBLES. The old renderer was
     vertical strips — strips can only yaw. The ball is now drawn
     as a grid of small cells; every cell samples the texture
     through the FULL rotation — R = Rx(pitch) * Ry(-rot), the
     same two-axis math the big /globe/ ball uses — so a vertical
     drag tips the earth clean over its poles, a sideways drag
     yaws it, and a diagonal does both at once. Each cell draws a
     texture patch sized by the local stretch (finite differences
     of the same math) and patches overlap a little so no seams
     open up; the disc clip keeps the limb round. Pitch is NOT
     clamped to a nudge: it wraps the full circle, exactly like
     tipping a real ball over in your hand. The internal render
     is capped at 256px — the seat's CSS stretches it, and the
     texture itself is only 1024 wide, so nothing real is lost
     and his moto stays smooth. */
  function sampleDir(cp, sp, cr, sr, nx, ny, out) {
    var nz2 = 1 - nx * nx - ny * ny;
    var nz = nz2 > 0 ? Math.sqrt(nz2) : 0;
    /* inverse pitch, Rx(-pitch): mixes the up and forward axes */
    var y1 = ny * cp + nz * sp, z1 = -ny * sp + nz * cp, x1 = nx;
    /* inverse yaw, Ry(rot): mixes the side and forward axes */
    var x2 = x1 * cr + z1 * sr, z2 = -x1 * sr + z1 * cr;
    out.lam = Math.atan2(x2, z2);
    out.phi = Math.asin(y1 < -1 ? -1 : (y1 > 1 ? 1 : y1));
    return out;
  }
  function draw(st) {
    var ctx = st.ctx, cv = st.cv;
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    /* size follows the seat: 48px in the top bar, big in the Doors view */
    var seat = Math.round((st.span.clientWidth || 48) * dpr);
    var S = Math.min(seat, 256);           /* render cap: CSS stretches the rest */
    if (cv.width !== S) { cv.width = S; cv.height = S; st.geom = null; }
    var R = S / 2;
    ctx.clearRect(0, 0, S, S);
    if (!st.ready) return;
    if (!st.geom) {
      var N = Math.max(12, Math.min(26, Math.round(S / 10)));
      var cw = S / N, cells = [];
      for (var j = 0; j < N; j++) for (var i = 0; i < N; i++) {
        var cx = (i + 0.5) * cw, cy = (j + 0.5) * cw;
        var nx = (cx - R) / R, ny = (R - cy) / R;
        if (nx * nx + ny * ny > 0.99) continue;      /* outside the disc: the clip owns the limb */
        cells.push({ x: cx - cw / 2, y: cy - cw / 2, w: cw, nx: nx, ny: ny });
      }
      st.geom = { cells: cells, eu: (cw / R) };      /* eu: one cell in unit-disc coords */
    }
    var iw = st.img.naturalWidth, ih = st.img.naturalHeight;
    var cp = Math.cos(st.pitch), sp = Math.sin(st.pitch);
    var cr = Math.cos(st.rot), sr = Math.sin(st.rot);
    var OV = 1.75;                                    /* patch overlap: no seams, and the polar cap blends instead of blocking */
    var c0 = {}, cA = {}, cB = {};
    ctx.save();
    ctx.beginPath(); ctx.arc(R, R, R - 1, 0, Math.PI * 2); ctx.clip();
    var cells = st.geom.cells, eu = st.geom.eu;
    for (var k = 0; k < cells.length; k++) {
      var c = cells[k];
      sampleDir(cp, sp, cr, sr, c.nx, c.ny, c0);
      sampleDir(cp, sp, cr, sr, c.nx + eu, c.ny, cA);
      sampleDir(cp, sp, cr, sr, c.nx, c.ny + eu, cB);
      var dLamA = cA.lam - c0.lam; if (dLamA > Math.PI) dLamA -= 2 * Math.PI; if (dLamA < -Math.PI) dLamA += 2 * Math.PI;
      var dLamB = cB.lam - c0.lam; if (dLamB > Math.PI) dLamB -= 2 * Math.PI; if (dLamB < -Math.PI) dLamB += 2 * Math.PI;
      var dLam = Math.max(Math.abs(dLamA), Math.abs(dLamB));
      var dPhi = Math.max(Math.abs(cA.phi - c0.phi), Math.abs(cB.phi - c0.phi));
      var srcW = Math.min(iw / 2, iw * dLam / (Math.PI * 2) * OV + 1.5);
      var srcH = Math.min(ih - 1, ih * dPhi / Math.PI * OV + 1.5);
      var u = ((c0.lam / (Math.PI * 2)) % 1 + 1) % 1;
      var sx = u * iw - srcW / 2;
      var sy = (0.5 - c0.phi / Math.PI) * ih - srcH / 2;
      var dw = c.w * OV, dh = c.w * OV;
      var dx0 = c.x + c.w / 2 - dw / 2, dy0 = c.y + c.w / 2 - dh / 2;
      ctx.drawImage(st.img, sx, sy, srcW, srcH, dx0, dy0, dw, dh);
      if (sx < 0) ctx.drawImage(st.img, sx + iw, sy, srcW, srcH, dx0, dy0, dw, dh);        /* seam: the patch wraps to the texture's far edge */
      if (sx + srcW > iw) ctx.drawImage(st.img, sx - iw, sy, srcW, srcH, dx0, dy0, dw, dh);
    }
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
        st.pitch += st.velP;              /* the tumble coasts too, in the flick's own direction */
        st.vel += (IDLE - st.vel) * 0.03; /* ease flick speed back to the idle turn */
        st.velP += (0 - st.velP) * 0.05;  /* pitch has no idle: it settles level where it lands */
        if (st.pitch > Math.PI) st.pitch -= Math.PI * 2;
        if (st.pitch < -Math.PI) st.pitch += Math.PI * 2;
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
      st.dragging = true; st.moved = 0; st.vel = 0; st.velP = 0;
      st.lastX = e.clientX; st.lastY = e.clientY; st.lastT = performance.now(); st.downT = st.lastT;
      st.downX = e.clientX; st.downY = e.clientY;
      try { a.setPointerCapture(pid); } catch (err) {}
    });
    a.addEventListener("pointermove", function (e) {
      if (!st.dragging || e.pointerId !== pid) return;
      var dx = e.clientX - st.lastX, dy = e.clientY - st.lastY;
      var now = performance.now(), dt = Math.max(1, now - st.lastT);
      st.lastX = e.clientX; st.lastY = e.clientY; st.lastT = now;
      /* Dec 24, 2026 (Destin: "when you click the doors emoji you gotta
         click things"): moved used to SUM every tiny segment, so plain
         thumb tremor on a tap piled past the 7px line and the tap got
         swallowed as a "spin" — he had to tap around and tap again.
         Now it is the straight-line distance from where the finger
         landed: a tap stays a tap, only a real drag counts as a spin. */
      st.moved = Math.hypot(e.clientX - st.downX, e.clientY - st.downY);
      st.rot += dx * 0.011;               /* sideways: yaw */
      st.pitch += dy * 0.011;             /* up/down: the tumble — the surface follows the finger both ways */
      st.vel = (dx * 0.011) / dt * 16.7;  /* per-frame velocities for the flick */
      st.velP = (dy * 0.011) / dt * 16.7;
      draw(st);
    });
    function end(e) {
      if (e.pointerId !== pid) return;
      st.dragging = false; pid = null;
      if (st.moved > 14) {
        /* it was a spin, not a tap: swallow the click that follows */
        a.__ddSuppressClick = true;
        setTimeout(function () { a.__ddSuppressClick = false; }, 350);
        kick(); /* momentum takes it from here — both axes */
      } else {
        st.vel = 0.12; st.velP = 0; kick();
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
