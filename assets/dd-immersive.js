/* DD immersive layer — one shared system, each game its own world.
   Cinematic splash, themed light, living particles, score feedback.
   Pointer-events none everywhere: it can never cover a control.
   Moto g first: capped particles, pauses when hidden, reduced motion. */
(function(){
"use strict";
const tag=document.currentScript||document.querySelector('script[data-dd-immersive]');
const d=(tag&&tag.dataset)||{};
const THEMES={
 snow:{c:'#eaf6ff',a:'#7fc4e8',b:'#17352c',n:42,vy:26,vx:12,r:2.6,shape:'dot'},
 sparks:{c:'#ffc861',a:'#ff6a00',b:'#1a0e02',n:34,vy:-38,vx:20,r:2.2,shape:'spark'},
 bubbles:{c:'#bdf3ff',a:'#17708e',b:'#06283c',n:36,vy:-24,vx:8,r:3.4,shape:'ring'},
 stars:{c:'#fff3b0',a:'#39ff14',b:'#0a1420',n:40,vy:7,vx:5,r:2,shape:'star'},
 dust:{c:'#d9c08d',a:'#b8860b',b:'#241a0c',n:30,vy:10,vx:22,r:2.4,shape:'dot'},
 leaves:{c:'#8fe06a',a:'#39ff14',b:'#0d2412',n:26,vy:22,vx:18,r:3.6,shape:'leaf'},
 rain:{c:'#cfe4f2',a:'#4a7d94',b:'#101c26',n:52,vy:230,vx:-36,r:1.4,shape:'rain'},
 gold:{c:'#ffd21f',a:'#ffd21f',b:'#1c1402',n:36,vy:-16,vx:9,r:2.6,shape:'star'},
 paint:{c:'#39ff14',a:'#39ff14',b:'#101a10',n:28,vy:18,vx:7,r:3,shape:'dot'}};
const T=THEMES[d.theme]||THEMES.stars;
const title=d.title||document.title.split(/[|—]/)[0].trim();
const emoji=d.emoji||'🎮';
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const css=document.createElement('style');
css.textContent=`
#ddImmersive{position:fixed;inset:0;z-index:99980;pointer-events:none;overflow:hidden}
#ddImmersive canvas{position:absolute;inset:0;width:100%;height:100%;
 background:transparent!important;border:0!important;border-radius:0!important;
 box-shadow:none!important;margin:0!important;padding:0!important;max-width:none!important}
#ddImmersive .vig{position:absolute;inset:0;background:
 radial-gradient(ellipse at 50% 42%,transparent 52%,rgba(0,0,0,.42) 100%),
 linear-gradient(rgba(0,0,0,.20),transparent 14%,transparent 86%,rgba(0,0,0,.26))}
#ddImmersive .glow{position:absolute;inset:-20%;background:radial-gradient(circle at 78% 12%,${T.a}30,transparent 42%);
 animation:ddGlow 9s ease-in-out infinite alternate}
@keyframes ddGlow{from{transform:translateX(-2%)}to{transform:translateX(3%) translateY(2%)}}
#ddSplash{position:fixed;inset:0;z-index:99985;pointer-events:none;display:flex;flex-direction:column;
 align-items:center;justify-content:center;text-align:center;padding:20px;
 background:radial-gradient(ellipse at 50% 45%,${T.b}cc,#000e 78%);animation:ddSplash 2.1s ease forwards}
#ddSplash .e{font-size:clamp(54px,16vw,104px);filter:drop-shadow(0 10px 26px #000);animation:ddRise .7s ease}
#ddSplash h1{margin:4px 0 2px;color:#fff;font-family:system-ui,Arial,sans-serif;font-weight:1000;
 font-size:clamp(30px,9vw,64px);letter-spacing:1px;text-shadow:0 4px 0 #000,0 0 36px ${T.a}}
#ddSplash p{margin:0;color:${T.c};font-family:system-ui,Arial,sans-serif;font-weight:900;
 font-size:clamp(13px,3.8vw,18px);letter-spacing:3px;text-shadow:0 2px 8px #000}
@keyframes ddSplash{0%{opacity:0}12%{opacity:1}72%{opacity:1}100%{opacity:0;visibility:hidden}}
@keyframes ddRise{from{transform:translateY(26px) scale(.9)}to{transform:none}}
#ddFlash{position:fixed;inset:0;z-index:99982;pointer-events:none;opacity:0;
 background:radial-gradient(ellipse at center,transparent 55%,${T.a}66)}
body.dd-shake{animation:ddShake .28s ease}
@keyframes ddShake{25%{transform:translateX(3px)}55%{transform:translateX(-3px)}80%{transform:translateX(2px)}}
@media (prefers-reduced-motion: reduce){#ddImmersive .glow{animation:none}body.dd-shake{animation:none}}
@media (pointer:coarse){#ddImmersive .glow{animation:none}}`;
document.head.append(css);
const root=document.createElement('div');root.id='ddImmersive';root.setAttribute('aria-hidden','true');
root.innerHTML='<div class="glow"></div><canvas></canvas><div class="vig"></div>';
document.body.append(root);
const flash=document.createElement('div');flash.id='ddFlash';document.body.append(flash);
if(d.splash!=='0'){
 const s=document.createElement('div');s.id='ddSplash';s.setAttribute('aria-hidden','true');
 const e=document.createElement('div');e.className='e';e.textContent=emoji;
 const h=document.createElement('h1');h.textContent=title.toUpperCase();
 const p=document.createElement('p');p.textContent=d.sub||'DISMUKES RECRUITING · REAL PLAYERS';
 s.append(e,h,p);document.body.append(s);setTimeout(()=>s.remove(),2300);
 /* If a WebView throttles timers/animations (in-app browsers do), the
    splash must still never sit on the game: first tap anywhere, or the
    page becoming visible again, dismisses it at once. */
 const kill=()=>{const el=document.getElementById('ddSplash');if(el)el.remove()};
 addEventListener('pointerdown',kill,{once:true});
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)kill()});
}
/* living particles in this game's own weather */
const cv=root.querySelector('canvas'),g=cv.getContext('2d');
let W=0,H=0,parts=[],running=true,last=performance.now(),slow=0;
function size(){W=innerWidth;H=innerHeight;cv.width=W;cv.height=H;
 const n=reduced?0:Math.min(T.n,Math.round(W*H/26000)+14);
 parts=Array.from({length:n},()=>({x:Math.random()*W,y:Math.random()*H,
  s:.5+Math.random(),p:Math.random()*7}))}
addEventListener('resize',size);size();
document.addEventListener('visibilitychange',()=>{running=!document.hidden;last=performance.now()});
function loop(now){requestAnimationFrame(loop);if(!running||!parts.length)return;
 const dt=Math.min(.05,(now-last)/1000);last=now;
 if(dt>=.05&&++slow>90&&parts.length>10){parts.length=Math.ceil(parts.length/2);slow=0} // quality scaling
 g.clearRect(0,0,W,H);g.fillStyle=T.c;g.strokeStyle=T.c;
 const t=now/1000;
 for(const p of parts){
  p.y+=T.vy*p.s*dt;p.x+=(T.vx*p.s+Math.sin(t*1.4+p.p)*14)*dt;
  if(p.y>H+12){p.y=-10;p.x=Math.random()*W}if(p.y<-12){p.y=H+10;p.x=Math.random()*W}
  if(p.x>W+12)p.x=-10;if(p.x<-12)p.x=W+10;
  g.globalAlpha=.28+Math.abs(Math.sin(t+p.p))*.55;
  const r=T.r*p.s;
  if(T.shape==='rain'){g.lineWidth=1.3;g.beginPath();g.moveTo(p.x,p.y);g.lineTo(p.x-4,p.y+15*p.s);g.stroke()}
  else if(T.shape==='ring'){g.lineWidth=1.4;g.beginPath();g.arc(p.x,p.y,r,0,7);g.stroke();
   g.beginPath();g.arc(p.x-r*.35,p.y-r*.35,1.1,0,7);g.fill()}
  else if(T.shape==='spark'){g.lineWidth=2;g.beginPath();g.moveTo(p.x,p.y);
   g.lineTo(p.x-T.vx*.08*p.s,p.y-T.vy*.12*p.s);g.stroke()}
  else if(T.shape==='star'){g.beginPath();
   for(let i=0;i<8;i++){const a=i*Math.PI/4+t*.4,rr=i%2?r*.4:r*1.7;
    g[i?'lineTo':'moveTo'](p.x+Math.cos(a)*rr,p.y+Math.sin(a)*rr)}
   g.closePath();g.fill()}
  else if(T.shape==='leaf'){g.save();g.translate(p.x,p.y);g.rotate(t+p.p);
   g.beginPath();g.ellipse(0,0,r*1.5,r*.62,0,0,7);g.fill();g.restore()}
  else{g.beginPath();g.arc(p.x,p.y,r,0,7);g.fill()}}
 g.globalAlpha=1}
requestAnimationFrame(loop);
/* score feedback: when a visible score number climbs, the world answers */
let tapped=false;addEventListener('pointerdown',()=>tapped=true,{once:true});
function celebrate(){flash.style.transition='none';flash.style.opacity='1';
 requestAnimationFrame(()=>{flash.style.transition='opacity .45s';flash.style.opacity='0'});
 if(tapped&&navigator.vibrate)navigator.vibrate(18)}
/* No MutationObserver: a slow, cheap score check can never fight the game loop. */
const seen=new WeakMap();
setInterval(()=>{if(document.hidden)return;
 for(const el of document.querySelectorAll('[id*="score" i],[id*="coins" i],[class*="score" i]')){
  if(el.closest('#ddSrv'))continue;
  const n=parseFloat((el.textContent||'').replace(/[^0-9.]/g,''));
  if(!Number.isFinite(n))continue;const old=seen.get(el);seen.set(el,n);
  if(old!=null&&n>old){celebrate();return}}},650);
window.DDImmersive={theme:d.theme||'stars',title,celebrate,
 particles:()=>parts.length};
})();
