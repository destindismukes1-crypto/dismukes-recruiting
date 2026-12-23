/* ============================================================
   DD CALL — the shared calling engine for DD Chat.
   ONE implementation, used by both doors:
     - the web DD Chat page (index.html) loads this file, and
     - the Android app's call screen (call.html in a WebView)
       loads this same file from this same address.
   That is what guarantees the app and the web can call
   EACH OTHER: same code, same signals, same server.

   How a call travels: live voice rides WebRTC (the browser /
   WebView standard for live audio). The setup notes for the
   call — the "offer", the "answer", and the network paths
   ("ICE") — ride as special messages in the ordinary 1:1
   DD Chat thread, the same trick LOCATION| uses:
       CALL|<callId>|OFFER|<part>|<of>|<base64url chunk>
       CALL|<callId>|ANSWER|<part>|<of>|<base64url chunk>
       CALL|<callId>|ICE|<candidate json>
       CALL|<callId>|END|<reason>
       CALL|<callId>|RESTART|   (v3.5: the answerer asks the
       offerer for an ICE restart when the road dips)
   The call setup papers can be long, so they travel in
   chunks of 1000 letters (the server keeps one message to
   2000). Both clients hide CALL| bodies from the thread,
   the previews, the read-aloud and the message counts —
   they are machinery, not talk.

   VIDEO (v3.1): a call is voice or video. The type rides at
   the head of the offer papers: a video offer's text starts
   with "DDV1" on its own line; no mark means voice (that is
   what v3 sent, so old and new still talk). On a weak
   connection WebRTC steps the picture down on its own
   before anything gives up; if the camera is refused or
   missing, the call carries on with voice alone and the
   screen says so plainly.

   VIDEO (v3.2, Destin's word Dec 21 after his first live
   video call with Morgan): the picture opens CLEAR —
   720p class, sender capped at 2.5 Mbps / 30 fps — and a
   QUALITY switch on the call screen flips to LEAN (the
   v3.1 settings: 320x240, 250 kbps / 15 fps, roughly
   2 megabytes a minute) and back, live where the engine
   can. A FILTER button runs the outgoing picture through
   a canvas with a real look laid on it (Warm / Cool /
   Black & White / Vivid / Golden Hour / Studio — stacked
   curves, not a tint wash), and the canvas stream is
   what gets sent, at the call's own quality: the
   camera's resolution and the mode's frame rate, no
   small-picture cap. If a phone cannot hold that, the
   canvas steps down in size — same look, lighter math —
   and the call screen says so. A phone that cannot send
   a filtered stream at all gets the filter on its own
   preview only, labeled as such. Before a video call joins, the
   person sees their own camera and chooses SHOW ME or
   DON'T SHOW ME; "don't show me" still negotiates video
   but with the camera track dark from the first frame, so
   the CAMERA button can open it mid-call with no new
   handshake, and the other side sees the profile picture
   while the track is dark.

   FILTERS (v3.5.6, Destin's word Dec 21: "make it the damn
   filters better... better better better"): three kinds of
   filter now. GRADE — the stacked-curve looks, retuned.
   SMOOTH — Clean Up: the picture drawn twice, the top copy
   shrunk small and soft, so skin smooths over and poor
   light lifts a touch. OVERLAY — Cowboy (hat + shades) and
   Hard Hat: real things drawn on the canvas that RIDE THE
   FACE, from the face tracker in this file (the phone's own
   face finder where it has one, a skin-tone tracker where
   it does not; one smoother over both, so the hat glides
   instead of jittering, and fades out soft when the face is
   lost instead of snapping off). The pump no longer runs on
   a blind timer: it draws on the camera's own frame clock
   (requestVideoFrameCallback, with fallbacks), so a frame
   is never drawn twice and never queues up stale. And the
   FILTER button opens a real PICKER on both doors — big
   chips, the look on DD's face, the name under each, None
   first — instead of tapping blind through a cycle.

   SIGNAL LOOKS (v4.0.0, Destin's word Dec 23: "brand new
   filters that have never been made, that go off signals
   or something you can use from the software/hardware of
   the phone"): a fourth kind of filter — LIVE. A Signal
   Look is driven, frame by frame, by a REAL reading off
   the phone's own senses: his voice in the mic (Voice
   Glow), the signal his call is riding (Signal Look), how
   the phone moves (Motion Look), which way he faces
   (Compass Tint), the light in the room (Dark Sense Auto —
   the one look that adjusts itself, and only because he
   switched it on), and the phone's lean (Steady Shot,
   which holds the picture level by his gravity line).
   Every driver value is a real read or it is null, and
   null says CAN'T TELL out loud and the look turns itself
   off — no look ever runs on a made-up number. In the app
   the signal driver reads the phone's real Wi-Fi/cell
   strength across the DDApp bridge; on the web door it
   reads the browser's own connection report, and where
   neither exists it says CAN'T TELL. The drivers live in
   the Drivers engine under the filters; they start when a
   Signal Look is picked and stop the moment it is not.

   ICE servers: Google's free STUN, plus the free Open Relay
   TURN (openrelayproject). Honest limit: a free TURN is a
   shared public gift, not a promise — on some networks a
   call will not connect. Two phones on the same Wi-Fi is
   the reliable case.

   STEADY (v3.5, Destin's word Dec 21: "the video call keeps
   hanging up by itself"): two self-hangups found and killed.
   (1) The outgoing ring timer (45 s) was never disarmed when
   the other side ANSWERED — feedAnswerPart and the ICE
   "talking" path never set answered, and only accept() (the
   incoming path) cleared the timer — so a connected call
   hung ITSELF up 45 seconds after it started, both sides,
   with the caller's screen saying "No answer." Answered now
   disarms the timer the moment the answer lands or the
   media connects (markAnswered). (2) ICE "failed" ended the
   call the instant it was reported — no grace, no restart —
   so a network hiccup killed live calls. Now a dip earns a
   grace window and one ICE restart (the offerer re-offers;
   the answerer asks with a RESTART signal and answers the
   fresh offer), the screen says the connection dipped, and
   only a connection that stays dead past the grace ends
   the call — as "dropped", in plain words on the screen.
   ============================================================ */
(function(){
"use strict";

var BASE = "https://wwqorezsjerwpizvindp.supabase.co";
var KEY  = "sb_publishable_vuMAOZ29DTrQnrQDf9cIhQ_HROeipKu";
var ICE_SERVERS = { iceServers: [
  { urls: "stun:stun.l.google.com:19302" },
  { urls: "stun:stun1.l.google.com:19302" },
  { urls: "turn:openrelay.metered.ca:80",  username: "openrelayproject", credential: "openrelayproject" },
  { urls: "turn:openrelay.metered.ca:443", username: "openrelayproject", credential: "openrelayproject" },
  { urls: "turn:openrelay.metered.ca:443?transport=tcp", username: "openrelayproject", credential: "openrelayproject" }
]};
var CHUNK = 1000;
var RING_TIMEOUT_MS = 45000;
/* v3.5: how long a dipped connection gets to come back
   (with one ICE restart tried inside the window) before
   the call is honestly called dropped. */
var DROP_GRACE_MS = 20000;

/* ---------- tiny REST client (session handed in by the host) ---------- */
var cfg = null; /* {getSession(), saveSession(obj)} */
function configure(c){ cfg = c; }
function sess(){ return cfg && cfg.getSession ? cfg.getSession() : { access:"", refresh:"", uid:"" }; }
function raw(method, path, body, token){
  var headers = { "apikey": KEY, "Authorization": "Bearer " + (token || KEY), "Content-Type": "application/json" };
  var opts = { method: method, headers: headers };
  if (body != null) opts.body = (typeof body === "string") ? body : JSON.stringify(body);
  return fetch(BASE + path, opts).then(function(res){
    return res.text().then(function(t){
      var data = null;
      try { data = t ? JSON.parse(t) : null; } catch(e){}
      return { status: res.status, data: data };
    });
  });
}
function refreshSession(){
  var s = sess();
  if (!s.refresh) return Promise.resolve(false);
  return raw("POST", "/auth/v1/token?grant_type=refresh_token", { refresh_token: s.refresh }, KEY)
    .then(function(res){
      if (res.status === 200 && res.data && res.data.access_token) {
        if (cfg.saveSession) cfg.saveSession({
          access: res.data.access_token, refresh: res.data.refresh_token,
          uid: res.data.user ? res.data.user.id : s.uid,
          expires: Date.now() + (res.data.expires_in || 3600) * 1000 });
        return true;
      }
      return false;
    }).catch(function(){ return false; });
}
function authed(method, path, body){
  var s = sess();
  var go = function(){ return raw(method, path, body, sess().access); };
  var first = (s.access && s.expires && Date.now() > s.expires - 60000 && s.refresh)
    ? refreshSession().then(go) : go();
  return first.then(function(res){
    if (res.status === 401 && s.refresh) return refreshSession().then(go);
    return res;
  });
}
function sendSignal(peerId, body){
  var s = sess();
  return authed("POST", "/rest/v1/ddchat_messages",
    { sender_id: s.uid, recipient_id: peerId, body: body });
}
function pollThread(peerId){
  var me = sess().uid;
  var or = "or=(and(sender_id.eq." + me + ",recipient_id.eq." + peerId +
           "),and(sender_id.eq." + peerId + ",recipient_id.eq." + me + "))";
  /* v3.5.1: fetch the NEWEST 300 rows (desc) and reverse —
     the old asc+limit returned only a thread's FIRST 300
     rows, so in a long thread new call signals (answers,
     ice, ends) past row 300 never reached the engine. */
  return authed("GET", "/rest/v1/ddchat_messages?" + or +
    "&select=id,sender_id,recipient_id,body,created_at&order=created_at.desc,id.desc&limit=300", null)
    .then(function(res){ return (res.status === 200 && Array.isArray(res.data)) ? res.data.slice().reverse() : []; });
}

/* ---------- signal bodies ---------- */
function isCallBody(b){ return typeof b === "string" && b.indexOf("CALL|") === 0; }
function b64enc(s){
  return btoa(unescape(encodeURIComponent(s))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
function b64dec(s){
  s = s.replace(/-/g, "+").replace(/_/g, "/");
  while (s.length % 4) s += "=";
  return decodeURIComponent(escape(atob(s)));
}
function parseSignal(body){
  if (!isCallBody(body)) return null;
  var p = body.split("|");
  if (p.length < 3) return null;
  var out = { callId: p[1], kind: p[2], seq: 0, total: 1, data: "" };
  if (p[2] === "OFFER" || p[2] === "ANSWER") {
    if (p.length < 6) return null;
    out.seq = parseInt(p[3], 10); out.total = parseInt(p[4], 10);
    out.data = p.slice(5).join("|");
  } else if (p[2] === "ICE") {
    out.data = p.slice(3).join("|");
  } else if (p[2] === "END") {
    out.data = p[3] || "";
  } else if (p[2] === "RESTART") {
    out.data = "";
  } else return null;
  return out;
}
function encodeSignal(callId, kind, payload){
  if (kind === "ICE") return [ "CALL|" + callId + "|ICE|" + payload ];
  if (kind === "END") return [ "CALL|" + callId + "|END|" + (payload || "") ];
  if (kind === "RESTART") return [ "CALL|" + callId + "|RESTART|" ];
  var b = b64enc(payload);
  var parts = [];
  var total = Math.max(1, Math.ceil(b.length / CHUNK));
  for (var i = 0; i < total; i++)
    parts.push("CALL|" + callId + "|" + kind + "|" + i + "|" + total + "|" + b.slice(i * CHUNK, (i + 1) * CHUNK));
  return parts;
}
function newCallId(){
  var abc = "ABCDEFGHJKMNPQRSTUVWXYZ23456789", out = "";
  var buf = new Uint32Array(8); crypto.getRandomValues(buf);
  for (var i = 0; i < 8; i++) out += abc[buf[i] % abc.length];
  return out;
}

/* ---------- one call ---------- */
var activeCall = null;          /* the single live/ringing call, if any */
var seenMsgIds = {};            /* message ids already routed */
var onIncomingCb = null;        /* host callback for a fresh incoming call */
var pendingOffers = {};         /* callId -> assembling incoming call */

/* ---------- picture quality + filters (v3.2) ---------- */
var QUALITY = {
  clear: { wIdeal: 1280, wMax: 1920, hIdeal: 720, hMax: 1080,
           fpsIdeal: 30, fpsMax: 30, bitrate: 2500000, framerate: 30,
           degradation: "maintain-resolution" },
  lean:  { wIdeal: 320, wMax: 640, hIdeal: 240, hMax: 360,
           fpsIdeal: 15, fpsMax: 15, bitrate: 250000, framerate: 15,
           degradation: "maintain-framerate" }
};
var qualityDefault = "clear";   /* Destin's word: spotless first */
/* v3.8.0 polish: the mic ask, said in full. Bare
   { audio: true } leaves the browser's sound cleaning to
   chance; naming the three cleaners asks for the best
   default voice the stack supports — echo cancelled (no
   speaker bleed back into the mic), noise hushed (road
   and room rumble down), gain steadied (quiet voices
   lifted, loud ones not clipping). Every getUserMedia
   call in this engine asks with this same object. */
var DD_AUDIO = { echoCancellation: true, noiseSuppression: true,
                 autoGainControl: true };
/* v3.4: REAL filters — stacked curves (contrast, saturation,
   warmth, brightness working together), not a tint wash.
   v3.5.6: the set grows up. Three kinds, all plainly named,
   None always first:
   - grade:   a stacked-curve look over the whole picture.
   - smooth:  Clean Up — drawn twice in the pump (sharp base,
              soft top copy), the big apps' skin trick, plus
              a small lift so poor light reads kinder.
   - overlay: Cowboy and Hard Hat — things that ride the
              face, drawn from the face tracker below. Their
              css is the gentle grade that rides UNDER the
              art, so the whole picture still has a look. */
var FILTERS = [
  { id: "none",    label: "None",          kind: "grade",   css: "" },
  { id: "clean",   label: "Clean Up",      kind: "smooth",  css: "brightness(1.05) contrast(1.03) saturate(1.10)" },
  /* v3.8.0 (Destin's word, Dec 22: "More filters too"): the
     low-light lift — for a dark room, a cab at night, a
     yard at dusk. A plain grade chain, the same cost class
     as Warm and Cool (one GPU filter pass), so it runs
     smooth mid-call on a moto g. Background blur was asked
     for and is CUT, on the record: it needs person
     segmentation, which this stack does not carry, and
     bolting it on would risk the picture stuttering —
     the top-notch rule cuts it instead. */
  { id: "brighten", label: "Brighten",     kind: "grade",   css: "brightness(1.30) contrast(0.94) saturate(1.06)" },
  { id: "warm",    label: "Warm",          kind: "grade",   css: "sepia(0.34) saturate(1.32) contrast(1.06) brightness(1.04) hue-rotate(-12deg)" },
  { id: "sunlight",label: "Sunlight",      kind: "grade",   css: "sepia(0.44) saturate(1.42) contrast(1.05) brightness(1.07) hue-rotate(-16deg)" },
  { id: "cool",    label: "Cool",          kind: "grade",   css: "saturate(0.84) contrast(1.07) brightness(1.06) hue-rotate(8deg)" },
  { id: "vivid",   label: "Vivid",         kind: "grade",   css: "saturate(1.72) contrast(1.13) brightness(1.02)" },
  { id: "bw",      label: "Black & White", kind: "grade",   css: "grayscale(1) contrast(1.22) brightness(1.06)" },
  /* v3.8.0, second wave (Destin's word, Dec 22: "Do night
     vision filter and heat temp filter and more like
     that"): THE SENSOR LOOKS. The honesty rule rides with
     them, in the words on the filter sheet itself: these
     are LOOKS laid over the regular camera picture. The
     phone has NO heat sensor — the Heat Look colors the
     picture by light and dark, it does NOT measure
     temperature — and the Night Look is a brightened
     picture, not true night vision. They are named Looks,
     and the app never claims a reading.
     Night: a grade chain (free cost class) — real
     brightness gain, then the classic green.
     Heat: kind "lut" — every pixel's light-or-dark is
     mapped through the thermal palette (black/purple ->
     red -> orange -> yellow -> white) in the pump. It is
     the one per-pixel look; the pump's own governor steps
     the picture down a rung if the drawing ever eats the
     frame budget, and a busy frame is skipped, never
     queued — the look gets lighter before it gets choppy.
     White-Hot: the same family by grade — light-or-dark
     as black-to-white with the contrast stretched.
     Outline: kind "edge" — the picture differenced
     against itself shifted two pixels: flat areas fall
     black, edges light up. Three GPU draws, the same
     class as Clean Up's two passes. (A true Sobel edge
     trace was CUT: ~9x the Heat Look's per-frame cost,
     the governor would shrink it to a stamp first.) */
  { id: "night",   label: "Night Look",    kind: "grade",   css: "brightness(1.45) contrast(1.05) sepia(1) hue-rotate(58deg) saturate(2.6)" },
  { id: "heat",    label: "Heat Look",     kind: "lut",     lut: "heat",
    css: "saturate(2.4) hue-rotate(-28deg) contrast(1.18) brightness(1.05)" },
  { id: "whitehot", label: "White-Hot",    kind: "grade",   css: "grayscale(1) contrast(1.38) brightness(1.12)" },
  { id: "outline", label: "Outline",       kind: "edge",    css: "contrast(1.06) brightness(1.03)" },
  { id: "cowboy",  label: "Cowboy",        kind: "overlay", art: "cowboy",
    css: "sepia(0.22) saturate(1.25) contrast(1.05) brightness(1.04) hue-rotate(-10deg)" },
  { id: "hardhat", label: "Hard Hat",      kind: "overlay", art: "hardhat",
    css: "contrast(1.06) brightness(1.04) saturate(1.08)" },
  /* v4.0.0: THE SIGNAL LOOKS — kind "live", fam "signal".
     Each is driven by one real sense of the phone (its
     dyn), read live by the Drivers engine below. The css
     here is only the look's resting face — what the picker
     chip wears and what a preview-only door can show; the
     pump computes the true frame-by-frame look from the
     reading itself. Dark Sense Auto is the family's one
     self-adjusting look, and it is a switch he turns on:
     picking it IS the switch, its name says AUTO, and
     picking None turns it off like any other look. */
  { id: "voiceglow", label: "Voice Glow",   kind: "live", dyn: "mic",     fam: "signal",
    css: "brightness(1.05) saturate(1.10)" },
  { id: "signal",    label: "Signal Look",  kind: "live", dyn: "signal",  fam: "signal",
    css: "brightness(1.04) contrast(1.04) saturate(1.06)" },
  { id: "motion",    label: "Motion Look",  kind: "live", dyn: "motion",  fam: "signal",
    css: "brightness(1.04) saturate(1.08)" },
  { id: "compass",   label: "Compass Tint", kind: "live", dyn: "heading", fam: "signal",
    css: "sepia(0.18) saturate(1.12) brightness(1.03)" },
  { id: "darkauto",  label: "Dark Sense Auto", kind: "live", dyn: "dark", fam: "signal", auto: true,
    css: "brightness(1.10) contrast(0.98)" },
  { id: "steady",    label: "Steady Shot",  kind: "live", dyn: "steady",  fam: "signal",
    css: "brightness(1.03) saturate(1.05)" }
];
/* the v3.4 names keep working wherever they were written
   down: Golden Hour is Sunlight now, Studio folded into
   Clean Up */
var FILTER_ALIAS = { golden: "sunlight", studio: "clean" };
/* The Heat Look's palette, built once: 256 shades of
   light-or-dark mapped black -> purple -> red -> orange
   -> yellow -> white, the classic thermal ramp. A LOOK
   table — it reads the picture's brightness, never a
   temperature, because the camera cannot see heat. */
var HEAT_LUT = (function(){
  var stops = [
    [0.00,   0,   0,   0], [0.20,  59,  15,  79],
    [0.40, 163,  19,  60], [0.55, 208,   0,   0],
    [0.70, 255, 109,   0], [0.85, 255, 183,   0],
    [1.00, 255, 255, 255]
  ];
  var r = new Uint8Array(256), g = new Uint8Array(256), b = new Uint8Array(256);
  for (var i = 0; i < 256; i++) {
    var x = i / 255, s = 0;
    while (s < stops.length - 2 && x > stops[s + 1][0]) s++;
    var a = stops[s], c = stops[s + 1];
    var t = (x - a[0]) / Math.max(0.0001, c[0] - a[0]);
    r[i] = Math.round(a[1] + (c[1] - a[1]) * t);
    g[i] = Math.round(a[2] + (c[2] - a[2]) * t);
    b[i] = Math.round(a[3] + (c[3] - a[3]) * t);
  }
  return { r: r, g: g, b: b };
})();
/* Smart step-down rungs for the filter pump (v3.4): if a
   phone cannot hold the full picture through the filter,
   the canvas steps down these scales — the SAME look (the
   same curve), lighter math — and the state event says so
   (stepped:true) so the screen can speak plainly. */
var FILTER_SCALES = [1, 0.75, 0.5];
function filterById(id){
  if (FILTER_ALIAS[id]) id = FILTER_ALIAS[id];
  for (var i = 0; i < FILTERS.length; i++) if (FILTERS[i].id === id) return FILTERS[i];
  return FILTERS[0];
}

/* ---------- SIGNAL LOOKS drivers (v4.0.0) ----------
   The senses a Signal Look runs on. Each driver value is
   a REAL reading off this phone, or null — and null is a
   word, not a zero: a look whose sense cannot be read
   says CAN'T TELL out loud (a "canttell" state) and turns
   itself off rather than run on a made-up number.
   - mic:     the loudness of his own voice, tapped off
              the call's own microphone stream (a WebAudio
              meter — it listens to the level, records
              nothing, and closes with the look).
   - motion:  how hard the phone is moving, off the motion
              sensor; roll is the phone's lean off the
              gravity line, the same event's other half.
   - heading: which way the phone faces, off the compass
              events (the iPhone's own heading where it
              offers one, the alpha needle everywhere else).
   - dark:    how dark the room is — the light sensor
              where the phone has one, else the camera's
              own picture measured small and often (a real
              read of the room's light, through the lens).
   - signal:  how strong the road under the call is. In
              the app, the DDApp bridge hands over the
              phone's real Wi-Fi / cell strength in dBm.
              On the web door, the browser's connection
              report (its own honest summary — kind and
              speed, never a fake dBm). Neither: CAN'T TELL.
   One call can be live at a time in this engine, so the
   drivers serve the one active look: use() starts what
   the look needs, stopAll() lets every sense go. */
/* pure driver math — the node checks run these exact
   functions on made-up readings */
function sigQualityWifi(dbm){
  if (typeof dbm !== "number" || isNaN(dbm)) return null;
  var q = (dbm + 90) / 45;                 /* -90 dBm -> 0, -45 dBm -> 1 */
  return q < 0 ? 0 : q > 1 ? 1 : q;
}
function sigQualityCell(dbm){
  if (typeof dbm !== "number" || isNaN(dbm)) return null;
  var q = (dbm + 125) / 50;                /* -125 dBm -> 0, -75 dBm -> 1 */
  return q < 0 ? 0 : q > 1 ? 1 : q;
}
function sigQualityFromConn(c){
  if (!c || !c.effectiveType) return null;
  var base = { "slow-2g": 0.08, "2g": 0.25, "3g": 0.50, "4g": 0.85 };
  var q = base[c.effectiveType];
  if (q == null) return null;
  if (typeof c.downlink === "number" && c.downlink > 0)
    q = q * 0.6 + Math.min(1, c.downlink / 10) * 0.4;
  return q < 0.03 ? 0.03 : q > 1 ? 1 : q;
}
function tintForHeading(h){
  if (typeof h !== "number" || isNaN(h)) return null;
  var w = Math.cos(h * Math.PI / 180);     /* +1 facing north, -1 facing south */
  return { warm: w, sepia: Math.max(0, w) * 0.38,
           hue: -16 * w, sat: 1.10 + Math.abs(w) * 0.06 };
}
function darkLift(d){
  if (typeof d !== "number" || isNaN(d)) return 1;
  if (d < 0) d = 0; if (d > 1) d = 1;
  return 1 + d * 0.55;                     /* a dark room lifts the picture up to +55% */
}
var DRV_NEEDS = { mic: ["mic"], signal: ["signal"], motion: ["motion"],
                  heading: ["heading"], dark: ["dark"], steady: ["motion", "heading"] };
var DRV_NAMES = { mic: "your voice", signal: "your signal",
                  motion: "how the phone moves", heading: "which way you face",
                  dark: "the light in the room", steady: "the phone's lean" };
var Drivers = {
  v: { mic: null, motion: null, roll: null, dark: null, signal: null, heading: null },
  raw: { signalDbm: null, signalKind: "" },
  src: {}, forCall: null, forFilter: null, watch: null,
  darkAlsAt: 0, darkCamAt: 0, darkRoad: "", darkCv: null, darkCx: null,
  driveWord: function(dyn){
    var v = Drivers.v;
    if (dyn === "mic")
      return v.mic == null ? "CAN'T TELL" :
        v.mic > 0.55 ? "your voice is loud right now" :
        v.mic > 0.22 ? "your voice is mid right now" : "your voice is quiet right now";
    if (dyn === "signal") {
      if (Drivers.raw.signalDbm != null)
        return Drivers.raw.signalKind + " at " + Drivers.raw.signalDbm + " dBm";
      return v.signal == null ? "CAN'T TELL" :
        "this connection at about " + Math.round(v.signal * 100) + " of 100";
    }
    if (dyn === "motion")
      return v.motion == null ? "CAN'T TELL" :
        v.motion > 0.6 ? "moving hard" : v.motion > 0.22 ? "moving" : "holding still";
    if (dyn === "heading")
      return v.heading == null ? "CAN'T TELL" : "facing " + Math.round(v.heading) + "°";
    if (dyn === "dark")
      return v.dark == null ? "CAN'T TELL" :
        v.dark > 0.66 ? "a dark room" : v.dark > 0.33 ? "a dim room" : "a bright room";
    if (dyn === "steady")
      return v.roll == null ? "CAN'T TELL" : "leaning " + Math.round(v.roll) + "°";
    return "";
  },
  /* the camera road for the dark driver: measure the
     room's light off the pump's own picture, small and
     throttled — only while the light sensor is silent */
  noteDarkFrame: function(vid){
    var now = Date.now();
    if (Drivers.darkAlsAt && now - Drivers.darkAlsAt < 2500) return;
    if (Drivers.darkCamAt && now - Drivers.darkCamAt < 500) return;
    Drivers.darkCamAt = now;
    try {
      if (!Drivers.darkCv) {
        Drivers.darkCv = document.createElement("canvas");
        Drivers.darkCv.width = 16; Drivers.darkCv.height = 16;
        Drivers.darkCx = Drivers.darkCv.getContext("2d", { willReadFrequently: true });
      }
      var c = Drivers.darkCx; if (!c || !vid || vid.readyState < 2) return;
      c.drawImage(vid, 0, 0, 16, 16);
      var img = c.getImageData(0, 0, 16, 16).data, sum = 0;
      for (var i = 0; i < img.length; i += 4)
        sum += (img[i] * 77 + img[i + 1] * 150 + img[i + 2] * 29) >> 8;
      var avg = sum / (img.length / 4);
      var d = 1 - Math.min(1, avg / 165);
      Drivers.v.dark = (Drivers.v.dark == null) ? d : Drivers.v.dark * 0.65 + d * 0.35;
      Drivers.darkRoad = "the camera's own light";
    } catch(e){}
  },
  use: function(call, f){
    Drivers.stopAll();
    if (!call || !f || f.kind !== "live") return;
    Drivers.forCall = call; Drivers.forFilter = f;
    drvAskMotionOk();
    var needs = DRV_NEEDS[f.dyn] || [f.dyn];
    for (var i = 0; i < needs.length; i++) drvStart(needs[i], call);
    var dyn = f.dyn, fid = f.id;
    Drivers.watch = setTimeout(function(){
      Drivers.watch = null;
      if (Drivers.forCall !== call || !call.activeFilter || call.activeFilter.id !== fid) return;
      var val = (dyn === "steady") ? Drivers.v.roll : Drivers.v[dyn];
      if (val == null) {
        /* the sense never spoke: say so, and hand him
           back his plain face — never a look running
           on nothing */
        call.setState("canttell", { driver: dyn, label: f.label,
          driveName: DRV_NAMES[dyn] || "that sense" });
        call.setFilter("none");
      }
    }, 2400);
  },
  syncTo: function(call, f){
    if (f && f.kind === "live") Drivers.use(call, f);
    else Drivers.stopAll();
  },
  stopAll: function(){
    if (Drivers.watch) { clearTimeout(Drivers.watch); Drivers.watch = null; }
    for (var k in Drivers.src) {
      try { Drivers.src[k].stop(); } catch(e){}
    }
    Drivers.src = {};
    Drivers.v = { mic: null, motion: null, roll: null, dark: null, signal: null, heading: null };
    Drivers.raw = { signalDbm: null, signalKind: "" };
    Drivers.forCall = null; Drivers.forFilter = null;
    Drivers.darkAlsAt = 0; Drivers.darkCamAt = 0; Drivers.darkRoad = "";
  }
};
function drvAskMotionOk(){
  /* the iPhone doors ask by name; the ask rides the
     picker's own tap, which is the gesture they demand */
  try {
    if (window.DeviceMotionEvent && typeof window.DeviceMotionEvent.requestPermission === "function")
      window.DeviceMotionEvent.requestPermission().catch(function(){});
    if (window.DeviceOrientationEvent && typeof window.DeviceOrientationEvent.requestPermission === "function")
      window.DeviceOrientationEvent.requestPermission().catch(function(){});
  } catch(e){}
}
function drvStart(name, call){
  if (Drivers.src[name]) return;
  if (name === "mic") {
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC || !call.stream || !call.stream.getAudioTracks ||
          !call.stream.getAudioTracks().length) return;
      var ctx = new AC();
      var srcNode = ctx.createMediaStreamSource(call.stream);
      var an = ctx.createAnalyser(); an.fftSize = 512;
      srcNode.connect(an);
      var buf = new Float32Array(an.fftSize);
      var timer = setInterval(function(){
        try {
          an.getFloatTimeDomainData(buf);
          var sum = 0;
          for (var i = 0; i < buf.length; i++) sum += buf[i] * buf[i];
          var lvl = Math.min(1, Math.sqrt(sum / buf.length) * 3.4);
          Drivers.v.mic = (Drivers.v.mic == null) ? lvl : Drivers.v.mic * 0.55 + lvl * 0.45;
        } catch(e){}
      }, 90);
      if (ctx.resume) ctx.resume();
      Drivers.src.mic = { stop: function(){
        clearInterval(timer);
        try { srcNode.disconnect(); } catch(e){}
        try { ctx.close(); } catch(e){}
      } };
    } catch(e){}
    return;
  }
  if (name === "motion") {
    if (!window.DeviceMotionEvent) return;
    var hm = function(ev){
      var a = ev.accelerationIncludingGravity;
      if (!a || a.x == null || a.y == null || a.z == null) return;
      var mag = Math.sqrt(a.x * a.x + a.y * a.y + a.z * a.z);
      var dev = Math.abs(mag - 9.81) / 9.81;
      var rr = 0;
      if (ev.rotationRate)
        rr = (Math.abs(ev.rotationRate.alpha || 0) + Math.abs(ev.rotationRate.beta || 0) +
              Math.abs(ev.rotationRate.gamma || 0)) / 270;
      var m = Math.min(1.6, dev * 1.6 + rr);
      Drivers.v.motion = (Drivers.v.motion == null) ? m : Drivers.v.motion * 0.6 + m * 0.4;
      /* the lean: gravity's line through the phone's own
         frame — how far the top of the phone tips from
         straight up, in degrees */
      var roll = Math.atan2(-a.x, a.y) * 180 / Math.PI;
      Drivers.v.roll = (Drivers.v.roll == null) ? roll : Drivers.v.roll * 0.7 + roll * 0.3;
    };
    window.addEventListener("devicemotion", hm);
    Drivers.src.motion = { stop: function(){ window.removeEventListener("devicemotion", hm); } };
    return;
  }
  if (name === "heading") {
    if (!window.DeviceOrientationEvent) return;
    var ho = function(ev){
      var hd = null;
      if (typeof ev.webkitCompassHeading === "number") hd = ev.webkitCompassHeading;
      else if (ev.alpha != null) hd = (360 - ev.alpha) % 360;
      if (hd != null && !isNaN(hd)) Drivers.v.heading = hd;
      /* Steady Shot's second road to the lean: the
         left-right tilt the compass events carry */
      if (Drivers.v.roll == null && ev.gamma != null && !isNaN(ev.gamma))
        Drivers.v.roll = ev.gamma;
    };
    window.addEventListener("deviceorientation", ho);
    Drivers.src.heading = { stop: function(){ window.removeEventListener("deviceorientation", ho); } };
    return;
  }
  if (name === "dark") {
    /* the light sensor where the phone offers one; the
       camera road (noteDarkFrame, fed by the pump) is
       the fallback and needs no starter at all */
    try {
      if (typeof window.AmbientLightSensor === "function") {
        var s = new window.AmbientLightSensor({ frequency: 2 });
        s.onreading = function(){
          if (typeof s.illuminance === "number") {
            var d = 1 - Math.min(1, Math.log10(s.illuminance + 1) / 3);
            Drivers.v.dark = (Drivers.v.dark == null) ? d : Drivers.v.dark * 0.6 + d * 0.4;
            Drivers.darkAlsAt = Date.now();
            Drivers.darkRoad = "the light sensor";
          }
        };
        s.onerror = function(){};
        s.start();
        Drivers.src.dark = { stop: function(){ try { s.stop(); } catch(e){} } };
      }
    } catch(e){}
    return;
  }
  if (name === "signal") {
    var read = function(){
      var got = false;
      try {
        if (window.DDApp && typeof window.DDApp.getSignal === "function") {
          var o = JSON.parse(window.DDApp.getSignal() || "{}"), qs = [];
          var qw = sigQualityWifi(o.wifi), qc = sigQualityCell(o.cell);
          if (qw != null) qs.push(qw);
          if (qc != null) qs.push(qc);
          if (qs.length) {
            var q = Math.max.apply(null, qs);
            Drivers.v.signal = (Drivers.v.signal == null) ? q : Drivers.v.signal * 0.5 + q * 0.5;
            if (typeof o.wifi === "number") { Drivers.raw.signalDbm = o.wifi; Drivers.raw.signalKind = "Wi-Fi"; }
            else if (typeof o.cell === "number") { Drivers.raw.signalDbm = o.cell; Drivers.raw.signalKind = "Cell"; }
            got = true;
          }
        }
      } catch(e){}
      if (!got) {
        var c = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
        var q2 = sigQualityFromConn(c);
        if (q2 != null) {
          Drivers.v.signal = (Drivers.v.signal == null) ? q2 : Drivers.v.signal * 0.5 + q2 * 0.5;
          Drivers.raw.signalDbm = null; Drivers.raw.signalKind = "";
        }
      }
    };
    read();
    var t = setInterval(read, 2000);
    Drivers.src.signal = { stop: function(){ clearInterval(t); } };
    return;
  }
}
/* One Signal Look frame. The base picture is drawn with
   a look computed from the LIVE reading; everything here
   is a handful of canvas moves — no per-pixel work — so
   the pump's own governor still rules the frame budget,
   and a busy frame is skipped, never queued. */
function drawLive(self, af, vid, ctx, W, H){
  var canvas = ctx.canvas, dyn = af.dyn;
  function plain(css){
    try { ctx.filter = css; } catch(e){}
    ctx.globalAlpha = 1;
    ctx.drawImage(vid, 0, 0, W, H);
    try { ctx.filter = "none"; } catch(e){}
  }
  if (dyn === "mic") {
    var g = (Drivers.v.mic == null) ? 0 : Drivers.v.mic;
    if (g > 0.02) {
      var sc = 1 + g * 0.03;
      try { ctx.filter = "brightness(" + (1.03 + g * 0.22).toFixed(3) +
             ") saturate(" + (1.06 + g * 0.15).toFixed(3) + ")"; } catch(e){}
      ctx.globalAlpha = 1;
      ctx.save(); ctx.translate(W / 2, H / 2); ctx.scale(sc, sc);
      ctx.drawImage(vid, -W / 2, -H / 2, W, H); ctx.restore();
      try { ctx.filter = "none"; } catch(e){}
    } else plain(af.css);
    if (g > 0.03) {
      /* the glow pools at the edges as his voice rises */
      if (!self.glowGrad || self.glowW !== W || self.glowH !== H) {
        var gr = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.42,
                                          W / 2, H / 2, Math.max(W, H) * 0.72);
        gr.addColorStop(0, "rgba(255,190,90,0)");
        gr.addColorStop(1, "rgba(255,190,90,0.55)");
        self.glowGrad = gr; self.glowW = W; self.glowH = H;
      }
      ctx.globalAlpha = g * 0.55;
      ctx.fillStyle = self.glowGrad;
      ctx.fillRect(0, 0, W, H);
      ctx.globalAlpha = 1;
    }
    return;
  }
  if (dyn === "signal") {
    var q = Drivers.v.signal;
    if (q == null) { plain(af.css); return; }
    var rough = 1 - q;
    if (rough <= 0.18) { plain("brightness(1.05) contrast(1.05) saturate(1.08)"); return; }
    try { ctx.filter = "saturate(" + (1 - rough * 0.55).toFixed(3) +
           ") contrast(" + (1 + rough * 0.12).toFixed(3) +
           ") brightness(" + (1 - rough * 0.05).toFixed(3) + ")"; } catch(e){}
    ctx.globalAlpha = 1;
    ctx.drawImage(vid, 0, 0, W, H);
    try { ctx.filter = "none"; } catch(e){}
    self.sigFrame = (self.sigFrame || 0) + 1;
    /* a torn slice when the road is truly rough — the
       old-broadcast tear, laid on by the real reading */
    if (rough > 0.5 && (self.sigFrame % 41) < 2) {
      var sy = Math.floor(H * (0.2 + 0.6 * ((self.sigFrame * 37) % 10) / 10));
      var sh = Math.max(4, Math.floor(H * 0.06));
      var off = Math.round((rough - 0.4) * 26) * ((self.sigFrame % 2) ? 1 : -1);
      ctx.drawImage(canvas, 0, sy, W, sh, off, sy, W, sh);
    }
    if (self.sigFrame % 3 === 0 || !self.noiseCanvas) {
      if (!self.noiseCanvas) {
        self.noiseCanvas = document.createElement("canvas");
        self.noiseCanvas.width = 144; self.noiseCanvas.height = 81;
        self.noiseCtx = self.noiseCanvas.getContext("2d");
      }
      var nc = self.noiseCtx, nimg = nc.createImageData(144, 81), nd = nimg.data;
      for (var ni = 0; ni < nd.length; ni += 4) {
        var nv = (Math.random() * 255) | 0;
        nd[ni] = nv; nd[ni + 1] = nv; nd[ni + 2] = nv; nd[ni + 3] = 255;
      }
      nc.putImageData(nimg, 0, 0);
    }
    ctx.globalAlpha = rough * 0.32;
    ctx.drawImage(self.noiseCanvas, 0, 0, W, H);
    ctx.globalAlpha = 1;
    if (!self.scanCanvas || self.scanW !== W || self.scanH !== H) {
      self.scanCanvas = document.createElement("canvas");
      self.scanCanvas.width = W; self.scanCanvas.height = H;
      var sx = self.scanCanvas.getContext("2d");
      sx.clearRect(0, 0, W, H);
      sx.fillStyle = "rgba(0,0,0,0.55)";
      for (var yy = 0; yy < H; yy += 3) sx.fillRect(0, yy, W, 1);
      self.scanW = W; self.scanH = H;
    }
    ctx.globalAlpha = rough * 0.30;
    ctx.drawImage(self.scanCanvas, 0, 0);
    ctx.globalAlpha = 1;
    return;
  }
  if (dyn === "motion") {
    var m = (Drivers.v.motion == null) ? 0 : Drivers.v.motion;
    if (m < 0.25) {
      /* still hands: a calm, steady glow — the picture
         sits settled, like a camera on a tripod */
      plain("brightness(1.05) saturate(1.08)");
      if (!self.glowGrad || self.glowW !== W || self.glowH !== H) {
        var gr2 = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.42,
                                           W / 2, H / 2, Math.max(W, H) * 0.72);
        gr2.addColorStop(0, "rgba(255,190,90,0)");
        gr2.addColorStop(1, "rgba(255,190,90,0.55)");
        self.glowGrad = gr2; self.glowW = W; self.glowH = H;
      }
      ctx.globalAlpha = 0.10;
      ctx.fillStyle = self.glowGrad;
      ctx.fillRect(0, 0, W, H);
      ctx.globalAlpha = 1;
      return;
    }
    /* a hard shake tears the picture into bands that
       jump — the harder the shake, the wider the jump */
    var j = Math.min(1, (m - 0.25) / 0.9);
    var bands = 6, bh = Math.ceil(H / bands);
    try { ctx.filter = "saturate(" + (1 + j * 0.3).toFixed(3) +
           ") contrast(" + (1 + j * 0.08).toFixed(3) + ")"; } catch(e){}
    ctx.globalAlpha = 1;
    for (var bi = 0; bi < bands; bi++) {
      var off2 = Math.round(Math.sin((self.pumpFrames + bi * 7) * 1.7) * j * 16);
      ctx.drawImage(vid, 0, bi * bh, W, bh, off2, bi * bh, W, bh);
    }
    try { ctx.filter = "none"; } catch(e){}
    return;
  }
  if (dyn === "heading") {
    var t = tintForHeading(Drivers.v.heading);
    if (!t) { plain(af.css); return; }
    plain("brightness(1.03) sepia(" + t.sepia.toFixed(3) +
          ") hue-rotate(" + t.hue.toFixed(1) + "deg) saturate(" + t.sat.toFixed(3) + ")");
    return;
  }
  if (dyn === "dark") {
    Drivers.noteDarkFrame(vid);
    var d = (Drivers.v.dark == null) ? 0 : Drivers.v.dark;
    plain("brightness(" + darkLift(d).toFixed(3) +
          ") contrast(" + (1 - d * 0.07).toFixed(3) +
          ") saturate(" + (1 + d * 0.05).toFixed(3) + ")");
    return;
  }
  if (dyn === "steady") {
    /* the picture turns AGAINST the phone's lean, a
       little past level never — clamped at 12 degrees,
       and the frame swells a touch so the corners
       never show. The lean it reads is the gravity
       line's own number, never a guess. */
    var roll = Drivers.v.roll;
    var ang = (roll == null) ? 0 : Math.max(-12, Math.min(12, -roll));
    try { ctx.filter = af.css; } catch(e){}
    ctx.globalAlpha = 1;
    if (ang) {
      var scs = 1.03 + Math.abs(ang) * 0.012;
      ctx.save();
      ctx.translate(W / 2, H / 2);
      ctx.rotate(ang * Math.PI / 180);
      ctx.scale(scs, scs);
      ctx.drawImage(vid, -W / 2, -H / 2, W, H);
      ctx.restore();
    } else ctx.drawImage(vid, 0, 0, W, H);
    try { ctx.filter = "none"; } catch(e){}
    return;
  }
  plain(af.css);
}

/* ---------- face tracking (v3.5.6) ----------
   The overlay filters (Cowboy, Hard Hat) need the face —
   where it is, how big, how it tilts — many times a second,
   and STEADY: a hat that jitters reads broken even when it
   is right. Two finders, one smoother:
   - Finder one: the phone's own face finder (the FaceDetector
     shape-detection door) where this browser/WebView has it.
     It hands back a box, and on many phones the eyes too —
     the eyes give the tilt, so the hat leans when he leans.
   - Finder two: a skin-tone tracker that runs anywhere a
     canvas does. It reads a small copy of the picture, finds
     the biggest patch of skin near where the face was last,
     and calls that the face. The light is measured first and
     the test is done on the brightened numbers, so a dim
     room or golden-hour glare does not lose the face.
   Both finders only LOOK about nine times a second, on a
   small picture — cheap. What the pump draws from is the
   SMOOTHER (one-euro: still when he is still, quick when he
   moves), run at the full frame rate, so the art glides
   between looks and never snaps. A face not seen for a
   breath is held, then the art fades out soft; a face found
   again fades back in. Nothing here ever touches the
   outgoing track's direction — the picture is never flipped. */
function oeAlpha(cutoff, dt){
  var tau = 1 / (2 * Math.PI * cutoff);
  return 1 / (1 + tau / dt);
}
function OneEuro(minCutoff, beta){
  this.minCutoff = minCutoff; this.beta = beta;
  this.xPrev = null; this.dxPrev = 0; this.tPrev = 0;
}
OneEuro.prototype.reset = function(){ this.xPrev = null; this.dxPrev = 0; this.tPrev = 0; };
OneEuro.prototype.filter = function(x, t){
  if (this.xPrev === null) { this.xPrev = x; this.tPrev = t; return x; }
  var dt = (t - this.tPrev) / 1000;
  if (!(dt > 0)) dt = 1 / 60;
  if (dt > 0.25) { this.xPrev = x; this.dxPrev = 0; this.tPrev = t; return x; }
  this.tPrev = t;
  var dx = (x - this.xPrev) / dt;
  var aD = oeAlpha(1.0, dt);
  var dxHat = aD * dx + (1 - aD) * this.dxPrev;
  this.dxPrev = dxHat;
  var a = oeAlpha(this.minCutoff + this.beta * Math.abs(dxHat), dt);
  var out = a * x + (1 - a) * this.xPrev;
  this.xPrev = out;
  return out;
};
/* The skin finder: ImageData of a small frame in, a face box
   {x, y, w, h} in frame fractions out (or null). Pure math —
   the node checks run this exact function on made-up frames. */
function skinFaceBox(img, w, h, prevCx, prevCy){
  var d = img.data, n = w * h, i;
  /* measure the light; test on brightened numbers so a dim
     room still finds skin (ratios barely move, floors do) */
  var lumSum = 0;
  for (i = 0; i < n; i++) lumSum += (d[i * 4] * 3 + d[i * 4 + 1] * 6 + d[i * 4 + 2]) / 10;
  var lum = lumSum / n;
  var gain = lum > 1 ? Math.min(2.4, Math.max(1, 112 / lum)) : 1;
  var mask = new Uint8Array(n);
  for (i = 0; i < n; i++){
    var r0 = d[i * 4], g0 = d[i * 4 + 1], b0 = d[i * 4 + 2];
    var sum = r0 + g0 + b0;
    if (sum < 30) continue;                       /* near-black is not a face */
    /* the test runs on CHROMA — each colour's share of the
       pixel — which does not move when the light does, so a
       dim room and a bright one read the same. (The first
       cut scaled the colours themselves, which bent the
       colour math and lost bright faces entirely; the node
       checks caught it.) The gain is only a floor, so
       darkness alone cannot fake skin. */
    var rn = r0 / sum, gn = g0 / sum;
    var mx = Math.max(r0, g0, b0), mn = Math.min(r0, g0, b0);
    if (r0 * gain > 55 && rn >= 0.35 && rn <= 0.56 && gn >= 0.27 && gn <= 0.41 &&
        r0 >= g0 && g0 >= b0 - 6 && (mx - mn) >= 14 && (r0 - g0) >= 8)
      mask[i] = 1;
  }
  /* denoise: a lone speck is not skin — keep a pixel only if
     at least two of its four neighbours are skin too */
  var clean = new Uint8Array(n);
  for (var y = 1; y < h - 1; y++) for (var x = 1; x < w - 1; x++){
    var j = y * w + x;
    if (mask[j] && (mask[j - 1] + mask[j + 1] + mask[j - w] + mask[j + w]) >= 2) clean[j] = 1;
  }
  /* largest patch of skin; a patch near the last face wins
     ties, so a hand or a wood wall does not steal the hat */
  var seen = new Uint8Array(n), best = null, stack = [];
  for (i = 0; i < n; i++){
    if (!clean[i] || seen[i]) continue;
    var area = 0, minX = w, maxX = 0, minY = h, maxY = 0;
    stack.length = 0; stack.push(i); seen[i] = 1;
    while (stack.length){
      var p = stack.pop(), px = p % w, py = (p / w) | 0;
      area++;
      if (px < minX) minX = px; if (px > maxX) maxX = px;
      if (py < minY) minY = py; if (py > maxY) maxY = py;
      if (px > 0     && clean[p - 1] && !seen[p - 1]) { seen[p - 1] = 1; stack.push(p - 1); }
      if (px < w - 1 && clean[p + 1] && !seen[p + 1]) { seen[p + 1] = 1; stack.push(p + 1); }
      if (py > 0     && clean[p - w] && !seen[p - w]) { seen[p - w] = 1; stack.push(p - w); }
      if (py < h - 1 && clean[p + w] && !seen[p + w]) { seen[p + w] = 1; stack.push(p + w); }
    }
    if (area < n * 0.02) continue;               /* a speck, not a face */
    var bw = maxX - minX + 1, bh = maxY - minY + 1;
    if (bw * bh > n * 0.9) continue;             /* the whole frame is not a face */
    /* a face on a call never fills the frame edge to edge:
       a patch hugging three or more edges is the room
       itself wearing the light's colour, not a face — call
       it nothing rather than pin the hat on the wall */
    var edges = (minX <= 0 ? 1 : 0) + (maxX >= w - 1 ? 1 : 0) +
                (minY <= 0 ? 1 : 0) + (maxY >= h - 1 ? 1 : 0);
    if (edges >= 3) continue;
    var ccx = (minX + maxX + 1) / 2 / w, ccy = (minY + maxY + 1) / 2 / h;
    var score = area;
    if (prevCx !== null && prevCx !== undefined) {
      var ddx = ccx - prevCx, ddy = ccy - prevCy;
      score = area / (1 + 6 * Math.sqrt(ddx * ddx + ddy * ddy));
    }
    if (!best || score > best.score)
      best = { score: score, x: minX / w, y: minY / h, w: bw / w, h: bh / h };
  }
  if (!best) return null;
  /* a skin patch runs long when the neck joins in — a face
     is never much taller than wide; trim the extra off the
     bottom, and give the box a breath of width for the hair */
  if (best.h > best.w * 1.45) best.h = best.w * 1.45;
  var grow = best.w * 0.05;
  best.x = Math.max(0, best.x - grow); best.w = Math.min(1 - best.x, best.w + grow * 2);
  return best;
}
function FaceTracker(){
  this.video = null; this.timer = null; this.onFound = null;
  this.aCanvas = null; this.aCtx = null;
  this.detector = null; this.detectorDead = false;
  this.raw = null; this.rawAt = 0; this.found = false;
  this.fx = {
    cx: new OneEuro(1.5, 0.02), cy: new OneEuro(1.5, 0.02),
    w:  new OneEuro(1.2, 0.01), h:  new OneEuro(1.2, 0.01),
    ang: new OneEuro(2.0, 0.01)
  };
}
FaceTracker.prototype.start = function(video, onFound){
  this.stop();
  this.video = video || null;
  this.onFound = onFound || null;
  if (!this.video) return;
  var self = this;
  this.timer = setInterval(function(){ self.detect(); }, 110);
  self.detect();
};
FaceTracker.prototype.stop = function(){
  if (this.timer) { clearInterval(this.timer); this.timer = null; }
  this.video = null; this.raw = null; this.rawAt = 0;
  if (this.found) { this.found = false; if (this.onFound) this.onFound(false); }
  this.onFound = null;
  for (var k in this.fx) this.fx[k].reset();
};
FaceTracker.prototype.noteRaw = function(box, ang){
  /* box in fractions; ang in radians (0 when unknown) */
  this.raw = { cx: box.x + box.w / 2, cy: box.y + box.h / 2, w: box.w, h: box.h, ang: ang || 0 };
  this.rawAt = Date.now();
  if (!this.found) { this.found = true; if (this.onFound) this.onFound(true); }
};
FaceTracker.prototype.detect = function(){
  var vid = this.video;
  if (!vid || vid.readyState < 2 || !vid.videoWidth) return;
  var self = this;
  if (!this.aCanvas) {
    try { this.aCanvas = document.createElement("canvas"); this.aCtx = this.aCanvas.getContext("2d", { willReadFrequently: true }); }
    catch(e){ return; }
    if (!this.aCtx) return;
  }
  var AW = 144, AH = Math.max(2, Math.round(AW * vid.videoHeight / vid.videoWidth));
  if (this.aCanvas.width !== AW || this.aCanvas.height !== AH) {
    this.aCanvas.width = AW; this.aCanvas.height = AH;
  }
  try { this.aCtx.drawImage(vid, 0, 0, AW, AH); } catch(e){ return; }
  if (!this.detector && !this.detectorDead && typeof FaceDetector !== "undefined") {
    try { this.detector = new FaceDetector({ fastMode: false, maxDetectedFaces: 1 }); }
    catch(e){ this.detectorDead = true; }
  }
  if (this.detector) {
    var prev = this.raw;
    this.detector.detect(this.aCanvas).then(function(faces){
      if (!self.video) return;                       /* stopped while looking */
      if (faces && faces.length) {
        var f = faces[0], bb = f.boundingBox, ang = 0, le = null, re = null;
        (f.landmarks || []).forEach(function(lm){
          if (lm.type === "leftEye" && lm.locations && lm.locations[0]) le = lm.locations[0];
          if (lm.type === "rightEye" && lm.locations && lm.locations[0]) re = lm.locations[0];
        });
        if (le && re) ang = Math.atan2(re.y - le.y, re.x - le.x);
        self.noteRaw({ x: bb.x / AW, y: bb.y / AH, w: bb.width / AW, h: bb.height / AH }, ang);
      } else if (prev && Date.now() - self.rawAt > 700) {
        /* the phone's finder sees nobody — let the skin
           tracker take a turn before the face is called lost */
        self.detectSkin();
      }
    }).catch(function(){
      self.detectorDead = true; self.detector = null;
      self.detectSkin();
    });
    return;
  }
  this.detectSkin();
};
FaceTracker.prototype.detectSkin = function(){
  var img = null;
  try { img = this.aCtx.getImageData(0, 0, this.aCanvas.width, this.aCanvas.height); }
  catch(e){ return; }
  var prev = this.raw;
  var box = skinFaceBox(img, this.aCanvas.width, this.aCanvas.height,
                        prev ? prev.cx : null, prev ? prev.cy : null);
  if (box) this.noteRaw(box, prev ? prev.ang : 0);
};
/* The smoothed face for this frame, or null. Carries an
   alpha: full while the face is seen, fading over the last
   breath after it is lost — the art rides the fade. */
FaceTracker.prototype.sample = function(now){
  if (!this.raw) return null;
  var age = now - this.rawAt;
  if (age > 900) {
    if (this.found) { this.found = false; if (this.onFound) this.onFound(false); }
    if (age > 4000) { this.raw = null; return null; }
  }
  var r = this.raw;
  return {
    cx: this.fx.cx.filter(r.cx, now), cy: this.fx.cy.filter(r.cy, now),
    w: this.fx.w.filter(r.w, now),    h: this.fx.h.filter(r.h, now),
    ang: this.fx.ang.filter(r.ang, now),
    alpha: age <= 250 ? 1 : Math.max(0, 1 - (age - 250) / 400)
  };
};

/* ---------- the overlay art (v3.5.6) ----------
   Drawn fresh every frame from the smoothed face — vector
   shapes, so the art is sharp at any picture size and costs
   no downloads. Soft shadow first, so the piece sits ON the
   head instead of floating over it; edges are the shapes'
   own curves, nothing is cut out of the picture, so there
   is no halo to bleed. */
function rr(ctx, x, y, w, h, r){
  if (w < 2 * r) r = w / 2; if (h < 2 * r) r = h / 2;
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
function drawShades(ctx, fw){
  var lw = fw * 0.40, lh = fw * 0.27, gap = fw * 0.07;
  var grad = ctx.createLinearGradient(0, -lh / 2, 0, lh / 2);
  grad.addColorStop(0, "#2A2E33"); grad.addColorStop(0.45, "#101216"); grad.addColorStop(1, "#1B1E22");
  ctx.fillStyle = grad;
  [-1, 1].forEach(function(s){
    var cx = s * (gap / 2 + lw / 2);
    rr(ctx, cx - lw / 2, -lh / 2, lw, lh, lh * 0.38); ctx.fill();
    /* the temple arm, running back toward the ear */
    ctx.strokeStyle = "#101216"; ctx.lineWidth = fw * 0.035; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(s * (gap / 2 + lw), -lh * 0.22);
    ctx.lineTo(s * fw * 0.54, -lh * 0.34); ctx.stroke();
    /* one soft shine streak per lens */
    ctx.save();
    rr(ctx, cx - lw / 2, -lh / 2, lw, lh, lh * 0.38); ctx.clip();
    ctx.strokeStyle = "rgba(255,255,255,0.28)"; ctx.lineWidth = fw * 0.05;
    ctx.beginPath(); ctx.moveTo(cx - lw * 0.30, lh * 0.42);
    ctx.lineTo(cx + lw * 0.05, -lh * 0.46); ctx.stroke();
    ctx.restore();
  });
  /* the bridge */
  ctx.strokeStyle = "#101216"; ctx.lineWidth = fw * 0.045;
  ctx.beginPath(); ctx.moveTo(-gap / 2 - fw * 0.01, -lh * 0.18);
  ctx.quadraticCurveTo(0, -lh * 0.34, gap / 2 + fw * 0.01, -lh * 0.18); ctx.stroke();
}
function drawCowboyHat(ctx, fw){
  /* soft shadow on the head, then the brim, then the crown */
  ctx.fillStyle = "rgba(0,0,0,0.16)";
  ctx.beginPath(); ctx.ellipse(0, fw * 0.055, fw * 0.80, fw * 0.13, 0, 0, Math.PI * 2); ctx.fill();
  var brim = ctx.createLinearGradient(0, -fw * 0.10, 0, fw * 0.10);
  brim.addColorStop(0, "#C08D4E"); brim.addColorStop(1, "#8A5A2B");
  ctx.fillStyle = brim;
  ctx.beginPath(); ctx.ellipse(0, 0, fw * 0.84, fw * 0.155, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "rgba(70,42,14,0.55)"; ctx.lineWidth = fw * 0.014;
  ctx.beginPath(); ctx.ellipse(0, 0, fw * 0.84, fw * 0.155, 0, 0, Math.PI * 2); ctx.stroke();
  var crown = ctx.createLinearGradient(0, -fw * 0.56, 0, fw * 0.02);
  crown.addColorStop(0, "#B98A4C"); crown.addColorStop(1, "#96662F");
  ctx.fillStyle = crown;
  ctx.beginPath();
  ctx.moveTo(-fw * 0.335, fw * 0.01);
  ctx.bezierCurveTo(-fw * 0.35, -fw * 0.34, -fw * 0.27, -fw * 0.50, -fw * 0.13, -fw * 0.53);
  ctx.quadraticCurveTo(0, -fw * 0.575, fw * 0.13, -fw * 0.53);
  ctx.bezierCurveTo(fw * 0.27, -fw * 0.50, fw * 0.35, -fw * 0.34, fw * 0.335, fw * 0.01);
  ctx.quadraticCurveTo(0, fw * 0.045, -fw * 0.335, fw * 0.01);
  ctx.closePath(); ctx.fill();
  /* the center dent */
  ctx.strokeStyle = "rgba(70,42,14,0.35)"; ctx.lineWidth = fw * 0.02;
  ctx.beginPath(); ctx.moveTo(0, -fw * 0.545);
  ctx.quadraticCurveTo(0, -fw * 0.44, 0, -fw * 0.30); ctx.stroke();
  /* the band */
  ctx.fillStyle = "#4A2C12";
  ctx.beginPath();
  ctx.moveTo(-fw * 0.338, -fw * 0.055);
  ctx.quadraticCurveTo(0, -fw * 0.02, fw * 0.338, -fw * 0.055);
  ctx.lineTo(fw * 0.335, fw * 0.012);
  ctx.quadraticCurveTo(0, fw * 0.048, -fw * 0.335, fw * 0.012);
  ctx.closePath(); ctx.fill();
}
function drawHardHat(ctx, fw){
  ctx.fillStyle = "rgba(0,0,0,0.15)";
  ctx.beginPath(); ctx.ellipse(0, fw * 0.075, fw * 0.66, fw * 0.10, 0, 0, Math.PI * 2); ctx.fill();
  var dome = ctx.createLinearGradient(0, -fw * 0.52, 0, fw * 0.03);
  dome.addColorStop(0, "#FFE066"); dome.addColorStop(0.6, "#FFD83D"); dome.addColorStop(1, "#F0B429");
  ctx.fillStyle = dome;
  ctx.beginPath();
  ctx.moveTo(-fw * 0.56, fw * 0.02);
  ctx.bezierCurveTo(-fw * 0.56, -fw * 0.36, -fw * 0.34, -fw * 0.52, 0, -fw * 0.52);
  ctx.bezierCurveTo(fw * 0.34, -fw * 0.52, fw * 0.56, -fw * 0.36, fw * 0.56, fw * 0.02);
  ctx.quadraticCurveTo(0, fw * 0.055, -fw * 0.56, fw * 0.02);
  ctx.closePath(); ctx.fill();
  /* the ridge down the middle */
  ctx.fillStyle = "#F5C93F";
  rr(ctx, -fw * 0.055, -fw * 0.575, fw * 0.11, fw * 0.56, fw * 0.05); ctx.fill();
  ctx.strokeStyle = "rgba(146,104,10,0.5)"; ctx.lineWidth = fw * 0.012;
  rr(ctx, -fw * 0.055, -fw * 0.575, fw * 0.11, fw * 0.56, fw * 0.05); ctx.stroke();
  /* the brim */
  var br = ctx.createLinearGradient(0, -fw * 0.03, 0, fw * 0.09);
  br.addColorStop(0, "#FFD83D"); br.addColorStop(1, "#E8A812");
  ctx.fillStyle = br;
  ctx.beginPath(); ctx.ellipse(0, fw * 0.045, fw * 0.70, fw * 0.085, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "rgba(146,104,10,0.45)"; ctx.lineWidth = fw * 0.012;
  ctx.beginPath(); ctx.ellipse(0, fw * 0.045, fw * 0.70, fw * 0.085, 0, 0, Math.PI * 2); ctx.stroke();
}
/* Ride the art on the smoothed face. face is in fractions;
   the box is forehead-to-chin, so the eye line sits about
   44% down it and the hat sits on its top edge. */
function drawOverlayArt(ctx, art, face, W, H){
  var fw = face.w * W, fh = face.h * H;
  var cx = face.cx * W, top = (face.cy - face.h / 2) * H;
  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, face.alpha));
  if (art === "cowboy") {
    ctx.save();
    ctx.translate(cx, top + fh * 0.44); ctx.rotate(face.ang || 0);
    drawShades(ctx, fw);
    ctx.restore();
    ctx.save();
    ctx.translate(cx, top + fh * 0.10); ctx.rotate((face.ang || 0) * 0.8);
    drawCowboyHat(ctx, fw);
    ctx.restore();
  } else if (art === "hardhat") {
    ctx.save();
    ctx.translate(cx, top + fh * 0.13); ctx.rotate((face.ang || 0) * 0.8);
    drawHardHat(ctx, fw);
    ctx.restore();
  }
  ctx.restore();
}

function Call(opts){
  this.peerId = opts.peerId; this.peerName = opts.peerName || "A friend";
  this.type = opts.type === "video" ? "video" : "voice";
  this.facing = "user";
  this.quality = (opts.quality === "lean" || opts.quality === "clear") ? opts.quality : qualityDefault;
  this.showVideo = opts.showVideo !== false;
  this.previewStream = opts.previewStream || null;
  this.filterId = "none"; this.filterMode = "none";
  this.filterCanvas = null; this.filterCtx = null; this.filterVideo = null;
  this.filterStream = null; this.filterTrack = null; this.pumpTimer = null;
  this.filterScaleIdx = 0; this.filterW = 0; this.filterH = 0; this.filterFps = 0;
  this.pumpFrames = 0; this.pumpDrawMs = 0; this.pumpWindowStart = 0;
  /* v3.5.6: the filter the pump is wearing right now (the
     draw loop reads it every frame, so a switch lands on the
     very next frame — no rebuild, no frozen beat), the small
     soft copy Clean Up blends from, the face tracker for the
     overlay filters, and the pump's frame-clock handles */
  this.activeFilter = FILTERS[0];
  this.softCanvas = null; this.softCtx = null;
  this.tracker = null;
  this.pumpAlive = false; this.pumpHandle = 0; this.pumpDriver = "";
  this.pumpBusy = false; this.pumpLastDraw = 0;
  this.cameraOff = false; this.videoDenied = false;
  this.onLocalStream = opts.onLocalStream || function(){};
  this.callId = opts.callId || newCallId();
  this.onState = opts.onState || function(){};
  this.onRemoteStream = opts.onRemoteStream || function(){};
  this.state = "new";           /* outgoing | incoming | connecting | talking | ended */
  this.pc = null; this.stream = null;
  this.offerParts = {}; this.offerTotal = 0; this.offerSdp = null;
  this.answerParts = {}; this.answerTotal = 0;
  this.iceQueue = []; this.remoteSet = false;
  this.pollTimer = null; this.ringTimer = null;
  this.answered = false; this.endSent = false; this.over = false;
  this.startedAt = 0;
  /* v3.5 steady-call state */
  this.isOfferer = false;       /* I sent the offer (I can re-offer) */
  this.everTalked = false;      /* media connected at least once */
  this.dropTimer = null;        /* grace window on a dipped connection */
  this.restartAsked = false;    /* answerer: RESTART sent this dip */
  this.restarting = false;      /* offerer: restart re-offer in flight */
  this.renegotiating = false;   /* answerer: answering a re-offer */
}
Call.prototype.setState = function(st, info){
  info = info || {};
  if (!info.type) info.type = this.type;
  if (st !== "video-off" && st !== "camera-off-choice" &&
      st !== "quality" && st !== "filter") this.state = st;
  this.onState(st, info);
};
Call.prototype.startPolling = function(){
  var self = this;
  if (self.pollTimer) return;
  var tick = function(){
    if (self.over) return;
    pollThread(self.peerId).then(function(msgs){ routeMessages(msgs); }).catch(function(){});
  };
  self.pollTimer = setInterval(tick, 1200);
  tick();
};
Call.prototype.stopPolling = function(){
  if (this.pollTimer) { clearInterval(this.pollTimer); this.pollTimer = null; }
  if (this.ringTimer) { clearTimeout(this.ringTimer); this.ringTimer = null; }
  if (this.dropTimer) { clearTimeout(this.dropTimer); this.dropTimer = null; }
};
/* v3.5: THE disarm. The moment a call is answered — the
   answer papers applied, the other side accepted, or the
   media actually connected — the ring/no-answer timer is
   dead and can never fire. Before v3.5 the outgoing path
   never called this, and the timer hung up live calls at
   45 seconds (see the header note). */
Call.prototype.markAnswered = function(){
  this.answered = true;
  if (this.ringTimer) { clearTimeout(this.ringTimer); this.ringTimer = null; }
};
Call.prototype.sendBodies = function(bodies){
  var self = this;
  var chain = Promise.resolve();
  bodies.forEach(function(b){
    chain = chain.then(function(){ return sendSignal(self.peerId, b); });
  });
  return chain;
};
Call.prototype.videoConstraints = function(){
  var q = QUALITY[this.quality] || QUALITY.clear;
  return { width: { ideal: q.wIdeal, max: q.wMax }, height: { ideal: q.hIdeal, max: q.hMax },
           frameRate: { ideal: q.fpsIdeal, max: q.fpsMax }, facingMode: this.facing || "user" };
};
Call.prototype.getMedia = function(){
  var self = this;
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia)
    return Promise.reject(new Error("nomic"));
  if (self.type !== "video")
    return navigator.mediaDevices.getUserMedia({ audio: DD_AUDIO });
  /* "Don't show me": the camera track is negotiated (so the
     CAMERA button can open it mid-call with no new
     handshake) but dark from the first frame. */
  var useStream = function(stream){
    if (self.showVideo === false && stream.getVideoTracks().length) {
      stream.getVideoTracks().forEach(function(t){ t.enabled = false; });
      self.cameraOff = true;
      self.setState("camera-off-choice", {});
    }
    return stream;
  };
  /* a preview stream the host already opened for the
     show-me choice: borrow its camera, add the mic */
  if (self.previewStream && self.previewStream.getVideoTracks &&
      self.previewStream.getVideoTracks().length) {
    var ps = self.previewStream;
    return navigator.mediaDevices.getUserMedia({ audio: DD_AUDIO }).then(function(as){
      as.getAudioTracks().forEach(function(t){ try { ps.addTrack(t); } catch(e){} });
      return useStream(ps);
    });
  }
  return navigator.mediaDevices.getUserMedia({ audio: DD_AUDIO, video: self.videoConstraints() })
    .then(useStream)
    .catch(function(err){
      /* The camera said no, or there is no camera: the call
         still goes on with voice alone, and the screen is
         told plainly (the host shows "camera off — voice
         only"). Only a dead mic ends the call here. */
      self.videoDenied = true;
      self.setState("video-off", { reason: "camera" });
      return navigator.mediaDevices.getUserMedia({ audio: DD_AUDIO });
    });
};
Call.prototype.tuneVideoSender = function(){
  if (!this.pc) return;
  var q = QUALITY[this.quality] || QUALITY.clear;
  this.pc.getSenders().forEach(function(sn){
    if (sn.track && sn.track.kind === "video") {
      try {
        var p = sn.getParameters() || {};
        /* CLEAR holds the picture sharp and lets the frame
           rate breathe; LEAN steps the picture down first
           when the road gets thin, so data stays lean */
        p.degradationPreference = q.degradation;
        if (!p.encodings || !p.encodings.length) p.encodings = [{}];
        p.encodings[0].maxBitrate = q.bitrate;
        p.encodings[0].maxFramerate = q.framerate;
        sn.setParameters(p).catch(function(){});
      } catch(e){}
    }
  });
};
/* Flip CLEAR <-> LEAN. The sender caps change on the live
   call at once; the camera resolution is re-asked on the
   live track too — where the phone allows that, the whole
   change is live, and the state event says which happened
   (resLive) so the screen can speak plainly. */
Call.prototype.setQuality = function(q){
  if (q !== "clear" && q !== "lean") return;
  this.quality = q;
  qualityDefault = q;
  this.tuneVideoSender();
  var self = this;
  var vt = (this.stream && this.stream.getVideoTracks) ? this.stream.getVideoTracks()[0] : null;
  if (vt && typeof vt.applyConstraints === "function" && this.filterMode !== "sent") {
    vt.applyConstraints(this.videoConstraints())
      .then(function(){ self.setState("quality", { quality: q, resLive: true }); })
      .catch(function(){ self.setState("quality", { quality: q, resLive: false }); });
  } else if (this.filterMode === "sent" && this.filterId !== "none") {
    /* v3.4: with a filter riding, the sent picture IS the
       filter canvas — rebuild the pump at the new quality
       (size + frame rate follow the switch, live), so the
       filtered picture changes size for real, not just caps */
    var f = filterById(this.filterId);
    this.stopFilterPump(false);
    this.filterScaleIdx = 0;
    this.startFilterPump(f);
    this.setState("quality", { quality: q, resLive: true });
  } else {
    this.setState("quality", { quality: q, resLive: false });
  }
};
Call.prototype.setVideoEnabled = function(on){
  this.cameraOff = !on;
  if (this.stream) this.stream.getVideoTracks().forEach(function(t){ t.enabled = on; });
  if (this.filterTrack) { try { this.filterTrack.enabled = on; } catch(e){} }
};
/* ---------- outgoing-video filters (v3.4) ----------
   REAL filters at the call's real quality. The person's
   own camera runs through a canvas with the look laid on
   it, and the canvas stream is what gets sent — at the
   camera's own resolution and the quality mode's frame
   rate (CLEAR: up to 1920x1080 at 30 fps; LEAN: the lean
   settings). The preview is fed the very track that is
   sent, so what you see is what they see.
   Performance honesty: the pump times its own work. If
   this phone cannot hold the full picture through the
   filter, the canvas steps down FILTER_SCALES — the same
   look, lighter math — and the state event carries
   stepped:true plus the running size/fps, so the screen
   says exactly that. It never claims a size it is not
   running. A door that cannot do the canvas road at all
   gets the look on its own preview only, labeled as such
   (sent:false) — no fake claims. */
Call.prototype.videoSender = function(){
  if (!this.pc) return null;
  var found = null;
  this.pc.getSenders().forEach(function(sn){
    if (sn.track && sn.track.kind === "video") found = sn; });
  return found;
};
/* The size/fps the filter pump should run at right now:
   the camera's own picture, capped only by the quality
   mode, scaled by the current step-down rung. */
Call.prototype.filterTarget = function(){
  var q = QUALITY[this.quality] || QUALITY.clear;
  var raw = (this.stream && this.stream.getVideoTracks) ? this.stream.getVideoTracks()[0] : null;
  var st = (raw && typeof raw.getSettings === "function") ? (raw.getSettings() || {}) : {};
  var w = Math.min(st.width || q.wIdeal, q.wMax);
  var h = Math.min(st.height || q.hIdeal, q.hMax);
  var s = FILTER_SCALES[this.filterScaleIdx] || 1;
  return { w: Math.max(2, Math.round(w * s / 2) * 2),
           h: Math.max(2, Math.round(h * s / 2) * 2),
           fps: q.framerate };
};
Call.prototype.filterStateInfo = function(f){
  var info = { filter: f.id, sent: true, kind: f.kind || "grade",
           w: this.filterW, h: this.filterH, fps: this.filterFps,
           stepped: (this.filterScaleIdx || 0) > 0 };
  if (f.kind === "overlay") info.face = !!(this.tracker && this.tracker.found);
  if (f.kind === "live") {
    /* the screen can name the sense and its live word —
       the reading itself, never a decoration */
    info.dyn = f.dyn;
    info.driveName = DRV_NAMES[f.dyn] || "the phone's senses";
    info.drive = Drivers.driveWord(f.dyn);
  }
  return info;
};
/* the tracker's found/lost word reaches the screen, so the
   note can say "looking for your face" honestly */
Call.prototype.syncTracker = function(){
  var f = this.activeFilter;
  var self = this;
  if (f && f.kind === "overlay" && this.filterMode === "sent" && this.filterVideo) {
    if (!this.tracker) this.tracker = new FaceTracker();
    if (this.tracker.video !== this.filterVideo) {
      this.tracker.start(this.filterVideo, function(){
        if (self.activeFilter === f && self.filterMode === "sent")
          self.setState("filter", self.filterStateInfo(f));
      });
    }
  } else if (this.tracker) {
    this.tracker.stop();
  }
};
Call.prototype.stopFilterPump = function(restore){
  var self = this;
  /* v4.0.0: whatever senses the look was borrowing go
     back — mic meter closed, motion/compass ears off,
     signal polling stopped */
  Drivers.stopAll();
  self.pumpAlive = false;
  if (self.pumpDriver === "interval" && self.pumpTimer) { clearInterval(self.pumpTimer); self.pumpTimer = null; }
  if (self.pumpDriver === "raf" && self.pumpHandle && typeof cancelAnimationFrame === "function")
    try { cancelAnimationFrame(self.pumpHandle); } catch(e){}
  if (self.pumpDriver === "rvfc" && self.pumpHandle && self.filterVideo &&
      typeof self.filterVideo.cancelVideoFrameCallback === "function")
    try { self.filterVideo.cancelVideoFrameCallback(self.pumpHandle); } catch(e){}
  self.pumpDriver = ""; self.pumpHandle = 0; self.pumpBusy = false;
  if (self.tracker) { self.tracker.stop(); self.tracker = null; }
  if (restore && self.filterMode === "sent" && self.pc && self.stream) {
    var sender = self.videoSender();
    var raw = self.stream.getVideoTracks()[0];
    if (sender && raw && sender.track !== raw)
      sender.replaceTrack(raw).then(function(){ self.tuneVideoSender(); }).catch(function(){});
  }
  if (self.filterTrack) { try { self.filterTrack.stop(); } catch(e){} self.filterTrack = null; }
  if (self.filterVideo) { try { self.filterVideo.srcObject = null; } catch(e){} self.filterVideo = null; }
  self.filterStream = null; self.filterCanvas = null; self.filterCtx = null;
  self.softCanvas = null; self.softCtx = null;
  self.activeFilter = FILTERS[0];
  self.filterMode = "none";
  self.filterScaleIdx = 0; self.filterW = 0; self.filterH = 0; self.filterFps = 0;
  self.pumpFrames = 0; self.pumpDrawMs = 0; self.pumpWindowStart = 0;
};
/* (Re)build the pump at the current quality and rung.
   Used by setFilter and by setQuality (the picture size
   and frame rate follow the quality switch, live). */
Call.prototype.startFilterPump = function(f){
  var self = this;
  var raw = (self.stream && self.stream.getVideoTracks) ? self.stream.getVideoTracks()[0] : null;
  var sender = self.videoSender();
  var canSend = !!(raw && sender && typeof document !== "undefined" &&
                   document.createElement);
  var canvas = null, ctx = null, t = null;
  if (canSend) {
    try {
      canvas = document.createElement("canvas");
      ctx = canvas.getContext("2d");
      if (!ctx || typeof canvas.captureStream !== "function") canSend = false;
      else {
        /* SIZE FIRST, FILTER SECOND — v3.4 found the trap
           that quietly ate v3.2's filters too: setting a
           canvas's width or height wipes the whole 2D
           context state, filter included. Any order that
           sets the look before the size ships a plain
           picture wearing a filter's name. So: size the
           canvas, THEN lay the look on, THEN read it back
           — if the look is not really on the canvas, this
           door is preview-only and says so. */
        t = self.filterTarget();
        canvas.width = t.w; canvas.height = t.h;
        ctx.filter = f.css;
        if (!ctx.filter || ctx.filter === "none") canSend = false;
      }
    } catch(e){ canSend = false; }
  }
  if (!canSend) {
    /* preview-only: the host paints the look on the
       person's own preview and says so on screen */
    self.stopFilterPump(true);
    self.filterMode = "preview";
    self.setState("filter", { filter: f.id, sent: false, kind: f.kind || "grade" });
    return;
  }
  self.filterW = t.w; self.filterH = t.h; self.filterFps = t.fps;
  var vid = document.createElement("video");
  vid.muted = true; vid.playsInline = true;
  vid.srcObject = new MediaStream([raw]);
  var started = vid.play ? vid.play() : null;
  if (started && started.catch) started.catch(function(){});
  self.filterCanvas = canvas; self.filterCtx = ctx; self.filterVideo = vid;
  self.activeFilter = f;
  self.pumpFrames = 0; self.pumpDrawMs = 0; self.pumpWindowStart = Date.now();
  /* v3.5.6: ONE draw, called by the frame clock below. It
     reads the CURRENT filter (self.activeFilter) every time,
     so a switch — grade to grade, grade to Cowboy, Cowboy
     to none — lands on the very next frame with no rebuild
     and no frozen beat. A draw that is still working when
     the next frame lands is SKIPPED, never queued: a stale
     frame is worse than a missed one. */
  var drawFrame = function(){
    if (!self.pumpAlive || self.pumpBusy) return;
    if (vid.readyState < 2) return;
    self.pumpBusy = true;
    var t0 = (typeof performance !== "undefined" && performance.now) ? performance.now() : Date.now();
    try {
      var af = self.activeFilter || f;
      var W = canvas.width, H = canvas.height;
      if (af.kind === "lut") {
        /* The Heat Look: draw the frame plain onto its
           own bench canvas, read the pixels back, and
           re-color every one by its light-or-dark through
           the palette table. A LOOK — the table reads
           brightness, never temperature. The governor
           below watches this branch hardest: if the draw
           eats the frame budget the canvas steps down a
           rung, same colors, lighter math. */
        if (!self.lutCanvas) {
          self.lutCanvas = document.createElement("canvas");
          self.lutCtx = self.lutCanvas.getContext("2d", { willReadFrequently: true });
        }
        if (self.lutCanvas.width !== W || self.lutCanvas.height !== H) {
          self.lutCanvas.width = W; self.lutCanvas.height = H;
        }
        var lctx = self.lutCtx;
        try { lctx.filter = "none"; } catch(e){}
        lctx.globalAlpha = 1;
        lctx.drawImage(vid, 0, 0, W, H);
        var img = lctx.getImageData(0, 0, W, H), px = img.data;
        var LR = HEAT_LUT.r, LG = HEAT_LUT.g, LB = HEAT_LUT.b;
        for (var i = 0; i < px.length; i += 4) {
          var lum = (px[i] * 77 + px[i + 1] * 150 + px[i + 2] * 29) >> 8;
          px[i] = LR[lum]; px[i + 1] = LG[lum]; px[i + 2] = LB[lum];
        }
        lctx.putImageData(img, 0, 0);
        try { ctx.filter = "none"; } catch(e){}
        ctx.globalAlpha = 1;
        ctx.drawImage(self.lutCanvas, 0, 0);
      } else if (af.kind === "edge") {
        /* Outline: keep a copy of the frame, lay it back
           shifted two pixels under "difference" — flat
           ground cancels to black, every edge lights up —
           then add the picture to itself once so the lines
           stand up. Three GPU draws, no per-pixel work. */
        if (!self.edgeCanvas) {
          self.edgeCanvas = document.createElement("canvas");
          self.edgeCtx = self.edgeCanvas.getContext("2d");
        }
        if (self.edgeCanvas.width !== W || self.edgeCanvas.height !== H) {
          self.edgeCanvas.width = W; self.edgeCanvas.height = H;
        }
        var ectx = self.edgeCtx;
        try { ectx.filter = "none"; } catch(e){}
        ectx.globalAlpha = 1;
        ectx.globalCompositeOperation = "source-over";
        ectx.drawImage(vid, 0, 0, W, H);
        try { ctx.filter = "none"; } catch(e){}
        ctx.globalAlpha = 1;
        ctx.globalCompositeOperation = "source-over";
        ctx.drawImage(vid, 0, 0, W, H);
        ctx.globalCompositeOperation = "difference";
        ctx.drawImage(self.edgeCanvas, 2, 0);
        ctx.globalCompositeOperation = "lighter";
        ctx.globalAlpha = 0.55;
        ctx.drawImage(canvas, 0, 0);
        ctx.globalCompositeOperation = "source-over";
        ctx.globalAlpha = 1;
      } else if (af.kind === "smooth") {
        /* Clean Up: keep a small copy of the picture; draw
           the sharp frame, then the small copy stretched
           back over it at a whisper of strength — the
           stretch is the softness, skin smooths, the eyes
           and edges stay read from the sharp copy under it */
        if (!self.softCanvas) {
          self.softCanvas = document.createElement("canvas");
          self.softCtx = self.softCanvas.getContext("2d");
        }
        var sw = Math.max(2, Math.round(W / 5)), sh = Math.max(2, Math.round(H / 5));
        if (self.softCanvas.width !== sw || self.softCanvas.height !== sh) {
          self.softCanvas.width = sw; self.softCanvas.height = sh;
        }
        var sctx = self.softCtx;
        try { sctx.filter = "none"; } catch(e){}
        sctx.drawImage(vid, 0, 0, sw, sh);
        try { ctx.filter = af.css; } catch(e){}
        ctx.globalAlpha = 1;
        ctx.drawImage(vid, 0, 0, W, H);
        try { ctx.filter = "saturate(1.05) brightness(1.02)"; } catch(e){}
        ctx.globalAlpha = 0.38;
        ctx.drawImage(self.softCanvas, 0, 0, W, H);
        ctx.globalAlpha = 1;
        try { ctx.filter = "none"; } catch(e){}
      } else {
        try { ctx.filter = af.css; } catch(e){}
        ctx.globalAlpha = 1;
        ctx.drawImage(vid, 0, 0, W, H);
        try { ctx.filter = "none"; } catch(e){}
      }
      if (af.kind === "live") {
        /* v4.0.0: a Signal Look — the frame is computed
           from the live reading by drawLive */
        drawLive(self, af, vid, ctx, W, H);
      }
      if (af.kind === "overlay" && self.tracker) {
        var face = self.tracker.sample(Date.now());
        if (face && face.alpha > 0.03)
          drawOverlayArt(ctx, af.art, face, W, H);
      }
    } catch(e){ self.pumpBusy = false; return; }
    var t1 = (typeof performance !== "undefined" && performance.now) ? performance.now() : Date.now();
    self.pumpBusy = false;
    self.pumpFrames++; self.pumpDrawMs += (t1 - t0);
    /* every ~1.5 s of pumping, judge the phone honestly:
       if the drawing is eating the frame budget, step
       the canvas down a rung — same look, lighter math —
       and say so through the state event */
    var now = Date.now();
    if (now - self.pumpWindowStart >= 1500 && self.pumpFrames > 0) {
      var avgDraw = self.pumpDrawMs / self.pumpFrames;
      var budget = 1000 / (self.filterFps || 30);
      if (avgDraw > budget * 0.55 &&
          self.filterScaleIdx < FILTER_SCALES.length - 1) {
        self.filterScaleIdx++;
        var nt = self.filterTarget();
        canvas.width = nt.w; canvas.height = nt.h;
        /* resizing wiped the context state (see above):
           lay the look straight back on, same curve */
        try { ctx.filter = (self.activeFilter || f).css; } catch(e){}
        self.filterW = nt.w; self.filterH = nt.h;
        self.setState("filter", self.filterStateInfo(self.activeFilter || f));
      }
      self.pumpFrames = 0; self.pumpDrawMs = 0; self.pumpWindowStart = now;
    }
  };
  /* The frame clock (v3.5.6): draw when the CAMERA brings a
     new frame, not when a blind timer guesses — the old
     timer drew the same frame twice and skipped others,
     which read on screen as jitter. Best road first:
     requestVideoFrameCallback on the pump's own video;
     then the animation clock with a frame-rate gate; the
     old timer only where neither exists. */
  self.pumpAlive = true;
  self.pumpLastDraw = 0;
  var frameMs = Math.max(10, Math.round(1000 / t.fps));
  if (typeof vid.requestVideoFrameCallback === "function") {
    self.pumpDriver = "rvfc";
    var rvfcTick = function(){
      if (!self.pumpAlive) return;
      drawFrame();
      if (self.pumpAlive) {
        try { self.pumpHandle = vid.requestVideoFrameCallback(rvfcTick); }
        catch(e){ self.pumpDriver = ""; }
      }
    };
    try { self.pumpHandle = vid.requestVideoFrameCallback(rvfcTick); }
    catch(e){ self.pumpDriver = ""; }
  }
  if (!self.pumpDriver && typeof requestAnimationFrame === "function") {
    self.pumpDriver = "raf";
    var rafTick = function(){
      if (!self.pumpAlive) return;
      var n = Date.now();
      if (n - self.pumpLastDraw >= frameMs * 0.9) { self.pumpLastDraw = n; drawFrame(); }
      if (self.pumpAlive) self.pumpHandle = requestAnimationFrame(rafTick);
    };
    self.pumpHandle = requestAnimationFrame(rafTick);
  }
  if (!self.pumpDriver) {
    self.pumpDriver = "interval";
    self.pumpTimer = setInterval(drawFrame, frameMs);
  }
  var cs = null;
  try { cs = canvas.captureStream(t.fps); } catch(e){}
  var ct = cs ? cs.getVideoTracks()[0] : null;
  if (!ct) { self.stopFilterPump(false); self.filterMode = "preview";
    self.setState("filter", { filter: f.id, sent: false, kind: f.kind || "grade" }); return; }
  self.filterStream = cs; self.filterTrack = ct;
  if (self.cameraOff) { try { ct.enabled = false; } catch(e){} }
  sender.replaceTrack(ct).then(function(){
    self.filterMode = "sent";
    self.tuneVideoSender();
    self.onLocalStream(new MediaStream([ct]));   /* preview shows the sent look */
    self.syncTracker();
    /* v4.0.0: a Signal Look's senses start only now —
       the pump is truly sending, so the drivers have a
       call to serve */
    if (f.kind === "live") Drivers.use(self, f);
    self.setState("filter", self.filterStateInfo(f));
  }).catch(function(){
    self.stopFilterPump(false);
    self.filterMode = "preview";
    self.setState("filter", { filter: f.id, sent: false, kind: f.kind || "grade" });
  });
};
Call.prototype.setFilter = function(id){
  var self = this;
  var f = filterById(id);
  self.filterId = f.id;
  if (f.id === "none") {
    var had = self.filterMode;
    self.stopFilterPump(true);
    if (had === "sent" && self.stream) self.onLocalStream(self.stream);
    self.setState("filter", { filter: "none", sent: true, kind: "grade" });
    return;
  }
  if (self.filterMode === "sent" && self.filterCtx) {
    /* v3.5.6: already pumping — the draw loop reads the
       current filter every frame, so the switch is just
       naming the new one: it lands on the very next frame,
       grade, Clean Up or Cowboy alike, and the tracker
       starts or stops to match. No rebuild, no frozen
       frame, no renegotiation. v4.0.0: the drivers swap
       the same way — the old look's senses close, the
       new look's open. */
    self.activeFilter = f;
    try { self.filterCtx.filter = f.css; } catch(e){}
    self.syncTracker();
    Drivers.syncTo(self, f);
    self.setState("filter", self.filterStateInfo(f));
    return;
  }
  if (self.filterMode === "preview") {
    /* preview-only door: the host paints the css on the
       person's own preview; overlay kinds ride their base
       grade there and say so (see the hosts' notes) */
    self.activeFilter = f;
    self.setState("filter", { filter: f.id, sent: false, kind: f.kind || "grade" });
    return;
  }
  self.filterScaleIdx = 0;
  self.startFilterPump(f);
};
Call.prototype.cycleFilter = function(){
  var i = 0;
  for (var k = 0; k < FILTERS.length; k++) if (FILTERS[k].id === this.filterId) i = k;
  this.setFilter(FILTERS[(i + 1) % FILTERS.length].id);
};
Call.prototype.flipCamera = function(){
  var self = this;
  if (!self.pc || !self.stream || !self.stream.getVideoTracks().length)
    return Promise.resolve(false);
  var old = self.stream.getVideoTracks()[0];
  self.facing = self.facing === "environment" ? "user" : "environment";
  return navigator.mediaDevices.getUserMedia({ video: self.videoConstraints() })
    .then(function(ns){
      var nt = ns.getVideoTracks()[0];
      var sender = null;
      self.pc.getSenders().forEach(function(sn){
        if (sn.track && sn.track.kind === "video") sender = sn; });
      if (!sender) { nt.stop(); return false; }
      var swap = function(){
        self.stream.removeTrack(old);
        try { old.stop(); } catch(e){}
        self.stream.addTrack(nt);
        if (self.cameraOff) nt.enabled = false;
        self.onLocalStream(self.stream);
        return true;
      };
      if (self.filterMode === "sent" && self.filterVideo) {
        /* the canvas track stays the sent track; just
           feed the pump from the new camera */
        try { self.filterVideo.srcObject = new MediaStream([nt]); } catch(e){}
        return swap();
      }
      return sender.replaceTrack(nt).then(swap);
    }).catch(function(){ return false; });
};
Call.prototype.makePc = function(){
  var self = this;
  var pc = new RTCPeerConnection(ICE_SERVERS);
  self.pc = pc;
  pc.onicecandidate = function(ev){
    if (ev.candidate) {
      try { self.sendBodies(encodeSignal(self.callId, "ICE", JSON.stringify(ev.candidate))); } catch(e){}
    }
  };
  pc.ontrack = function(ev){
    if (ev.streams && ev.streams[0]) self.onRemoteStream(ev.streams[0]);
  };
  pc.oniceconnectionstatechange = function(){
    if (!pc || self.over) return;
    var st = pc.iceConnectionState;
    if (st === "connected" || st === "completed") self.noteIceBack();
    else if (st === "disconnected" || st === "failed") self.noteIceTrouble();
  };
  pc.onconnectionstatechange = function(){
    if (!pc || self.over) return;
    if (pc.connectionState === "failed") self.noteIceTrouble();
    else if (pc.connectionState === "connected") self.noteIceBack();
  };
  return pc;
};
/* The media road is alive: the call is answered (disarm
   the ring timer — v3.5), any dip is over, back to talking. */
Call.prototype.noteIceBack = function(){
  if (this.over) return;
  this.everTalked = true;
  this.markAnswered();
  if (this.dropTimer) { clearTimeout(this.dropTimer); this.dropTimer = null; }
  this.restartAsked = false;
  this.restarting = false;
  this.setState("talking", {});
};
/* The media road dipped (ICE disconnected/failed, or the
   connection state failed). v3.5: this NO LONGER ends the
   call on the spot. The call gets a grace window and one
   ICE restart inside it; the screen hears "reconnecting"
   and says the connection dipped. Only a road that is
   still dead when the window closes ends the call — as
   "dropped" if people were talking, "failed" if the call
   never connected at all. */
Call.prototype.noteIceTrouble = function(){
  var self = this;
  if (self.over || !self.pc) return;
  self.setState("reconnecting", {});
  /* one restart attempt per dip */
  if (self.isOfferer) self.restartIce();
  else if (!self.restartAsked) {
    self.restartAsked = true;
    self.sendBodies(encodeSignal(self.callId, "RESTART", "")).catch(function(){});
  }
  if (self.dropTimer) return;
  self.dropTimer = setTimeout(function(){
    self.dropTimer = null;
    if (self.over || !self.pc) return;
    var ice = self.pc.iceConnectionState, conn = self.pc.connectionState;
    if (ice === "connected" || ice === "completed" || conn === "connected") {
      self.noteIceBack();
      return;
    }
    /* A call that was live: if the message road still
       works when the media road dies, tell the other side
       the call is over instead of leaving them talking to
       nobody. If the phone is truly offline the send just
       fails quietly, as before. */
    if (self.everTalked) self.sendEnd("ended");
    self.finish(self.everTalked ? "dropped" : "failed");
  }, DROP_GRACE_MS);
};
/* Offerer-side ICE restart: ask the network for fresh
   paths and send a fresh offer under the SAME call id.
   The answerer answers it like the first one (see
   feedOfferPart's renegotiation branch). */
Call.prototype.restartIce = function(){
  var self = this;
  if (!self.isOfferer || !self.pc || self.over || self.restarting) return;
  self.restarting = true;
  try { self.pc.restartIce(); } catch(e){}
  self.pc.createOffer().then(function(offer){
    return self.pc.setLocalDescription(offer).then(function(){
      if (self.over) return null;
      var hasVideo = !!(self.stream && self.stream.getVideoTracks().length > 0);
      var payload = (self.type === "video" && hasVideo ? "DDV1\n" : "") + self.pc.localDescription.sdp;
      return self.sendBodies(encodeSignal(self.callId, "OFFER", payload));
    });
  }).then(function(){ /* a fresh answer clears `restarting` in feedAnswerPart */ })
    .catch(function(){ self.restarting = false; });
};
Call.prototype.addIce = function(json){
  var self = this;
  var cand = null;
  try { cand = JSON.parse(json); } catch(e){ return; }
  if (!cand) return;
  if (!self.pc || !self.remoteSet) { self.iceQueue.push(cand); return; }
  self.pc.addIceCandidate(new RTCIceCandidate(cand)).catch(function(){});
};
Call.prototype.flushIce = function(){
  var self = this;
  self.remoteSet = true;
  var q = self.iceQueue; self.iceQueue = [];
  q.forEach(function(c){ self.pc.addIceCandidate(new RTCIceCandidate(c)).catch(function(){}); });
};

/* --- outgoing --- */
Call.prototype.startOutgoing = function(){
  var self = this;
  if (activeCall && !activeCall.over) { self.setState("ended", { reason: "busy-here" }); return; }
  activeCall = self;
  self.isOfferer = true;
  self.setState("outgoing", {});
  self.startPolling();
  self.ringTimer = setTimeout(function(){
    if (!self.answered && !self.over) { self.sendEnd("noanswer"); self.finish("no-answer"); }
  }, RING_TIMEOUT_MS);
  self.getMedia().then(function(stream){
    if (self.over) { stream.getTracks().forEach(function(t){ t.stop(); }); return; }
    self.stream = stream;
    self.onLocalStream(stream);
    var pc = self.makePc();
    stream.getTracks().forEach(function(t){ pc.addTrack(t, stream); });
    self.tuneVideoSender();
    return pc.createOffer().then(function(offer){
      return pc.setLocalDescription(offer).then(function(){
        /* the mark is only earned by a real camera track:
           if the camera was refused, this is a voice call
           and the papers say so */
        var hasVideo = stream.getVideoTracks().length > 0;
        var payload = (self.type === "video" && hasVideo ? "DDV1\n" : "") + pc.localDescription.sdp;
        return self.sendBodies(encodeSignal(self.callId, "OFFER", payload));
      });
    });
  }).then(function(){
    if (!self.over) self.setState("ringing-out", {});
  }).catch(function(){
    self.finish("mic");
  });
};

/* --- incoming --- */
Call.prototype.feedOfferPart = function(sig){
  /* v3.5: a re-offer (ICE restart) starts at part 0 — clear
     the old papers first, or a shorter new offer would be
     assembled from a mix of new and stale parts. */
  if (sig.seq === 0 && this.offerSdp) { this.offerParts = {}; this.offerSdp = null; }
  this.offerParts[sig.seq] = sig.data;
  this.offerTotal = sig.total;
  var have = Object.keys(this.offerParts).length;
  if (have >= this.offerTotal && !this.offerSdp) {
    var joined = "";
    for (var i = 0; i < this.offerTotal; i++) joined += this.offerParts[i] || "";
    try { this.offerSdp = b64dec(joined); } catch(e){ this.offerSdp = null; }
    if (this.offerSdp && this.offerSdp.indexOf("DDV1\n") === 0) {
      this.type = "video"; this.offerSdp = this.offerSdp.slice(5);
    }
    if (this.offerSdp && !this.over) {
      if (this.pc && this.answered) {
        /* v3.5: a FRESH offer under a live call's id is an
           ICE-restart re-offer, not a new call — answer it
           and keep talking. Never ring, never reset. */
        this.renegotiate();
      } else {
        this.setState("incoming", {});
        this.startPolling();
      }
    }
  }
};
/* Answer a restart re-offer on a call that is already up:
   lay the new offer on the same connection, answer it,
   and the fresh network paths take over underneath the
   conversation. */
Call.prototype.renegotiate = function(){
  var self = this;
  if (self.renegotiating || !self.pc || !self.offerSdp) return;
  self.renegotiating = true;
  var sdp = self.offerSdp;
  self.pc.setRemoteDescription(new RTCSessionDescription({ type: "offer", sdp: sdp }))
    .then(function(){
      self.flushIce();
      return self.pc.createAnswer();
    }).then(function(answer){
      return self.pc.setLocalDescription(answer).then(function(){
        return self.sendBodies(encodeSignal(self.callId, "ANSWER", self.pc.localDescription.sdp));
      });
    }).then(function(){ self.renegotiating = false; })
      .catch(function(){ self.renegotiating = false; });
};
Call.prototype.accept = function(opts){
  var self = this;
  if (self.over || !self.offerSdp) return;
  if (opts) {
    if (opts.showVideo === false) self.showVideo = false;
    if (opts.previewStream) self.previewStream = opts.previewStream;
    if (opts.quality === "lean" || opts.quality === "clear") self.quality = opts.quality;
  }
  self.markAnswered();
  self.setState("connecting", {});
  self.getMedia().then(function(stream){
    if (self.over) { stream.getTracks().forEach(function(t){ t.stop(); }); return; }
    self.stream = stream;
    self.onLocalStream(stream);
    var pc = self.makePc();
    stream.getTracks().forEach(function(t){ pc.addTrack(t, stream); });
    self.tuneVideoSender();
    return pc.setRemoteDescription(new RTCSessionDescription({ type: "offer", sdp: self.offerSdp }))
      .then(function(){
        self.flushIce();
        return pc.createAnswer();
      }).then(function(answer){
        return pc.setLocalDescription(answer).then(function(){
          return self.sendBodies(encodeSignal(self.callId, "ANSWER", pc.localDescription.sdp));
        });
      });
  }).catch(function(){ self.finish("mic"); });
};
Call.prototype.feedAnswerPart = function(sig){
  /* v3.5: same stale-part guard for a restart answer. */
  if (sig.seq === 0 && this.remoteSet) this.answerParts = {};
  this.answerParts[sig.seq] = sig.data;
  this.answerTotal = sig.total;
  var have = Object.keys(this.answerParts).length;
  /* v3.5: the first answer applies when remoteSet is false;
     a RESTART answer applies on top of a live call (that is
     the one with `restarting` set). Both disarm the ring
     timer — an answered call must never meet it. */
  if (have >= this.answerTotal && this.pc && (!this.remoteSet || this.restarting)) {
    var joined = "";
    for (var i = 0; i < this.answerTotal; i++) joined += this.answerParts[i] || "";
    var self = this;
    try {
      var sdp = b64dec(joined);
      if (!this.remoteSet) this.setState("connecting", {});
      this.pc.setRemoteDescription(new RTCSessionDescription({ type: "answer", sdp: sdp }))
        .then(function(){
          self.restarting = false;
          self.markAnswered();
          self.flushIce();
        })
        .catch(function(){});
    } catch(e){}
  }
};
Call.prototype.sendEnd = function(reason){
  if (this.endSent) return;
  this.endSent = true;
  this.sendBodies(encodeSignal(this.callId, "END", reason || "ended"));
};
Call.prototype.decline = function(){ this.sendEnd("declined"); this.finish("declined"); };
Call.prototype.hangup = function(){ this.sendEnd("ended"); this.finish("ended"); };
Call.prototype.finish = function(reason){
  if (this.over) return;
  this.over = true;
  this.stopFilterPump(false);
  if (this.previewStream) {
    try { this.previewStream.getTracks().forEach(function(t){ t.stop(); }); } catch(e){}
    this.previewStream = null;
  }
  this.stopPolling();
  if (this.stream) { try { this.stream.getTracks().forEach(function(t){ t.stop(); }); } catch(e){} this.stream = null; }
  if (this.pc) { try { this.pc.close(); } catch(e){} this.pc = null; }
  if (activeCall === this) activeCall = null;
  if (pendingOffers[this.callId] === this) delete pendingOffers[this.callId];
  this.setState("ended", { reason: reason || "ended" });
};
Call.prototype.setMuted = function(m){
  if (!this.stream) return;
  this.stream.getAudioTracks().forEach(function(t){ t.enabled = !m; });
};

/* ---------- routing: hosts feed every polled message in here ---------- */
function routeMessages(msgs){
  if (!Array.isArray(msgs)) return;
  var sorted = msgs.slice().sort(function(a, b){ return a.id - b.id; });
  sorted.forEach(function(m){
    if (seenMsgIds[m.id]) return;
    var sig = parseSignal(m.body);
    if (!sig) return;
    seenMsgIds[m.id] = 1;
    var me = sess().uid;
    var fromPeer = m.sender_id !== me;
    /* a call I am part of */
    if (activeCall && sig.callId === activeCall.callId && fromPeer) {
      var c = activeCall;
      if (sig.kind === "ANSWER") c.feedAnswerPart(sig);
      else if (sig.kind === "OFFER") c.feedOfferPart(sig);
      else if (sig.kind === "ICE") c.addIce(sig.data);
      else if (sig.kind === "RESTART") { if (c.isOfferer) c.restartIce(); }
      else if (sig.kind === "END") {
        var reason = c.answered || c.state === "talking" ? "ended" : (sig.data === "declined" ? "declined" : "missed");
        if (c.state === "outgoing" || c.state === "ringing-out")
          reason = sig.data === "declined" ? "declined" : (sig.data === "busy" ? "busy" : "ended");
        if (c.state === "incoming" && !c.answered) reason = "missed";
        c.finish(reason);
      }
      return;
    }
    /* a fresh incoming offer */
    if (fromPeer && sig.kind === "OFFER") {
      var pc2 = pendingOffers[sig.callId];
      if (!pc2) {
        if (activeCall && !activeCall.over) {
          /* busy: tell the caller plainly, once, on the first part */
          if (sig.seq === 0) sendSignal(m.sender_id, "CALL|" + sig.callId + "|END|busy");
          return;
        }
        var age = Date.now() - new Date(m.created_at).getTime();
        pc2 = new Call({ peerId: m.sender_id, callId: sig.callId,
          peerName: (onIncomingCb && onIncomingCb.nameOf) ? onIncomingCb.nameOf(m.sender_id) : "A friend",
          onState: function(st, info){ if (onIncomingCb) onIncomingCb.state(pc2, st, info); },
          onRemoteStream: function(s){ if (onIncomingCb) onIncomingCb.stream(pc2, s); },
          onLocalStream: function(s){ if (onIncomingCb && onIncomingCb.localStream) onIncomingCb.localStream(pc2, s); }
        });
        pc2.incomingAge = age;
        pendingOffers[sig.callId] = pc2;
      }
      if (sig.seq === 0 && pc2.offerSdp) { /* duplicate first part */ }
      else pc2.feedOfferPart(sig);
      /* adopt as the active call once it rings (offer whole) */
      if (pc2.offerSdp && !pc2.over) {
        if (pc2.incomingAge > 120000) { pc2.finish("missed"); return; }
        activeCall = pc2;
        delete pendingOffers[sig.callId];
      }
      return;
    }
    /* signals for a pending (still assembling) incoming call */
    var pend = pendingOffers[sig.callId];
    if (pend && fromPeer) {
      if (sig.kind === "OFFER") pend.feedOfferPart(sig);
      else if (sig.kind === "ICE") pend.addIce(sig.data);
      else if (sig.kind === "END") pend.finish("missed");
    }
  });
}

/* Adopt an incoming call the host already knows about (the app:
   Android saw the offer and opened the call screen for it). */
function adoptIncoming(callId, peerId, peerName, callbacks){
  var c = new Call({ peerId: peerId, peerName: peerName, callId: callId,
    onState: callbacks.onState, onRemoteStream: callbacks.onRemoteStream,
    onLocalStream: callbacks.onLocalStream });
  c.setState("incoming-wait", {});
  activeCall = c;
  c.startPolling();
  return c;
}
function startOutgoing(peerId, peerName, callbacks, type, opts){
  opts = opts || {};
  var c = new Call({ peerId: peerId, peerName: peerName, type: type,
    quality: opts.quality, showVideo: opts.showVideo, previewStream: opts.previewStream,
    onState: callbacks.onState, onRemoteStream: callbacks.onRemoteStream,
    onLocalStream: callbacks.onLocalStream });
  c.startOutgoing();
  return c;
}
/* The show-me choice: a camera-only look at yourself
   BEFORE any call starts — no mic, nothing sent anywhere.
   The host shows it, the person chooses, then the stream
   is either borrowed into the call (Show me) or stopped
   (Don't show me). */
function getPreviewStream(quality){
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia)
    return Promise.reject(new Error("nomic"));
  var q = QUALITY[(quality === "lean" || quality === "clear") ? quality : qualityDefault] || QUALITY.clear;
  return navigator.mediaDevices.getUserMedia({ video: {
    width: { ideal: q.wIdeal, max: q.wMax }, height: { ideal: q.hIdeal, max: q.hMax },
    frameRate: { ideal: q.fpsIdeal, max: q.fpsMax }, facingMode: "user" } });
}
function stopStream(stream){
  if (stream && stream.getTracks)
    stream.getTracks().forEach(function(t){ try { t.stop(); } catch(e){} });
}
function setOnIncoming(cb){ onIncomingCb = cb; }
function busy(){ return !!(activeCall && !activeCall.over); }
function getActive(){ return activeCall; }

window.DDCall = {
  configure: configure,
  isCallBody: isCallBody,
  parseSignal: parseSignal,
  encodeSignal: encodeSignal,
  routeMessages: routeMessages,
  setOnIncoming: setOnIncoming,
  startOutgoing: startOutgoing,
  adoptIncoming: adoptIncoming,
  busy: busy,
  getActive: getActive,
  getPreviewStream: getPreviewStream,
  stopStream: stopStream,
  /* v3.5 test hooks: shorten the two clocks so the steady-
     call regressions can run in seconds, not minutes. The
     production defaults (45 s ring, 20 s drop grace) are
     untouched unless a test page sets these. */
  _test: {
    setRingTimeoutMs: function(ms){ if (ms > 0) RING_TIMEOUT_MS = ms; },
    setDropGraceMs: function(ms){ if (ms > 0) DROP_GRACE_MS = ms; },
    /* v3.5.6: the filter checks drive the real tracker
       math on made-up frames — same reason as the clocks */
    skinFaceBox: skinFaceBox,
    OneEuro: OneEuro,
    FaceTracker: FaceTracker,
    /* v4.0.0: the Signal Looks' driver math, same deal —
       the checks feed made-up readings to the exact
       functions the pump runs on */
    sigQualityWifi: sigQualityWifi,
    sigQualityCell: sigQualityCell,
    sigQualityFromConn: sigQualityFromConn,
    tintForHeading: tintForHeading,
    darkLift: darkLift,
    Drivers: Drivers
  },
  setDefaultQuality: function(q){ if (q === "clear" || q === "lean") qualityDefault = q; },
  getDefaultQuality: function(){ return qualityDefault; },
  FILTERS: FILTERS,
  filterById: filterById,
  _Call: Call,
  _b64enc: b64enc, _b64dec: b64dec
};
})();
