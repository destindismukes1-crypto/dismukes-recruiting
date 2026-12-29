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
    { f: "01-king-tee.jpg", n: "Black T-Shirt — King of the Dark Holidays", p: "$29.99", u: "https://dismukesrecruiting.com/merch/item/black-t-shirt-king-of-the-dark-holidays/", a: "The King of the Dark Holidays art printed on a black tee — DD in the middle, dark holidays on one side, bright ones on the other, ANKH at his side" },
    { f: "02-king-framed.jpg", n: "Framed Poster — King of the Dark Holidays", p: "$39.99–$59.99", u: "https://dismukesrecruiting.com/merch/item/framed-poster-king-of-the-dark-holidays-holiday/", a: "The King of the Dark Holidays art as a framed poster" },
    { f: "03-sea-war-hoodie.jpg", n: "Hoodie — Sea War", p: "$44.99", u: "https://dismukesrecruiting.com/merch/item/hoodie-sea-war/", a: "The Sea War art on a hoodie — DD riding Mike the Whale with the merfolk, the golden turtle, submarines below and carriers above" },
    { f: "04-land-war-tee.jpg", n: "T-Shirt — Land War", p: "$29.99", u: "https://dismukesrecruiting.com/merch/item/t-shirt-land-war/", a: "The Land War art on a tee — the holiday war in the city, DD in the center" },
    { f: "05-space-war-poster.jpg", n: "Poster — Space War", p: "$24.99", u: "https://dismukesrecruiting.com/merch/item/poster-space-war/", a: "The Space War art as a poster — the war in the heavens past the portal" },
    { f: "06-space-war-case.jpg", n: "Phone Case — Space War", p: "$24.99", u: "https://dismukesrecruiting.com/merch/item/phone-case-space-war/", a: "The Space War art on a phone case" },
    { f: "07-ankh-mug.jpg", n: "Coffee Mug — ANKH, the Living Key", p: "$19.99", u: "https://dismukesrecruiting.com/merch/item/coffee-mug-ankh/", a: "ANKH the Living Key on a mug — the golden ankh hero with hieroglyph engravings and a white cape with gold trim" },
    { f: "08-ankh-sticker.jpg", n: "Sticker — ANKH, the Living Key", p: "$9.99", u: "https://dismukesrecruiting.com/merch/item/sticker-ankh/", a: "ANKH the Living Key as a sticker" },
    { f: "09-cross-dude-hat.jpg", n: "Hat — The Cross Dude", p: "$27.99", u: "https://dismukesrecruiting.com/merch/item/hat-the-cross-dude/", a: "The Cross Dude on a hat — the wooden cross with gold trim, red cape, and the crown of thorns" },
    { f: "10-sea-yard-tote.jpg", n: "Tote Bag — Sea & Shipyard", p: "$24.99", u: "https://dismukesrecruiting.com/merch/item/tote-bag-sea-and-shipyard/", a: "Sea and shipyard art on a tote bag — the carrier and the coast" },
    { f: "11-sea-yard-sticker.jpg", n: "Sticker — Sea & Shipyard", p: "$9.99", u: "https://dismukesrecruiting.com/merch/item/sticker-sea-and-shipyard/", a: "Sea and shipyard art as a sticker" },
    { f: "12-mike-tee.jpg", n: "T-Shirt — Mike the Whale", p: "$29.99", u: "https://dismukesrecruiting.com/merch/item/t-shirt-mike-the-whale/", a: "Mike the Whale art on a black tee — DD riding Mike up out of the sea, rope reins in one hand, trident raised" },
    { f: "13-mike-framed.jpg", n: "Framed Poster — Mike the Whale", p: "$39.99–$59.99", u: "https://dismukesrecruiting.com/merch/item/framed-poster-mike-the-whale/", a: "Mike the Whale art as a framed poster" },
    { f: "14-turtle-tee.jpg", n: "T-Shirt — Golden Turtle Guardian", p: "$29.99", u: "https://dismukesrecruiting.com/merch/item/t-shirt-golden-turtle-guardian/", a: "The Golden Turtle Guardian on a tee — a golden sea turtle with glowing patterns carved across its shell" },
    { f: "15-turtle-poster.jpg", n: "Poster — Golden Turtle Guardian", p: "$24.99", u: "https://dismukesrecruiting.com/merch/item/poster-golden-turtle-guardian/", a: "The Golden Turtle Guardian as a poster" },
    { f: "16-three-wars-tee.jpg", n: "T-Shirt — The Three Wars", p: "$29.99", u: "https://dismukesrecruiting.com/merch/item/t-shirt-the-three-wars/", a: "The Three Wars Trio on a tee — the land war, the sea war, and the space war in one wide banner" },
    { f: "17-three-wars-poster.jpg", n: "Poster — The Three Wars", p: "$24.99", u: "https://dismukesrecruiting.com/merch/item/poster-the-three-wars/", a: "The Three Wars Trio as a poster" },
    { f: "18-still-standing-tee.jpg", n: "T-Shirt — Still Standing", p: "$29.99", u: "https://dismukesrecruiting.com/merch/item/t-shirt-still-standing/", a: "Still Standing on a tee — DD's real logo: white wings, the open Bible in gold hands, pink spray guns, the sub and the carrier over the compass" },
    { f: "19-still-standing-hoodie.jpg", n: "Hoodie — Still Standing", p: "$44.99", u: "https://dismukesrecruiting.com/merch/item/hoodie-still-standing/", a: "Still Standing on a hoodie — DD's real logo" },
    { f: "20-book-tee.jpg", n: "T-Shirt — My Book Cover", p: "$29.99", u: "https://dismukesrecruiting.com/merch/item/t-shirt-my-book-cover/", a: "The real cover of Destin's book, Destin: Destined to Stand, on a tee" },
    { f: "21-book-hoodie.jpg", n: "Hoodie — My Book Cover", p: "$44.99", u: "https://dismukesrecruiting.com/merch/item/hoodie-my-book-cover/", a: "The real cover of Destin's book on a hoodie" },
    { f: "22-book-mug.jpg", n: "Coffee Mug — My Book Cover", p: "$19.99", u: "https://dismukesrecruiting.com/merch/item/coffee-mug-my-book-cover/", a: "The real cover of Destin's book on a mug" },
    { f: "23-book-poster.jpg", n: "Poster — My Book Cover", p: "$24.99", u: "https://dismukesrecruiting.com/merch/item/poster-my-book-cover/", a: "The real cover of Destin's book as a poster" },
    { f: "24-red-tag-tee.jpg", n: "T-Shirt — Red Tag", p: "$29.99", u: "https://dismukesrecruiting.com/merch/item/t-shirt-red-tag/", a: "The Red Tag book cover art on a tee — a shipyard story" },
    { f: "25-red-tag-hoodie.jpg", n: "Hoodie — Red Tag", p: "$44.99", u: "https://dismukesrecruiting.com/merch/item/hoodie-red-tag/", a: "The Red Tag book cover art on a hoodie" },
    { f: "26-red-tag-mug.jpg", n: "Coffee Mug — Red Tag", p: "$19.99", u: "https://dismukesrecruiting.com/merch/item/coffee-mug-red-tag/", a: "The Red Tag book cover art on a mug" },
    { f: "27-red-tag-poster.jpg", n: "Poster — Red Tag", p: "$24.99", u: "https://dismukesrecruiting.com/merch/item/poster-red-tag/", a: "The Red Tag book cover art as a poster" },
    { f: "28-ankh-key-tee.jpg", n: "T-Shirt — ANKH, the Living Key", p: "$29.99", u: "https://dismukesrecruiting.com/merch/item/t-shirt-ankh-the-living-key/", a: "ANKH the Living Key on a tee — the golden ankh hero" },
    { f: "29-ankh-hoodie.jpg", n: "Hoodie — ANKH, the Living Key", p: "$44.99", u: "https://dismukesrecruiting.com/merch/item/hoodie-ankh-the-living-key/", a: "ANKH the Living Key on a hoodie" },
    { f: "30-ankh-poster.jpg", n: "Poster — ANKH, the Living Key", p: "$24.99", u: "https://dismukesrecruiting.com/merch/item/poster-ankh-the-living-key/", a: "ANKH the Living Key as a poster" },
    { f: "31-shadow-ankh-tee.jpg", n: "T-Shirt — Shadow of Ankh", p: "$29.99", u: "https://dismukesrecruiting.com/merch/item/t-shirt-shadow-of-ankh/", a: "The Shadow of Ankh on a tee — from the ANKH show, the shadow Ankh guarding the tomb in the dark" },
    { f: "32-watch-hawk-tee.jpg", n: "T-Shirt — Watch Hawk", p: "$29.99", u: "https://dismukesrecruiting.com/merch/item/t-shirt-watch-hawk/", a: "Watch Hawk on a tee — the tri-color hawk, green head and back, red wing, yellow chest" },
    { f: "33-watch-hawk-hoodie.jpg", n: "Hoodie — Watch Hawk", p: "$44.99", u: "https://dismukesrecruiting.com/merch/item/hoodie-watch-hawk/", a: "Watch Hawk on a hoodie — the tri-color hawk" },
    { f: "34-watch-hawk-mug.jpg", n: "Coffee Mug — Watch Hawk", p: "$19.99", u: "https://dismukesrecruiting.com/merch/item/coffee-mug-watch-hawk/", a: "Watch Hawk on a mug — the tri-color hawk" },
    { f: "35-compass-tee.jpg", n: "T-Shirt — The Compass", p: "$29.99", u: "https://dismukesrecruiting.com/merch/item/t-shirt-the-compass/", a: "The Dismukes Recruiting compass logo on a tee" },
    { f: "36-compass-hat.jpg", n: "Hat — The Compass", p: "$27.99", u: "https://dismukesrecruiting.com/merch/item/hat-the-compass/", a: "The Dismukes Recruiting compass logo on a hat" },
    { f: "37-per-diem-tee.jpg", n: "Work T-Shirt — Per Diem Pride", p: "$29.99", u: "https://dismukesrecruiting.com/merch/item/work-t-shirt-per-diem-pride/", a: "Per Diem Pride on a work tee — crew pride art for the traveling trade workers" },
    { f: "38-per-diem-hoodie.jpg", n: "Hoodie — Per Diem Pride", p: "$44.99", u: "https://dismukesrecruiting.com/merch/item/hoodie-per-diem-pride/", a: "Per Diem Pride on a hoodie" },
    { f: "39-per-diem-hat.jpg", n: "Hat — Per Diem Pride", p: "$27.99", u: "https://dismukesrecruiting.com/merch/item/hat-per-diem-pride/", a: "Per Diem Pride on a hat" },
    { f: "40-per-diem-poster.jpg", n: "Poster — Per Diem Pride", p: "$24.99", u: "https://dismukesrecruiting.com/merch/item/poster-per-diem-pride/", a: "Per Diem Pride as a poster" },
    { f: "41-per-diem-sticker.jpg", n: "Sticker — Per Diem Pride", p: "$9.99", u: "https://dismukesrecruiting.com/merch/item/sticker-per-diem-pride/", a: "Per Diem Pride as a sticker" },
    { f: "42-rtc-tee.jpg", n: "Work T-Shirt — Red Tag Crew", p: "$29.99", u: "https://dismukesrecruiting.com/merch/item/work-t-shirt-red-tag-crew/", a: "Red Tag Crew badge art on a work tee" },
    { f: "43-rtc-hoodie.jpg", n: "Hoodie — Red Tag Crew", p: "$44.99", u: "https://dismukesrecruiting.com/merch/item/hoodie-red-tag-crew/", a: "Red Tag Crew badge art on a hoodie" },
    { f: "44-rtc-hat.jpg", n: "Hat — Red Tag Crew", p: "$27.99", u: "https://dismukesrecruiting.com/merch/item/hat-red-tag-crew/", a: "Red Tag Crew badge art on a hat" },
    { f: "45-rtc-sticker.jpg", n: "Sticker — Red Tag Crew", p: "$9.99", u: "https://dismukesrecruiting.com/merch/item/sticker-red-tag-crew/", a: "Red Tag Crew badge art as a sticker" },
    { f: "46-krampus-tee.jpg", n: "Black T-Shirt — Krampus vs Saint Nicholas", p: "", u: MERCHPAGE, soon: 1, note: "New war piece — on the way", a: "Krampus vs Saint Nicholas on a black tee — Krampus alone in the moonlight facing Saint Nicholas in the golden sunrise, a seam of light between them" },
    { f: "47-krampus-framed.jpg", n: "Framed Poster — Krampus vs Saint Nicholas", p: "", u: MERCHPAGE, soon: 1, note: "New war piece — on the way", a: "Krampus vs Saint Nicholas as a framed poster" },
    { f: "48-holiday-wars-tee.jpg", n: "Black T-Shirt — The Holiday Wars", p: "", u: MERCHPAGE, soon: 1, note: "New war piece — on the way", a: "The Holiday Wars on a black tee — the full battle: DD dead center, ANKH at his side, the Cross Dude on the seam" },
    { f: "49-holiday-wars-hoodie.jpg", n: "Black Hoodie — The Holiday Wars", p: "", u: MERCHPAGE, soon: 1, note: "New war piece — on the way", a: "The Holiday Wars on a black hoodie — the full battle with DD dead center" },
    { f: "50-lineup-framed.jpg", n: "Framed Poster — The Holiday Wars Lineup", p: "", u: MERCHPAGE, soon: 1, note: "New war piece — on the way", a: "The Holiday Wars lineup as a framed poster — the whole cast in panels, DD, ANKH, and the Cross Dude in the center block" },
    { f: "51-hook-line-tee.jpg", n: "Black T-Shirt — Hook Line", p: "", u: MERCHPAGE, soon: 1, note: "New book piece — on the way", a: "The Hook Line on a black tee — He survived a sinking boat and a Mack truck. He's still standing." },
    { f: "52-hook-line-mug.jpg", n: "Black Coffee Mug — Hook Line", p: "", u: MERCHPAGE, soon: 1, note: "New book piece — on the way", a: "The Hook Line on a black mug — He survived a sinking boat and a Mack truck. He's still standing." },
    { f: "53-cover-spotlight-framed.jpg", n: "Framed Poster — My Book Cover", p: "", u: MERCHPAGE, soon: 1, note: "New book piece — on the way", a: "Cover Spotlight as a framed poster — the real published cover of Destin: Destined to Stand, framed up big" },
    { f: "54-chapters-poster.jpg", n: "Poster — The Chapters From My Book", p: "", u: MERCHPAGE, soon: 1, note: "New book piece — on the way", a: "The Chapters as a poster — eight gold-framed panels, one for each world from the book, with its real chapter title" }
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
