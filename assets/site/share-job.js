// SHARE THIS JOB — one tap on every job card (Destin, 2026-12-15).
// Words are built only from what the card itself prints. Nothing invented:
// no pay or per diem unless the card prints a dollar amount, no rewards,
// no referral credit, no promises.
(function () {
  "use strict";
  var style = document.createElement("style");
  style.textContent =
    ".share-job-btn{flex:1 1 100%;width:100%;min-height:50px;margin-top:10px;padding:13px;" +
    "font:inherit;font-size:17px;font-weight:bold;letter-spacing:.4px;cursor:pointer;" +
    "background:#111;color:#39FF14;border:2px solid #39FF14;border-radius:12px}" +
    ".share-job-btn:active{transform:scale(.97);filter:brightness(1.35)}" +
    ".share-job-status{flex:1 1 100%;margin:6px 0 0;font-size:15px;font-weight:bold;color:#39FF14;min-height:0}";
  document.head.appendChild(style);

  function clean(s) { return (s || "").replace(/\s+/g, " ").trim(); }
  function slug(s) {
    return clean(s).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 70);
  }
  function ensureId(card, prefix, title) {
    if (card.id) return card.id;
    var base = prefix + slug(title), id = base, n = 2;
    while (document.getElementById(id)) { id = base + "-" + n; n++; }
    card.id = id;
    return id;
  }
  function statusEl(card) {
    var el = card.querySelector(".share-job-status");
    if (!el) {
      el = document.createElement("p");
      el.className = "share-job-status";
      el.setAttribute("aria-live", "polite");
      card.appendChild(el);
    }
    return el;
  }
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
             : "Copy did not work here. The job link is in the address bar after you tap the card title.");
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(words)
        .then(function () { say("Copied. Paste it in a text, message, or post."); })
        .catch(fallback);
    } else { fallback(); }
  }
  function share(card, payload) {
    var el = statusEl(card);
    function say(w) { el.textContent = w; }
    if (navigator.share) {
      say("Opening your share choices...");
      navigator.share(payload)
        .then(function () { say("Share choices closed. Thank you for passing it on."); })
        .catch(function () { say("Share closed. Nothing was sent."); });
    } else {
      copyWords(payload.text + " " + payload.url, say);
    }
  }

  // ---- Homepage worker cards ----
  var homeCards = document.querySelectorAll("#jobGrid .job, .hotjob-card");
  Array.prototype.forEach.call(homeCards, function (card) {
    if (card.querySelector(".share-job-btn")) return;
    var title = clean((card.querySelector("h3") || {}).textContent);
    ensureId(card, "job-", title);
    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "share-job-btn";
    btn.textContent = "SHARE THIS JOB";
    btn.setAttribute("aria-label", "Share this job: " + title);
    (card.querySelector(".job-actions") || card).appendChild(btn);
    btn.addEventListener("click", function (e) {
      e.stopPropagation();
      var where = clean((card.querySelector(".where") || {}).textContent);
      var printed = [];
      Array.prototype.forEach.call(card.querySelectorAll(".payrow > div"), function (d) {
        var amt = clean((d.querySelector(".amt") || {}).textContent);
        var lbl = clean((d.querySelector(".lbl") || {}).textContent);
        if (amt.indexOf("$") !== -1) printed.push(lbl + ": " + amt);
      });
      var text = title + (where ? " — " + where : "") + ". " +
        (printed.length ? "As printed on the card — " + printed.join(", ") + ". " : "") +
        "Workers apply free at Dismukes Recruiting. Call (423) 523-9361.";
      share(card, { title: title, text: text,
        url: "https://dismukesrecruiting.com/#" + card.id });
    });
  });

  // ---- Official bid job cards (bid/jobs/) ----
  var jobsBox = document.getElementById("jobs");
  if (jobsBox && /\/bid\/jobs\//.test(location.pathname)) {
    function tagCards() {
      Array.prototype.forEach.call(jobsBox.querySelectorAll(".card"), function (card) {
        ensureId(card, "bid-", clean((card.querySelector("h3") || {}).textContent));
      });
    }
    tagCards();
    new MutationObserver(tagCards).observe(jobsBox, { childList: true });
    jobsBox.addEventListener("click", function (e) {
      var btn = e.target.closest && e.target.closest(".share-job-btn");
      if (!btn) return;
      e.stopPropagation();
      var card = btn.closest(".card");
      var title = clean((card.querySelector("h3") || {}).textContent);
      ensureId(card, "bid-", title);
      var lines = {};
      Array.prototype.forEach.call(card.querySelectorAll("p strong"), function (s) {
        var key = clean(s.textContent).replace(/:$/, "");
        var val = s.nextSibling ? clean(s.nextSibling.textContent) : "";
        if (key && val) lines[key] = val;
      });
      var text = "Real bid job: " + title + ". " +
        (lines.Buyer ? "Buyer: " + lines.Buyer + ". " : "") +
        (lines.Place ? "Place: " + lines.Place + ". " : "") +
        (lines.Deadline ? "Deadline: " + lines.Deadline + ". " : "") +
        "Look free at Dismukes Recruiting, then bid with the buyer on the official link. " +
        "Dismukes Recruiting does not award those jobs. Call (423) 523-9361.";
      share(card, { title: title, text: text,
        url: "https://dismukesrecruiting.com/bid/jobs/#" + card.id });
    });
  }

  // Deep link: cards get their ids from this script, so land on the card.
  if (/^#(job|bid)-/.test(location.hash)) {
    var target = document.getElementById(location.hash.slice(1));
    if (target) setTimeout(function () { target.scrollIntoView({ block: "start" }); }, 60);
  }
})();
