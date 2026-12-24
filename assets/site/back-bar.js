/* Dec 17: big BACK on every door. Back goes to where you were when you
   came from this site; with nowhere to go back to, it lands on the
   DD Trade Network. In flow at the top, never covering content. */
(function () {
  if (document.getElementById("ddBackBar")) return;
  var me = document.currentScript;
  /* Dec 24, 2026 (Destin, live call): "Remove the buttons at the top —
     back, all boards, and call buttons — at the top below the banner."
     In the rooms — the Marketplace, the per-diem Stays room, the Bids
     rooms and the Bid views, and the Game Room — the top button row
     (← BACK / ALL BOARDS / CALL) is GONE. Those rooms keep only their
     own content under the one banner; the row still stands on every
     other door. */
  var p = location.pathname;
  var noTopRow = /^\/bid(\/|$)/.test(p) || /^\/marketplace(\/|$)/.test(p) ||
    /^\/per-diem-stays(\/|$)/.test(p) || /^\/games\.html$/.test(p) || /^\/games(\/|$)/.test(p);
  if (!noTopRow) {
  var style = document.createElement("style");
  style.textContent =
    "#ddBackBar{display:grid;grid-template-columns:1.1fr 1.1fr .7fr;gap:8px;" +
    "width:100%;box-sizing:border-box;padding:10px;background:#000;" +
    "border-bottom:3px solid #39FF14;font-family:Arial,Helvetica,sans-serif}" +
    "#ddBackBar a{display:flex;align-items:center;justify-content:center;" +
    "min-height:64px;padding:8px 4px;box-sizing:border-box;border:2px solid #39FF14;" +
    "border-radius:12px;background:#050505;color:#fff;font-size:17px;font-weight:800;" +
    "text-align:center;text-decoration:none;-webkit-tap-highlight-color:transparent}" +
    "#ddBackBar a.dd-back{background:#39FF14;color:#000;font-size:23px;font-weight:900}" +
    "#ddBackBar a.dd-call{border-color:#FF6A00}" +
    "#ddBackBar a:active{transform:translateY(2px);filter:brightness(1.25)}";
  document.head.appendChild(style);
  var nav = document.createElement("nav");
  nav.id = "ddBackBar";
  nav.setAttribute("aria-label", "Back, all boards, and call");
  nav.innerHTML =
    '<a class="dd-back" href="/network/">← BACK</a>' +
    '<a href="/boards/">ALL BOARDS</a>' +
    '<a class="dd-call" href="tel:+14235239361">CALL</a>';
  nav.firstChild.addEventListener("click", function (e) {
    try {
      if (document.referrer && history.length > 1 &&
          new URL(document.referrer).origin === location.origin) {
        e.preventDefault();
        history.back();
      }
    } catch (err) { /* fall through to /network/ */ }
  });
  var into = me && me.getAttribute("data-into");
  var host = into && document.getElementById(into);
  if (host) host.insertBefore(nav, host.firstChild);
  else document.body.insertBefore(nav, document.body.firstChild);
  }
  /* Dec 17: same nine-tap bottom bar stays up inside Dismukes, so a
     door never throws the app away. Fullscreen game pages are the
     exception: their controls keep the bottom of the screen. */
  if (!/^\/(og-dd-world|watch-hawk-game)(\/|$)/.test(location.pathname) &&
      !document.querySelector('script[src*="app-tabs.js"]')) {
    var tabs = document.createElement("script");
    tabs.src = "/assets/site/app-tabs.js?v=20261224-onechrome";
    document.body.appendChild(tabs);
  }
})();
