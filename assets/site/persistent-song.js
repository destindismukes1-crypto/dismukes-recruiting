/* ============================================================
   DD's Song — persistent player for dismukesrecruiting.com
   J Truth — "Show Mix" (The Debut) — YouTube BK5l-m2_uiY

   What this does (Destin's order, 2026-12-03):
   "I don't want the song to stop whenever you go to click at
    different things in the menu on the damn recruiting site."

   1. A slim fixed player bar lives at the bottom of every main
      page. It is created ONCE and never unloaded.
   1b. A compact play button (praying hands + play/pause) also
      sits in the top banner next to the Menu button, controlling
      the same one player — Destin's order, 2026-12-03.
   2. Clicks on same-site links are routed in-page (fetch + swap
      the page content, pushState for the URL) so the bar and its
      player survive menu clicks — the song keeps playing.
   3. Links that can't swap safely (game engines, files, new-tab
      links) fall back to a normal full load — but first the
      playing state + position are saved to sessionStorage, and
      the next page tries to pick the song back up where it left
      off (a one-tap resume button appears if the browser blocks
      sound autoplay — never faked).
   ============================================================ */
(function () {
  'use strict';
  if (window.__ddSongLoaded) return;
  window.__ddSongLoaded = true;

  var VIDEO_ID = 'BK5l-m2_uiY';
  var STORE_KEY = 'ddSongState.v1';
  var BAR_H = 64;

  /* ---------------- state ---------------- */
  function loadState() {
    try { return JSON.parse(sessionStorage.getItem(STORE_KEY)) || null; }
    catch (e) { return null; }
  }
  function saveState(patch) {
    try {
      var s = loadState() || {};
      for (var k in patch) s[k] = patch[k];
      s.t = playerTime();
      s.at = Date.now();
      sessionStorage.setItem(STORE_KEY, JSON.stringify(s));
    } catch (e) { /* private mode etc. — bar still works for the page */ }
  }

  /* ---------------- styles ---------------- */
  var css = [
    '#dd-song-bar{position:fixed;left:0;right:0;bottom:0;height:' + BAR_H + 'px;z-index:9990;',
    'background:#0b3d2e;color:#eaf5ef;display:flex;align-items:center;gap:10px;padding:0 10px;',
    'border-top:2px solid #f06414;box-shadow:0 -4px 18px rgba(0,0,0,.45);box-sizing:border-box;',
    'font-family:inherit;transition:transform .25s ease}',
    '#dd-song-bar.dd-hidden{transform:translateY(110%)}',
    '#dd-song-bar .dd-song-frame{flex:0 0 auto;width:104px;height:58px;background:#000;border-radius:6px;overflow:hidden}',
    '#dd-song-bar .dd-song-frame iframe,#dd-song-bar .dd-song-frame>div{width:104px!important;height:58px!important;display:block;border:0}',
    '#dd-song-bar .dd-song-meta{flex:1 1 auto;min-width:0;line-height:1.25}',
    '#dd-song-bar .dd-song-title{font-weight:700;font-size:.95rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '#dd-song-bar .dd-song-sub{font-size:.78rem;opacity:.85;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '#dd-song-bar button{flex:0 0 auto;cursor:pointer;border:1px solid #f06414;background:#123f31;color:#fff;',
    'border-radius:999px;padding:8px 14px;font-size:.9rem;font-weight:700}',
    '#dd-song-bar button:hover{background:#f06414}',
    '#dd-song-bar #dd-song-resume{display:none;background:#f06414;border-color:#fff}',
    '#dd-song-pill{position:fixed;right:10px;bottom:10px;z-index:9989;display:none;cursor:pointer;',
    'background:#0b3d2e;color:#eaf5ef;border:2px solid #f06414;border-radius:999px;padding:9px 16px;',
    'font-weight:700;font-size:.9rem;box-shadow:0 4px 14px rgba(0,0,0,.4)}',
    /* Bottom stack, lowest to highest: (1) this song bar, (2) the
       page's own full-width bottom bar — .callbar on the homepage,
       .tabbar in the app — lifted to sit on top of the song bar,
       (3) the corner docks (little DD, the truck) and the app's
       walk strip / speech bubble, lifted above BOTH bars.
       --dd-mid-h is the measured height of the page's own bar,
       published by layoutStack() below; 0 on pages that have none. */
    'body.dd-song-on{padding-bottom:calc(' + BAR_H + 'px + var(--dd-mid-h,0px) + 12px)}',
    'body.dd-song-on .callbar{bottom:' + BAR_H + 'px!important}',
    'body.dd-song-on .tabbar{bottom:' + BAR_H + 'px!important}',
    'body.dd-song-on .dd-dock{bottom:calc(' + BAR_H + 'px + var(--dd-mid-h,0px) + 10px)!important}',
    'body.dd-song-on .truck-dock{bottom:calc(' + BAR_H + 'px + var(--dd-mid-h,0px) + 10px)!important}',
    'body.dd-song-on .dd-walk{bottom:calc(' + BAR_H + 'px + var(--dd-mid-h,0px) + 1px)!important}',
    'body.dd-song-on .dd-bubble{bottom:calc(' + BAR_H + 'px + var(--dd-mid-h,0px) + 108px)!important}',
    'body.dd-song-on #guidehawk{bottom:' + (BAR_H + 12) + 'px!important}',
    'body.dd-song-on #guardhawk{bottom:' + (BAR_H + 12) + 'px!important}',
    'body.dd-song-on #crewrun{bottom:' + (BAR_H + 6) + 'px!important}',
    '.dd-song-playbtn{cursor:pointer;background:#0b3d2e;color:#eaf5ef;border:2px solid #f06414;',
    'border-radius:10px;padding:16px 20px;font-weight:700;font-size:1rem;width:100%;box-sizing:border-box}',
    '.dd-song-playbtn:hover{background:#f06414;color:#fff}',
    /* Header play button (Destin, 2026-12-03): the song also lives in
       the top banner, next to the Menu button — praying hands + play.
       It controls THIS same player, never a second one. Sits in the
       Menu button's height family and the bar's green/orange. */
    '#dd-song-headbtn{flex:0 0 auto;display:inline-flex;align-items:center;gap:6px;cursor:pointer;',
    'background:#0b3d2e;color:#fff;border:2px solid #f06414;border-radius:8px;min-height:46px;',
    'padding:9px 13px;font:inherit;font-weight:700;font-size:17px;line-height:1;white-space:nowrap}',
    '#dd-song-headbtn:hover{background:#f06414}',
    '.brandbar #dd-song-headbtn{margin-left:auto}',
    '.logoblock #dd-song-headbtn{margin-top:8px}',
    '@media (max-width:640px){#dd-song-headbtn{min-height:40px;padding:7px 10px;font-size:15px}}'
  ].join('');
  var styleEl = document.createElement('style');
  styleEl.id = 'dd-song-style';
  styleEl.textContent = css;
  document.head.appendChild(styleEl);

  /* ---------------- bar DOM ---------------- */
  var bar = document.createElement('div');
  bar.id = 'dd-song-bar';
  bar.setAttribute('aria-label', "The Song — J Truth, Show Mix");
  bar.innerHTML =
    '<div class="dd-song-frame"><div id="dd-song-player"></div></div>' +
    '<div class="dd-song-meta">' +
      '<div class="dd-song-title">🎵 The Song — J Truth &mdash; &ldquo;Show Mix&rdquo;</div>' +
      '<div class="dd-song-sub">DD&rsquo;s pick. It keeps playing while you look around the site.</div>' +
    '</div>' +
    '<button id="dd-song-resume" type="button">▶ Bring the song back</button>' +
    '<button id="dd-song-toggle" type="button">▶ Play</button>' +
    '<button id="dd-song-close" type="button" aria-label="Stop the song and close the player">✕</button>';

  var pill = document.createElement('button');
  pill.id = 'dd-song-pill';
  pill.type = 'button';
  pill.textContent = '🎵 The Song';

  function mount() {
    if (!document.getElementById('dd-song-bar')) document.body.appendChild(bar);
    if (!document.getElementById('dd-song-pill')) document.body.appendChild(pill);
    var st = loadState();
    if (st && st.closed) { bar.classList.add('dd-hidden'); pill.style.display = 'block'; document.body.classList.remove('dd-song-on'); }
    else { document.body.classList.add('dd-song-on'); }
    layoutStack();
    injectHeadBtn();
  }

  /* ---------------- header play button ----------------
     One compact button in the top banner — praying hands + play /
     pause — controlling this same player. The SPA router swaps the
     whole body (header included), so the button is re-injected
     after every navigation; the click is handled by the delegated
     document listener below, and its label is kept in sync by
     setToggleLabel(). Anchors, in order: next to the Menu button
     (homepage topbar), the Watch Hawk search bar, the .brandbar
     banner row (art, the-books, bid, help-mo), the app logo block.
     Pages with no banner header simply keep the bottom bar. */
  var headBtn = document.createElement('button');
  headBtn.id = 'dd-song-headbtn';
  headBtn.type = 'button';
  headBtn.innerHTML = '🙏 <span aria-hidden="true">▶</span>';
  headBtn.setAttribute('aria-label', 'Play the song — J Truth, Show Mix');
  function syncHeadBtn(playing) {
    if (!document.getElementById('dd-song-headbtn')) return;
    headBtn.innerHTML = '🙏 <span aria-hidden="true">' + (playing ? '⏸' : '▶') + '</span>';
    headBtn.setAttribute('aria-label', (playing ? 'Pause' : 'Play') + ' the song — J Truth, Show Mix');
  }
  function injectHeadBtn() {
    if (!document.getElementById('dd-song-headbtn')) {
      var menuBtn = document.querySelector('#menuBtn, .menu-btn');
      if (menuBtn && menuBtn.parentNode) menuBtn.parentNode.insertBefore(headBtn, menuBtn.nextSibling);
      else {
        var bar2 = document.querySelector('.searchbar, .brandbar, .logoblock');
        if (bar2) bar2.appendChild(headBtn);
      }
    }
    setToggleLabel();
  }

  /* ---------------- bottom-stack layout ----------------
     Measure the page's own full-width bottom bar (.callbar on the
     homepage, .tabbar in the app) when one is actually showing,
     and publish its height as --dd-mid-h on <html> (so it survives
     the router's body swaps). The CSS above stacks: song bar at
     the very bottom, the page's bar on top of it, and the corner
     docks / walk strip / bubble clear above both. */
  function layoutStack() {
    var mid = 0;
    var bars = document.querySelectorAll('.callbar, .tabbar');
    for (var i = 0; i < bars.length; i++) {
      var cs = window.getComputedStyle(bars[i]);
      if (cs.position === 'fixed' && cs.display !== 'none') {
        mid = Math.max(mid, bars[i].offsetHeight || 0);
      }
    }
    document.documentElement.style.setProperty('--dd-mid-h', mid + 'px');
  }
  window.addEventListener('resize', layoutStack);
  document.addEventListener('dd-spa-navigated', function () {
    layoutStack();
    injectHeadBtn();
    setTimeout(layoutStack, 350);
    setTimeout(injectHeadBtn, 350);
  });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(layoutStack);
  if (document.body) mount();
  else document.addEventListener('DOMContentLoaded', mount);

  /* ---------------- YouTube player ---------------- */
  var player = null, playerReady = false, wantPlay = false, startAt = 0;
  function playerTime() {
    try { return (player && playerReady) ? (player.getCurrentTime() || 0) : (loadState() || {}).t || 0; }
    catch (e) { return (loadState() || {}).t || 0; }
  }
  function setToggleLabel() {
    var playing = false;
    if (player && playerReady) { try { playing = player.getPlayerState() === 1; } catch (e) {} }
    syncHeadBtn(playing);
    var b = document.getElementById('dd-song-toggle');
    if (!b || !player || !playerReady) return;
    b.textContent = playing ? '⏸ Pause' : '▶ Play';
  }
  function showResume(show) {
    var b = document.getElementById('dd-song-resume');
    if (b) b.style.display = show ? 'block' : 'none';
  }
  function tryResume() {
    if (!player || !playerReady) return;
    try { player.playVideo(); } catch (e) {}
    setTimeout(function () {
      if (player && playerReady && player.getPlayerState() !== 1) showResume(true);
      else showResume(false);
      setToggleLabel();
    }, 1600);
  }
  function createPlayer() {
    if (player || !window.YT || !YT.Player) return;
    var st = loadState();
    startAt = (st && st.t) ? Math.max(0, Math.floor(st.t) - 1) : 0;
    wantPlay = !!(st && st.playing);
    player = new YT.Player('dd-song-player', {
      width: 104, height: 58,
      videoId: VIDEO_ID,
      playerVars: { rel: 0, playsinline: 1, start: startAt },
      events: {
        onReady: function () {
          playerReady = true;
          if (wantPlay) tryResume();
          setToggleLabel();
        },
        onStateChange: function (e) {
          if (e.data === 1) { showResume(false); saveState({ playing: true, closed: false }); }
          if (e.data === 2) saveState({ playing: false });
          if (e.data === 0) saveState({ playing: false, t: 0 });
          setToggleLabel();
        }
      }
    });
  }
  window.onYouTubeIframeAPIReady = function () { createPlayer(); };
  (function loadApi() {
    if (window.YT && YT.Player) { createPlayer(); return; }
    var tag = document.createElement('script');
    tag.src = 'https://www.youtube.com/iframe_api';
    document.head.appendChild(tag);
    /* fallback if the API is blocked: plain controllable iframe */
    setTimeout(function () {
      if (!player) {
        var host = document.getElementById('dd-song-player');
        if (host && !host.querySelector('iframe')) {
          var st = loadState();
          host.innerHTML = '<iframe id="dd-song-fallback" src="https://www.youtube.com/embed/' + VIDEO_ID +
            '?enablejsapi=1&rel=0&playsinline=1&start=' + ((st && st.t) ? Math.floor(st.t) : 0) +
            '" title="J Truth — Show Mix (The Debut)" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe>';
        }
      }
    }, 4500);
  })();
  setInterval(function () {
    if (player && playerReady && player.getPlayerState() === 1) saveState({ playing: true });
  }, 2000);

  /* ---------------- bar + header controls ----------------
     One toggle for both the bottom bar's button and the header
     button — they drive the same player and their labels are both
     refreshed by setToggleLabel(), so they can never disagree. */
  function toggleSong() {
    /* the bar was closed away: the header button brings it back */
    if (bar.classList.contains('dd-hidden')) {
      saveState({ closed: false });
      bar.classList.remove('dd-hidden'); pill.style.display = 'none';
      document.body.classList.add('dd-song-on');
      layoutStack();
    }
    if (!player || !playerReady) {
      var f = document.getElementById('dd-song-fallback');
      if (f) f.contentWindow.postMessage('{"event":"command","func":"playVideo","args":""}', '*');
      return;
    }
    if (player.getPlayerState() === 1) { player.pauseVideo(); saveState({ playing: false }); }
    else { showResume(false); player.playVideo(); saveState({ playing: true, closed: false }); }
    setTimeout(setToggleLabel, 300);
  }
  document.addEventListener('click', function (e) {
    if (e.target && (e.target.id === 'dd-song-toggle' ||
        (e.target.closest && e.target.closest('#dd-song-headbtn')))) {
      toggleSong();
    }
    if (e.target && e.target.id === 'dd-song-resume') { showResume(false); if (player) player.playVideo(); }
    if (e.target && e.target.id === 'dd-song-close') {
      if (player && playerReady) { try { player.pauseVideo(); } catch (err) {} }
      saveState({ playing: false, closed: true });
      bar.classList.add('dd-hidden'); pill.style.display = 'block';
      document.body.classList.remove('dd-song-on');
    }
    if (e.target && e.target.id === 'dd-song-pill') {
      saveState({ closed: false });
      bar.classList.remove('dd-hidden'); pill.style.display = 'none';
      document.body.classList.add('dd-song-on');
      layoutStack();
    }
  });

  /* Public handle so in-page "The Song" sections can start the bar player */
  window.DDSong = {
    play: function () {
      saveState({ closed: false });
      bar.classList.remove('dd-hidden'); pill.style.display = 'none';
      document.body.classList.add('dd-song-on');
      layoutStack();
      if (player && playerReady) { player.playVideo(); }
      else { wantPlay = true; saveState({ playing: true }); }
      bar.scrollIntoView({ block: 'end' });
    }
  };

  /* -------- turn in-page song embeds into bar play buttons -------- */
  function dedupeSongEmbeds(root) {
    var frames = (root || document).querySelectorAll('iframe[src*="' + VIDEO_ID + '"]');
    frames.forEach(function (fr) {
      if (bar.contains(fr)) return;
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'dd-song-playbtn';
      btn.textContent = '▶ Play the song — it keeps playing while you look around the site';
      btn.addEventListener('click', function () { window.DDSong.play(); });
      var holder = fr.closest('.song-frame') || fr.parentNode;
      holder.replaceChildren(btn);
    });
  }

  /* ---------------- SPA router ---------------- */
  var FALLBACK_PATHS = [
    '/og-dd-godot/', '/og-dd-path-b/', '/og-dd-real/', '/og-dd-true/',
    '/og-dd-3d/', '/og-dd-vast/', '/og-dd-tap/', '/og-dd-play/', '/og-dd-world/',
    '/watch-hawk-game/', '/little-dd-run/'
  ];
  function isFallback(url) {
    for (var i = 0; i < FALLBACK_PATHS.length; i++) {
      if (url.pathname.indexOf(FALLBACK_PATHS[i]) !== -1) return true;
    }
    return /\.(pdf|zip|mp4|mp3|png|jpe?g|gif|webp|svg)$/i.test(url.pathname);
  }
  function persistForFullLoad() {
    var playing = false;
    try { playing = !!(player && playerReady && player.getPlayerState() === 1); } catch (e) {}
    saveState({ playing: playing, t: playerTime() });
  }
  window.addEventListener('beforeunload', persistForFullLoad);

  function runScripts(scopeDoc, container) {
    var scripts = Array.prototype.slice.call(scopeDoc.querySelectorAll('script'));
    var chain = Promise.resolve();
    scripts.forEach(function (old) {
      var src = old.getAttribute('src') || '';
      if (src.indexOf('persistent-song') !== -1) return;
      if (old.id === 'dd-song-bar' || old.id === 'dd-song-style') return;
      chain = chain.then(function () {
        return new Promise(function (resolve) {
          var s = document.createElement('script');
          for (var i = 0; i < old.attributes.length; i++) {
            var a = old.attributes[i];
            if (a.name !== 'src' && a.name !== 'type') s.setAttribute(a.name, a.value);
          }
          if (old.type && old.type !== 'text/javascript' && old.type !== 'module' && old.type !== '') { resolve(); return; }
          if (src) {
            s.src = old.src;
            s.onload = s.onerror = function () { resolve(); };
            setTimeout(resolve, 3500);
            document.body.appendChild(s);
          } else {
            s.textContent = old.textContent;
            try { document.body.appendChild(s); } catch (e) {}
            resolve();
          }
        });
      });
    });
    return chain;
  }

  function swapTo(url, push) {
    return fetch(url.href, { credentials: 'same-origin' })
      .then(function (r) { if (!r.ok) throw new Error('fetch ' + r.status); return r.text(); })
      .then(function (html) {
        var doc = new DOMParser().parseFromString(html, 'text/html');
        if (!doc.body) throw new Error('no body');
        /* head styles: replace previously swapped-in ones */
        document.querySelectorAll('[data-dd-spa-head]').forEach(function (n) { n.remove(); });
        var seen = {};
        document.querySelectorAll('head style, head link[rel="stylesheet"]').forEach(function (n) {
          seen[n.tagName + ':' + (n.getAttribute('href') || n.textContent)] = true;
        });
        doc.querySelectorAll('head style, head link[rel="stylesheet"]').forEach(function (n) {
          var key = n.tagName + ':' + (n.getAttribute('href') || n.textContent);
          if (seen[key]) return;
          var clone = document.importNode(n, true);
          clone.setAttribute('data-dd-spa-head', '1');
          document.head.appendChild(clone);
        });
        /* strip the incoming song embeds + our own script from the new body */
        doc.querySelectorAll('iframe[src*="' + VIDEO_ID + '"]').forEach(function (fr) {
          var holder = fr.closest('.song-frame') || fr.parentNode;
          var btn = doc.createElement('button');
          btn.type = 'button'; btn.className = 'dd-song-playbtn';
          btn.textContent = '▶ Play the song — it keeps playing while you look around the site';
          holder.replaceChildren(btn);
        });
        /* park the persistent nodes, swap the body, put them back */
        var park = document.createElement('div');
        park.style.display = 'none';
        park.appendChild(bar); park.appendChild(pill);
        document.documentElement.appendChild(park);
        var newBody = document.importNode(doc.body, true);
        document.body.replaceWith(newBody);
        document.body.appendChild(bar);
        document.body.appendChild(pill);
        park.remove();
        if (doc.body.getAttribute('class')) document.body.setAttribute('class', doc.body.getAttribute('class'));
        if (!loadState() || !loadState().closed) document.body.classList.add('dd-song-on');
        document.title = doc.title || document.title;
        if (push) history.pushState({ ddSpa: true }, '', url.href);
        window.scrollTo(0, 0);
        bindPlayButtons(document);
        return runScripts(doc, document.body).then(function () {
          document.dispatchEvent(new CustomEvent('dd-spa-navigated', { detail: { url: url.href } }));
        });
      });
  }

  function bindPlayButtons(root) {
    root.querySelectorAll('.dd-song-playbtn').forEach(function (b) {
      if (b.__ddBound) return; b.__ddBound = true;
      b.addEventListener('click', function () { window.DDSong.play(); });
    });
  }

  document.addEventListener('click', function (e) {
    var a = e.target && e.target.closest ? e.target.closest('a[href]') : null;
    if (!a) return;
    if (a.target && a.target !== '_self') return;
    if (a.hasAttribute('download')) return;
    var href = a.getAttribute('href') || '';
    if (!href || href.charAt(0) === '#' || /^(mailto:|tel:|sms:|javascript:)/i.test(href)) return;
    var url;
    try { url = new URL(a.href, location.href); } catch (err) { return; }
    if (url.origin !== location.origin) return;
    if (url.pathname === location.pathname && url.search === location.search) return;
    if (isFallback(url) || a.hasAttribute('data-no-spa')) {
      persistForFullLoad();
      return; /* normal full load */
    }
    e.preventDefault();
    persistSoftState();
    swapTo(url, true).catch(function () { persistForFullLoad(); location.href = url.href; });
  }, true);

  function persistSoftState() {
    if (player && playerReady) saveState({ playing: player.getPlayerState() === 1 });
  }

  window.addEventListener('popstate', function () {
    var url = new URL(location.href);
    if (isFallback(url)) { location.reload(); return; }
    swapTo(url, false).catch(function () { location.reload(); });
  });

  /* first load on this page */
  function init() {
    mount();
    dedupeSongEmbeds(document);
    bindPlayButtons(document);
    layoutStack();
    setTimeout(layoutStack, 600);
    var st = loadState();
    if (st && st.playing && playerReady) tryResume();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
