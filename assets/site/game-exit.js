/* Dec 17: fullscreen games keep their controls, so no full bottom
   bar here — one small always-there exit pill instead. Back to where
   you were on this site; with nowhere to go back to, Games.
   Note: a Godot re-export wipes the script tag; put it back. */
(function () {
  if (document.getElementById("ddGameExit")) return;
  var me = document.currentScript;
  var corner = (me && me.getAttribute("data-corner")) || "top-right";
  var a = document.createElement("a");
  a.id = "ddGameExit";
  a.href = "/games.html";
  a.textContent = "← DD";
  a.setAttribute("aria-label", "Leave this game — back to Dismukes");
  a.style.cssText =
    "position:fixed;z-index:2147483000;min-width:64px;min-height:48px;" +
    "display:flex;align-items:center;justify-content:center;padding:4px 12px;" +
    "box-sizing:border-box;border:2px solid #39FF14;border-radius:999px;" +
    "background:rgba(0,0,0,.72);color:#39FF14;font:900 17px Arial,sans-serif;" +
    "text-decoration:none;pointer-events:auto;-webkit-tap-highlight-color:transparent;" +
    (corner === "top-left"
      ? "top:calc(8px + env(safe-area-inset-top));left:calc(8px + env(safe-area-inset-left))"
      : corner === "bottom-right"
        ? "bottom:calc(8px + env(safe-area-inset-bottom));right:calc(8px + env(safe-area-inset-right))"
        : "top:calc(8px + env(safe-area-inset-top));right:calc(8px + env(safe-area-inset-right))");
  a.addEventListener("click", function (e) {
    try {
      if (document.referrer && history.length > 1 &&
          new URL(document.referrer).origin === location.origin) {
        e.preventDefault();
        history.back();
      }
    } catch (err) { /* fall through to /games.html */ }
  });
  document.body.appendChild(a);
})();
