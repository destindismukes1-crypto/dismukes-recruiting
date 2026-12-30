/* MAKE IT YOURS — custom photo items. Dec 29, 2026.
   The shopper's photo never leaves their phone here: it is read into
   the page for the preview only. They text the photo to DD after
   ordering (the store's standing flow) so it matches their order.
   Item names + prices come straight from the live catalog item pages;
   each preview sits in the same print area the store's own builders
   use for that piece (PRINT_BOX / scene quads in merch-product-build).
   Same cart as the whole store: localStorage ddMerchCartV1.

   PREVIEW MELT (fixed Dec 29, 2026 — the first preview pasted the
   photo on as a hard-edged rectangle with its own background showing;
   Destin called it fake, and he was right): the photo now gets the
   builders' own print treatment (fix_hoodies.py / fix_sweatpants.py):
     1. UNDERLAY — the base picture already carries a catalog print,
        so the print area is first laid over with the surface the
        print sits on: the base's own tones sampled from the frame
        just OUTSIDE the print area (garment, ceramic, glass, wall)
        and interpolated smoothly across. The melt fringe dissolves
        into the piece itself, and no trace of the design that was
        printed there before can ghost through it.
     2. SHADING — that surface field's luminance, percentile-
        normalized, is multiplied through the photo (a gentler band
        of the builders' 0.52..1.06, since this field is broad light
        only, no fold detail), so the print takes the piece's own
        light and shadow.
     3. EDGE MELT — the photo's alpha runs through the builders' deep
        smoothstep fade mask (solid in the middle, melting to nothing
        at the edges). No rectangle line survives a ramp this deep.
   Flat pieces lying in perspective (rugs, doormats) get the same
   melted layer, warped onto the piece through a triangle-mesh
   homography — the same warp the builders put on them.
   DOORMAT NOTE: the doormat base was rebuilt twice on Dec 29,
   2026 — first wide (realism pass), then reference-first with the
   print as the mat's WHOLE face. The quad below is fit to that
   final base: the photo covers the whole mat, warped with its
   perspective. The throw-blanket box was re-fit to its rebuilt
   base the same day (the print panel in the room scene). */
(function () {
  'use strict';

  var ADULT = ['S', 'M', 'L', 'XL', '2XL', '3XL'];
  var P = '/assets/merch-products/';
  /* box: [x0,y0,x1,y1] fractions of the product picture — the print
     area from the store builders. quad: the four corners of a flat
     piece lying in perspective (rugs, doormats), inset = how far the
     print sits inside the piece's own border. rad: corner rounding of
     the print. melt: the fade mask's solid-middle fraction — 0.55 is
     the builders' apparel value (fix_hoodies / fix_sweatpants);
     fabric pieces 0.62; hard goods and labels 0.80 (their print edge
     is a real edge, it only needs the paste line melted off); flat
     perspective pieces 0.60.
     (bath-mat, shower-curtain and phone-case boxes re-fit Dec 29,
     2026 to their current bases — the in-its-spot pass and the
     catalog case render moved those pieces after this door first
     shipped, and the old boxes no longer landed on them.) */
  var ITEMS = [
    { id: 'tee',          name: 'T-Shirt',       price: 29.99, base: P + 'captain-of-the-deep.jpg',        box: [0.245, 0.195, 0.755, 0.845], sizes: ADULT, def: 'XL', melt: 0.55 },
    { id: 'hoodie',       name: 'Hoodie',        price: 44.99, base: P + 'hoodie-alaska-off-grid.jpg',     box: [0.208, 0.248, 0.792, 0.862], sizes: ADULT, def: 'XL', melt: 0.55 },
    { id: 'sweatpants',   name: 'Sweatpants',    price: 44.99, base: P + 'sweatpants-alaska-off-grid.jpg', box: [0.255, 0.150, 0.745, 0.550], sizes: ADULT, def: 'XL', melt: 0.55 },
    { id: 'coffee-mug',   name: 'Coffee Mug',    price: 19.99, base: P + 'coffee-mug-alaska-off-grid.jpg', box: [0.220, 0.320, 0.620, 0.820], melt: 0.80 },
    { id: 'travel-mug',   name: 'Travel Mug',    price: 24.99, base: P + 'travel-mug-alaska-off-grid.jpg', box: [0.315, 0.330, 0.625, 0.850], melt: 0.80 },
    { id: 'water-bottle', name: 'Water Bottle',  price: 24.99, base: P + 'water-bottle-alaska-off-grid.jpg', box: [0.395, 0.360, 0.595, 0.850], melt: 0.80 },
    { id: 'phone-case',   name: 'Phone Case',    price: 24.99, base: '/assets/merch-catalog/case-alaska-off-grid.jpg', box: [0.208, 0.178, 0.798, 0.872], rad: 9, melt: 0.80 },
    { id: 'poster',       name: 'Poster',        price: 24.99, base: P + 'poster-alaska-off-grid.jpg',     box: [0.225, 0.100, 0.775, 0.900], melt: 0.80 },
    { id: 'tote-bag',     name: 'Tote Bag',      price: 24.99, base: P + 'tote-bag-alaska-off-grid.jpg',   box: [0.200, 0.440, 0.730, 0.880], melt: 0.55 },
    { id: 'backpack',     name: 'Backpack',      price: 59.99, base: P + 'backpack-alaska-off-grid.jpg',   box: [0.260, 0.460, 0.660, 0.790], melt: 0.55 },
    { id: 'laptop-sleeve', name: 'Laptop Sleeve', price: 34.99, base: P + 'laptop-sleeve-alaska-off-grid.jpg', box: [0.130, 0.290, 0.830, 0.790], melt: 0.55 },
    { id: 'apron',        name: 'Apron',         price: 29.99, base: P + 'apron-alaska-off-grid.jpg',      box: [0.235, 0.300, 0.720, 0.930], melt: 0.55 },
    { id: 'hat',          name: 'Cap',           price: 27.99, base: P + 'hat-alaska-off-grid.jpg',        box: [0.350, 0.300, 0.595, 0.565], melt: 0.55 },
    { id: 'beanie',       name: 'Beanie',        price: 24.99, base: P + 'beanie-alaska-off-grid.jpg',     box: [0.300, 0.585, 0.660, 0.745], melt: 0.55 },
    { id: 'throw-pillow', name: 'Throw Pillow',  price: 29.99, base: P + 'throw-pillow-alaska-off-grid.jpg', box: [0.150, 0.210, 0.810, 0.830], rad: 4, melt: 0.62 },
    { id: 'throw-blanket', name: 'Throw Blanket', price: 49.99, base: P + 'throw-blanket-alaska-off-grid.jpg', box: [0.198, 0.267, 0.873, 0.887], rad: 3, melt: 0.62 },
    { id: 'area-rug',     name: 'Area Rug',      price: 54.99, base: P + 'area-rug-alaska-off-grid.jpg',   quad: [[0.262, 0.296], [0.738, 0.296], [0.916, 0.890], [0.084, 0.890]], inset: 0.05, melt: 0.60 },
    { id: 'doormat',      name: 'Doormat',       price: 29.99, base: P + 'doormat-alaska-off-grid.jpg',    quad: [[0.158, 0.428], [0.893, 0.428], [0.943, 0.902], [0.078, 0.902]], melt: 0.75 },
    { id: 'candle',       name: 'Candle',        price: 19.99, base: P + 'candle-alaska-off-grid.jpg',     box: [0.310, 0.420, 0.690, 0.750], melt: 0.80 },
    { id: 'shower-curtain', name: 'Shower Curtain', price: 59.99, base: P + 'shower-curtain-alaska-off-grid.jpg', box: [0.085, 0.148, 0.915, 0.820], melt: 0.62 },
    { id: 'tapestry',     name: 'Tapestry',      price: 39.99, base: P + 'tapestry-alaska-off-grid.jpg',   box: [0.150, 0.110, 0.850, 0.970], melt: 0.62 },
    { id: 'bath-mat',     name: 'Bath Mat',      price: 29.99, base: P + 'bath-mat-alaska-off-grid.jpg',   box: [0.198, 0.508, 0.878, 0.892], rad: 5, melt: 0.62 },
    { id: 'beach-towel',  name: 'Beach Towel',   price: 39.99, base: P + 'beach-towel-alaska-off-grid.jpg', box: [0.190, 0.060, 0.810, 0.910], melt: 0.62 }
  ];

  var KEY = 'ddMerchCartV1';
  var sel = 1; /* hoodie first — the store's biggest piece */
  var size = null;
  var photoURL = null;
  var photoImg = null;

  var stage = document.getElementById('stage');
  var grid = document.getElementById('pickGrid');
  var fileIn = document.getElementById('photoFile');
  var upBtn = document.getElementById('upBtn');
  var upThumb = document.getElementById('upThumb');
  var sizeWrap = document.getElementById('sizeWrap');
  var sizesEl = document.getElementById('sizes');
  var addBtn = document.getElementById('addBtn');
  var addMsg = document.getElementById('addMsg');

  function money(n) { return '$' + n.toFixed(2); }

  /* ---------- item picker ---------- */
  ITEMS.forEach(function (it, i) {
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'pick' + (i === sel ? ' on' : '');
    b.innerHTML = '<img loading="lazy" src="' + it.base + '" alt="' + it.name + '"><span class="pn">' + it.name + '</span><span class="pp">' + money(it.price) + '</span>';
    b.addEventListener('click', function () { sel = i; syncPick(); render(); });
    grid.appendChild(b);
  });
  function syncPick() {
    grid.querySelectorAll('.pick').forEach(function (el, i) { el.classList.toggle('on', i === sel); });
  }

  /* ---------- sizes ---------- */
  function renderSizes() {
    var it = ITEMS[sel];
    sizesEl.innerHTML = '';
    if (!it.sizes) { sizeWrap.style.display = 'none'; size = null; return; }
    sizeWrap.style.display = '';
    size = it.def;
    it.sizes.forEach(function (s) {
      var b = document.createElement('button');
      b.type = 'button'; b.textContent = s; if (s === size) b.className = 'on';
      b.addEventListener('click', function () {
        size = s;
        sizesEl.querySelectorAll('button').forEach(function (x) { x.classList.remove('on'); });
        b.classList.add('on');
      });
      sizesEl.appendChild(b);
    });
  }

  /* ---------- geometry: homography (flat pieces in perspective) ---------- */
  function insetQuad(quad, f) {
    var cx = 0, cy = 0;
    quad.forEach(function (p) { cx += p[0] / 4; cy += p[1] / 4; });
    return quad.map(function (p) { return [cx + (p[0] - cx) * (1 - f), cy + (p[1] - cy) * (1 - f)]; });
  }
  /* solve the 3x3 homography mapping src points to dst points
     (both lists of 4 [x,y]); returns [a,b,c,d,e,f,g,h] with
     X = (a x + b y + c) / (g x + h y + 1), Y likewise. */
  function solveH(src, dst) {
    var A = [], B = [];
    for (var i = 0; i < 4; i++) {
      var x = src[i][0], y = src[i][1], X = dst[i][0], Y = dst[i][1];
      A.push([x, y, 1, 0, 0, 0, -x * X, -y * X]); B.push(X);
      A.push([0, 0, 0, x, y, 1, -x * Y, -y * Y]); B.push(Y);
    }
    for (var col = 0, row = 0; col < 8 && row < 8; col++, row++) {
      var piv = row;
      for (var r = row + 1; r < 8; r++) if (Math.abs(A[r][col]) > Math.abs(A[piv][col])) piv = r;
      if (Math.abs(A[piv][col]) < 1e-12) continue;
      var tmp = A[row]; A[row] = A[piv]; A[piv] = tmp;
      var tb = B[row]; B[row] = B[piv]; B[piv] = tb;
      for (var r2 = 0; r2 < 8; r2++) {
        if (r2 === row) continue;
        var f = A[r2][col] / A[row][col];
        for (var c2 = col; c2 < 8; c2++) A[r2][c2] -= f * A[row][c2];
        B[r2] -= f * B[row];
      }
    }
    var s = [];
    for (var i2 = 0; i2 < 8; i2++) s.push(B[i2] / A[i2][i2]);
    return s;
  }
  function applyH(H, x, y) {
    var w = H[6] * x + H[7] * y + 1;
    return [(H[0] * x + H[1] * y + H[2]) / w, (H[3] * x + H[4] * y + H[5]) / w];
  }
  function dist(a, b) { var dx = a[0] - b[0], dy = a[1] - b[1]; return Math.sqrt(dx * dx + dy * dy); }

  /* draw src canvas onto ctx through the homography, as a mesh of
     affine-mapped triangles (canvas 2d has no perspective warp). */
  function meshWarp(ctx, src, H, lw, lh) {
    var COLS = 18, ROWS = 14, i, j;
    var pts = [];
    for (j = 0; j <= ROWS; j++) {
      pts.push([]);
      for (i = 0; i <= COLS; i++) pts[j].push(applyH(H, i * lw / COLS, j * lh / ROWS));
    }
    for (j = 0; j < ROWS; j++) for (i = 0; i < COLS; i++) {
      var x0 = i * lw / COLS, x1 = (i + 1) * lw / COLS, y0 = j * lh / ROWS, y1 = (j + 1) * lh / ROWS;
      tri(ctx, src, [x0, y0], [x1, y0], [x0, y1], pts[j][i], pts[j][i + 1], pts[j + 1][i]);
      tri(ctx, src, [x1, y0], [x1, y1], [x0, y1], pts[j][i + 1], pts[j + 1][i + 1], pts[j + 1][i]);
    }
  }
  function tri(ctx, src, s0, s1, s2, d0, d1, d2) {
    var x0 = s0[0], y0 = s0[1], x1 = s1[0], y1 = s1[1], x2 = s2[0], y2 = s2[1];
    var X0 = d0[0], Y0 = d0[1], X1 = d1[0], Y1 = d1[1], X2 = d2[0], Y2 = d2[1];
    var den = (x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0);
    if (Math.abs(den) < 1e-9) return;
    var a = ((X1 - X0) * (y2 - y0) - (X2 - X0) * (y1 - y0)) / den;
    var b = ((X2 - X0) * (x1 - x0) - (X1 - X0) * (x2 - x0)) / den;
    var c = X0 - a * x0 - b * y0;
    var d = ((Y1 - Y0) * (y2 - y0) - (Y2 - Y0) * (y1 - y0)) / den;
    var e = ((Y2 - Y0) * (x1 - x0) - (Y1 - Y0) * (x2 - x0)) / den;
    var f = Y0 - d * x0 - e * y0;
    var cx = (X0 + X1 + X2) / 3, cy = (Y0 + Y1 + Y2) / 3;
    function xp(p) { return [cx + (p[0] - cx) * 1.05, cy + (p[1] - cy) * 1.05]; }
    var e0 = xp(d0), e1 = xp(d1), e2 = xp(d2);
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(e0[0], e0[1]); ctx.lineTo(e1[0], e1[1]); ctx.lineTo(e2[0], e2[1]);
    ctx.closePath(); ctx.clip();
    /* canvas setTransform(a,b,c,d,e,f): X = a x + c y + e, Y = b x + d y + f */
    ctx.setTransform(a, d, b, e, c, f);
    ctx.drawImage(src, 0, 0);
    ctx.restore();
  }

  /* ---------- the melt (the builders' print treatment) ---------- */
  /* smoothstep ramp of the builders' fade_mask: 1 in the solid
     middle (|t| <= inner), melting to 0 at the edge. */
  function ramp(t, inner) {
    var v = (1 - Math.abs(t)) / (1 - inner);
    if (v < 0) v = 0; if (v > 1) v = 1;
    return v * v * (3 - 2 * v);
  }
  function boxBlur(arr, w, h, r) {
    var tmp = new Float32Array(arr.length), out = new Float32Array(arr.length), x, y, k, s, n, xx, yy;
    for (y = 0; y < h; y++) for (x = 0; x < w; x++) {
      s = 0; n = 0;
      for (k = -r; k <= r; k++) { xx = x + k; if (xx < 0 || xx >= w) continue; s += arr[y * w + xx]; n++; }
      tmp[y * w + x] = s / n;
    }
    for (y = 0; y < h; y++) for (x = 0; x < w; x++) {
      s = 0; n = 0;
      for (k = -r; k <= r; k++) { yy = y + k; if (yy < 0 || yy >= h) continue; s += tmp[yy * w + x]; n++; }
      out[y * w + x] = s / n;
    }
    return out;
  }

  var baseCache = {};
  function loadBase(src, cb) {
    if (baseCache[src]) { if (baseCache[src].ok) cb(baseCache[src].img); return; }
    var img = new Image();
    baseCache[src] = { img: img, ok: false };
    img.onload = function () { baseCache[src].ok = true; cb(img); };
    img.onerror = function () { cb(null); };
    img.src = src;
  }

  var paintSeq = 0;
  function paint() {
    var it = ITEMS[sel];
    var cv = stage.querySelector('canvas');
    if (!cv) return;
    var seq = ++paintSeq;
    loadBase(it.base, function (base) {
      if (seq !== paintSeq || !base) return;
      cv.width = base.naturalWidth; cv.height = base.naturalHeight;
      var ctx = cv.getContext('2d');
      ctx.drawImage(base, 0, 0);
      if (photoImg) {
        try { meltOnto(ctx, base, it); }
        catch (err) { try { plainOnto(ctx, base, it); } catch (e2) { /* base alone still reads */ } }
      }
      cv.setAttribute('data-painted', '1');
    });
  }

  function meltOnto(ctx, base, it) {
    var W = base.naturalWidth, Hh = base.naturalHeight;
    var lw, lh, toBase, Hm = null, bx = 0, by = 0;
    if (it.quad) {
      var q = insetQuad(it.quad, it.inset || 0).map(function (p) { return [p[0] * W, p[1] * Hh]; });
      lw = Math.round((dist(q[0], q[1]) + dist(q[3], q[2])) / 2);
      lh = Math.round((dist(q[0], q[3]) + dist(q[1], q[2])) / 2);
      Hm = solveH([[0, 0], [lw, 0], [lw, lh], [0, lh]], q);
      toBase = function (u, v) { return applyH(Hm, u, v); };
    } else {
      bx = it.box[0] * W; by = it.box[1] * Hh;
      lw = Math.round((it.box[2] - it.box[0]) * W);
      lh = Math.round((it.box[3] - it.box[1]) * Hh);
      toBase = function (u, v) { return [bx + u, by + v]; };
    }

    /* base pixels, for sampling the print area's own light */
    var bcv = document.createElement('canvas'); bcv.width = W; bcv.height = Hh;
    var bctx = bcv.getContext('2d'); bctx.drawImage(base, 0, 0);
    var bdata = bctx.getImageData(0, 0, W, Hh).data;

    /* 1. UNDERLAY — the surface the print sits on, rebuilt from the
       frame of base just OUTSIDE the print area: sample the four
       edge profiles a step beyond the print's edges and interpolate
       them smoothly across (a Coons-style fill). Garment stays
       garment, ceramic stays ceramic — and the catalog design that
       used to be printed there is never sampled, so none of it can
       ghost through the melt fringe. Blown up soft from a grid,
       with a hairline edge fade so its own seam melts too. */
    function baseRGB(u, v) {
      var bp = toBase(u, v);
      var sx = Math.max(0, Math.min(W - 1, Math.round(bp[0]))), sy = Math.max(0, Math.min(Hh - 1, Math.round(bp[1])));
      var si = (sy * W + sx) * 4;
      return [bdata[si], bdata[si + 1], bdata[si + 2]];
    }
    var UW = 48, UH = 48, OUT = 0.05;
    var profT = [], profB = [], profL = [], profR = [], pk;
    for (pk = 0; pk < UW; pk++) {
      profT.push(baseRGB((pk + 0.5) * lw / UW, -OUT * lh));
      profB.push(baseRGB((pk + 0.5) * lw / UW, (1 + OUT) * lh));
    }
    for (pk = 0; pk < UH; pk++) {
      profL.push(baseRGB(-OUT * lw, (pk + 0.5) * lh / UH));
      profR.push(baseRGB((1 + OUT) * lw, (pk + 0.5) * lh / UH));
    }
    /* the four frame corners, for the Coons correction below */
    var c00 = baseRGB(-OUT * lw, -OUT * lh), c10 = baseRGB((1 + OUT) * lw, -OUT * lh);
    var c01 = baseRGB(-OUT * lw, (1 + OUT) * lh), c11 = baseRGB((1 + OUT) * lw, (1 + OUT) * lh);
    var uc = document.createElement('canvas'); uc.width = UW; uc.height = UH;
    var uctx = uc.getContext('2d');
    var uid = uctx.createImageData(UW, UH);
    for (var uy = 0; uy < UH; uy++) for (var ux = 0; ux < UW; ux++) {
      var fx = (ux + 0.5) / UW, fy = (uy + 0.5) / UH, di = (uy * UW + ux) * 4, ch;
      for (ch = 0; ch < 3; ch++) {
        /* full Coons patch: the field equals each edge profile
           exactly along that edge (the bilinear corner term is
           subtracted back out), so the underlay meets the base
           around the print with no visible step. */
        uid.data[di + ch] = (1 - fy) * profT[ux][ch] + fy * profB[ux][ch]
                          + (1 - fx) * profL[uy][ch] + fx * profR[uy][ch]
                          - ((1 - fx) * (1 - fy) * c00[ch] + fx * (1 - fy) * c10[ch]
                             + (1 - fx) * fy * c01[ch] + fx * fy * c11[ch]);
      }
      uid.data[di + 3] = 255;
    }
    uctx.putImageData(uid, 0, 0);
    var under = document.createElement('canvas'); under.width = lw; under.height = lh;
    var unctx = under.getContext('2d');
    unctx.imageSmoothingEnabled = true;
    unctx.drawImage(uc, 0, 0, lw, lh);
    var unid = unctx.getImageData(0, 0, lw, lh);
    for (var py = 0; py < lh; py++) {
      var efy = ramp(2 * (py + 0.5) / lh - 1, 0.97);
      for (var px = 0; px < lw; px++) {
        unid.data[(py * lw + px) * 4 + 3] = 255 * efy * ramp(2 * (px + 0.5) / lw - 1, 0.97);
      }
    }
    unctx.putImageData(unid, 0, 0);

    /* 2. SHADING — the surface field's luminance on a grid, blurred
       and percentile-normalized into a gentle band of the builders'
       multiplier (0.70..1.05 of their 0.52..1.06): this field is
       broad light only, so the photo takes the piece's light and
       shadow without wearing its old design as a pattern. The
       normalization denominator is floored so a near-flat field
       (a black garment) can't amplify noise into fake folds. */
    var GW = 56, GH = 56;
    var gc = document.createElement('canvas'); gc.width = GW; gc.height = GH;
    var gctx = gc.getContext('2d');
    gctx.drawImage(under, 0, 0, GW, GH);
    var gd = gctx.getImageData(0, 0, GW, GH).data;
    var lum = new Float32Array(GW * GH);
    for (var gi = 0; gi < GW * GH; gi++) lum[gi] = 0.299 * gd[gi * 4] + 0.587 * gd[gi * 4 + 1] + 0.114 * gd[gi * 4 + 2];
    lum = boxBlur(lum, GW, GH, 2);
    var sorted = Array.prototype.slice.call(lum).sort(function (a, b) { return a - b; });
    var p2 = sorted[Math.floor(0.02 * (sorted.length - 1))], p98 = sorted[Math.ceil(0.98 * (sorted.length - 1))];
    var den = Math.max(p98 - p2, 24);
    var mult = new Float32Array(GW * GH);
    for (var mi = 0; mi < lum.length; mi++) {
      var norm = (lum[mi] - p2) / den;
      if (norm < 0) norm = 0; if (norm > 1) norm = 1;
      mult[mi] = 0.70 + 0.35 * norm;
    }
    function multAt(u, v) { /* bilinear over the shading grid */
      var gx = u / lw * (GW - 1), gy = v / lh * (GH - 1);
      var x0 = Math.floor(gx), y0 = Math.floor(gy);
      var x1 = Math.min(GW - 1, x0 + 1), y1 = Math.min(GH - 1, y0 + 1);
      var fx = gx - x0, fy = gy - y0;
      var top = mult[y0 * GW + x0] * (1 - fx) + mult[y0 * GW + x1] * fx;
      var bot = mult[y1 * GW + x0] * (1 - fx) + mult[y1 * GW + x1] * fx;
      return top * (1 - fy) + bot * fy;
    }

    /* 3. THE PRINT LAYER — photo cover-fit, shaded, edge-melted. */
    var layer = document.createElement('canvas'); layer.width = lw; layer.height = lh;
    var lctx = layer.getContext('2d');
    var pa = photoImg.naturalWidth / photoImg.naturalHeight, la = lw / lh;
    var sw, sh, sox, soy;
    if (pa > la) { sh = photoImg.naturalHeight; sw = sh * la; sox = (photoImg.naturalWidth - sw) / 2; soy = 0; }
    else { sw = photoImg.naturalWidth; sh = sw / la; sox = 0; soy = (photoImg.naturalHeight - sh) / 2; }
    lctx.drawImage(photoImg, sox, soy, sw, sh, 0, 0, lw, lh);
    var lid = lctx.getImageData(0, 0, lw, lh), ld = lid.data;
    var inner = (typeof it.melt === 'number') ? it.melt : 0.55;
    for (var y = 0; y < lh; y++) {
      var fy = ramp(2 * (y + 0.5) / lh - 1, inner);
      for (var x = 0; x < lw; x++) {
        var idx = (y * lw + x) * 4;
        if (fy === 0) { ld[idx + 3] = 0; continue; }
        var m = multAt(x, y);
        ld[idx] *= m; ld[idx + 1] *= m; ld[idx + 2] *= m;
        ld[idx + 3] = ld[idx + 3] * fy * ramp(2 * (x + 0.5) / lw - 1, inner);
      }
    }
    lctx.putImageData(lid, 0, 0);

    /* lay the underlay, then the melted print, onto the piece */
    if (Hm) {
      meshWarp(ctx, under, Hm, lw, lh);
      meshWarp(ctx, layer, Hm, lw, lh);
    } else if (it.rad) {
      ctx.save();
      roundRectPath(ctx, bx, by, lw, lh, it.rad * Math.min(lw, lh) / 100);
      ctx.clip();
      ctx.drawImage(under, bx, by);
      ctx.drawImage(layer, bx, by);
      ctx.restore();
    } else {
      ctx.drawImage(under, bx, by);
      ctx.drawImage(layer, bx, by);
    }
  }
  function roundRectPath(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y); ctx.arcTo(x + w, y, x + w, y + r, r);
    ctx.lineTo(x + w, y + h - r); ctx.arcTo(x + w, y + h, x + w - r, y + h, r);
    ctx.lineTo(x + r, y + h); ctx.arcTo(x, y + h, x, y + h - r, r);
    ctx.lineTo(x, y + r); ctx.arcTo(x, y, x + r, y, r);
    ctx.closePath();
  }
  /* if anything in the melt ever fails on a shopper's phone, the
     preview falls back to a plain cover-fit — never a broken stage. */
  function plainOnto(ctx, base, it) {
    var W = base.naturalWidth, Hh = base.naturalHeight;
    if (it.quad) return;
    var bx = it.box[0] * W, by = it.box[1] * Hh, bw = (it.box[2] - it.box[0]) * W, bh = (it.box[3] - it.box[1]) * Hh;
    var pa = photoImg.naturalWidth / photoImg.naturalHeight, la = bw / bh, sw, sh, sox, soy;
    if (pa > la) { sh = photoImg.naturalHeight; sw = sh * la; sox = (photoImg.naturalWidth - sw) / 2; soy = 0; }
    else { sw = photoImg.naturalWidth; sh = sw / la; sox = 0; soy = (photoImg.naturalHeight - sh) / 2; }
    ctx.drawImage(photoImg, sox, soy, sw, sh, bx, by, bw, bh);
  }

  /* ---------- preview ---------- */
  function render() {
    var it = ITEMS[sel];
    renderSizes();
    addBtn.textContent = '🛒 ADD TO CART — ' + money(it.price);
    var html = '<canvas class="base" width="1000" height="1000"></canvas>';
    if (!photoURL) html += '<div class="nophoto">Your photo lands right here.<br>Put it in up top — Step 1.</div>';
    stage.innerHTML = html;
    paint();
  }

  /* ---------- photo in ---------- */
  fileIn.addEventListener('change', function () {
    var f = fileIn.files && fileIn.files[0];
    if (!f) return;
    if (photoURL) URL.revokeObjectURL(photoURL);
    photoURL = URL.createObjectURL(f);
    photoImg = null;
    var im = new Image();
    im.onload = function () { photoImg = im; render(); };
    im.src = photoURL;
    upThumb.src = photoURL; upThumb.style.display = 'block';
    upBtn.textContent = '✓ YOUR PHOTO IS IN — TAP TO CHANGE IT';
    upBtn.classList.add('done');
    addMsg.textContent = '';
    render();
    document.getElementById('step3').scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  /* ---------- cart (same cart as the whole store) ---------- */
  function load() { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch (e) { return []; } }
  function save(c) { localStorage.setItem(KEY, JSON.stringify(c)); }
  function badge() {
    var b = document.getElementById('ddCartBar');
    if (b) b.textContent = '🛒 CART (' + load().reduce(function (a, i) { return a + i.qty; }, 0) + ')';
  }
  addBtn.addEventListener('click', function () {
    var it = ITEMS[sel];
    if (!photoURL) {
      addMsg.textContent = 'Put your photo in first — Step 1, up top.';
      var s1 = document.getElementById('step1');
      s1.classList.remove('flash'); void s1.offsetWidth; s1.classList.add('flash');
      s1.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }
    var item = {
      slug: 'custom-' + it.id,
      name: 'CUSTOM — ' + it.name + ' (your photo)',
      price: it.price,
      size: it.sizes ? (size || it.def) : null,
      qty: 1,
      img: it.base
    };
    var c = load();
    var found = null;
    for (var i = 0; i < c.length; i++) if (c[i].slug === item.slug && c[i].size === item.size) found = c[i];
    if (found) found.qty += 1; else c.push(item);
    save(c); badge();
    addMsg.innerHTML = '✓ IN THE CART — CUSTOM ' + it.name.toUpperCase() + '.<br>Now text your photo + your name to <b>(423) 523-0228</b> so it matches your order.<br><a href="/merch/cart/">SEE MY CART →</a>';
  });

  render();
})();
