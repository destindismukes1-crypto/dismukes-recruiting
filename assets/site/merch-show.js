/* Merch slideshow — auto-rotates DD's merch ON its real products (~4s a slide, smooth fade).
   Every buyable slide uses the shop's own product photo: the design ON the shirt, mug,
   hat, hoodie, tote, case or sticker it sells on. COMING SOON pieces (not in the shop yet)
   use product mockups and carry no price and no shop link.
   Plain JS, no libraries. Builds into any <div data-merch-show data-base="...merch-mockups/">.
   Pauses on hover/touch/focus; respects prefers-reduced-motion (no autoplay). */
(function () {
  var SHOP = "https://dismukesrecruiting-shop.fourthwall.com";
  var MERCHPAGE = "https://dismukesrecruiting.com/merch/";
  var SLIDES = [
    { f: "01-king-tee.jpg", n: "King of the Dark Holidays — Black Tee", p: "$29.99", u: SHOP + "/products/og-dd-king-of-the-dark-holidays-black-tee", a: "The King of the Dark Holidays art printed on a black tee — DD in the middle, dark holidays on one side, bright ones on the other, ANKH at his side" },
    { f: "02-king-framed.jpg", n: "King of the Dark Holidays — Framed Poster", p: "$39.99–$59.99", u: SHOP + "/products/og-dd-king-of-the-dark-holidays-framed-poster", a: "The King of the Dark Holidays art as a framed poster" },
    { f: "03-sea-war-hoodie.jpg", n: "Sea War — Hoodie", p: "$44.99", u: SHOP + "/products/sea-war-hoodie", a: "The Sea War art on a hoodie — DD riding Mike the Whale with the merfolk, the golden turtle, submarines below and carriers above" },
    { f: "04-land-war-tee.jpg", n: "Land War — Tee", p: "$29.99", u: SHOP + "/products/land-war-tee", a: "The Land War art on a tee — the holiday war in the city, DD in the center" },
    { f: "05-space-war-poster.jpg", n: "Space War — Poster", p: "$24.99", u: SHOP + "/products/space-war-poster", a: "The Space War art as a poster — the war in the heavens past the portal" },
    { f: "06-space-war-case.jpg", n: "Space War — Phone Case", p: "$24.99", u: SHOP + "/products/space-war-phone-case", a: "The Space War art on a phone case" },
    { f: "07-ankh-mug.jpg", n: "ANKH — The Living Key Mug", p: "$19.99", u: SHOP + "/products/ankh-the-living-key-mug", a: "ANKH the Living Key on a mug — the golden ankh hero with hieroglyph engravings and a white cape with gold trim" },
    { f: "08-ankh-sticker.jpg", n: "ANKH — The Living Key Sticker", p: "$9.99", u: SHOP + "/products/ankh-the-living-key-sticker", a: "ANKH the Living Key as a sticker" },
    { f: "09-cross-dude-hat.jpg", n: "The Cross Dude — Hat", p: "$27.99", u: SHOP + "/products/the-cross-dude-hat", a: "The Cross Dude on a hat — the wooden cross with gold trim, red cape, and the crown of thorns" },
    { f: "10-sea-yard-tote.jpg", n: "Sea & Shipyard — Tote", p: "$24.99", u: SHOP + "/products/sea-shipyard-tote", a: "Sea and shipyard art on a tote bag — the carrier and the coast" },
    { f: "11-sea-yard-sticker.jpg", n: "Sea & Shipyard — Sticker", p: "$9.99", u: SHOP + "/products/sea-shipyard-sticker", a: "Sea and shipyard art as a sticker" },
    { f: "12-mike-tee.jpg", n: "Mike the Whale — Tee", p: "$29.99", u: SHOP + "/products/mike-the-whale-tee", a: "Mike the Whale art on a black tee — DD riding Mike up out of the sea, rope reins in one hand, trident raised" },
    { f: "13-mike-framed.jpg", n: "Mike the Whale — Framed Poster", p: "$39.99–$59.99", u: SHOP + "/products/mike-the-whale-framed-poster", a: "Mike the Whale art as a framed poster" },
    { f: "14-turtle-tee.jpg", n: "Golden Turtle Guardian — Tee", p: "$29.99", u: SHOP + "/products/golden-turtle-guardian-tee", a: "The Golden Turtle Guardian on a tee — a golden sea turtle with glowing patterns carved across its shell" },
    { f: "15-turtle-poster.jpg", n: "Golden Turtle Guardian — Poster", p: "$24.99", u: SHOP + "/products/golden-turtle-guardian-poster", a: "The Golden Turtle Guardian as a poster" },
    { f: "16-three-wars-tee.jpg", n: "The Three Wars Trio — Tee", p: "$29.99", u: SHOP + "/products/three-wars-trio-tee", a: "The Three Wars Trio on a tee — the land war, the sea war, and the space war in one wide banner" },
    { f: "17-three-wars-poster.jpg", n: "The Three Wars Trio — Poster", p: "$24.99", u: SHOP + "/products/three-wars-trio-poster", a: "The Three Wars Trio as a poster" },
    { f: "18-still-standing-tee.jpg", n: "Still Standing — Tee", p: "$29.99", u: SHOP + "/products/still-standing-tee", a: "Still Standing on a tee — DD's real logo: white wings, the open Bible in gold hands, pink spray guns, the sub and the carrier over the compass" },
    { f: "19-still-standing-hoodie.jpg", n: "Still Standing — Hoodie", p: "$44.99", u: SHOP + "/products/still-standing-hoodie", a: "Still Standing on a hoodie — DD's real logo" },
    { f: "20-book-tee.jpg", n: "Destined to Stand — Book Cover Tee", p: "$29.99", u: SHOP + "/products/destin-destined-to-stand-book-tee", a: "The real cover of Destin's book, Destin: Destined to Stand, on a tee" },
    { f: "21-book-hoodie.jpg", n: "Destined to Stand — Book Cover Hoodie", p: "$44.99", u: SHOP + "/products/destin-destined-to-stand-book-hoodie", a: "The real cover of Destin's book on a hoodie" },
    { f: "22-book-mug.jpg", n: "Destined to Stand — Book Mug", p: "$19.99", u: SHOP + "/products/destin-destined-to-stand-book-mug", a: "The real cover of Destin's book on a mug" },
    { f: "23-book-poster.jpg", n: "Destined to Stand — Cover Poster", p: "$24.99", u: SHOP + "/products/destin-destined-to-stand-cover-poster", a: "The real cover of Destin's book as a poster" },
    { f: "24-red-tag-tee.jpg", n: "Red Tag — Tee", p: "$29.99", u: SHOP + "/products/red-tag-tee", a: "The Red Tag book cover art on a tee — a shipyard story" },
    { f: "25-red-tag-hoodie.jpg", n: "Red Tag — Hoodie", p: "$44.99", u: SHOP + "/products/red-tag-hoodie", a: "The Red Tag book cover art on a hoodie" },
    { f: "26-red-tag-mug.jpg", n: "Red Tag — Mug", p: "$19.99", u: SHOP + "/products/red-tag-mug", a: "The Red Tag book cover art on a mug" },
    { f: "27-red-tag-poster.jpg", n: "Red Tag — Poster", p: "$24.99", u: SHOP + "/products/red-tag-poster", a: "The Red Tag book cover art as a poster" },
    { f: "28-ankh-key-tee.jpg", n: "ANKH — The Living Key Tee", p: "$29.99", u: SHOP + "/products/ankh-the-living-key-tee", a: "ANKH the Living Key on a tee — the golden ankh hero" },
    { f: "29-ankh-hoodie.jpg", n: "ANKH — The Living Key Hoodie", p: "$44.99", u: SHOP + "/products/ankh-the-living-key-hoodie", a: "ANKH the Living Key on a hoodie" },
    { f: "30-ankh-poster.jpg", n: "ANKH — The Living Key Poster", p: "$24.99", u: SHOP + "/products/shadow-of-ankh-poster", a: "ANKH the Living Key as a poster" },
    { f: "31-shadow-ankh-tee.jpg", n: "Shadow of Ankh — Tee", p: "$29.99", u: SHOP + "/products/shadow-of-ankh-tee", a: "The Shadow of Ankh on a tee — from the ANKH show, the shadow Ankh guarding the tomb in the dark" },
    { f: "32-watch-hawk-tee.jpg", n: "Watch Hawk — Tee", p: "$29.99", u: SHOP + "/products/watch-hawk-tee", a: "Watch Hawk on a tee — the tri-color hawk, green head and back, red wing, yellow chest" },
    { f: "33-watch-hawk-hoodie.jpg", n: "Watch Hawk — Hoodie", p: "$44.99", u: SHOP + "/products/watch-hawk-hoodie", a: "Watch Hawk on a hoodie — the tri-color hawk" },
    { f: "34-watch-hawk-mug.jpg", n: "Watch Hawk — Mug", p: "$19.99", u: SHOP + "/products/watch-hawk-mug", a: "Watch Hawk on a mug — the tri-color hawk" },
    { f: "35-compass-tee.jpg", n: "The Compass — Tee", p: "$29.99", u: SHOP + "/products/dismukes-recruiting-compass-tee", a: "The Dismukes Recruiting compass logo on a tee" },
    { f: "36-compass-hat.jpg", n: "The Compass — Hat", p: "$27.99", u: SHOP + "/products/dismukes-recruiting-compass-hat", a: "The Dismukes Recruiting compass logo on a hat" },
    { f: "37-per-diem-tee.jpg", n: "Per Diem Pride — Work Tee", p: "$29.99", u: SHOP + "/products/per-diem-pride-work-tee", a: "Per Diem Pride on a work tee — crew pride art for the traveling trade workers" },
    { f: "38-per-diem-hoodie.jpg", n: "Per Diem Pride — Hoodie", p: "$44.99", u: SHOP + "/products/per-diem-pride-hoodie", a: "Per Diem Pride on a hoodie" },
    { f: "39-per-diem-hat.jpg", n: "Per Diem Pride — Hat", p: "$27.99", u: SHOP + "/products/per-diem-pride-hat", a: "Per Diem Pride on a hat" },
    { f: "40-per-diem-poster.jpg", n: "Per Diem Pride — Poster", p: "$24.99", u: SHOP + "/products/per-diem-pride-poster", a: "Per Diem Pride as a poster" },
    { f: "41-per-diem-sticker.jpg", n: "Per Diem Pride — Sticker", p: "$9.99", u: SHOP + "/products/per-diem-pride-sticker", a: "Per Diem Pride as a sticker" },
    { f: "42-rtc-tee.jpg", n: "Red Tag Crew — Work Tee", p: "$29.99", u: SHOP + "/products/red-tag-crew-work-tee", a: "Red Tag Crew badge art on a work tee" },
    { f: "43-rtc-hoodie.jpg", n: "Red Tag Crew — Hoodie", p: "$44.99", u: SHOP + "/products/red-tag-crew-hoodie", a: "Red Tag Crew badge art on a hoodie" },
    { f: "44-rtc-hat.jpg", n: "Red Tag Crew — Hat", p: "$27.99", u: SHOP + "/products/red-tag-crew-hat", a: "Red Tag Crew badge art on a hat" },
    { f: "45-rtc-sticker.jpg", n: "Red Tag Crew — Sticker", p: "$9.99", u: SHOP + "/products/red-tag-crew-sticker", a: "Red Tag Crew badge art as a sticker" },
    { f: "46-krampus-tee.jpg", n: "Krampus vs Saint Nicholas — Tee", p: "", u: MERCHPAGE, soon: 1, note: "New war piece — on the way", a: "Krampus vs Saint Nicholas on a black tee — Krampus alone in the moonlight facing Saint Nicholas in the golden sunrise, a seam of light between them" },
    { f: "47-krampus-framed.jpg", n: "Krampus vs Saint Nicholas — Framed Poster", p: "", u: MERCHPAGE, soon: 1, note: "New war piece — on the way", a: "Krampus vs Saint Nicholas as a framed poster" },
    { f: "48-holiday-wars-tee.jpg", n: "The Holiday Wars — Tee", p: "", u: MERCHPAGE, soon: 1, note: "New war piece — on the way", a: "The Holiday Wars on a black tee — the full battle: DD dead center, ANKH at his side, the Cross Dude on the seam" },
    { f: "49-holiday-wars-hoodie.jpg", n: "The Holiday Wars — Hoodie", p: "", u: MERCHPAGE, soon: 1, note: "New war piece — on the way", a: "The Holiday Wars on a black hoodie — the full battle with DD dead center" },
    { f: "50-lineup-framed.jpg", n: "Holiday Wars — The Lineup, Framed", p: "", u: MERCHPAGE, soon: 1, note: "New war piece — on the way", a: "The Holiday Wars lineup as a framed poster — the whole cast in panels, DD, ANKH, and the Cross Dude in the center block" },
    { f: "51-hook-line-tee.jpg", n: "Hook Line — Tee", p: "", u: MERCHPAGE, soon: 1, note: "New book piece — on the way", a: "The Hook Line on a black tee — He survived a sinking boat and a Mack truck. He's still standing." },
    { f: "52-hook-line-mug.jpg", n: "Hook Line — Mug", p: "", u: MERCHPAGE, soon: 1, note: "New book piece — on the way", a: "The Hook Line on a black mug — He survived a sinking boat and a Mack truck. He's still standing." },
    { f: "53-cover-spotlight-framed.jpg", n: "Cover Spotlight — Framed Poster", p: "", u: MERCHPAGE, soon: 1, note: "New book piece — on the way", a: "Cover Spotlight as a framed poster — the real published cover of Destin: Destined to Stand, framed up big" },
    { f: "54-chapters-poster.jpg", n: "The Chapters — Poster", p: "", u: MERCHPAGE, soon: 1, note: "New book piece — on the way", a: "The Chapters as a poster — eight gold-framed panels, one for each world from the book, with its real chapter title" }
  ];

  function build(box) {
    var base = box.getAttribute("data-base") || "";
    var stage = document.createElement("div");
    stage.className = "ms-stage";
    var slides = [], dots = [], cur = 0, timer = null;

    SLIDES.forEach(function (s, i) {
      var a = document.createElement(s.soon ? "div" : "a");
      a.className = "ms-slide" + (i === 0 ? " is-on" : "");
      if (s.soon) {
        a.setAttribute("aria-label", s.n + " — coming soon, not in the shop yet.");
      } else {
        a.href = s.u;
        a.setAttribute("aria-label", s.n + " — " + s.p + ". Tap to buy it in the shop.");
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
