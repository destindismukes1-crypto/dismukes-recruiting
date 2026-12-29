// One separate realtime room per DD game. Rooms share the existing public
// Supabase project, but never share presence, chat, scores, or play state.
import {SUPABASE_URL,SUPABASE_ANON_KEY} from '../my-hawk/config.js';
const clean=(s,n)=>String(s||'').replace(/[\u0000-\u001f\u007f]/g,'').trim().slice(0,n);
const id=crypto.randomUUID();
let client=null,ch=null,game='',title='',score=0,scoreLabel='Score',state={},lastSend=0,lastState=0;
const players=new Map(),blocked=new Set(),chatLog=[],stateHandlers=[];
let name=clean(localStorage.getItem('dd-game-name'),18)||('Player '+id.slice(0,4).toUpperCase());
const css=document.createElement('style');css.textContent=`
/* Dec 29, 2026 — Destin's fix order: the ONLINE pill must never cover the
   game or the top bar. Three seats, none of them floating over content:
   1) default (standalone game pages): a compact 40px dot+count circle at
      the top-right corner — every game's own HUD already clears that
      corner (pause buttons sit 52px+ down); the wide pill is gone.
   2) .dd-underbar (pages with the shared #ddTopShell): the dot drops
      BELOW the bar — the bar's row is never touched, per Destin's
      Feed-picture standard (no pill in or over the bar, ever).
   3) .dd-docked-game (games.html rooms): the pill moves inside the open
      game's section as its header row, full text, in flow. */
#ddSrv{position:fixed;right:8px;top:calc(8px + env(safe-area-inset-top));z-index:99990;font-family:system-ui,sans-serif}
#ddSrvBtn{border:2px solid #39ff14;background:#071006e8;color:#fff;border-radius:50%;width:40px;height:40px;padding:0;font-weight:900;box-shadow:0 3px 14px #0009;display:flex;align-items:center;justify-content:center;cursor:pointer}
#ddSrvBtn:active{transform:scale(.94);background:#39ff14;color:#000}
#ddSrvBtn .srvFull{display:none}
#ddSrvBtn .srvDot{display:flex;align-items:center;gap:3px;line-height:1}
#ddSrvBtn .srvDot i{width:9px;height:9px;border-radius:50%;background:#39ff14;box-shadow:0 0 7px #39ff14;flex:0 0 auto}
#ddSrvBtn .srvDot b{font-size:13px}
#ddSrv.dd-underbar{top:calc(80px + env(safe-area-inset-top))}
#ddSrv.dd-docked-game{position:relative;right:auto;top:auto;z-index:1;display:flex;justify-content:flex-end;margin:0 0 10px}
#ddSrv.dd-docked-game #ddSrvBtn{width:auto;height:auto;border-radius:99px;padding:8px 12px}
#ddSrv.dd-docked-game #ddSrvBtn .srvFull{display:inline}
#ddSrv.dd-docked-game #ddSrvBtn .srvDot{display:none}
#ddSrvPanel{display:none;position:absolute;right:0;top:46px;width:min(330px,92vw);background:#0b1114f2;color:#f4f1e8;border:1px solid #39ff1477;border-radius:16px;padding:12px;box-shadow:0 12px 40px #000}
#ddSrvPanel h2{margin:0 0 4px;font-size:17px}#ddSrvPanel .small{font-size:12px;color:#b9c4c7;line-height:1.4}
#ddSrvBoard{background:#071006;border:1px solid #28402a;border-radius:10px;padding:8px;margin:8px 0;font-size:13px;max-height:110px;overflow:auto}
#ddSrvLog{height:132px;overflow:auto;background:#070c0e;border:1px solid #2b3a40;border-radius:10px;padding:8px;font-size:14px}
#ddSrvLog div{margin:5px 0;overflow-wrap:anywhere}#ddSrvLog b{color:#39ff14}
#ddSrvLog button{background:none;border:0;color:#8fa0a6;text-decoration:underline;font-size:11px}
#ddSrvPanel input{width:100%;box-sizing:border-box;padding:10px;border-radius:9px;border:1px solid #40525a;background:#080d0f;color:#fff;font-size:16px}
#ddSrvRow{display:flex;gap:7px;margin-top:8px}#ddSrvRow input{flex:1}
#ddSrvSend{background:#39ff14;color:#000;border:0;border-radius:9px;font-weight:900;padding:0 14px}
#ddSrvSend:active{transform:scale(.94)}`;
document.head.append(css);
const root=document.createElement('div');root.id='ddSrv';
root.innerHTML=`<button id="ddSrvBtn" type="button" aria-label="Players online — open this game's live room"><span class="srvFull" id="ddSrvFull">🟢 … · 💬</span><span class="srvDot" aria-hidden="true"><i></i><b id="ddSrvN">…</b></span></button>
<section id="ddSrvPanel" aria-label="Live game room"><h2 id="ddSrvTitle">Live room</h2>
<div class="small" id="ddSrvStatus">Connecting to this game's own room…</div>
<div id="ddSrvBoard"></div>
<label class="small">Your game name<input id="ddSrvName" maxlength="18" autocomplete="off"></label>
<div id="ddSrvLog" aria-live="polite"></div>
<div id="ddSrvRow"><input id="ddSrvText" maxlength="120" placeholder="Talk to real players…"><button id="ddSrvSend" type="button">SEND</button></div>
<p class="small">Real players only. Live chat is not saved by this game. No human moderator is watching — block anybody you do not want to see. Never share private phone, address, passwords, or bank info.</p></section>`;
document.body.append(root);
/* On pages with the shared top bar (#ddTopShell), the pill drops BELOW
   the bar and stays a compact dot — Destin's Dec 29 screenshots: the
   wide pill sat in the bar's row, covered WORLD's right side and
   swallowed the profile / key-seat / hamburger buttons; his Feed
   picture is the standard and its row carries no pill at all.
   games.html re-docks it into the open game's own header row instead
   (dd-docked-game); dockBar never pulls it back out of a game. */
function dockBar(){
 if(root.classList.contains('dd-docked-game'))return;
 var shell=document.getElementById('ddTopShell');
 if(shell){root.classList.add('dd-underbar');}
}
dockBar();
const $=x=>document.getElementById(x);$('ddSrvName').value=name;
$('ddSrvBtn').onclick=()=>{const p=$('ddSrvPanel');p.style.display=p.style.display==='block'?'none':'block'};
function me(){return{id,name,score,scoreLabel,state}}
function render(){
 const all=[me(),...players.values()].filter(p=>!blocked.has(p.id));
 $('ddSrvFull').textContent=`🟢 ${all.length} ONLINE · 💬`;$('ddSrvN').textContent=all.length;
 $('ddSrvStatus').textContent=ch?`${title} · its own live room · ${all.length} real player${all.length===1?'':'s'} here`:'Connecting…';
 $('ddSrvBoard').replaceChildren(...all.sort((a,b)=>(+b.score||0)-(+a.score||0)).slice(0,10).map(p=>{
  const d=document.createElement('div');d.textContent=`${p.id===id?'⭐':'👤'} ${clean(p.name,18)} — ${clean(p.scoreLabel,20)||'Score'} ${Number.isFinite(+p.score)?Math.round(+p.score):0}`;return d}));
}
function addMsg(p,own=false){
 if(!p||blocked.has(p.id))return;const m={id:clean(p.id,60),name:clean(p.name,18)||'Player',text:clean(p.text,120)};
 if(!m.text)return;chatLog.push(m);
 const d=document.createElement('div'),b=document.createElement('b');b.textContent=m.name+': ';
 d.append(b,document.createTextNode(m.text+' '));
 if(!own){const x=document.createElement('button');x.textContent='Block';x.onclick=()=>{blocked.add(m.id);players.delete(m.id);d.remove();render()};d.append(x)}
 $('ddSrvLog').append(d);$('ddSrvLog').scrollTop=1e9;
}
function sendChat(text){
 const t=clean(text??$('ddSrvText').value,120);if(!t||!ch)return false;
 if(Date.now()-lastSend<1200)return false;lastSend=Date.now();
 const p={id,name,text:t};ch.send({type:'broadcast',event:'chat',payload:p});addMsg(p,true);$('ddSrvText').value='';return true;
}
$('ddSrvSend').onclick=()=>sendChat();
$('ddSrvText').addEventListener('keydown',e=>{if(e.key==='Enter')sendChat()});
$('ddSrvName').addEventListener('change',e=>{name=clean(e.target.value,18)||name;e.target.value=name;localStorage.setItem('dd-game-name',name);ch?.track(me());render()});
function broadcastState(force=false){
 if(!ch||(!force&&Date.now()-lastState<120))return;lastState=Date.now();
 ch.send({type:'broadcast',event:'state',payload:me()});
}
async function join(nextGame,nextTitle){
 nextGame=clean(nextGame,60).toLowerCase().replace(/[^a-z0-9-]/g,'-');if(!nextGame)return;
 if(ch&&game===nextGame)return;
 if(ch&&client){await client.removeChannel(ch);ch=null}
 game=nextGame;title=clean(nextTitle,60)||nextGame;players.clear();chatLog.length=0;$('ddSrvLog').replaceChildren();
 $('ddSrvTitle').textContent='🟢 '+title;$('ddSrvFull').textContent='🟢 … · 💬';$('ddSrvN').textContent='…';dockBar();
 if(!client&&!window.supabase?.createClient)throw new Error('the live room library did not load');
 client=client||window.supabase.createClient(SUPABASE_URL,SUPABASE_ANON_KEY);
 const channelName='dd-game-'+game+'-v1';
 ch=client.channel(channelName,{config:{presence:{key:id},broadcast:{self:false,ack:true}}});
 ch.on('presence',{event:'sync'},()=>{const seen=new Set();
  Object.values(ch.presenceState()).flat().forEach(p=>{if(p.id&&p.id!==id){seen.add(p.id);players.set(p.id,p)}});
  [...players.keys()].forEach(x=>{if(!seen.has(x))players.delete(x)});render()});
 ch.on('broadcast',{event:'chat'},({payload})=>addMsg(payload));
 ch.on('broadcast',{event:'state'},({payload:p})=>{if(p?.id&&p.id!==id&&!blocked.has(p.id)){players.set(p.id,p);render();stateHandlers.forEach(f=>{try{f(p)}catch(e){}})}});
 await new Promise((res,rej)=>{const t=setTimeout(()=>rej(new Error('connection timed out')),15000);
  ch.subscribe(async(st,err)=>{if(st==='SUBSCRIBED'){clearTimeout(t);await ch.track(me());render();res()}
   if(st==='CHANNEL_ERROR'||st==='TIMED_OUT'){clearTimeout(t);rej(new Error(err?.message||st))}})});
 window.DDServer.channelName=channelName;render();return channelName;
}
window.DDServer={id,players,chatLog,join,sendChat,channelName:'',
 get game(){return game},get name(){return name},online:()=>1+[...players.keys()].filter(x=>!blocked.has(x)).length,
 sendScore(n,label){score=Number.isFinite(+n)?+n:0;if(label)scoreLabel=clean(label,20);render();broadcastState(true);ch?.track(me())},
 sendState(obj,force=false){state={...state,...(obj||{})};broadcastState(force)},
 onState(f){stateHandlers.push(f)},me};
const tag=document.querySelector('script[data-dd-game]');
window.DDServer.ready=tag?join(tag.dataset.ddGame,tag.dataset.ddTitle).catch(e=>{$('ddSrvFull').textContent='⚠️ ROOM OFFLINE · 💬';$('ddSrvN').textContent='!';$('ddSrvStatus').textContent='Live room could not connect: '+e.message;throw e}):Promise.resolve();
window.DDServer.ready.catch(()=>{});
