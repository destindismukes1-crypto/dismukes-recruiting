/* Was Dec 17: big BACK on every door. Dec 24, 2026 (Destin): the
   BACK / ALL BOARDS / CALL strip is OFF every page, no exceptions.
   This file now only makes sure the one bottom bar (app-tabs.js)
   loads on doors that do not already carry it. */
(function () {
  if (document.getElementById("ddBackBar")) return;
  /* Dec 24, 2026 (Destin, live call #5 — OVERRIDES the earlier
     room-by-room removal): "No back and all boards call on no page.
     Like we ripped them off the other pages. Go to all the pages and
     take them off." The under-banner strip (← BACK / ALL BOARDS /
     CALL) is removed from EVERY page, no exceptions — /boards/
     included. This script no longer builds the strip at all; it only
     keeps the bottom-bar loader below. The one bottom bar is NOT
     this strip and stays. */
  /* Dec 17: same nine-tap bottom bar stays up inside Dismukes, so a
     door never throws the app away. Fullscreen game pages are the
     exception: their controls keep the bottom of the screen.
     Dec 27, 2026: the "already loaded?" check used to run the moment
     this file executed — but on most doors this file sits BEFORE the
     page's own app-tabs.js tag, which the parser has not reached
     yet, so the check always missed and app-tabs.js loaded TWICE.
     The check now waits for DOMContentLoaded, when every script
     tag in the page exists; app-tabs.js also refuses a second run
     itself (window.__ddAppShellLoaded). One shell, one bar. */
  function loadTabs() {
    if (/^\/(og-dd-world|watch-hawk-game)(\/|$)/.test(location.pathname)) return;
    if (document.querySelector('script[src*="app-tabs.js"]')) return;
    var tabs = document.createElement("script");
    tabs.src = "/assets/site/app-tabs.js?v=20261231-musicride2";
    document.body.appendChild(tabs);
  }
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", loadTabs);
  } else { loadTabs(); }
})();
