/* ============================================================
   DD's Song — RECRUITING HOME PAGE ONLY (Destin's order, 2026-12-17).
   J Truth — "Show Mix" (The Debut) — YouTube BK5l-m2_uiY

   The praying hands stay exactly as they were: one button in the
   home page's top banner, next to the Menu button, playing and
   pausing the one hidden player on THIS page. Tap-to-play rules
   are unchanged — a tap creates/starts the player inside the tap
   (gesture-true, the mobile fix), the mini-player safety net
   still catches a refused start, and the in-page "The Song"
   section's embed becomes a play button for this same player.

   What changed on 2026-12-17: this script used to ride along on
   36 pages with an in-page router and a sessionStorage resume, so
   the song followed Destin from the recruiting home to the
   network, bid, rooms and everywhere else. He ordered the song
   scoped to the recruiting home page only. So:
   - This file is now included ONLY by the recruiting home page
     (index.html). Every other page dropped the include.
   - The SPA router is GONE. Tapping any door on the home page is
     a plain full-page load, so the audio dies with this page —
     it cannot follow, and nothing on the other side can resume it.
   - The cross-page saved state is GONE (loadState/saveState are
     stubs that remember nothing). Coming back to the home page
     never auto-resumes; the song starts again only from a tap on
     the praying hands or the song button, from the top.
   - The floating bottom hands button never showed on the home
     page and still does not; the banner hands are the home hands.
   ============================================================ */
(function () {
  'use strict';
  if (window.__ddSongLoaded) return;
  window.__ddSongLoaded = true;

  var VIDEO_ID = 'BK5l-m2_uiY';
  var STORE_KEY = 'ddSongState.v1';

  /* ---------------- state ---------------- */
  function loadState() { return null; }
  function saveState(patch) { /* home-only: nothing is saved, nothing resumes */ }
    /* Where the song should pick back up after a full page load:
     the saved position, plus the seconds that passed while the
     page was turning IF it was playing when saved (the song was
     still running in the listener's ear until the page went
     away) — capped, so a long time away doesn't skip ahead.
     Never 0 when a real position was saved. */
  function resumePosition() {
    var st = loadState();
    if (!st || !st.t) return 0;
    var t = st.t;
    if (st.playing && st.at) {
      var elapsed = (Date.now() - st.at) / 1000;
      if (elapsed > 0 && elapsed < 20) t += elapsed;
    }
    return Math.max(0, Math.floor(t));
  }

  /* ---------------- styles ---------------- */
  var css = [
    /* The player holder: parked off-screen, never displayed as a
       bar. The iframe inside keeps its real size so the YouTube
       player behaves exactly as before — it just isn't seen. */
    '#dd-song-holder{position:fixed;left:-9999px;top:0;width:104px;height:58px;overflow:hidden;pointer-events:none}',
    '#dd-song-holder iframe{width:104px!important;height:58px!important;display:block;border:0}',
    /* Mini-player reveal — the never-a-dead-button floor. When a
       tap's song hasn't confirmed PLAYING in ~3s, the HOLDER (not
       the iframe — moving an iframe can reload it) swings
       on-screen as a small visible player under the top banner,
       so the next tap lands on YouTube's own play button. */
    '#dd-song-holder.dd-mini{left:50%;top:70px;transform:translateX(-50%);width:224px;height:126px;',
    'pointer-events:auto;z-index:9996;border:2px solid #FF6A00;border-radius:10px;background:#000;',
    'box-shadow:0 10px 30px rgba(0,0,0,.55)}',
    '#dd-song-holder.dd-mini iframe{width:100%!important;height:100%!important;border-radius:8px}',
    /* The small bottom button: one round praying-hands button,
       NOT a banner. Its bottom offset is measured by layoutStack()
       (--dd-fab-b) so it floats clear of the page's own bottom bar
       and of whatever is stacked at the bottom-right corner (the
       truck dock, the guard hawk, the app walk strip / bubble). */
    '#dd-song-fab{position:fixed;right:12px;bottom:var(--dd-fab-b,calc(var(--dd-mid-h,0px) + 12px));z-index:9990;',
    'width:48px;height:48px;border-radius:50%;cursor:pointer;padding:0;',
    'background:#000000;color:#fff;border:2px solid #FF6A00;box-shadow:0 4px 14px rgba(0,0,0,.4);',
    'display:flex;align-items:center;justify-content:center;gap:1px;font-size:15px;line-height:1}',
    '#dd-song-fab:hover{background:#CC5500}',
    '#dd-song-fab .dd-hands{font-size:17px}',
    '#dd-song-fab.dd-attn{background:#CC5500;animation:ddSongPulse 1.1s ease-in-out infinite alternate}',
    '#dd-song-headbtn.dd-attn{background:#CC5500;animation:ddSongPulse 1.1s ease-in-out infinite alternate}',
    '@keyframes ddSongPulse{from{box-shadow:0 0 0 0 rgba(255,106,0,.55)}to{box-shadow:0 0 0 9px rgba(255,106,0,0)}}',
    '@media (prefers-reduced-motion: reduce){#dd-song-fab.dd-attn,#dd-song-headbtn.dd-attn{animation:none}}',
    /* Bottom stack now that the song bar is gone: the page's own
       full-width bottom bar — the nine-tap app bar, plus .tabbar in
       the getaway app — sits at the very bottom (its own CSS puts it
       there; nothing to lift), and the corner docks / walk strip /
       bubble ride above it by its measured height alone.
       --dd-mid-h is published by layoutStack() below; 0 on pages
       that have no bottom bar of their own. Body padding reserves
       room for the page's own bar only — no song-bar space. */
    'body.dd-song-on{padding-bottom:calc(var(--dd-mid-h,0px) + 12px)}',
    'body.dd-song-on .dd-dock{bottom:calc(var(--dd-mid-h,0px) + 10px)!important}',
    'body.dd-song-on .truck-dock{bottom:calc(var(--dd-mid-h,0px) + 10px)!important}',
    'body.dd-song-on .dd-walk{bottom:calc(var(--dd-mid-h,0px) + 1px)!important}',
    'body.dd-song-on .dd-bubble{bottom:calc(var(--dd-mid-h,0px) + 108px)!important}',
    'body.dd-song-on #guidehawk{bottom:calc(var(--dd-mid-h,0px) + 12px)!important}',
    'body.dd-song-on #guardhawk{bottom:calc(var(--dd-mid-h,0px) + 12px)!important}',
    'body.dd-song-on #crewrun{bottom:calc(var(--dd-mid-h,0px) + 6px)!important}',
    '.dd-song-playbtn{cursor:pointer;background:#000000;color:#eaf5ef;border:2px solid #FF6A00;',
    'border-radius:10px;padding:16px 20px;font-weight:700;font-size:1rem;width:100%;box-sizing:border-box}',
    '.dd-song-playbtn:hover{background:#CC5500;color:#fff}',
    /* Header play button (Destin, 2026-12-03): the song also lives in
       the top banner, next to the Menu button — praying hands + play.
       It controls THIS same player, never a second one. Sits in the
       Menu button's height family and the player's green/orange. */
    '#dd-song-headbtn{flex:0 0 auto;display:inline-flex;align-items:center;gap:6px;cursor:pointer;',
    'background:#000000;color:#fff;border:2px solid #FF6A00;border-radius:8px;min-height:46px;',
    'padding:9px 13px;font:inherit;font-weight:700;font-size:17px;line-height:1;white-space:nowrap}',
    '#dd-song-headbtn:hover{background:#CC5500}',
    '.brandbar #dd-song-headbtn{margin-left:auto}',
    '.logoblock #dd-song-headbtn{margin-top:8px}',
    '@media (max-width:640px){#dd-song-headbtn{min-height:40px;padding:7px 10px;font-size:15px}}'
  ].join('');
  var styleEl = document.createElement('style');
  styleEl.id = 'dd-song-style';
  styleEl.textContent = css;
  document.head.appendChild(styleEl);

  /* ---------------- player holder + bottom button DOM ---------------- */
  var holder = document.createElement('div');
  holder.id = 'dd-song-holder';
  holder.setAttribute('aria-hidden', 'true');
  holder.innerHTML = '<div id="dd-song-player"></div>';

  var fab = document.createElement('button');
  fab.id = 'dd-song-fab';
  fab.type = 'button';
  fab.innerHTML = '<span class="dd-hands" aria-hidden="true">🙏</span><span aria-hidden="true">▶</span>';
  fab.setAttribute('aria-label', 'Play the song — J Truth, Show Mix');

  /* Pages with NO floating/bottom hands (2026-12-15): the main
     recruiting homepage (top banner/menu hands only) and DD Trade
     Network (the button covered the Me tab when the in-page router
     carried it in). Checked by path AND by the page's own DOM, so
     it holds on a direct load, under a repo subpath, and the moment
     the router swaps a new body in — before the URL even changes.
     The homepage is the only page with both #menuBtn and #the-song;
     the network is the only page with #appTabs. */
  function noFabPage() {
    var p = location.pathname;
    if (p === '/' || p === '/index.html') return true;
    if (/\/network\/?$/.test(p) || /\/network\/index\.html$/.test(p)) return true;
    if (document.getElementById('appTabs')) return true;
    if (document.getElementById('menuBtn') && document.getElementById('the-song')) return true;
    return false;
  }
  function syncFabMount() {
    if (noFabPage()) { if (fab.parentNode) fab.parentNode.removeChild(fab); }
    else if (!document.getElementById('dd-song-fab')) document.body.appendChild(fab);
  }

  function mount() {
    if (!document.getElementById('dd-song-holder')) document.body.appendChild(holder);
    syncFabMount();
    document.body.classList.add('dd-song-on');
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
     Pages with no banner header simply keep the bottom button. */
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
  function syncFab(playing) {
    fab.innerHTML = '<span class="dd-hands" aria-hidden="true">🙏</span><span aria-hidden="true">' + (playing ? '⏸' : '▶') + '</span>';
    fab.setAttribute('aria-label', (playing ? 'Pause' : 'Play') + ' the song — J Truth, Show Mix');
  }
  function injectHeadBtn() {
    /* Dec 24, 2026 (Destin): the homepage banner carries brand + Friends + menu
       only — no song button up there. The song stays on the homepage through
       the menu's PLAY THE SONG and the page's own prayer-hands button. */
    if (/^\/(index\.html)?$/.test(location.pathname)) return;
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
     Measure the full-width bottom stack (#ddAppTabs everywhere,
     plus .tabbar riding above it in the getaway app) when one is actually showing,
     and publish its height as --dd-mid-h on <html> (so it survives
     the router's body swaps). Then measure whatever is stacked at
     the bottom-right corner — the truck dock, the guard hawk, the
     app's walk strip or speech bubble — and publish the small
     bottom button's offset as --dd-fab-b so it floats above all
     of it without covering anything. */
  function layoutStack() {
    var mid = 0;
    var bars = document.querySelectorAll('#ddAppTabs, .tabbar');
    for (var i = 0; i < bars.length; i++) {
      var cs = window.getComputedStyle(bars[i]);
      if (cs.position === 'fixed' && cs.display !== 'none') {
        /* Top of the stack, so a bar lifted above the app bar counts too. */
        mid = Math.max(mid, Math.round(window.innerHeight - bars[i].getBoundingClientRect().top));
      }
    }
    document.documentElement.style.setProperty('--dd-mid-h', mid + 'px');
    /* bottom button clearance: its slot is right:12px, 48px wide,
       so only stack pieces whose box crosses that strip matter. */
    var fabB = mid + 12;
    var vw = window.innerWidth || 0, vh = window.innerHeight || 0;
    if (vw && vh) {
      var stack = document.querySelectorAll('.truck-dock, #guardhawk, .dd-walk, .dd-bubble');
      for (var j = 0; j < stack.length; j++) {
        var el = stack[j];
        var es = window.getComputedStyle(el);
        if (es.position !== 'fixed' || es.display === 'none' || es.visibility === 'hidden') continue;
        var r = el.getBoundingClientRect();
        if (!r.width || !r.height) continue;
        if (r.right < vw - 72 || r.left > vw - 4) continue; /* misses the button's strip */
        if (r.bottom < vh * 0.45) continue; /* not part of the bottom stack */
        fabB = Math.max(fabB, Math.round(vh - r.top) + 10);
      }
    }
    document.documentElement.style.setProperty('--dd-fab-b', fabB + 'px');
  }
  window.addEventListener('resize', layoutStack);
  window.addEventListener('load', layoutStack);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(layoutStack);
  setTimeout(layoutStack, 350); setTimeout(layoutStack, 1200);
  if (document.body) mount();
  else document.addEventListener('DOMContentLoaded', mount);

  /* ---------------- YouTube player ---------------- */
  var player = null, playerReady = false, wantPlay = false, startAt = 0, fbPlaying = false, fbPending = false;
  /* fbTime: the fallback embed reports its position in its
     infoDelivery messages — kept here so a page turn saves where
     the FALLBACK player actually was (before this, only the API
     player's position was ever saved, so a fallback page turn
     restarted the song from 0 — Destin's "it wants to start
     over" report, 2026-12-03).
     resumePending: this page owes the listener a resume — the
     song was playing when the last page went away and this page
     hasn't confirmed PLAYING yet. The next tap anywhere (see the
     capture listener below) cashes it in at the saved position. */
  var fbTime = 0, resumePending = false;
  function playerTime() {
    try { if (player && playerReady) return player.getCurrentTime() || 0; } catch (e) {}
    if (document.getElementById('dd-song-fallback')) return fbTime || (loadState() || {}).t || 0;
    return (loadState() || {}).t || 0;
  }
  function setToggleLabel() {
    var playing = fbPlaying;
    if (player && playerReady) { try { playing = player.getPlayerState() === 1; } catch (e) {} }
    syncHeadBtn(playing);
    syncFab(playing);
  }
  function setPending(on) {
    /* Pulse BOTH praying-hands buttons: "your tap landed — the song
       is coming." If the pulse stays on, it means the player never
       confirmed, so it doubles as the tap-again signal. Cleared the
       moment the player reports a real state. */
    if (on) { fab.classList.add('dd-attn'); headBtn.classList.add('dd-attn'); }
    else { fab.classList.remove('dd-attn'); headBtn.classList.remove('dd-attn'); }
  }
  function showResume(show) {
    /* no bar anymore: the buttons light up as the resume tap */
    setPending(show);
  }
  /* ---------------- mini-player safety net ----------------
     Armed by every tap that asks for the song. If ~3s pass and
     the player still hasn't confirmed PLAYING, the holder swings
     on-screen (.dd-mini) as a small visible player: the next tap
     lands on YouTube's own play button, which a browser can
     never refuse. A real PLAYING report — from the API events or
     the fallback's own messages — disarms the timer and hides
     the mini player again. (player/playerReady/fbPlaying are
     declared below; the functions only run after setup.) */
  var miniTimer = null;
  function isPlayingNow() {
    if (player && playerReady) { try { return player.getPlayerState() === 1; } catch (e) {} }
    return fbPlaying;
  }
  function armMiniWatchdog() {
    disarmMiniWatchdog();
    miniTimer = setTimeout(function () {
      miniTimer = null;
      if (!isPlayingNow()) {
        holder.classList.add('dd-mini');
        holder.removeAttribute('aria-hidden');
      }
    }, 3000);
  }
  function disarmMiniWatchdog() { if (miniTimer) { clearTimeout(miniTimer); miniTimer = null; } }
  function hideMini() {
    if (holder.classList.contains('dd-mini')) {
      holder.classList.remove('dd-mini');
      holder.setAttribute('aria-hidden', 'true');
    }
  }
  function tryResume() {
    if (!player || !playerReady) return;
    try { player.playVideo(); } catch (e) {}
    setTimeout(function () {
      if (player && playerReady && player.getPlayerState() !== 1) { resumePending = true; showResume(true); }
      else showResume(false);
      setToggleLabel();
    }, 1600);
  }
  function playerEvents() {
    return {
      onReady: function () {
        playerReady = true;
        fixAllow();
        if (wantPlay) tryResume();
        setToggleLabel();
      },
      onStateChange: function (e) {
        if (e.data === 1) { resumePending = false; disarmMiniWatchdog(); hideMini(); showResume(false); saveState({ playing: true }); }
        if (e.data === 2) { resumePending = false; disarmMiniWatchdog(); setPending(false); saveState({ playing: false }); }
        if (e.data === 0) saveState({ playing: false, t: 0 });
        setToggleLabel();
      }
    };
  }
  function fixAllow() {
    /* The embed iframe must carry the autoplay permission, or a
       phone browser treats even a gesture-born player as a
       drive-by and keeps it silent. */
    try {
      var ifr = (player && player.getIframe) ? player.getIframe() : null;
      if (ifr) ifr.setAttribute('allow', 'autoplay; encrypted-media; picture-in-picture; accelerometer; gyroscope; clipboard-write');
    } catch (e) {}
  }
  function createPlayer(autoplay) {
    if (player || !window.YT || !YT.Player) return;
    var fb = document.getElementById('dd-song-fallback');
    if (fb) {
      /* A plain embed already stands in for the player. If it is
         playing, leave it completely alone; if not, adopt it so
         the API can drive it directly. */
      if (fbPlaying) return;
      try { player = new YT.Player(fb, { events: playerEvents() }); fixAllow(); } catch (e) { player = null; }
      return;
    }
    var st = loadState();
    startAt = Math.max(0, resumePosition() - 1);
    wantPlay = !!(st && st.playing) || !!autoplay;
    if (wantPlay && st && st.playing) resumePending = true;
    player = new YT.Player('dd-song-player', {
      width: 104, height: 58,
      videoId: VIDEO_ID,
      playerVars: { rel: 0, playsinline: 1, start: startAt, autoplay: autoplay ? 1 : 0 },
      events: playerEvents()
    });
    fixAllow();
  }
  /* Build the plain embed iframe. Called by the slow-API timer
     (autoplay only when a tap already asked for the song) and —
     the important one — directly inside a tap handler, where
     autoplay=1 plus the iframe's allow="autoplay" rides the
     tap's own user activation. */
  function buildFallbackIframe(autoplay) {
    var host = document.getElementById('dd-song-player');
    if (!host || host.querySelector('iframe')) return null;
    var st = loadState();
    if (st && st.playing) resumePending = true;
    var ifr = document.createElement('iframe');
    ifr.id = 'dd-song-fallback';
    ifr.src = 'https://www.youtube.com/embed/' + VIDEO_ID +
      '?enablejsapi=1&rel=0&playsinline=1&autoplay=' + (autoplay ? 1 : 0) +
      '&start=' + resumePosition();
    ifr.title = 'J Truth — Show Mix (The Debut)';
    ifr.setAttribute('allow', 'autoplay; encrypted-media; picture-in-picture; accelerometer; gyroscope; clipboard-write');
    ifr.setAttribute('allowfullscreen', '');
    host.appendChild(ifr);
    if (autoplay) armMiniWatchdog();
    ifr.addEventListener('load', function () {
      fbListen(ifr);
      /* Whether the embed was born with autoplay or not, once it
         can hear commands an explicit playVideo goes out if a tap
         asked for the song — a second attempt riding the tap's
         lasting activation, in case the embed's own autoplay was
         refused. A no-op if it is already playing. */
      if (wantPlay) fbCommand(true);
    });
    return ifr;
  }
  /* Called ONLY from inside a tap handler. Creating the player
     (or the embed iframe) inside the tap itself is the reliable
     mobile pattern: the browser ties the newborn player to the
     tap's user activation, so its autoplay is allowed to make
     sound. The old path — queue the intent, then call playVideo()
     seconds later from a timer/onReady — lost that activation,
     and mobile Chrome refused the sound even though the very
     same code verified in desktop Chromium. */
  function gestureCreatePlayer() {
    if (window.YT && YT.Player) { createPlayer(true); return; }
    buildFallbackIframe(true);
  }
  window.onYouTubeIframeAPIReady = function () { createPlayer(); };
  (function loadApi() {
    if (window.YT && YT.Player) { createPlayer(); return; }
    var tag = document.createElement('script');
    tag.src = 'https://www.youtube.com/iframe_api';
    document.head.appendChild(tag);
    /* fallback if the API is blocked: plain controllable iframe */
    setTimeout(function () {
      if (!player && !document.getElementById('dd-song-fallback')) buildFallbackIframe(wantPlay);
    }, 4500);
  })();

  /* ---------------- fallback-iframe control ----------------
     The plain embed takes commands by postMessage, but a command
     sent before its player is listening just vanishes — so the
     buttons must not flip to "playing" on faith. fbCommand sends
     the command and pulses the buttons (pending); the player's own
     infoDelivery messages (asked for via the "listening"
     registration) are the only thing allowed to set fbPlaying. */
  function fbListen(f) {
    try { f.contentWindow.postMessage('{"event":"listening","id":"dd-song-fallback","channel":"widget"}', '*'); } catch (e) {}
  }
  function fbCommand(on) {
    var f = document.getElementById('dd-song-fallback');
    if (!f) return;
    fbListen(f);
    if (on) {
      fbPending = true; setPending(true);
      try { f.contentWindow.postMessage('{"event":"command","func":"playVideo","args":""}', '*'); } catch (e) {}
      armMiniWatchdog();
    } else {
      fbPending = false; fbPlaying = false; setPending(false);
      disarmMiniWatchdog(); hideMini();
      try { f.contentWindow.postMessage('{"event":"command","func":"pauseVideo","args":""}', '*'); } catch (e) {}
      saveState({ playing: false });
    }
    setToggleLabel();
  }
  window.addEventListener('message', function (e) {
    if (player) return; /* the API player reports through its own events */
    var f = document.getElementById('dd-song-fallback');
    if (!f || e.source !== f.contentWindow || typeof e.data !== 'string') return;
    var d; try { d = JSON.parse(e.data); } catch (err) { return; }
    if (d.event === 'onReady') fbListen(f);
    if (d.event === 'infoDelivery' && d.info) {
      /* The embed reports its position here — remember it, so the
         saved state tracks the fallback player too, not just the
         API player. */
      if (typeof d.info.currentTime === 'number') fbTime = d.info.currentTime;
      if (d.info.playerState === 1) { fbPlaying = true; fbPending = false; resumePending = false; disarmMiniWatchdog(); hideMini(); setPending(false); saveState({ playing: true }); }
      if (d.info.playerState === 2) { fbPlaying = false; fbPending = false; resumePending = false; disarmMiniWatchdog(); setPending(false); saveState({ playing: false }); }
      if (d.info.playerState !== undefined) setToggleLabel();
    }
  });
  /* Seek + play for the fallback embed, by postMessage. */
  function fbSeekAndPlay(at) {
    var f = document.getElementById('dd-song-fallback');
    if (!f) return;
    fbListen(f);
    if (at > 0) {
      try { f.contentWindow.postMessage(JSON.stringify({ event: 'command', func: 'seekTo', args: [at, true] }), '*'); } catch (e) {}
    }
    fbCommand(true);
  }
  /* While the song plays, save where it is at least once a
     second — API player or fallback embed alike — so any page
     turn (menu swap, full load, the browser killing the tab)
     loses at most a second of song. */
  setInterval(function () {
    if (player && playerReady && player.getPlayerState() === 1) saveState({ playing: true });
    else if (!player && fbPlaying) saveState({ playing: true });
    layoutStack(); /* dock art / speech bubble can change the stack late */
  }, 1000);

  /* ---------------- the two praying-hands controls ----------------
     One toggle for both the header button and the small bottom
     button — they drive the same player and their labels are both
     refreshed by setToggleLabel(), so they can never disagree. */
  function toggleSong() {
    resumePending = false; /* a praying-hands tap speaks for itself */
    showResume(false);
    if (player && playerReady) {
      /* Ready player: play/pause synchronously, right here in
         the tap — this path always worked. */
      if (player.getPlayerState() === 1) {
        player.pauseVideo(); saveState({ playing: false }); setPending(false);
        disarmMiniWatchdog(); hideMini();
      } else {
        player.playVideo(); saveState({ playing: true }); setPending(true);
        armMiniWatchdog();
      }
      setTimeout(setToggleLabel, 300);
      return;
    }
    if (player) {
      /* API player exists but is still loading: queue or cancel
         the intent as before (onReady honors wantPlay), pulse so
         the tap visibly landed — and the safety net catches it if
         the deferred start gets refused. */
      if (wantPlay) { wantPlay = false; saveState({ playing: false }); setPending(false); disarmMiniWatchdog(); }
      else { wantPlay = true; saveState({ playing: true }); setPending(true); armMiniWatchdog(); }
      return;
    }
    var f = document.getElementById('dd-song-fallback');
    if (f) { fbCommand(!(fbPlaying || fbPending)); return; }
    /* Nothing exists yet — the API script is still in flight.
       Do NOT just queue the intent and call playVideo() later:
       on a phone that deferred call lands outside the tap's
       user activation and mobile Chrome blocks the sound (the
       bug Destin kept hitting). Create the player RIGHT HERE,
       inside the tap, with autoplay riding the gesture. */
    wantPlay = true; saveState({ playing: true }); setPending(true);
    gestureCreatePlayer();
    armMiniWatchdog();
  }
  document.addEventListener('click', function (e) {
    if (e.target && e.target.closest &&
        (e.target.closest('#dd-song-headbtn') || e.target.closest('#dd-song-fab'))) {
      toggleSong();
    }
  });

  /* Public handle so in-page "The Song" sections can start the player.
     Dec 31, 2026 (Destin, live call): toggle + isPlaying added for the
     hero's ONE plain ▶/⏸ toggle — the only song button left on the
     homepage. It drives toggleSong(), the same toggle the praying-
     hands buttons use, so the hero button can never disagree with
     the player. */
  window.DDSong = {
    toggle: function () { toggleSong(); },
    isPlaying: function () { return isPlayingNow(); },
    play: function () {
      showResume(false);
      if (player && playerReady) { player.playVideo(); saveState({ playing: true }); setPending(true); armMiniWatchdog(); }
      else if (player) { wantPlay = true; saveState({ playing: true }); setPending(true); armMiniWatchdog(); }
      else {
        var f = document.getElementById('dd-song-fallback');
        if (f) fbCommand(true);
        else {
          /* DDSong.play is called from click handlers (the in-page
             song buttons), so this is inside a gesture too —
             create the player here, same as a praying-hands tap. */
          wantPlay = true; saveState({ playing: true }); setPending(true);
          gestureCreatePlayer();
          armMiniWatchdog();
        }
      }
      setTimeout(setToggleLabel, 300);
    }
  };

  /* -------- turn in-page song embeds into play buttons -------- */
  function dedupeSongEmbeds(root) {
    var frames = (root || document).querySelectorAll('iframe[src*="' + VIDEO_ID + '"]');
    frames.forEach(function (fr) {
      if (holder.contains(fr)) return;
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'dd-song-playbtn';
      btn.textContent = '▶ Play the song — it keeps playing while you look around the site';
      btn.addEventListener('click', function () { window.DDSong.play(); });
      var holder2 = fr.closest('.song-frame') || fr.parentNode;
      holder2.replaceChildren(btn);
    });
  }

  function bindPlayButtons(root) {
    root.querySelectorAll('.dd-song-playbtn').forEach(function (b) {
      if (b.__ddBound) return; b.__ddBound = true;
      b.addEventListener('click', function () { window.DDSong.play(); });
    });
  }

  /* first load on this page */
  function init() {
    /* Kill any leftover cross-page state from the old follow-me
       player (pre-2026-12-17 builds saved a "playing" flag +
       position in sessionStorage). It is never read again; clear
       it so nothing anywhere can resurrect the song off this page. */
    try { sessionStorage.removeItem('ddSongState.v1'); } catch (e) {}
    try { localStorage.removeItem('ddSongState.v1'); } catch (e) {}
    mount();
    dedupeSongEmbeds(document);
    bindPlayButtons(document);
    layoutStack();
    setTimeout(layoutStack, 600);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
