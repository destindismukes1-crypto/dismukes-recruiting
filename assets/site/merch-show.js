/* Merch slideshow — auto-rotates DD's merch designs on its own (~4s a slide, smooth fade).
   Plain JS, no libraries. Builds into any <div data-merch-show data-base="...merch-show/">.
   Pauses on hover/touch/focus; respects prefers-reduced-motion (no autoplay). */
(function () {
  var SHOP = "https://dismukesrecruiting-shop.fourthwall.com";
  var MERCHPAGE = "https://dismukesrecruiting.com/merch/";
  var SLIDES = [
    { f: "01-king-dark-holidays.jpg", n: "King of the Dark Holidays", p: "Tee $29.99 · Framed Poster $39.99–$59.99 · Poster Download $15", u: SHOP, a: "The OG DD King of the Dark Holidays poster — DD in the middle, dark holidays on one side, bright ones on the other, ANKH at his side" },
    { f: "02-mike-the-whale.jpg", n: "Mike the Whale", p: "Tee $29.99 · Hoodie $44.99 · Poster $24.99 · Framed $39.99–$59.99", u: SHOP + "/products/mike-the-whale-tee", a: "DD riding Mike the Whale up out of the sea — rope reins in one hand, trident raised" },
    { f: "03-golden-turtle.jpg", n: "Golden Turtle Guardian", p: "Poster $24.99 · Framed $39.99–$59.99 · Tee $29.99", u: SHOP + "/products/golden-turtle-guardian-poster", a: "The Golden Turtle Guardian — a golden sea turtle with glowing patterns carved across its shell" },
    { f: "04-three-wars-trio.jpg", n: "The Three Wars Trio", p: "Poster $24.99 · Framed $39.99–$59.99 · Tee $29.99", u: SHOP + "/products/three-wars-trio-poster", a: "The Three Wars Trio — the land war, the sea war, and the space war in one wide banner" },
    { f: "05-still-standing.jpg", n: "Still Standing", p: "Tee $29.99 · Hoodie $44.99", u: SHOP + "/products/still-standing-tee", a: "Still Standing — DD's real logo: white wings, the open Bible in gold hands, pink spray guns, the sub and the carrier over the compass" },
    { f: "06-sea-war.jpg", n: "Sea War", p: "Hoodie $44.99", u: SHOP, a: "The Sea War — DD riding Mike the Whale with the merfolk, the golden turtle, submarines below and carriers above" },
    { f: "07-land-war.jpg", n: "Land War", p: "Tee $29.99", u: SHOP, a: "The Land War — the holiday war in the city, all the dark holidays against all the good holiday people, DD in the center" },
    { f: "08-space-war.jpg", n: "Space War", p: "Poster $24.99 · Phone Case $24.99", u: SHOP, a: "The Space War — the war in the heavens past the portal, angels and the armies of the Bible against the alien fleet" },
    { f: "09-ankh.jpg", n: "ANKH — The Living Key", p: "Mug $19.99 · Sticker $9.99", u: SHOP, a: "ANKH the Living Key — the golden ankh hero with hieroglyph engravings and a white cape with gold trim" },
    { f: "10-cross-dude.jpg", n: "The Cross Dude", p: "Hat $27.99", u: SHOP, a: "The Cross Dude — the wooden cross with gold trim, red cape, and the crown of thorns" },
    { f: "11-sea-yard.jpg", n: "Sea & Shipyard", p: "Tote $24.99 · Sticker $9.99", u: SHOP, a: "Sea and shipyard art — the carrier and the coast, DD's world where the sea meets the yard" },
    { f: "12-destined-to-stand.jpg", n: "Destin: Destined to Stand", p: "Book Tee $29.99 · Hoodie $44.99 · Mug $19.99 · Cover Poster $24.99", u: SHOP, a: "The real cover of Destin's book, Destin: Destined to Stand" },
    { f: "13-red-tag.jpg", n: "Red Tag", p: "Tee $29.99 · Hoodie $44.99 · Mug $19.99 · Poster $24.99", u: SHOP, a: "The Red Tag book cover — a shipyard story" },
    { f: "14-shadow-of-ankh.jpg", n: "ANKH — The Living Key Show", p: "Key Tee $29.99 · Hoodie $44.99 · Poster $24.99 · Shadow of Ankh Tee $29.99", u: SHOP, a: "The Shadow of Ankh — from the ANKH show, the shadow Ankh guarding the tomb in the dark" },
    { f: "15-watch-hawk.jpg", n: "Watch Hawk", p: "Tee $29.99 · Hoodie $44.99 · Mug $19.99", u: SHOP, a: "Watch Hawk — the tri-color hawk, green head and back, red wing, yellow chest" },
    { f: "16-compass.jpg", n: "The Compass", p: "Tee $29.99 · Hat $27.99", u: SHOP, a: "The Dismukes Recruiting compass logo" },
    { f: "17-per-diem-pride.jpg", n: "Per Diem Pride", p: "Work Tee $29.99 · Hoodie $44.99 · Hat $27.99 · Poster $24.99 · Sticker $9.99", u: SHOP, a: "Per Diem Pride — crew pride art for the traveling trade workers" },
    { f: "18-red-tag-crew.jpg", n: "Red Tag Crew", p: "Work Tee $29.99 · Hoodie $44.99 · Hat $27.99 · Sticker $9.99", u: SHOP, a: "Red Tag Crew — the crew badge art from the Red Tag line" },
    { f: "19-krampus-vs-santa.jpg", n: "Krampus vs Saint Nicholas", p: "", u: MERCHPAGE, soon: 1, a: "Krampus vs Saint Nicholas — Krampus alone in the moonlight facing Saint Nicholas in the golden sunrise, a seam of light between them" },
    { f: "20-holiday-wars.jpg", n: "The Holiday Wars", p: "", u: MERCHPAGE, soon: 1, a: "The Holiday Wars — the full battle: DD dead center, ANKH at his side, the Cross Dude on the seam, dark holidays charging one way and the bright side the other" },
    { f: "21-holiday-wars-grid.jpg", n: "Holiday Wars — The Lineup", p: "", u: MERCHPAGE, soon: 1, a: "The Holiday Wars lineup — the whole cast in panels, DD, ANKH, and the Cross Dude in the center block" }
  ];

  function build(box) {
    var base = box.getAttribute("data-base") || "";
    var stage = document.createElement("div");
    stage.className = "ms-stage";
    var slides = [], dots = [], cur = 0, timer = null;

    SLIDES.forEach(function (s, i) {
      var a = document.createElement("a");
      a.className = "ms-slide" + (i === 0 ? " is-on" : "");
      a.href = s.u;
      a.setAttribute("aria-label", s.n + (s.soon ? " — coming soon" : " — " + s.p + ". Tap to open it in the shop."));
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
        pr.textContent = "New war piece — on the way";
      } else {
        pr.className = "ms-price";
        pr.textContent = s.p;
      }
      cap.appendChild(pr);
      a.appendChild(cap);
      stage.appendChild(a);
      slides.push(a);

      var d = document.createElement("button");
      d.type = "button";
      d.className = "ms-dot" + (i === 0 ? " is-on" : "");
      d.setAttribute("aria-label", "Show " + s.n);
      d.addEventListener("click", function () { go(i); restart(); });
      dots.push(d);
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

    var dotWrap = document.createElement("div");
    dotWrap.className = "ms-dots";
    dots.forEach(function (d) { dotWrap.appendChild(d); });
    stage.appendChild(dotWrap);
    box.appendChild(stage);

    function go(i) {
      slides[cur].classList.remove("is-on");
      dots[cur].classList.remove("is-on");
      cur = (i + slides.length) % slides.length;
      slides[cur].classList.add("is-on");
      dots[cur].classList.add("is-on");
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
