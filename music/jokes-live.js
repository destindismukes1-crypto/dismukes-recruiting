/* THE JOKE ALBUMS — comedy shelves inside the music room.
   Owner's order (live call, Jan 1, 2027 ~3:41 AM): "No, we're
   going to do that shit now." Joke albums live on the shelves
   alongside the songs; each joke TYPE gets its own album; one
   shared OPEN MIC album where anybody can record their own
   joke and it saves; a JOKE OF THE DAY seat up top for the
   morning drive.

   HONEST ROADS, stated plain in the room copy too:
   - The seeded albums are READ cards tonight: tap a joke, the
     stage shows the setup, one more tap deals the punchline.
     DD's voice clips land on these seats as he records them
     (his 13 DD joke clips already live on the DD'S VOICE
     shelf). No robot voice, no fake audio, ever.
   - Open Mic jokes are REAL recordings in the teller's own
     voice, saved ON THIS PHONE ONLY (IndexedDB) and played
     back right here. No shared/public save exists yet, and
     the room says so on its face.
   - This module never touches the music player, the ride
     note, or the continuity engine. It only adds its own
     section under the shelves. */
(function(){
"use strict";
var box=document.getElementById("jokeAlbums");
if(!box)return;

var ALBUMS=[
 {key:"yomama",icon:"🤣",name:"YO MAMA",grad:"linear-gradient(135deg,#3b1054,#B537F2 60%,#FF2E9E)",tag:"The first album he named. All love — mama jokes told the way the crew tells them.",
  jokes:[
   {t:"The Job Box",s:"Yo mama's lunchbox is so big,",p:"the crew thought it was the job box — the foreman tried to lock it up at quitting time."},
   {t:"Per Diem Leftovers",s:"Yo mama packs a lunch so big,",p:"she needs a per diem just for the leftovers."},
   {t:"Checked Bag",s:"Yo mama's purse is so big,",p:"the airport made her check it as a carry-on AND a personal item."},
   {t:"Two at a Time",s:"Yo mama is so strong,",p:"she carries the scaffold boards two at a time and asks who left the rest laying there."},
   {t:"Sunday Gravy",s:"Yo mama's Sunday gravy is so good,",p:"the preacher ended service early, talking about an 'appointment.'"},
   {t:"The Negotiator",s:"Yo mama is so thrifty,",p:"she once talked a man down on a FREE sample."},
   {t:"Full Charge",s:"Yo mama's phone battery lasts longer",p:"than a Monday morning safety meeting — and that's saying something."},
   {t:"Raised Right",s:"Yo mama raised you so right,",p:"even the scale-house lady waves you through with a smile."}
  ]},
 {key:"jobsite",icon:"🔨",name:"JOB SITE",grad:"linear-gradient(135deg,#4a1c00,#FF6A00 60%,#FFEA00)",tag:"Toolbox-talk humor. If you've worn the boots, you've lived every one of these.",
  jokes:[
   {t:"Watch Himself Work",s:"Why did the painter bring a mirror to the job site?",p:"So he could watch himself work for once — the foreman does it all day."},
   {t:"We're a Family Here",s:"The boss said, 'We're a family here.'",p:"Funny — my family never charged me for gloves."},
   {t:"Heavy Metal",s:"What's a welder's favorite kind of music?",p:"Heavy metal. It's the only thing that sparks joy."},
   {t:"Expired",s:"Safety said my harness was expired.",p:"I said, 'So is my patience — but we both keep showing up.'"},
   {t:"Every Level",s:"Why did the scaffold builder get promoted?",p:"He rose to every level."},
   {t:"Vending Machine Kitchen",s:"Per diem is the company's way of saying:",p:"'We know that motel kitchen is a vending machine. Good luck.'"},
   {t:"How You Know It's Monday",s:"How do you know it's Monday on the job site?",p:"The coffee's weak, the crane's late, and the porta-john is already full."},
   {t:"More Birthdays",s:"My hard hat has seen more birthdays",p:"than my supervisor has seen job sites."}
  ]},
 {key:"daddy",icon:"👨",name:"DADDY JOKES",grad:"linear-gradient(135deg,#0a2452,#2979FF 60%,#00E5FF)",tag:"Straight off the porch. Every daddy who ever lived is in one of these.",
  jokes:[
   {t:"Money Trees",s:"My daddy said money doesn't grow on trees.",p:"Then he planted a garden and charged the neighbors for tomatoes."},
   {t:"Duct Tape and a Look",s:"My daddy could fix anything with duct tape and a look.",p:"The look did most of the work."},
   {t:"Resting His Eyes",s:"My daddy said, 'I'm not sleeping, I'm resting my eyes.'",p:"He was snoring in surround sound."},
   {t:"Two Settings",s:"My daddy's grill had two settings: raw and charcoal.",p:"We ate a lot of charcoal and called it flavor."},
   {t:"Never Needed GPS",s:"My daddy never needed a GPS.",p:"He'd rather be lost for two hours than wrong for two seconds."},
   {t:"Ask Your Mother",s:"My daddy said, 'Ask your mother.' Mama said, 'Ask your father.'",p:"I'm grown now and the question is STILL open."},
   {t:"Raised in a Barn",s:"My daddy could hear a screen door slam from three rooms away:",p:"'Were you raised in a barn?' Sir… you built the barn."}
  ]}
];

/* ---------- styles (own jk- names; the shelf frame classes are
   the room's own, reused so the albums sit like shelves) ---------- */
var css=document.createElement("style");
css.textContent=
".jkcard{flex:0 0 158px;width:158px;scroll-snap-align:start;background:#101010;border:2px solid #2c2c2c;border-radius:14px;overflow:hidden;text-align:left;padding:0;cursor:pointer;font-family:inherit;color:#fff}"
+".jkcard:active{transform:translateY(2px)}"
+".jkcover{height:96px;display:flex;align-items:center;justify-content:center;font-size:46px}"
+".jkbody{padding:8px 10px 10px}"
+".jktitle{font-weight:800;font-size:14.5px;line-height:1.25;margin:0 0 4px}"
+".jktease{font-size:12.5px;color:#bbb;line-height:1.35;margin:0 0 8px;min-height:34px}"
+".jkread{display:inline-block;background:#39FF14;color:#000;font-weight:800;font-size:13px;border-radius:999px;padding:7px 14px}"
+".jkstage{background:#0d0d0d;border:2px solid #39FF14;border-radius:16px;padding:16px;margin:6px 0 4px;box-shadow:0 0 18px rgba(57,255,20,.18)}"
+".jkkick{color:#39FF14;font-weight:800;font-size:12.5px;letter-spacing:.08em;margin:0 0 6px}"
+".jksetup{font-size:20px;font-weight:800;line-height:1.35;margin:0 0 8px}"
+".jkpunch{font-size:18px;line-height:1.4;margin:0 0 10px;color:#FFE95C}"
+".jkbtn{background:#39FF14;color:#000;border:0;border-radius:999px;font-weight:800;font-size:15px;padding:12px 20px;cursor:pointer;font-family:inherit}"
+".jkbtn.ghost{background:#1c1c1c;color:#fff;border:2px solid #3a3a3a}"
+".jkbtn:active{transform:translateY(2px)}"
+".jkdotd{background:linear-gradient(135deg,#122a08,#1d4d0e 55%,#39FF14);border-radius:16px;padding:16px;margin:10px 0 4px;color:#fff}"
+".jkmicrec{display:flex;gap:10px;flex-wrap:wrap;align-items:center;margin:8px 0}"
+".jkrecitem{background:#101010;border:2px solid #2c2c2c;border-radius:12px;padding:10px;margin:0 0 10px}"
+".jkdel{background:#1c1c1c;color:#ff8080;border:2px solid #3a3a3a;border-radius:999px;font-weight:800;padding:8px 14px;cursor:pointer;font-family:inherit}";
document.head.appendChild(css);

function el(tag,cls,text){var e=document.createElement(tag); if(cls)e.className=cls; if(text!=null)e.textContent=text; return e;}

/* ---------- the stage: where a tapped joke lands ---------- */
var stage=el("div","jkstage"); stage.id="jkStage"; stage.style.display="none";
var stKick=el("p","jkkick"), stSetup=el("p","jksetup"), stPunch=el("p","jkpunch");
var stBtns=el("div");
var btnPunch=el("button","jkbtn","👊 DEAL THE PUNCHLINE"); btnPunch.type="button";
var btnNext=el("button","jkbtn ghost","⏭ NEXT JOKE"); btnNext.type="button"; btnNext.style.marginLeft="8px";
stBtns.appendChild(btnPunch); stBtns.appendChild(btnNext);
stage.appendChild(stKick); stage.appendChild(stSetup); stage.appendChild(stPunch); stage.appendChild(stBtns);
var cur={album:null,idx:0};
function showJoke(album,idx,scroll){
 cur={album:album,idx:idx};
 var j=album.jokes[idx];
 stage.style.display="block";
 stKick.textContent=album.icon+" "+album.name+" · JOKE "+(idx+1)+" OF "+album.jokes.length;
 stSetup.textContent=j.s;
 stPunch.textContent=""; stPunch.style.display="none";
 btnPunch.style.display=""; btnPunch.textContent="👊 DEAL THE PUNCHLINE";
 btnNext.textContent=(idx+1<album.jokes.length)?"⏭ NEXT JOKE":"⏭ BACK TO THE TOP";
 if(scroll)stage.scrollIntoView({behavior:"smooth",block:"center"});
}
btnPunch.addEventListener("click",function(){
 if(!cur.album)return;
 stPunch.textContent=cur.album.jokes[cur.idx].p;
 stPunch.style.display="block";
 btnPunch.style.display="none";
});
btnNext.addEventListener("click",function(){
 if(!cur.album)return;
 var n=(cur.idx+1)%cur.album.jokes.length;
 showJoke(cur.album,n,true);
});

/* ---------- section head ---------- */
var h2=el("h2",null,"😂 The joke albums"); h2.id="jokesH";
var intro=el("p","small","Comedy sits on the shelves right beside the songs — every kind of joke gets its own album. Tap a joke and it lands on the stage: read the setup, then deal the punchline. The seeded albums are read cards tonight — DD's voice clips land on these very seats as he records them, same as the 13 DD joke clips already riding the DD'S VOICE shelf. No robot voices here, ever.");
box.appendChild(h2); box.appendChild(intro);

/* ---------- JOKE OF THE DAY (deterministic by date) ---------- */
var pool=[];
ALBUMS.forEach(function(a){ a.jokes.forEach(function(j){ pool.push({album:a,joke:j}); }); });
var dayNum=Math.floor(Date.now()/86400000);
var today=pool[dayNum%pool.length];
var dotd=el("div","jkdotd");
dotd.appendChild(el("p","jkkick","☀️ JOKE OF THE DAY · "+today.album.icon+" "+today.album.name));
var dSetup=el("p","jksetup",today.joke.s);
var dPunch=el("p","jkpunch",today.joke.p); dPunch.style.display="none";
var dBtn=el("button","jkbtn","👊 DEAL THE PUNCHLINE"); dBtn.type="button";
dBtn.addEventListener("click",function(){ dPunch.style.display="block"; dBtn.style.display="none"; });
dotd.appendChild(dSetup); dotd.appendChild(dPunch); dotd.appendChild(dBtn);
dotd.appendChild(el("p","small","One fresh joke every morning — this morning on your way to work: tell your boss this one. Come back tomorrow, it's a different one."));
box.appendChild(dotd);

box.appendChild(stage);

/* ---------- the seeded album shelves ---------- */
ALBUMS.forEach(function(a){
 var wrap=el("div","shelfblock"); wrap.id="jokeshelf-"+a.key;
 var head=el("div","shelfheadrow");
 var h=el("h3","shelfhead");
 h.innerHTML=""; h.appendChild(document.createTextNode(a.icon+" "+a.name+" "));
 var cnt=el("span","cnt",a.jokes.length+" jokes"); h.appendChild(cnt);
 head.appendChild(h);
 var start=el("button","shelfplay","▶ START"); start.type="button";
 start.setAttribute("aria-label","Start the album: "+a.name);
 start.addEventListener("click",function(){ showJoke(a,0,true); });
 head.appendChild(start);
 wrap.appendChild(head);
 wrap.appendChild(el("p","small",a.tag));
 var row=el("div","shelfrow");
 a.jokes.forEach(function(j,idx){
  var card=el("button","jkcard"); card.type="button";
  card.setAttribute("aria-label","Read the joke: "+j.t);
  var cover=el("div","jkcover",a.icon); cover.style.background=a.grad;
  var body=el("div","jkbody");
  body.appendChild(el("p","jktitle",j.t));
  body.appendChild(el("p","jktease",j.s));
  body.appendChild(el("span","jkread","▶ READ IT"));
  card.appendChild(cover); card.appendChild(body);
  card.addEventListener("click",function(){ showJoke(a,idx,true); });
  row.appendChild(card);
 });
 wrap.appendChild(row);
 box.appendChild(wrap);
});

/* ---------- OPEN MIC — the shared album anybody can tell into ----------
   Real road tonight: the phone's own mic + IndexedDB on this
   phone. Saved jokes play back right here. Nothing leaves the
   phone; the section says so on its face. */
var micWrap=el("div","shelfblock"); micWrap.id="jokeshelf-openmic";
var mHead=el("div","shelfheadrow");
var mh=el("h3","shelfhead"); mh.appendChild(document.createTextNode("🎤 OPEN MIC "));
var mCnt=el("span","cnt","0 jokes"); mh.appendChild(mCnt);
mHead.appendChild(mh); micWrap.appendChild(mHead);
micWrap.appendChild(el("p","small","The shared album — anybody can step up and tell one. Record your joke right here, name it, and it saves into the album. Straight talk: tonight your jokes save ON THIS PHONE ONLY and play right here — nobody else can hear them yet. The shared shelf everybody hears is still being built; your jokes wait on this phone till it opens."));
var nameIn=document.createElement("input");
nameIn.className="txt"; nameIn.type="text"; nameIn.autocomplete="off";
nameIn.placeholder="Name your joke…"; nameIn.setAttribute("aria-label","Name your joke");
micWrap.appendChild(nameIn);
var recRow=el("div","jkmicrec");
var btnRec=el("button","jkbtn","🎤 RECORD MY JOKE"); btnRec.type="button";
var recState=el("span","small","Up to a minute. Tap record, tell it like you'd tell the crew.");
recRow.appendChild(btnRec); recRow.appendChild(recState);
micWrap.appendChild(recRow);
var micList=el("div"); micWrap.appendChild(micList);
box.appendChild(micWrap);

var DBN="dd-joke-mic", db=null, mediaRec=null, chunks=[], recTimer=null, recSecs=0;
function idb(cb){
 if(db){cb(db); return;}
 var rq=indexedDB.open(DBN,1);
 rq.onupgradeneeded=function(){ rq.result.createObjectStore("jokes",{keyPath:"id",autoIncrement:true}); };
 rq.onsuccess=function(){ db=rq.result; cb(db); };
 rq.onerror=function(){ recState.textContent="This phone wouldn't open its save box — your joke can't save here."; };
}
function fmtDate(ts){
 var d=new Date(ts);
 return d.toLocaleDateString()+" · "+d.toLocaleTimeString([], {hour:"numeric",minute:"2-digit"});
}
function renderMic(){
 idb(function(d){
  var rq=d.transaction("jokes","readonly").objectStore("jokes").getAll();
  rq.onsuccess=function(){
   var items=rq.result||[];
   mCnt.textContent=items.length+" joke"+(items.length===1?"":"s");
   micList.innerHTML="";
   if(!items.length){
    micList.appendChild(el("p","small","No jokes told yet on this phone. Be the first — the mic is warm."));
    return;
   }
   items.slice().reverse().forEach(function(it){
    var card=el("div","jkrecitem");
    card.appendChild(el("p","jktitle","🎤 "+(it.name||"Untitled joke")));
    card.appendChild(el("p","small",fmtDate(it.ts)+" · saved on this phone"));
    var au=document.createElement("audio");
    au.controls=true; au.style.width="100%"; au.preload="metadata";
    au.src=URL.createObjectURL(it.blob);
    card.appendChild(au);
    var del=el("button","jkdel","🗑 TAKE IT OUT"); del.type="button";
    del.addEventListener("click",function(){
     idb(function(d2){
      d2.transaction("jokes","readwrite").objectStore("jokes").delete(it.id);
      setTimeout(renderMic,150);
     });
    });
    card.appendChild(del);
    micList.appendChild(card);
   });
  };
 });
}
function stopRec(saveIt){
 if(recTimer){clearInterval(recTimer); recTimer=null;}
 if(mediaRec&&mediaRec.state!=="inactive"){ mediaRec._save=saveIt; try{mediaRec.stop();}catch(e){} }
 btnRec.textContent="🎤 RECORD MY JOKE";
}
btnRec.addEventListener("click",function(){
 if(mediaRec&&mediaRec.state==="recording"){ stopRec(true); return; }
 if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia||typeof MediaRecorder==="undefined"){
  recState.textContent="This phone's browser can't record here — the mic door is closed on this one. CAN'T TELL it a joke tonight.";
  return;
 }
 navigator.mediaDevices.getUserMedia({audio:true}).then(function(stream){
  chunks=[];
  try{ mediaRec=new MediaRecorder(stream); }
  catch(e){ recState.textContent="The recorder wouldn't start on this phone."; stream.getTracks().forEach(function(t){t.stop();}); return; }
  mediaRec.ondataavailable=function(ev){ if(ev.data&&ev.data.size)chunks.push(ev.data); };
  mediaRec.onstop=function(){
   stream.getTracks().forEach(function(t){t.stop();});
   if(!mediaRec._save)return;
   var blob=new Blob(chunks,{type:mediaRec.mimeType||"audio/webm"});
   var nm=(nameIn.value||"").trim()||"Untitled joke";
   idb(function(d){
    d.transaction("jokes","readwrite").objectStore("jokes").add({name:nm,blob:blob,ts:Date.now()});
    nameIn.value="";
    recState.textContent="Saved! “"+nm+"” is in the album — on this phone, ready to play.";
    setTimeout(renderMic,150);
   });
  };
  mediaRec.start();
  recSecs=0;
  btnRec.textContent="⏹ STOP & SAVE (0s)";
  recState.textContent="Recording… tell it good.";
  recTimer=setInterval(function(){
   recSecs++;
   btnRec.textContent="⏹ STOP & SAVE ("+recSecs+"s)";
   if(recSecs>=60)stopRec(true);
  },1000);
 }).catch(function(){
  recState.textContent="The mic said no — no joke recorded. Check the phone's mic permission for this site and try again.";
 });
});
renderMic();
})();
