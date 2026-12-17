/* DD Trade Network public profile card.
   One place for the share link, job-ticket picture and QR used by
   /network/ and /profile/. Only already-public profile words are
   handed to this file. Contact-shaped text is stripped again here,
   the QR is made on this site in the visitor's browser, and nothing
   is sent anywhere by drawing or downloading a card. */
(function(){
"use strict";
var PRIVACY="Companies find you. Your number stays private. Destin makes the intro.";
var ID_RE=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
function cleanId(id){id=String(id||"").trim().toLowerCase();return ID_RE.test(id)?id:"";}
function profileUrl(id){id=cleanId(id);
 return id?"https://dismukesrecruiting.com/profile/?p="+encodeURIComponent(id):"";}
function cleanText(s){
 return String(s==null?"":s)
  .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi," ")
  .replace(/https?:\/\/\S+|www\.\S+/gi," ")
  .replace(/(?:\+?1[\s.-]?)?(?:\(\d{3}\)|\d{3})[\s.-]\d{3}[\s.-]\d{4}/g," ")
  .replace(/\b\d{10,11}\b|\b\d{3}[-.]\d{4}\b/g," ")
  .replace(/@[A-Z0-9._]{2,}/gi," ")
  .replace(/\s+/g," ").trim();}
var STATES="AL Alabama|AK Alaska|AZ Arizona|AR Arkansas|CA California|CO Colorado|CT Connecticut|DE Delaware|DC District of Columbia|FL Florida|GA Georgia|HI Hawaii|ID Idaho|IL Illinois|IN Indiana|IA Iowa|KS Kansas|KY Kentucky|LA Louisiana|ME Maine|MD Maryland|MA Massachusetts|MI Michigan|MN Minnesota|MS Mississippi|MO Missouri|MT Montana|NE Nebraska|NV Nevada|NH New Hampshire|NJ New Jersey|NM New Mexico|NY New York|NC North Carolina|ND North Dakota|OH Ohio|OK Oklahoma|OR Oregon|PA Pennsylvania|RI Rhode Island|SC South Carolina|SD South Dakota|TN Tennessee|TX Texas|UT Utah|VT Vermont|VA Virginia|WA Washington|WV West Virginia|WI Wisconsin|WY Wyoming"
 .split("|").map(function(x){return {abbr:x.slice(0,2),name:x.slice(3)};});
function streetish(w){return /\d/.test(w)||
 /\b(?:street|road|avenue|drive|lane|highway|boulevard|court|trail|parkway|apartment|suite|box)\b/i.test(w);}
function safePlace(place){
 var raw=cleanText(place).replace(/\b\d{5}(?:-\d{4})?\b/g,"").trim();
 if(!raw||/^not listed$/i.test(raw))return "";
 var parts=raw.split(",").map(function(x){return x.trim();}).filter(Boolean);
 function stateOf(w){return STATES.filter(function(x){
   return String(w||"").toUpperCase()===x.abbr||
    String(w||"").toLowerCase()===x.name.toLowerCase();})[0]||null;}
 var state=null,town="";
 if(parts.length>1){state=stateOf(parts[parts.length-1]);
  if(state)town=parts[parts.length-2];}
 if(!state){
  state=stateOf(raw);
  if(!state){var m=/^(.+?)\s+([A-Z]{2})$/.exec(raw);
   if(m){state=stateOf(m[2]);if(state)town=m[1];}}
  if(!state){var byName=STATES.slice().sort(function(a,b){return b.name.length-a.name.length;});
   for(var i=0;i<byName.length&&!state;i++){
    var n=new RegExp("^(.+?)\\s+"+byName[i].name+"$","i").exec(raw);
    if(n){state=byName[i];town=n[1];}}}}
 if(state)return town&&!streetish(town)?town+", "+state.abbr:state.name;
 return parts.filter(function(x){return !streetish(x);}).slice(-2).join(", ");}
function kindLabel(k){return k==="owner"?"Owner":k==="company"?"Company":"Worker";}
function normalize(p,ready,today){
 p=p||{};
 return {id:cleanId(p.profile_id||p.id),name:cleanText(p.display_name||p.name)||"DD Trade Network",
  trade:cleanText(p.trade),kind:["worker","company","owner"].indexOf(p.kind)>-1?p.kind:"worker",
  place:safePlace(p.place),looking:cleanText(p.looking),
  ready:!!ready,today:!!today};}
function loadImage(url){
 return new Promise(function(resolve){
  if(!url)return resolve(null);
  var img=new Image();img.crossOrigin="anonymous";
  img.onload=function(){resolve(img);};
  img.onerror=function(){resolve(null);};
  img.src=url;});}
function roundRect(c,x,y,w,h,r){
 c.beginPath();c.moveTo(x+r,y);c.lineTo(x+w-r,y);c.quadraticCurveTo(x+w,y,x+w,y+r);
 c.lineTo(x+w,y+h-r);c.quadraticCurveTo(x+w,y+h,x+w-r,y+h);c.lineTo(x+r,y+h);
 c.quadraticCurveTo(x,y+h,x,y+h-r);c.lineTo(x,y+r);c.quadraticCurveTo(x,y,x+r,y);c.closePath();}
function wrap(c,text,maxWidth,maxLines){
 var words=String(text||"").split(/\s+/).filter(Boolean),lines=[],line="";
 words.forEach(function(word){
  var next=line?line+" "+word:word;
  if(c.measureText(next).width<=maxWidth||!line)line=next;
  else{lines.push(line);line=word;}});
 if(line)lines.push(line);
 if(lines.length>maxLines){lines=lines.slice(0,maxLines);
  var last=lines[maxLines-1];
  while(last&&c.measureText(last+"\u2026").width>maxWidth)last=last.slice(0,-1).trim();
  lines[maxLines-1]=last+"\u2026";}
 return lines;}
function drawLines(c,lines,x,y,step){
 lines.forEach(function(line,i){c.fillText(line,x,y+i*step);});
 return y+lines.length*step;}
function drawQrInto(c,url,x,y,size){
 if(typeof qrcode!=="function")throw new Error("The QR maker did not load.");
 var qr=qrcode(0,"M");qr.addData(url);qr.make();
 var count=qr.getModuleCount(),quiet=4,cell=size/(count+quiet*2);
 c.fillStyle="#fff";c.fillRect(x,y,size,size);c.fillStyle="#000";
 for(var r=0;r<count;r++)for(var col=0;col<count;col++)
  if(qr.isDark(r,col))
   c.fillRect(x+(col+quiet)*cell,y+(r+quiet)*cell,Math.ceil(cell),Math.ceil(cell));}
function drawQr(canvas,url){
 canvas.width=760;canvas.height=760;
 var c=canvas.getContext("2d");c.fillStyle="#fff";c.fillRect(0,0,760,760);
 drawQrInto(c,url,20,20,720);return canvas;}
function initials(name){
 var a=String(name||"DD").trim().split(/\s+/);
 return (((a[0]||"D")[0]||"D")+((a[1]||"")[0]||"")).toUpperCase();}
function drawCard(canvas,p,url,avatar){
 canvas.width=1080;canvas.height=1500;
 var c=canvas.getContext("2d");
 c.fillStyle="#000";c.fillRect(0,0,1080,1500);
 /* Job-ticket body, hazard stripe and punched edge. */
 c.fillStyle="#071207";roundRect(c,34,34,1012,1432,34);c.fill();
 c.lineWidth=8;c.strokeStyle="#39FF14";roundRect(c,34,34,1012,1432,34);c.stroke();
 c.save();roundRect(c,42,42,996,92,26);c.clip();
 for(var x=-80;x<1120;x+=76){c.fillStyle=(x/76)%2?"#FF6A00":"#111";
  c.beginPath();c.moveTo(x,140);c.lineTo(x+42,40);c.lineTo(x+80,40);c.lineTo(x+38,140);c.closePath();c.fill();}
 c.restore();
 c.fillStyle="#000";
 for(var y=190;y<1410;y+=76){c.beginPath();c.arc(34,y,17,0,Math.PI*2);c.fill();
  c.beginPath();c.arc(1046,y,17,0,Math.PI*2);c.fill();}
 c.textAlign="center";c.textBaseline="alphabetic";
 c.fillStyle="#39FF14";c.font="900 38px Arial, sans-serif";
 c.fillText("DISMUKES RECRUITING",540,196);
 c.fillStyle="#fff";c.font="900 58px Arial, sans-serif";
 c.fillText("DD TRADE NETWORK",540,258);
 c.fillStyle="#FF6A00";c.font="900 30px Arial, sans-serif";
 c.fillText("\u2605  PUBLIC JOB TICKET  \u2605",540,306);
 /* Picture only when the already-public profile has one and it loads
    cleanly; initials otherwise. No contact is ever drawn. */
 var px=390,py=340,ps=300;
 c.save();roundRect(c,px,py,ps,ps,32);c.clip();
 c.fillStyle="#173d12";c.fillRect(px,py,ps,ps);
 if(avatar){
  var scale=Math.max(ps/avatar.width,ps/avatar.height),
   w=avatar.width*scale,h=avatar.height*scale;
  c.drawImage(avatar,px+(ps-w)/2,py+(ps-h)/2,w,h);
 }else{
  c.fillStyle="#39FF14";c.font="900 126px Arial, sans-serif";
  c.fillText(initials(p.name),540,py+190);}
 c.restore();
 c.lineWidth=7;c.strokeStyle="#FF6A00";roundRect(c,px,py,ps,ps,32);c.stroke();
 var top=706;
 c.fillStyle="#fff";c.font="900 66px Arial, sans-serif";
 var nameLines=wrap(c,p.name,900,2);
 top=drawLines(c,nameLines,540,top,72)+4;
 c.fillStyle="#39FF14";c.font="900 42px Arial, sans-serif";
 var trade=[p.trade,kindLabel(p.kind)].filter(Boolean).join("  \u00b7  ");
 top=drawLines(c,wrap(c,trade,900,2),540,top+24,48);
 if(p.place){c.fillStyle="#fff";c.font="800 36px Arial, sans-serif";
  c.fillText(p.place,540,top+34);top+=48;}
 if(p.today||p.ready){
  var badge=p.today?"\u25cf READY TODAY":"\u25cf READY TO WORK";
  c.font="900 34px Arial, sans-serif";
  var bw=c.measureText(badge).width+58;
  c.fillStyle="#39FF14";roundRect(c,540-bw/2,top+12,bw,64,32);c.fill();
  c.fillStyle="#000";c.fillText(badge,540,top+56);top+=92;}
 /* Keep the ticket honest and uncluttered: public work words only,
    shortened for the picture. The full public words stay on the page. */
 if(p.looking&&top<1010){
  c.fillStyle="#e8e8e8";c.font="700 31px Arial, sans-serif";
  top=drawLines(c,wrap(c,p.looking,860,3),540,top+42,39);}
 /* QR sits in its own white box with a real quiet zone. */
 c.fillStyle="#fff";roundRect(c,790,1150,218,218,16);c.fill();
 drawQrInto(c,url,800,1160,198);
 c.fillStyle="#fff";c.font="900 23px Arial, sans-serif";
 c.fillText("SCAN PROFILE",899,1402);
 c.textAlign="left";c.fillStyle="#39FF14";c.font="900 34px Arial, sans-serif";
 drawLines(c,wrap(c,PRIVACY,650,3),82,1232,42);
 c.fillStyle="#ddd";c.font="700 25px Arial, sans-serif";
 drawLines(c,wrap(c,"No phone number on this card. Workers never pay. No job guaranteed.",650,2),82,1380,32);
 c.textAlign="center";
 return canvas;}
function download(canvas,name){
 return new Promise(function(resolve){
  if(!canvas.toBlob)return resolve(false);
  canvas.toBlob(function(blob){
   if(!blob)return resolve(false);
   var a=document.createElement("a"),url=URL.createObjectURL(blob);
   a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();
   setTimeout(function(){URL.revokeObjectURL(url);},4000);resolve(true);
  },"image/png");});}
function copyText(text){
 if(navigator.clipboard&&navigator.clipboard.writeText)
  return navigator.clipboard.writeText(text).then(function(){return true;})
   .catch(function(){return fallbackCopy(text);});
 return Promise.resolve(fallbackCopy(text));}
function fallbackCopy(text){
 var b=document.createElement("textarea");b.value=text;
 b.setAttribute("readonly","");b.style.position="fixed";b.style.opacity="0";
 document.body.appendChild(b);b.select();var ok=false;
 try{ok=document.execCommand("copy");}catch(e){}
 b.remove();return ok;}
window.DDProfileShare={PRIVACY:PRIVACY,cleanId:cleanId,profileUrl:profileUrl,
 cleanText:cleanText,safePlace:safePlace,kindLabel:kindLabel,normalize:normalize,
 loadImage:loadImage,drawCard:drawCard,drawQr:drawQr,download:download,copyText:copyText};
})();
