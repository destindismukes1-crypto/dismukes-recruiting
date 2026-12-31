/* Dismukes Recruiting merch cart — Dec 29, 2026.
   One cart for the whole store: ADD TO CART on item pages only (tiles
   are for looking — Destin's ruling, Dec 29, 2026),
   a cart button in the store header on every merch page, and one cart
   page at /merch/cart/. The cart lives in the shopper's own browser
   (localStorage). Checkout = the store's real ways to pay: card through
   Stripe Checkout — our own little checkout maker builds a Stripe page
   with the exact cart total already in (the buyer NEVER types an
   amount) — or Cash App / Chime with the order in the note. No card
   fields on this site, ever — card entry happens on Stripe's own
   page. */
(function () {
  'use strict';

  /* CARD CHECKOUT (Dec 30, 2026 — Destin's ruling: the buyer NEVER
     types an amount). The cart sends the order to our checkout maker,
     a tiny Vercel function, which builds a Stripe Checkout page with
     the exact total already in and sends the buyer there; Stripe
     returns them to /merch/thanks/ after payment. The card button only
     appears when the maker answers "ready" (its Stripe key is set) —
     until then the button stays away and Cash App / Chime carries the
     store, same as before. There is NO payment link in this file and
     no buyer is ever sent to a type-the-amount page. */
  var CHECKOUT_API = 'https://dismukes-checkout.vercel.app/api/create-checkout';

  /* Flat shipping on every order — $4.99, set Dec 30, 2026 to match the
     Google Merchant Center shipping policy. Always added to the total. */
  var SHIPPING = 4.99;

  var KEY = 'ddMerchCartV1';
  var ADULT = ['S', 'M', 'L', 'XL', '2XL', '3XL'];
  function sizeSet(slug) {
    if (/^(kids-tee|kids-hoodie)-/.test(slug)) return { sizes: ['4', '6', '8', '10', '12'], def: '8' };
    if (/^baby-onesie-/.test(slug)) return { sizes: ['6M', '12M', '18M', '24M'], def: '12M' };
    if (/^(leggings|a-line-dress)-/.test(slug)) return { sizes: ['XS', 'S', 'M', 'L', 'XL'], def: 'M' };
    if (/^socks-/.test(slug)) return { sizes: ['M', 'L'], def: 'M' };
    if (/^(hoodie|sweatpants|dec28|new27|newdrop)-/.test(slug) || slug === 'captain-of-the-deep') return { sizes: ADULT, def: 'XL' };
    return null;
  }
  function load() { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch (e) { return []; } }
  function save(c) { localStorage.setItem(KEY, JSON.stringify(c)); }
  function money(n) { return '$' + n.toFixed(2); }
  function count(c) { return c.reduce(function (a, i) { return a + i.qty; }, 0); }
  function total(c) { return c.reduce(function (a, i) { return a + i.qty * i.price; }, 0); }
  function abs(u) { try { return new URL(u, location.href).pathname; } catch (e) { return u; } }

  var style = document.createElement('style');
  style.textContent =
    '#ddCartBar{margin-left:auto;background:#FF6A00;color:#000;font-weight:900;font-size:16px;' +
    'padding:9px 13px;border-radius:999px;border:2px solid #39FF14;text-decoration:none;white-space:nowrap}' +
    '#ddCartBar:active{background:#39FF14}' +
    /* Dec 29, 2026 — Destin's phone: the CART pill ran off the right edge
       of the header on a 360px screen. On narrow screens the whole brand
       row slims down (logo, name, pill) so the pill fits fully on screen. */
    '@media (max-width:520px){.brandbar{gap:8px;padding:10px 10px 2px}' +
    '.brandbar img{height:42px}' +
    '.brandbar .bname{font-size:16.5px}' +
    '.brandbar .bname small{font-size:11.5px}' +
    '#ddCartBar{font-size:13.5px;padding:7px 9px;border-width:2px}}' +
    '.dd-addcart{display:block;width:100%;margin:12px 0 4px;background:#FF6A00;color:#000;border:3px solid #39FF14;' +
    'border-radius:12px;font-size:20px;font-weight:900;letter-spacing:.4px;padding:15px 10px;cursor:pointer}' +
    '.dd-addcart:active{background:#39FF14}' +
    /* Dec 29, 2026 — Destin's correction: tiles carry NO add-to-cart
       button at all. A tile is for looking: clean picture, name, price,
       tap opens the item. ADD TO CART lives only on the item page. */
    '#ddToast{position:fixed;left:50%;bottom:22px;transform:translateX(-50%);background:#39FF14;color:#000;' +
    'font-weight:900;font-size:16.5px;padding:12px 18px;border-radius:999px;border:2px solid #000;z-index:99;' +
    'box-shadow:0 6px 24px rgba(0,0,0,.5);display:none;max-width:92vw;text-align:center}' +
    '.dd-crow{display:flex;gap:10px;background:#0d0d0d;border:2px solid #39FF14;border-radius:12px;padding:10px;margin:0 0 10px;align-items:center}' +
    '.dd-crow img{width:74px;height:74px;object-fit:cover;border-radius:8px;flex:0 0 74px}' +
    '.dd-crow .dd-cname{font-weight:800;font-size:16.5px;line-height:1.25}' +
    '.dd-crow select{background:#000;color:#fff;border:2px solid #39FF14;border-radius:8px;font-size:15px;padding:6px;margin-top:5px}' +
    '.dd-qty{display:flex;align-items:center;gap:7px;margin-top:6px}' +
    '.dd-qty button{background:#FF6A00;color:#000;border:0;border-radius:8px;font-size:18px;font-weight:900;width:34px;height:34px;cursor:pointer}' +
    '.dd-qty b{font-size:17px;min-width:18px;text-align:center}' +
    '.dd-cline{margin-left:auto;text-align:right}' +
    '.dd-cprice{font-size:18px;font-weight:800;color:#39FF14}' +
    '.dd-rm{display:block;margin-top:6px;background:none;border:0;color:#FF6A00;font-weight:800;font-size:14px;cursor:pointer;padding:2px}' +
    '.dd-shiprow{text-align:center;font-size:18px;font-weight:800;margin:12px 0 0;color:#E4E4E4}' +
    '.dd-shiprow span{color:#39FF14}' +
    '.dd-totalrow{text-align:center;font-size:24px;font-weight:900;margin:14px 0 4px}' +
    '.dd-totalrow span{color:#39FF14}' +
    '.dd-bigbtn{display:block;text-align:center;background:#FF6A00;color:#000;font-weight:900;font-size:20px;' +
    'letter-spacing:.4px;padding:16px 12px;border-radius:12px;border:3px solid #39FF14;text-decoration:none;margin:12px 0;cursor:pointer;width:100%}' +
    '.dd-bigbtn:active{background:#39FF14}' +
    '.dd-copy{background:#39FF14}' +
    '.dd-note{text-align:center;font-size:16.5px;line-height:1.5;color:#E4E4E4;margin:6px 0}' +
    '.dd-clear{display:block;margin:16px auto 4px;background:none;border:0;color:#999;font-size:14.5px;text-decoration:underline;cursor:pointer}';
  document.head.appendChild(style);

  function toast(msg) {
    var t = document.getElementById('ddToast');
    if (!t) { t = document.createElement('div'); t.id = 'ddToast'; document.body.appendChild(t); }
    t.textContent = msg; t.style.display = 'block';
    clearTimeout(t._h); t._h = setTimeout(function () { t.style.display = 'none'; }, 2200);
  }
  function badge() {
    var b = document.getElementById('ddCartBar');
    if (b) b.textContent = '🛒 CART (' + count(load()) + ')';
  }
  function addItem(it) {
    var c = load();
    var found = null;
    for (var i = 0; i < c.length; i++) if (c[i].slug === it.slug && c[i].size === it.size) found = c[i];
    if (found) found.qty += 1; else c.push(it);
    save(c); badge();
    toast('✓ IN THE CART — ' + it.name + (it.size ? ' (' + it.size + ')' : ''));
  }

  /* header cart button on every merch page */
  var bar = document.querySelector('.brandbar');
  if (bar && !document.getElementById('ddCartBar')) {
    var a = document.createElement('a');
    a.id = 'ddCartBar'; a.href = '/merch/cart/'; a.textContent = '🛒 CART (0)';
    bar.appendChild(a);
  }

  /* item page: ADD TO CART under the buy area (price, size picker, note) */
  var m = location.pathname.match(/\/merch\/item\/([a-z0-9-]+)\//);
  if (m) {
    var slug = m[1];
    var priceEl = document.querySelector('.price');
    var h1 = document.querySelector('h1');
    var hero = document.querySelector('.hero') || document.querySelector('.wrap img');
    if (priceEl && h1) {
      var btn = document.createElement('button');
      btn.className = 'dd-addcart'; btn.type = 'button'; btn.textContent = '🛒 ADD TO CART';
      var anchor = document.querySelector('.notebox') || priceEl;
      anchor.parentNode.insertBefore(btn, anchor.nextSibling);
      /* Dec 29, 2026 — MAKE IT YOURS: one small line under the buy area
         of every item page, into the custom photo door. */
      var cust = document.createElement('a');
      cust.href = '/merch/custom/';
      cust.textContent = '📷 WANT YOUR OWN PHOTO ON ONE? MAKE IT YOURS →';
      cust.style.cssText = 'display:block;text-align:center;margin:10px 0 2px;color:#39FF14;font-weight:800;font-size:16px;text-decoration:underline;';
      btn.parentNode.insertBefore(cust, btn.nextSibling);
      btn.addEventListener('click', function () {
        var on = document.querySelector('#sizes button.on');
        var ss = sizeSet(slug);
        addItem({
          slug: slug, name: h1.textContent.trim(),
          price: parseFloat(priceEl.textContent.replace(/[^0-9.]/g, '')),
          size: on ? on.textContent.trim() : (ss ? ss.def : null),
          qty: 1, img: hero ? abs(hero.getAttribute('src')) : ''
        });
      });
    }
  }

  /* cart page */
  var root = document.getElementById('ddCartRoot');
  if (root) renderCart(root);
  function renderCart(root) {
    var c = load();
    if (!c.length) {
      root.innerHTML = '<p class="dd-note" style="font-size:19px;margin:22px 0">Your cart is empty — go pick something good.</p>' +
        '<a class="dd-bigbtn" href="/merch/">← BACK TO THE STORE</a>';
      return;
    }
    var html = '';
    c.forEach(function (it, idx) {
      var ss = sizeSet(it.slug);
      var sel = '';
      if (ss) {
        sel = '<select data-size="' + idx + '">' + ss.sizes.map(function (s) {
          return '<option' + (s === it.size ? ' selected' : '') + '>' + s + '</option>';
        }).join('') + '</select>';
      }
      var isCustom = /^custom-/.test(it.slug);
      html += '<div class="dd-crow">' +
        (it.img ? '<img src="' + it.img + '" alt="">' : '') +
        '<div><div class="dd-cname">' + it.name + '</div>' +
        (isCustom ? '<div style="font-size:14px;line-height:1.45;color:#FFD54F;margin-top:4px;">📷 YOUR PHOTO: after you order, text your photo + your name to <b>(423) 523-0228</b> so it matches this order. DD confirms by text before it\'s made.</div>' : '') + sel +
        '<div class="dd-qty"><button data-dec="' + idx + '">−</button><b>' + it.qty + '</b><button data-inc="' + idx + '">+</button></div></div>' +
        '<div class="dd-cline"><div class="dd-cprice">' + money(it.price * it.qty) + '</div>' +
        '<button class="dd-rm" data-rm="' + idx + '">✖ REMOVE</button></div></div>';
    });
    var t = total(c);
    var grand = t + SHIPPING;
    var hasCustom = c.some(function (it) { return /^custom-/.test(it.slug); });
    var order = 'MY ORDER — DISMUKES RECRUITING MERCH\n' + c.map(function (it) {
      return '• ' + it.name + (it.size ? ' — Size ' + it.size : '') + ' ×' + it.qty + ' — ' + money(it.price * it.qty);
    }).join('\n') + '\nSHIPPING: ' + money(SHIPPING) + '\nTOTAL: ' + money(grand) +
      (hasCustom ? '\nCUSTOM PHOTO: I will text my photo + my name to (423) 523-0228 so it matches this order.' : '');
    html += '<div class="dd-shiprow">SHIPPING <span>' + money(SHIPPING) + '</span></div>';
    html += '<div class="dd-totalrow">YOUR TOTAL: <span>' + money(grand) + '</span></div>';
    html += '<div id="ddCardSlot"></div>';
    html += '<button class="dd-bigbtn dd-copy" id="ddCopy">📋 COPY MY ORDER</button>' +
      '<div class="paysign">PAY HERE ON MY SITE</div>' +
      '<p class="step">No card machine, no middleman. You send the money straight to DD:</p>' +
      '<p class="step"><span class="n">1.</span> Send your total — <b>' + money(grand) + '</b> — on <b>Cash App: $dismukes2</b> or <b>Chime: $DDBABY12</b>. Put your order in the payment note — tap COPY MY ORDER above and paste it in.</p>' +
      '<p class="step"><span class="n">2.</span> Text your name + mailing address to <b>(423) 523-0228</b> so DD knows where it goes.</p>' +
      (hasCustom ? '<p class="step">📷 <b>Got a CUSTOM piece in this order?</b> Text your photo + your name to <b>(423) 523-0228</b> too — that\'s how DD matches your photo to your order.</p>' : '') +
      '<p class="step"><span class="n">3.</span> DD confirms your order by text before anything is made.</p>' +
      '<p class="shipdate">🚚 IT GETS SHIPPED TO YOU — YOUR ARRIVAL DATE COMES BY EMAIL.</p>' +
      '<button class="dd-clear" id="ddClear">clear the whole cart</button>';
    root.innerHTML = html;
    root.querySelectorAll('[data-inc]').forEach(function (b) { b.addEventListener('click', function () { var c2 = load(); c2[+b.dataset.inc].qty++; save(c2); badge(); renderCart(root); }); });
    root.querySelectorAll('[data-dec]').forEach(function (b) { b.addEventListener('click', function () { var c2 = load(); var i = +b.dataset.dec; c2[i].qty--; if (c2[i].qty < 1) c2.splice(i, 1); save(c2); badge(); renderCart(root); }); });
    root.querySelectorAll('[data-rm]').forEach(function (b) { b.addEventListener('click', function () { var c2 = load(); c2.splice(+b.dataset.rm, 1); save(c2); badge(); renderCart(root); }); });
    root.querySelectorAll('[data-size]').forEach(function (s) { s.addEventListener('change', function () { var c2 = load(); c2[+s.dataset.size].size = s.value; save(c2); renderCart(root); }); });
    var cp = document.getElementById('ddCopy');
    if (cp) cp.addEventListener('click', function () {
      function done() { cp.textContent = '✓ COPIED — PASTE IT IN YOUR PAYMENT NOTE'; setTimeout(function () { cp.textContent = '📋 COPY MY ORDER'; }, 2400); }
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(order).then(done, function () { fallback(); });
      else fallback();
      function fallback() { var ta = document.createElement('textarea'); ta.value = order; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); } catch (e) {} ta.remove(); done(); }
    });
    var cl = document.getElementById('ddClear');
    if (cl) cl.addEventListener('click', function () { save([]); badge(); renderCart(root); });
    wireCard(root, c, grand);
  }

  /* Card button: ask the checkout maker if it is ready (Stripe key
     set). If it is, show PAY HERE ON MY SITE; tapping sends the exact
     order and rides to the Stripe Checkout page the maker builds.
     If the maker is not ready or cannot be reached, the button simply
     never appears — Cash App / Chime below is the road, no dead ends. */
  function wireCard(root, cart, grand) {
    var slot = root.querySelector('#ddCardSlot');
    if (!slot || !CHECKOUT_API) return;
    fetch(CHECKOUT_API, { method: 'GET' })
      .then(function (r) { return r.json(); })
      .then(function (s) {
        if (!s || !s.ready) return;
        slot.innerHTML = '<button class="dd-bigbtn" id="ddCardBtn" type="button" style="font-family:inherit">💳 PAY HERE ON MY SITE</button>' +
          '<p class="dd-note">Pay by card — Stripe\'s secure page opens with your total already in: <b>' + money(grand) + '</b>. No typing the amount.</p>' +
          '<p class="dd-note" id="ddCardErr" style="display:none;color:#FF6A00;font-weight:800"></p>';
        var btn = slot.querySelector('#ddCardBtn');
        btn.addEventListener('click', function () {
          btn.disabled = true;
          btn.textContent = 'OPENING SECURE CHECKOUT…';
          fetch(CHECKOUT_API, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              items: cart.map(function (it) {
                return { name: it.name, size: it.size, qty: it.qty, price: it.price };
              })
            })
          })
            .then(function (r) { return r.json().then(function (j) { return { ok: r.ok, j: j }; }); })
            .then(function (x) {
              if (x.ok && x.j && x.j.url) { location.href = x.j.url; return; }
              throw new Error('no checkout url');
            })
            .catch(function () {
              var e = slot.querySelector('#ddCardErr');
              if (e) {
                e.style.display = 'block';
                e.textContent = 'Card pay hit a snag — Cash App or Chime below works right now.';
              }
              btn.disabled = false;
              btn.textContent = '💳 PAY HERE ON MY SITE';
            });
        });
      })
      .catch(function () { /* maker unreachable — button stays away */ });
  }

  badge();
})();
