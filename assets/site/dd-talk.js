/* Talk Instead of Type for the standalone doors (Cert Hawk, Pay
   Hawk, Failure Log, Stay reports, Seal requests) — the same
   approach the network feed already uses: the browser's own
   speech recognition fills the box, nothing is sent anywhere by
   listening, and typing always still works. A button wires with:
   <button type="button" class="mic-btn" data-talk="FIELD_ID"
     data-talk-status="STATUS_ID">🎙️</button>
   The button visibly changes to ⏹ while listening and every
   outcome lands in the status line — never a silent button. */
(function () {
  var rec = null, recRest = null;
  function el(id) { return document.getElementById(id); }
  function wire(btn) {
    var fieldId = btn.getAttribute("data-talk");
    var statusId = btn.getAttribute("data-talk-status");
    if (!fieldId || !el(fieldId)) return;
    var st = statusId ? el(statusId) : null;
    function say(t) { if (st) st.textContent = t; }
    function rest() {
      btn.textContent = "🎙️"; btn.classList.remove("dd-listening");
      btn.setAttribute("aria-label", "Talk instead of type");
    }
    btn.addEventListener("click", function () {
      if (rec) {
        var r = rec; rec = null;
        try { r.stop(); } catch (e) {}
        if (recRest) recRest(); recRest = null; rest();
        say("Done — check your words. Nothing sends until you tap the send button.");
        return;
      }
      var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (!SR) { say("This browser can't listen here — type, or use your keyboard mic."); return; }
      var r2 = new SR(), failed = false;
      r2.lang = "en-US"; r2.continuous = true; r2.interimResults = false;
      r2.onresult = function (e) {
        var add = "";
        for (var i = e.resultIndex; i < e.results.length; i++)
          if (e.results[i].isFinal) add += (add ? " " : "") + e.results[i][0].transcript.trim();
        if (!add) return;
        var f = el(fieldId); if (!f) return;
        f.value = ((f.value.trim() ? f.value.trim() + " " : "") + add).slice(0, f.maxLength > 0 ? f.maxLength : 2000);
        f.dispatchEvent(new Event("input", { bubbles: true }));
        say("🎙️ Listening… tap ⏹ to stop.");
      };
      r2.onerror = function (e) {
        failed = true;
        say(e.error === "not-allowed" || e.error === "service-not-allowed"
          ? "Mic blocked — allow it in browser settings, or type."
          : e.error === "no-speech" ? "Didn't hear anything — tap 🎙️ and talk close."
          : e.error === "network" ? "Bad signal stopped it. Your words are still in the box."
          : "Listening stopped. Your words are still in the box.");
      };
      r2.onend = function () {
        if (rec === r2) { rec = null; recRest = null; }
        rest();
        if (!failed && st && /Listening/.test(st.textContent))
          say("Done — check your words. Nothing sends until you tap the send button.");
      };
      try { r2.start(); } catch (e) { say("Mic wouldn't start here — type, or use your keyboard mic."); return; }
      rec = r2; recRest = rest;
      btn.textContent = "⏹"; btn.classList.add("dd-listening");
      btn.setAttribute("aria-label", "Stop listening");
      say("🎙️ Listening… talk now. Tap ⏹ to stop.");
    });
  }
  /* Pages that build boxes while a man works (the JSA Builder's
     steps) wire their new mic buttons through this same code —
     one listener, one behavior, no copies. */
  window.ddTalkWire = wire;
  function init() {
    var btns = document.querySelectorAll("button[data-talk]");
    for (var i = 0; i < btns.length; i++) wire(btns[i]);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
