/* The Big Dog — store guide for DD's merch (Dec 29, 2026, Destin's word:
   "Take DD off the merch page. Maybe put the dog in there to walk them
   through the store"). A small dog in the corner — tap him and he walks
   you to the next stop with one short line per stop. Plain JS, no libs. */
(function () {
  var CSS = ".dog-guide{position:fixed;right:10px;bottom:86px;z-index:55;display:flex;flex-direction:column;align-items:flex-end;gap:6px;font-family:Georgia,'Times New Roman',serif;}"
    + ".dog-bubble{background:#0d0d0d;color:#fff;border:2px solid #39FF14;border-radius:12px;padding:9px 11px;font-size:14.5px;line-height:1.35;max-width:212px;box-shadow:0 8px 22px rgba(0,0,0,.55);}"
    + ".dog-bubble b{color:#39FF14;}"
    + ".dog-btn{width:74px;height:74px;border-radius:50%;border:3px solid #FF6A00;padding:0;overflow:hidden;background:#000;cursor:pointer;box-shadow:0 8px 22px rgba(0,0,0,.6);}"
    + ".dog-btn img{width:100%;height:100%;object-fit:cover;object-position:72% 12%;display:block;}"
    + ".dog-btn:active{border-color:#39FF14;}"
    + ".dog-here{outline:4px solid #FFD54F!important;outline-offset:3px;border-radius:12px;}"
    + "@media (max-width:520px){.dog-guide{bottom:80px}.dog-btn{width:66px;height:66px}.dog-bubble{max-width:188px;font-size:13.5px}}";
  var st = document.createElement("style");
  st.textContent = CSS;
  document.head.appendChild(st);

  var wrap = document.createElement("div");
  wrap.className = "dog-guide";
  wrap.setAttribute("aria-label", "The Big Dog — store guide");
  wrap.innerHTML = '<div class="dog-bubble" id="dogBubble"><b>Woof.</b> Tap me — I walk you through the store.</div>'
    + '<button type="button" class="dog-btn" id="dogBtn" aria-label="Tap the dog — walk to the next stop in the store">'
    + '<img src="https://dismukesrecruiting.com/assets/site/dog-little-dd.jpg" alt="The Big Dog — your store guide"></button>';
  document.body.appendChild(wrap);

  var bubble = document.getElementById("dogBubble");
  var path = window.location.pathname;
  var stops = [];
  function add(el, line) { if (el) stops.push({ el: el, line: line }); }
  function txt(el) { return el ? el.textContent.replace(/\s+/g, " ").trim() : ""; }

  if (/\/merch\/item\//.test(path)) {
    add(document.querySelector("h1"), txt(document.querySelector("h1")) + " — this is its own page.");
    add(document.querySelector(".sizes") || document.querySelector(".notebox"), "Pick your size right here.");
    add(document.querySelector(".steps"), "Here's how you get yours — three short steps.");
    add(document.querySelector(".shipdate"), "It ships to you. Your date comes by email.");
  } else if (/\/merch\/?$/.test(path)) {
    add(document.querySelector(".paysign"), "Pay right here. The money comes to DD first.");
    document.querySelectorAll(".catbtn").forEach(function (b) {
      var lab = txt(b.querySelector(".cb-name"));
      add(b, "Here's the " + lab.toLowerCase() + ".");
    });
    add(document.getElementById("surpriseSpot"), "The dog dug up a surprise. Look right here.");
    add(document.getElementById("dec28-drop"), "The newest drop. The dog's pick is in here.");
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

  var i = -1, hl = null;
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  document.getElementById("dogBtn").addEventListener("click", function () {
    i++;
    if (hl) { hl.classList.remove("dog-here"); hl = null; }
    if (i >= stops.length) {
      i = -1;
      window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
      bubble.innerHTML = "<b>That's the whole store.</b> Tap me to walk it again.";
      return;
    }
    var s = stops[i];
    s.el.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "center" });
    s.el.classList.add("dog-here");
    hl = s.el;
    setTimeout(function () { if (hl === s.el) { s.el.classList.remove("dog-here"); hl = null; } }, 2100);
    bubble.textContent = s.line;
  });
})();
