/* Merch item gallery — one swipeable photo strip per item page.
   Markup: .mg-gallery > .mg-track > .mg-slide (figure > img + figcaption),
   plus .mg-prev/.mg-next buttons, .mg-dots and .mg-count built by this file.
   Injects its own CSS so item pages only need the markup + this script. */
(function () {
  var css = [
    '.mg-gallery{position:relative;margin:0 0 6px;}',
    '.mg-track{display:flex;overflow-x:auto;scroll-snap-type:x mandatory;-webkit-overflow-scrolling:touch;scrollbar-width:none;border:3px solid #39FF14;border-radius:14px;background:#0d0d0d;}',
    '.mg-track::-webkit-scrollbar{display:none;}',
    '.mg-slide{flex:0 0 100%;scroll-snap-align:center;margin:0;position:relative;}',
    '.mg-slide img{display:block;width:100%;height:auto;}',
    '.mg-slide figcaption{position:absolute;left:0;right:0;bottom:0;padding:22px 10px 9px;background:linear-gradient(180deg,rgba(0,0,0,0) 0%,rgba(0,0,0,.88) 62%);color:#FFD54F;font-weight:bold;font-size:14.5px;text-align:center;letter-spacing:.4px;}',
    '.mg-arrow{position:absolute;top:42%;width:46px;height:46px;border-radius:50%;border:2px solid #39FF14;background:rgba(0,0,0,.72);color:#39FF14;font-size:30px;line-height:1;font-family:inherit;cursor:pointer;z-index:3;padding:0;}',
    '.mg-arrow:active{background:#39FF14;color:#000;}',
    '.mg-prev{left:8px;} .mg-next{right:8px;}',
    '.mg-count{position:absolute;top:10px;right:10px;background:rgba(0,0,0,.75);color:#fff;border:1.5px solid #39FF14;border-radius:999px;font-size:13.5px;font-weight:800;padding:3px 11px;z-index:3;}',
    '.mg-dots{display:flex;gap:8px;justify-content:center;margin-top:9px;}',
    '.mg-dots button{width:13px;height:13px;border-radius:50%;border:2px solid #39FF14;background:transparent;cursor:pointer;padding:0;}',
    '.mg-dots button.on{background:#39FF14;}'
  ].join('');
  var st = document.createElement('style');
  st.textContent = css;
  document.head.appendChild(st);

  document.querySelectorAll('.mg-gallery').forEach(function (g) {
    var track = g.querySelector('.mg-track');
    var slides = g.querySelectorAll('.mg-slide');
    if (!track || slides.length < 2) return;
    var count = document.createElement('div');
    count.className = 'mg-count';
    g.appendChild(count);
    var dots = document.createElement('div');
    dots.className = 'mg-dots';
    g.appendChild(dots);
    var cur = 0;
    function render() {
      count.textContent = (cur + 1) + ' / ' + slides.length;
      dots.querySelectorAll('button').forEach(function (b, i) {
        b.classList.toggle('on', i === cur);
      });
    }
    slides.forEach(function (_, i) {
      var b = document.createElement('button');
      b.type = 'button';
      b.setAttribute('aria-label', 'Photo ' + (i + 1));
      b.addEventListener('click', function () { go(i); });
      dots.appendChild(b);
    });
    function go(i) {
      cur = Math.max(0, Math.min(slides.length - 1, i));
      track.scrollTo({ left: cur * track.clientWidth, behavior: 'smooth' });
      render();
    }
    var prev = g.querySelector('.mg-prev'), next = g.querySelector('.mg-next');
    if (prev) prev.addEventListener('click', function () { go(cur - 1); });
    if (next) next.addEventListener('click', function () { go(cur + 1); });
    var t;
    track.addEventListener('scroll', function () {
      clearTimeout(t);
      t = setTimeout(function () {
        cur = Math.round(track.scrollLeft / track.clientWidth);
        render();
      }, 60);
    }, { passive: true });
    render();
  });
})();
