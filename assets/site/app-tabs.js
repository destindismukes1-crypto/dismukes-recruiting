/* Dec 17: one app, same bottom bar everywhere inside Dismukes.
   Destin: tapping Hawk or another door must not make the bar go
   away. Same nine taps as the DD Trade Network, Me last, same tab,
   active door lit. The network page has its own live bar, so this
   never doubles it there. Fullscreen games use game-exit.js instead
   so controls are not covered. */
(function () {
  var path = location.pathname;
  if (document.getElementById("appTabs") || document.getElementById("ddAppTabs")) return;
  if (/\/network\/?$/.test(path)) return;
  var tabs = [
    ["home", "🏠", "Home", "/", "Home — Dismukes Recruiting"],
    ["feed", "🕸️", "Feed", "/network/?tab=feed", "Feed — DD Trade Network"],
    ["people", "👷", "People", "/network/?tab=people", "People — DD Trade Network"],
    ["bid", "🏛️", "Bid", "/bid/rooms/", "Bid — all the bid rooms"],
    ["rooms", "🛏️", "Rooms", "/per-diem-stays/", "Rooms — per diem stays"],
    ["doors", "🚪", "Doors", "/network/?tab=doors", "Doors — all our doors"],
    ["market", "🧰", "Market", "/marketplace/", "Marketplace"],
    ["hawk", "🦅", "Hawk", "/my-hawk/", "Hawk — my hawk"],
    ["me", "🤠", "Me", "/network/?tab=me", "Me — my profile"]
  ];
  var active = "";
  if (path === "/" || path === "/index.html") active = "home";
  else if (/^\/(bid|bid-barn|all-boards-pass)(\/|$)/.test(path)) active = "bid";
  else if (/^\/per-diem-stays(\/|$)/.test(path)) active = "rooms";
  else if (/^\/marketplace(\/|$)/.test(path)) active = "market";
  else if (/^\/(my-hawk|watchhawk|texthawk)(\/|$)/.test(path)) active = "hawk";
  else if (/^\/boards(\/|$)/.test(path)) active = "doors";
  else if (/^\/profile(\/|$)/.test(path)) active = "people";
  var style = document.createElement("style");
  style.textContent =
    "body{padding-bottom:calc(96px + env(safe-area-inset-bottom))!important}" +
    /* Homepage call bar and DD/truck docks ride above the app bar,
       never under it; the Cowboy takeover (z 9999) still covers all. */
    ".callbar,.tabbar{bottom:calc(77px + env(safe-area-inset-bottom))!important}" +
    ".dd-dock,.truck-dock{bottom:calc(87px + env(safe-area-inset-bottom))!important}" +
    "@media(max-width:759px){.dd-dock,.truck-dock{" +
    "bottom:calc(165px + env(safe-area-inset-bottom))!important}}" +
    "#ddAppTabs{position:fixed;left:0;right:0;bottom:0;z-index:9000;display:grid;" +
    "grid-template-columns:repeat(9,minmax(0,1fr));background:rgba(0,0,0,.97);" +
    "border-top:3px solid #39FF14;padding-bottom:env(safe-area-inset-bottom);" +
    "font-family:Arial,Helvetica,sans-serif}" +
    "#ddAppTabs a{min-width:0;min-height:74px;color:#fff;" +
    "font:800 clamp(8.5px,2.35vw,11px) Arial,sans-serif;letter-spacing:-.3px;" +
    "white-space:nowrap;padding:6px 0;text-align:center;text-decoration:none;" +
    "display:flex;flex-direction:column;align-items:center;justify-content:center;" +
    "box-sizing:border-box;-webkit-tap-highlight-color:transparent}" +
    "#ddAppTabs a span{display:block;font-size:clamp(18px,5.2vw,22px);line-height:1.15}" +
    "#ddAppTabs a[aria-current=page]{background:#123d08;color:#39FF14;" +
    "box-shadow:inset 0 4px #39FF14;border-radius:12px 12px 0 0}" +
    "#ddAppTabs a:active{filter:brightness(1.6);background:#123d08;color:#39FF14;" +
    "box-shadow:inset 0 4px #FF6A00}" +
    "@media(min-width:860px){#ddAppTabs{max-width:840px;margin:0 auto;" +
    "border-left:2px solid #39FF14;border-right:2px solid #39FF14;" +
    "border-radius:18px 18px 0 0;overflow:hidden}}";
  document.head.appendChild(style);
  var nav = document.createElement("nav");
  nav.id = "ddAppTabs";
  nav.setAttribute("aria-label", "DD Trade Network");
  nav.innerHTML = tabs.map(function (t) {
    return '<a href="' + t[3] + '" aria-label="' + t[4] + '"' +
      (t[0] === active ? ' aria-current="page"' : "") +
      '><span aria-hidden="true">' + t[1] + "</span>" + t[2] + "</a>";
  }).join("");
  document.body.appendChild(nav);
})();
