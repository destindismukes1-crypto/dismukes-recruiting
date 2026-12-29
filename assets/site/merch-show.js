/* Merch slideshow — auto-rotates DD's merch ON its real products (~4s a slide, smooth fade).
   Every buyable slide uses the shop's own product photo: the design ON the shirt, mug,
   hat, hoodie, tote, case or sticker it sells on. COMING SOON pieces (not in the shop yet)
   use product mockups and carry no price and no shop link.
   Plain JS, no libraries. Builds into any <div data-merch-show data-base="...merch-mockups/">.
   Names say the thing first, plain ("T-Shirt — Sea War"). One counter, no dot clutter.
   Pauses on hover/touch/focus; respects prefers-reduced-motion (no autoplay). */
(function () {
  /* Buy road (Dec 29, 2026): every slide lands on the on-site merch page — money comes to DD first, then he gets it made for them. No off-site store checkout. */
  var MERCHPAGE = "https://dismukesrecruiting.com/merch/";
  var SLIDES = [
    { f: "captain-deep.jpg", n: "Captain of the Deep", p: "$29.99", u: "https://dismukesrecruiting.com/merch/item/captain-of-the-deep/", a: "Captain of the Deep design — full front print" },
    { f: "rb-supervise.jpg", n: "He Drives. I Supervise.", p: "$29.99", u: "https://dismukesrecruiting.com/merch/item/dec28-supervise/", a: "He Drives. I Supervise. design — full front print" },
    { f: "rb-watch-hawk-badge.jpg", n: "Watch Hawk — Eyes Everywhere Badge", p: "$29.99", u: "https://dismukesrecruiting.com/merch/item/dec28-watch-hawk-badge/", a: "Watch Hawk — Eyes Everywhere Badge design — full front print" },
    { f: "rb-crew-navy.jpg", n: "Crew Badge — Navy", p: "$29.99", u: "https://dismukesrecruiting.com/merch/item/dec28-crew-navy/", a: "Crew Badge — Navy design — full front print" },
    { f: "rb-crew-realcolor.jpg", n: "Crew Badge — Real Color", p: "$29.99", u: "https://dismukesrecruiting.com/merch/item/dec28-crew-realcolor/", a: "Crew Badge — Real Color design — full front print" },
    { f: "rb-hawk-express.jpg", n: "Hawk Express", p: "$29.99", u: "https://dismukesrecruiting.com/merch/item/dec28-hawk-express/", a: "Hawk Express design — full front print" },
    { f: "rb-hes-the-truck.jpg", n: "He's the Truck. I'm the Mechanic.", p: "$29.99", u: "https://dismukesrecruiting.com/merch/item/dec28-hes-the-truck/", a: "He's the Truck. I'm the Mechanic. design — full front print" },
    { f: "rb-crew-wanted.jpg", n: "Crew Wanted", p: "$29.99", u: "https://dismukesrecruiting.com/merch/item/dec28-crew-wanted/", a: "Crew Wanted design — full front print" },
    { f: "rb-moose-loose.jpg", n: "Moose on the Loose", p: "$29.99", u: "https://dismukesrecruiting.com/merch/item/dec28-moose-loose/", a: "Moose on the Loose design — full front print" },
    { f: "rb-still-painting.jpg", n: "Still Painting.", p: "$29.99", u: "https://dismukesrecruiting.com/merch/item/dec28-still-painting/", a: "Still Painting. design — full front print" },
    { f: "rb-feed-the-pig.jpg", n: "Feed the Pig.", p: "$29.99", u: "https://dismukesrecruiting.com/merch/item/dec28-feed-the-pig/", a: "Feed the Pig. design — full front print" },
    { f: "new-drop-face-crew.jpg", n: "The Face Crew — DD, Little DD & the Dog", p: "$29.99", u: "https://dismukesrecruiting.com/merch/item/newdrop-face-crew/", a: "The Face Crew — DD, Little DD & the Dog design — full front print" },
    { f: "new-drop-per-diem.jpg", n: "Will Travel for Per Diem", p: "$29.99", u: "https://dismukesrecruiting.com/merch/item/newdrop-per-diem/", a: "Will Travel for Per Diem design — full front print" },
    { f: "new-drop-santa-little-dd.jpg", n: "Santa Little DD — Merry Christmas", p: "$29.99", u: "https://dismukesrecruiting.com/merch/item/newdrop-santa-little-dd/", a: "Santa Little DD — Merry Christmas design — full front print" },
    { f: "new-drop-second-chance.jpg", n: "Second Chance — First-Rate Crews", p: "$29.99", u: "https://dismukesrecruiting.com/merch/item/newdrop-second-chance/", a: "Second Chance — First-Rate Crews design — full front print" },
    { f: "new-drop-snow-ride.jpg", n: "Snow Ride — DD & the Dog", p: "$29.99", u: "https://dismukesrecruiting.com/merch/item/newdrop-snow-ride/", a: "Snow Ride — DD & the Dog design — full front print" },
    { f: "new-drop-north-pole-per-diem.jpg", n: "North Pole Run? Check the Per Diem First", p: "$29.99", u: "https://dismukesrecruiting.com/merch/item/newdrop-north-pole/", a: "North Pole Run? Check the Per Diem First design — full front print" },
    { f: "new-team-moose.jpg", n: "Team Moose", p: "$29.99", u: "https://dismukesrecruiting.com/merch/item/new27-team-moose/", a: "Team Moose design — full front print" },
    { f: "new-per-diem-life.jpg", n: "Per Diem Life", p: "$29.99", u: "https://dismukesrecruiting.com/merch/item/new27-per-diem-life/", a: "Per Diem Life design — full front print" },
    { f: "new-hack-channel.jpg", n: "Hack Channel — Fix It Yourself", p: "$29.99", u: "https://dismukesrecruiting.com/merch/item/new27-hack-channel/", a: "Hack Channel — Fix It Yourself design — full front print" },
    { f: "new-alaska-off-grid.jpg", n: "Alaska Off Grid — Alaska or Bust", p: "$29.99", u: "https://dismukesrecruiting.com/merch/item/new27-alaska-off-grid/", a: "Alaska Off Grid — Alaska or Bust design — full front print" },
    { f: "new-dd-chat.jpg", n: "DD Chat", p: "$29.99", u: "https://dismukesrecruiting.com/merch/item/new27-dd-chat/", a: "DD Chat design — full front print" },
    { f: "new-watch-hawk.jpg", n: "Watch Hawk", p: "$29.99", u: "https://dismukesrecruiting.com/merch/item/new27-watch-hawk/", a: "Watch Hawk design — full front print" }
  ];

  function build(box) {
    var base = box.getAttribute("data-base") || "";
    var stage = document.createElement("div");
    stage.className = "ms-stage";
    var slides = [], cur = 0, timer = null;

    SLIDES.forEach(function (s, i) {
      var a = document.createElement(s.soon ? "div" : "a");
      a.className = "ms-slide" + (i === 0 ? " is-on" : "");
      if (s.soon) {
        a.setAttribute("aria-label", s.n + " — coming soon, not in the shop yet.");
      } else {
        a.href = s.u;
        a.setAttribute("aria-label", s.n + " — " + s.p + ". Tap to see it big and order it on its own page.");
      }
      var img = document.createElement("img");
      img.src = base + s.f;
      img.alt = s.a;
      img.loading = i === 0 ? "eager" : "lazy";
      a.appendChild(img);
      if (s.soon) {
        var b = document.createElement("span");
        b.className = "ms-badge";
        b.textContent = "COMING SOON";
        a.appendChild(b);
      }
      var cap = document.createElement("span");
      cap.className = "ms-cap";
      var nm = document.createElement("span");
      nm.className = "ms-name";
      nm.textContent = s.n;
      cap.appendChild(nm);
      var pr = document.createElement("span");
      if (s.soon) {
        pr.className = "ms-soon-note";
        pr.textContent = s.note || "On the way";
      } else {
        pr.className = "ms-price";
        pr.textContent = s.p;
      }
      cap.appendChild(pr);
      if (!s.soon) {
        var buy = document.createElement("span");
        buy.className = "ms-buy";
        buy.textContent = "TAP TO BUY →";
        cap.appendChild(buy);
      }
      a.appendChild(cap);
      stage.appendChild(a);
      slides.push(a);

    });

    var prev = document.createElement("button");
    prev.type = "button"; prev.className = "ms-arrow ms-prev"; prev.innerHTML = "&#8249;";
    prev.setAttribute("aria-label", "Previous design");
    prev.addEventListener("click", function () { go(cur - 1); restart(); });
    var next = document.createElement("button");
    next.type = "button"; next.className = "ms-arrow ms-next"; next.innerHTML = "&#8250;";
    next.setAttribute("aria-label", "Next design");
    next.addEventListener("click", function () { go(cur + 1); restart(); });
    stage.appendChild(prev);
    stage.appendChild(next);

    var count = document.createElement("span");
    count.className = "ms-count";
    count.textContent = "1 of " + slides.length;
    stage.appendChild(count);
    box.appendChild(stage);

    function go(i) {
      slides[cur].classList.remove("is-on");
      cur = (i + slides.length) % slides.length;
      slides[cur].classList.add("is-on");
      count.textContent = (cur + 1) + " of " + slides.length;
    }
    function start() {
      if (timer || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      timer = setInterval(function () { go(cur + 1); }, 4000);
    }
    function stop() { if (timer) { clearInterval(timer); timer = null; } }
    function restart() { stop(); start(); }

    stage.addEventListener("pointerenter", stop);
    stage.addEventListener("pointerleave", start);
    stage.addEventListener("touchstart", stop, { passive: true });
    stage.addEventListener("focusin", stop);
    stage.addEventListener("focusout", start);
    document.addEventListener("visibilitychange", function () {
      if (document.hidden) { stop(); } else { start(); }
    });
    start();
  }

  document.querySelectorAll("[data-merch-show]").forEach(build);
})();
