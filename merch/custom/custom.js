/* MAKE IT YOURS — custom photo items. Dec 29, 2026.
   The shopper's photo never leaves their phone here: it is read into
   the page for the preview only. They text the photo to DD after
   ordering (the store's standing flow) so it matches their order.
   Item names + prices come straight from the live catalog item pages;
   each preview sits in the same print area the store's own builders
   use for that piece (PRINT_BOX / scene quads in merch-product-build),
   melted in with the light-and-shadow shading those prints carry.
   Same cart as the whole store: localStorage ddMerchCartV1. */
(function () {
  'use strict';

  var ADULT = ['S', 'M', 'L', 'XL', '2XL', '3XL'];
  var P = '/assets/merch-products/';
  /* box: [x0,y0,x1,y1] fractions of the product picture — the print
     area from the store builders. quad: the four corners of a flat
     piece lying in perspective (rugs, doormats), inset = how far the
     print sits inside the piece's own border. poster: fitted by the
     poster's own builder rule. rad: corner rounding of the print. */
  var ITEMS = [
    { id: 'tee',          name: 'T-Shirt',       price: 29.99, base: P + 'captain-of-the-deep.jpg',        box: [0.245, 0.195, 0.755, 0.845], sizes: ADULT, def: 'XL' },
    { id: 'hoodie',       name: 'Hoodie',        price: 44.99, base: P + 'hoodie-alaska-off-grid.jpg',     box: [0.208, 0.248, 0.792, 0.862], sizes: ADULT, def: 'XL' },
    { id: 'sweatpants',   name: 'Sweatpants',    price: 44.99, base: P + 'sweatpants-alaska-off-grid.jpg', box: [0.255, 0.150, 0.745, 0.550], sizes: ADULT, def: 'XL' },
    { id: 'coffee-mug',   name: 'Coffee Mug',    price: 19.99, base: P + 'coffee-mug-alaska-off-grid.jpg', box: [0.220, 0.320, 0.620, 0.820] },
    { id: 'travel-mug',   name: 'Travel Mug',    price: 24.99, base: P + 'travel-mug-alaska-off-grid.jpg', box: [0.315, 0.330, 0.625, 0.850] },
    { id: 'water-bottle', name: 'Water Bottle',  price: 24.99, base: P + 'water-bottle-alaska-off-grid.jpg', box: [0.395, 0.360, 0.595, 0.850] },
    { id: 'phone-case',   name: 'Phone Case',    price: 24.99, base: '/assets/merch-catalog/case-alaska-off-grid.jpg', box: [0.115, 0.135, 0.885, 0.815], rad: 9 },
    { id: 'poster',       name: 'Poster',        price: 24.99, base: P + 'poster-alaska-off-grid.jpg',     box: [0.225, 0.100, 0.775, 0.900] },
    { id: 'tote-bag',     name: 'Tote Bag',      price: 24.99, base: P + 'tote-bag-alaska-off-grid.jpg',   box: [0.200, 0.440, 0.730, 0.880] },
    { id: 'backpack',     name: 'Backpack',      price: 59.99, base: P + 'backpack-alaska-off-grid.jpg',   box: [0.260, 0.460, 0.660, 0.790] },
    { id: 'laptop-sleeve', name: 'Laptop Sleeve', price: 34.99, base: P + 'laptop-sleeve-alaska-off-grid.jpg', box: [0.130, 0.290, 0.830, 0.790] },
    { id: 'apron',        name: 'Apron',         price: 29.99, base: P + 'apron-alaska-off-grid.jpg',      box: [0.235, 0.300, 0.720, 0.930] },
    { id: 'hat',          name: 'Cap',           price: 27.99, base: P + 'hat-alaska-off-grid.jpg',        box: [0.350, 0.300, 0.595, 0.565] },
    { id: 'beanie',       name: 'Beanie',        price: 24.99, base: P + 'beanie-alaska-off-grid.jpg',     box: [0.300, 0.585, 0.660, 0.745] },
    { id: 'throw-pillow', name: 'Throw Pillow',  price: 29.99, base: P + 'throw-pillow-alaska-off-grid.jpg', box: [0.150, 0.210, 0.810, 0.830], rad: 4 },
    { id: 'throw-blanket', name: 'Throw Blanket', price: 49.99, base: P + 'throw-blanket-alaska-off-grid.jpg', box: [0.105, 0.105, 0.895, 0.895], rad: 3 },
    { id: 'area-rug',     name: 'Area Rug',      price: 54.99, base: P + 'area-rug-alaska-off-grid.jpg',   quad: [[0.262, 0.296], [0.738, 0.296], [0.916, 0.890], [0.084, 0.890]], inset: 0.05 },
    { id: 'doormat',      name: 'Doormat',       price: 29.99, base: P + 'doormat-alaska-off-grid.jpg',    quad: [[0.272, 0.300], [0.728, 0.300], [0.934, 0.806], [0.066, 0.806]], inset: 0.07 },
    { id: 'candle',       name: 'Candle',        price: 19.99, base: P + 'candle-alaska-off-grid.jpg',     box: [0.310, 0.420, 0.690, 0.750] },
    { id: 'shower-curtain', name: 'Shower Curtain', price: 59.99, base: P + 'shower-curtain-alaska-off-grid.jpg', box: [0.068, 0.148, 0.932, 0.864] },
    { id: 'tapestry',     name: 'Tapestry',      price: 39.99, base: P + 'tapestry-alaska-off-grid.jpg',   box: [0.150, 0.110, 0.850, 0.970] },
    { id: 'bath-mat',     name: 'Bath Mat',      price: 29.99, base: P + 'bath-mat-alaska-off-grid.jpg',   box: [0.085, 0.220, 0.915, 0.780], rad: 5 },
    { id: 'beach-towel',  name: 'Beach Towel',   price: 39.99, base: P + 'beach-towel-alaska-off-grid.jpg', box: [0.190, 0.060, 0.810, 0.910] }
  ];

  var KEY = 'ddMerchCartV1';
  var sel = 1; /* hoodie first — the store's biggest piece */
  var size = null;
  var photoURL = null;
  var photoAspect = 0;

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

  /* ---------- perspective (rugs, doormats) ---------- */
  function insetQuad(quad, f) {
    var cx = 0, cy = 0;
    quad.forEach(function (p) { cx += p[0] / 4; cy += p[1] / 4; });
    return quad.map(function (p) { return [cx + (p[0] - cx) * (1 - f), cy + (p[1] - cy) * (1 - f)]; });
  }
  /* homography from the stage rectangle to the quad (both in stage
     pixels), solved as an 8x8 system and handed to CSS as matrix3d —
     the same warp the builders put on flat pieces lying in a scene. */
  function matrixFor(quad, w, h) {
    var src = [[0, 0], [w, 0], [w, h], [0, h]];
    var dst = quad.map(function (p) { return [p[0] * w, p[1] * h]; });
    var A = [], B = [];
    for (var i = 0; i < 4; i++) {
      var x = src[i][0], y = src[i][1], X = dst[i][0], Y = dst[i][1];
      A.push([x, y, 1, 0, 0, 0, -x * X, -y * X]); B.push(X);
      A.push([0, 0, 0, x, y, 1, -x * Y, -y * Y]); B.push(Y);
    }
    /* gaussian elimination with partial pivoting */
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
    /* H = [[s0,s1,s2],[s3,s4,s5],[s6,s7,1]] — CSS matrix3d is column-major */
    return 'matrix3d(' + [s[0], s[3], 0, s[6], s[1], s[4], 0, s[7], 0, 0, 1, 0, s[2], s[5], 0, 1].join(',') + ')';
  }

  /* ---------- preview ---------- */
  function render() {
    var it = ITEMS[sel];
    renderSizes();
    addBtn.textContent = '🛒 ADD TO CART — ' + money(it.price);
    var html = '<img class="base" src="' + it.base + '" alt="' + it.name + '">';
    if (photoURL) {
      if (it.quad) {
        html += '<div class="warp" data-quad="1"><img src="' + photoURL + '" alt="Your photo on the ' + it.name + '"></div>' +
                '<div class="melt" data-melt="1" style="display:none"></div>';
      } else {
        var b = it.box;
        var rad = it.rad ? ';border-radius:' + it.rad + '%' : '';
        html += '<div class="ph" style="left:' + (b[0] * 100) + '%;top:' + (b[1] * 100) + '%;width:' + ((b[2] - b[0]) * 100) + '%;height:' + ((b[3] - b[1]) * 100) + '%' + rad + '">' +
                '<img src="' + photoURL + '" alt="Your photo on the ' + it.name + '"></div>' +
                '<div class="melt" style="left:' + (b[0] * 100) + '%;top:' + (b[1] * 100) + '%;width:' + ((b[2] - b[0]) * 100) + '%;height:' + ((b[3] - b[1]) * 100) + '%' + rad + '"></div>';
      }
    } else {
      html += '<div class="nophoto">Your photo lands right here.<br>Put it in up top — Step 1.</div>';
    }
    stage.innerHTML = html;
    if (photoURL && it.quad) {
      var base = stage.querySelector('.base');
      if (base.complete && base.naturalWidth) applyWarp();
      else base.addEventListener('load', applyWarp);
    }
  }
  function applyWarp() {
    var it = ITEMS[sel];
    var el = stage.querySelector('[data-quad]');
    if (!el) return;
    var w = stage.clientWidth, h = stage.clientHeight;
    if (!w || !h) return;
    el.style.width = w + 'px'; el.style.height = h + 'px';
    el.style.transform = matrixFor(insetQuad(it.quad, it.inset || 0), w, h);
    var melt = stage.querySelector('[data-melt]');
    if (melt) { melt.style.display = 'none'; }
  }
  window.addEventListener('resize', applyWarp);

  /* ---------- photo in ---------- */
  fileIn.addEventListener('change', function () {
    var f = fileIn.files && fileIn.files[0];
    if (!f) return;
    if (photoURL) URL.revokeObjectURL(photoURL);
    photoURL = URL.createObjectURL(f);
    var im = new Image();
    im.onload = function () { photoAspect = im.naturalWidth / im.naturalHeight; render(); };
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
