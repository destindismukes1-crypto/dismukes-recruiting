/* Homepage merch slideshow — drives the static slides built into index.html
   (#merch section, [data-mhs]). One big slide at a time, auto-rolls every
   ~4s and loops; arrows, an "N of 50" counter and a thin progress bar
   under the screen (NO dot grid — Destin's phone check 2026-12-04 killed
   the 50 dots); swipe on touch. Pauses while the visitor is touching /
   hovering / holding, resumes after. Respects prefers-reduced-motion
   (no auto-roll). Plain JS, no libraries. */
(function () {
  var root = document.querySelector("[data-mhs]");
  if (!root) return;
  var slides = Array.prototype.slice.call(root.querySelectorAll(".mhs-slide"));
  if (!slides.length) return;
  var countEl = root.querySelector(".mhs-count");
  var fillEl = root.querySelector(".mhs-progress-fill");
  var i = 0, timer = null, resumeTimer = null;
  var DELAY = 4000, RESUME = 6000;
  var reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function setFill() {
    if (!fillEl) return;
    fillEl.style.width = ((i + 1) / slides.length * 100) + "%";
  }

  function go(n) {
    var prev = i;
    slides[i].classList.remove("is-on");
    i = (n + slides.length) % slides.length;
    slides[i].classList.add("is-on");
    if (countEl) countEl.textContent = (i + 1) + " of " + slides.length;
    if (fillEl) {
      if (i < prev) {
        // Wrapped around to the top of the lineup — snap, don't sweep back.
        fillEl.style.transition = "none";
        setFill();
        void fillEl.offsetWidth;
        fillEl.style.transition = "";
      } else {
        setFill();
      }
    }
    // Warm the next two images so the roll never waits on a download.
    for (var k = 1; k <= 2; k++) {
      var img = slides[(i + k) % slides.length].querySelector("img");
      if (img && img.loading === "lazy" && !img.complete) { img.loading = "eager"; }
    }
  }
  function next() { go(i + 1); }
  function start() {
    if (reduced || timer || document.hidden) return;
    timer = window.setInterval(next, DELAY);
  }
  function stop() {
    if (timer) { window.clearInterval(timer); timer = null; }
  }
  function hold() {
    stop();
    if (resumeTimer) window.clearTimeout(resumeTimer);
    resumeTimer = window.setTimeout(start, RESUME);
  }

  root.querySelector(".mhs-prev").addEventListener("click", function () { hold(); go(i - 1); });
  root.querySelector(".mhs-next").addEventListener("click", function () { hold(); go(i + 1); });

  // Pause while interacting: touch, hold, hover, keyboard focus.
  ["pointerdown", "touchstart"].forEach(function (ev) {
    root.addEventListener(ev, hold, { passive: true });
  });
  root.addEventListener("mouseenter", stop);
  root.addEventListener("mouseleave", hold);
  root.addEventListener("focusin", stop);
  root.addEventListener("focusout", hold);
  document.addEventListener("visibilitychange", function () {
    if (document.hidden) stop(); else hold();
  });

  // Swipe left/right to move through the pieces.
  var tx = null;
  root.addEventListener("touchstart", function (e) {
    tx = e.changedTouches[0].clientX;
  }, { passive: true });
  root.addEventListener("touchend", function (e) {
    if (tx === null) return;
    var dx = e.changedTouches[0].clientX - tx;
    tx = null;
    if (Math.abs(dx) > 42) { hold(); go(i + (dx < 0 ? 1 : -1)); }
  }, { passive: true });

  setFill();
  start();
})();
