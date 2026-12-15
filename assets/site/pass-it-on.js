// PASS IT ON — one lean share button for the Dismukes Recruiting doors.
// A person taps it and picks who gets it. Nothing sends by itself, no
// counts are shown or kept, and the words come from the page itself.
(function () {
  "use strict";
  var style = document.createElement("style");
  style.textContent =
    ".pass-it-on{margin:18px 0;text-align:center}" +
    ".pass-it-on-btn{display:block;width:100%;max-width:520px;margin:0 auto;min-height:56px;" +
    "padding:14px 18px;font:inherit;font-size:18px;font-weight:bold;letter-spacing:.3px;" +
    "cursor:pointer;background:#111;color:#39FF14;border:3px solid #39FF14;border-radius:14px}" +
    ".pass-it-on-btn:active{transform:scale(.97);filter:brightness(1.35)}" +
    ".pass-it-on-status{margin:8px 0 0;font-size:15px;font-weight:bold;color:#39FF14;min-height:0}";
  document.head.appendChild(style);

  function copyWords(words, say) {
    function fallback() {
      var box = document.createElement("textarea");
      box.value = words; box.setAttribute("readonly", "");
      box.style.position = "fixed"; box.style.opacity = "0";
      document.body.appendChild(box); box.select();
      var ok = false;
      try { ok = document.execCommand("copy"); } catch (e) {}
      document.body.removeChild(box);
      say(ok ? "Copied. Paste it in a text, message, or post."
             : "Copy did not work here. The link is in the address bar at the top.");
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(words)
        .then(function () { say("Copied. Paste it in a text, message, or post."); })
        .catch(fallback);
    } else { fallback(); }
  }

  Array.prototype.forEach.call(document.querySelectorAll("[data-pass-it-on]"), function (box) {
    if (box.querySelector(".pass-it-on-btn")) return;
    var url = box.getAttribute("data-url") || location.href.split("#")[0];
    var title = box.getAttribute("data-title") || document.title;
    var text = box.getAttribute("data-text") || title;
    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "pass-it-on-btn";
    btn.textContent = box.getAttribute("data-label") || "📣 PASS IT ON — SHARE THIS";
    var status = document.createElement("p");
    status.className = "pass-it-on-status";
    status.setAttribute("role", "status");
    status.setAttribute("aria-live", "polite");
    box.appendChild(btn);
    box.appendChild(status);
    function say(w) { status.textContent = w; }
    btn.addEventListener("click", function (e) {
      e.stopPropagation();
      if (navigator.share) {
        say("Opening your share choices...");
        navigator.share({ title: title, text: text, url: url })
          .then(function () { say("Thank you for passing it on."); })
          .catch(function (err) {
            if (err && err.name === "AbortError") { say("Share closed. Nothing was sent."); }
            else { copyWords(text + " " + url, say); }
          });
      } else {
        copyWords(text + " " + url, say);
      }
    });
  });
})();
