/* DD one-tap install — shared by the recruiting home and /join/.
   One job: the DOWNLOAD THE APP button always answers. If the browser
   offers its install box, open it. If not, say so plainly and show the
   3-tap steps. If the app is already on this phone, hide the buttons —
   never claim an install that did not happen. */
(function () {
  var KEY = "dd-trade-network-installed";
  var deferred = null;
  function standalone() {
    return (window.matchMedia && window.matchMedia("(display-mode: standalone)").matches) || window.navigator.standalone === true;
  }
  function installed() {
    if (standalone()) return true;
    try { return localStorage.getItem(KEY) === "1"; } catch (e) { return false; }
  }
  function hideButtons() {
    document.querySelectorAll("[data-dd-install]").forEach(function (b) { b.style.display = "none"; });
    document.querySelectorAll("[data-dd-install-note]").forEach(function (n) {
      n.textContent = "✅ DD is already on this phone — look for the DD icon on your home screen.";
    });
  }
  function remember() {
    try { localStorage.setItem(KEY, "1"); } catch (e) {}
    hideButtons();
  }
  window.addEventListener("beforeinstallprompt", function (e) {
    e.preventDefault();
    deferred = e;
    try { localStorage.removeItem(KEY); } catch (x) {}
    document.querySelectorAll("[data-dd-install]").forEach(function (b) { b.style.display = ""; });
  });
  window.addEventListener("appinstalled", remember);
  if (navigator.getInstalledRelatedApps) {
    navigator.getInstalledRelatedApps().then(function (apps) {
      if (apps && apps.length) remember();
    }).catch(function () {});
  }
  window.DDInstall = {
    go: function (statusEl, stepsEl) {
      function say(w) { if (statusEl) statusEl.textContent = w; }
      if (installed()) { remember(); say("✅ DD is already on this phone — look for the DD icon on your home screen."); return; }
      if (deferred) {
        var e = deferred; deferred = null;
        say("Opening your phone's download box…");
        e.prompt();
        if (e.userChoice) e.userChoice.then(function (c) {
          if (c && c.outcome === "accepted") { remember(); say("✅ Done — DD is on your home screen."); }
          else { say("No problem — use these 3 taps:"); if (stepsEl) { stepsEl.hidden = false; stepsEl.scrollIntoView({ behavior: "smooth", block: "center" }); } }
        }).catch(function () {});
        return;
      }
      say("Your phone did not pop the install box. Do these 3 taps:");
      if (stepsEl) { stepsEl.hidden = false; stepsEl.scrollIntoView({ behavior: "smooth", block: "center" }); }
    }
  };
  document.addEventListener("DOMContentLoaded", function () { if (installed()) hideButtons(); });
})();
