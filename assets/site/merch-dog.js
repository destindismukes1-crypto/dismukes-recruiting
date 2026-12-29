/* The Big Dog — store guide for DD's merch (Dec 29, 2026).
   Destin's word, round two: "make the dog and little DD riding it
   immersive like" — and the text bubble must be SMALL, and it must
   GO AWAY when the walk is done. So: the dog sits quiet as a round
   button (with a little play mark) and does NOTHING on his own.
   Tap him — he is the play button — and the dog-and-rider scene
   (his own art: Little DD riding the big dog) trots from stop to
   stop on the page, one SHORT label line at a time. Last stop shown
   -> the pair rides off and is GONE. Tap the scene or the x at any
   point and it ends right away. Plain JS, no libs. */
(function () {
  var CSS = ".dog-guide{position:fixed;right:10px;bottom:86px;z-index:56;font-family:Georgia,'Times New Roman',serif;}"
    + ".dog-btn{position:relative;width:74px;height:74px;border-radius:50%;border:3px solid #FF6A00;padding:0;overflow:visible;background:#000;cursor:pointer;box-shadow:0 8px 22px rgba(0,0,0,.6);}"
    + ".dog-btn img{width:100%;height:100%;object-fit:cover;object-position:72% 12%;display:block;border-radius:50%;}"
    + ".dog-btn:active{border-color:#39FF14;}"
    + ".dog-play{position:absolute;right:-4px;bottom:-4px;width:27px;height:27px;border-radius:50%;background:#39FF14;color:#000;border:2px solid #000;font-size:13px;font-weight:900;line-height:23px;text-align:center;pointer-events:none;}"
    + ".dog-stage{position:fixed;z-index:57;width:172px;opacity:0;pointer-events:none;transition:left .8s ease,top .8s ease,transform .8s ease,opacity .35s ease;font-family:Georgia,'Times New Roman',serif;}"
    + ".dog-stage.on{opacity:1;pointer-events:auto;}"
    + ".dog-stage.bye{transform:translateX(70vw);opacity:0;}"
    + ".dog-stage.off{opacity:0;}"
    + ".dog-trot{animation:dogtrot .34s ease-in-out infinite alternate;}"
    + "@keyframes dogtrot{from{transform:translateY(0) rotate(-1.1deg)}to{transform:translateY(-5px) rotate(1.2deg)}}"
    + ".dog-stage img{width:100%;height:auto;display:block;border-radius:14px;border:3px solid #FF6A00;box-shadow:0 10px 26px rgba(0,0,0,.6);background:#000;}"
    + ".dog-tag{margin-top:6px;background:#0d0d0d;color:#fff;border:2px solid #39FF14;border-radius:10px;padding:5px 8px;font-size:12.5px;line-height:1.25;text-align:center;box-shadow:0 8px 22px rgba(0,0,0,.55);}"
    + ".dog-tag b{color:#39FF14;}"
    + ".dog-x{position:absolute;top:-11px;right:-11px;width:27px;height:27px;border-radius:50%;background:#000;color:#fff;border:2px solid #FF6A00;font-size:15px;font-weight:900;line-height:1;cursor:pointer;padding:0;z-index:2;}"
    + ".dog-here{outline:4px solid #FFD54F!important;outline-offset:3px;border-radius:12px;}"
    + "@media (max-width:520px){.dog-btn{width:66px;height:66px}.dog-stage{width:158px}}"
    + "@media (prefers-reduced-motion: reduce){.dog-stage{transition:opacity .2s ease}.dog-trot{animation:none}}";
  var st = document.createElement("style");
  st.textContent = CSS;
  document.head.appendChild(st);

  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* The quiet button — just the dog, with a play mark. No bubble, ever, until tapped. */
  var wrap = document.createElement("div");
  wrap.className = "dog-guide";
  wrap.innerHTML = '<button type="button" class="dog-btn" id="dogBtn" aria-label="Play — the dog walks you through the store">'
    + '<img src="https://dismukesrecruiting.com/assets/site/dog-little-dd.jpg" alt="The Big Dog — your store guide">'
    + '<span class="dog-play" aria-hidden="true">&#9654;</span></button>';
  document.body.appendChild(wrap);

  /* The traveling pair — dog with Little DD riding, from his own art. Hidden until played. */
  var stage = document.createElement("div");
  stage.className = "dog-stage";
  stage.setAttribute("aria-label", "The dog and Little DD — walking the store");
  stage.innerHTML = '<button type="button" class="dog-x" id="dogX" aria-label="Stop the dog walk">&times;</button>'
    + '<div class="dog-trot" id="dogTrot"><img src="https://dismukesrecruiting.com/assets/site/dog-ride.jpg" alt="Little DD riding the Big Dog"></div>'
    + '<div class="dog-tag" id="dogTag"></div>';
  stage.style.left = (window.innerWidth - 190) + "px";
  stage.style.top = (window.innerHeight - 320) + "px";
  document.body.appendChild(stage);
  var tag = document.getElementById("dogTag");

  var path = window.location.pathname;
  var stops = [];
  function add(el, line) { if (el) stops.push({ el: el, line: line }); }
  function txt(el) { return el ? el.textContent.replace(/\s+/g, " ").trim() : ""; }

  if (/\/merch\/item\//.test(path)) {
    add(document.querySelector("h1"), txt(document.querySelector("h1")) + " — its own page.");
    add(document.querySelector(".sizes") || document.querySelector(".notebox"), "Pick your size right here.");
    add(document.querySelector(".steps"), "Three short steps — that's it.");
    add(document.querySelector(".shipdate"), "It ships to you. Date by email.");
  } else if (/\/merch\/?$/.test(path)) {
    add(document.querySelector(".paysign"), "Pay right here, on DD's site.");
    document.querySelectorAll(".catbtn").forEach(function (b) {
      var lab = txt(b.querySelector(".cb-name"));
      add(b, "Here's the " + lab.toLowerCase() + ".");
    });
    add(document.getElementById("surpriseSpot"), "The dog dug up a surprise.");
    add(document.getElementById("dec28-drop"), "The newest drop is here.");
    add(document.getElementById("new-drop"), "Six brand-new ones.");
    add(document.getElementById("catalog"), "The whole catalog. Every piece.");
  } else {
    var h1 = document.querySelector("h1");
    var h1t = txt(h1);
    if (/page \d+ of 10/i.test(h1t)) {
      add(h1, "More pictures — " + h1t.replace(/^.*?(page \d+ of 10).*$/i, "$1") + ".");
    } else if (h1) {
      add(h1, "Here's the " + h1t.toLowerCase() + ".");
    }
    document.querySelectorAll("a.mg-tile").forEach(function (t) {
      add(t, txt(t.querySelector(".mg-name")) + ".");
    });
    var navs = document.querySelectorAll(".mg-nav");
    if (navs.length) add(navs[navs.length - 1], "More pages right here.");
  }

  var i = -1, hl = null, touring = false, endTimer = null, hideTimer = null;

  function clearHl() { if (hl) { hl.classList.remove("dog-here"); hl = null; } }

  function placeFor(el) {
    var r = el.getBoundingClientRect();
    var w = stage.offsetWidth || 172;
    var h = stage.offsetHeight || 190;
    var x = r.left + r.width / 2 - w / 2;
    x = Math.max(8, Math.min(x, window.innerWidth - w - 8));
    var y = r.top - h - 16;
    if (y < 118) y = r.bottom + 14; /* keep the pair below the app top bar, never under it */
    if (y + h > window.innerHeight - 8) y = Math.max(118, window.innerHeight - h - 96);
    stage.style.left = x + "px";
    stage.style.top = y + "px";
  }

  function show(n) {
    var s = stops[n];
    clearHl();
    s.el.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "center" });
    s.el.classList.add("dog-here");
    hl = s.el;
    tag.textContent = s.line;
    /* place once mid-scroll and once settled, so the pair lands true */
    setTimeout(function () { if (touring) placeFor(s.el); }, reduce ? 60 : 500);
    if (!reduce) setTimeout(function () { if (touring) placeFor(s.el); }, 1100);
    if (n === stops.length - 1) {
      /* Last stop: the line shows, then the pair rides off on its own. */
      endTimer = setTimeout(rideOff, 3000);
    }
  }

  function rideOff() {
    if (!touring) return;
    touring = false;
    clearTimeout(endTimer);
    clearHl();
    stage.classList.add("bye");
    hideTimer = setTimeout(function () {
      stage.classList.remove("on", "bye");
      i = -1;
    }, 850);
  }

  function shut() {
    if (!touring) return;
    touring = false;
    clearTimeout(endTimer);
    clearHl();
    stage.classList.add("off");
    hideTimer = setTimeout(function () {
      stage.classList.remove("on", "off");
      i = -1;
    }, 380);
  }

  document.getElementById("dogBtn").addEventListener("click", function () {
    if (!stops.length) return;
    if (!touring) {
      touring = true;
      clearTimeout(hideTimer);
      stage.classList.remove("bye", "off");
      stage.classList.add("on");
      i = 0;
      show(0);
      return;
    }
    if (i >= stops.length - 1) { rideOff(); return; }
    i++;
    show(i);
  });
  document.getElementById("dogX").addEventListener("click", function (e) { e.stopPropagation(); shut(); });
  stage.addEventListener("click", function () { shut(); });
})();
