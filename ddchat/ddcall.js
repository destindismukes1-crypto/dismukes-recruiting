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
/* v3.4: REAL filters — stacked curves (contrast, saturation,
   warmth, brightness working together), not a tint wash.
   The set stays tight and plainly named. */
var FILTERS = [
  { id: "none",   label: "None",          css: "" },
  { id: "warm",   label: "Warm",          css: "sepia(0.38) saturate(1.35) contrast(1.06) brightness(1.04) hue-rotate(-14deg)" },
  { id: "cool",   label: "Cool",          css: "saturate(0.82) contrast(1.07) brightness(1.07) hue-rotate(8deg)" },
  { id: "bw",     label: "Black & White", css: "grayscale(1) contrast(1.18) brightness(1.05)" },
  { id: "vivid",  label: "Vivid",         css: "saturate(1.75) contrast(1.14) brightness(1.02)" },
  { id: "golden", label: "Golden Hour",   css: "sepia(0.50) saturate(1.45) contrast(1.05) brightness(1.08) hue-rotate(-18deg)" },
  { id: "studio", label: "Studio",        css: "contrast(1.12) brightness(1.06) saturate(1.08)" }
];
/* Smart step-down rungs for the filter pump (v3.4): if a
   phone cannot hold the full picture through the filter,
   the canvas steps down these scales — the SAME look (the
   same curve), lighter math — and the state event says so
   (stepped:true) so the screen can speak plainly. */
var FILTER_SCALES = [1, 0.75, 0.5];
function filterById(id){
  for (var i = 0; i < FILTERS.length; i++) if (FILTERS[i].id === id) return FILTERS[i];
  return FILTERS[0];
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
    return navigator.mediaDevices.getUserMedia({ audio: true });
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
    return navigator.mediaDevices.getUserMedia({ audio: true }).then(function(as){
      as.getAudioTracks().forEach(function(t){ try { ps.addTrack(t); } catch(e){} });
      return useStream(ps);
    });
  }
  return navigator.mediaDevices.getUserMedia({ audio: true, video: self.videoConstraints() })
    .then(useStream)
    .catch(function(err){
      /* The camera said no, or there is no camera: the call
         still goes on with voice alone, and the screen is
         told plainly (the host shows "camera off — voice
         only"). Only a dead mic ends the call here. */
      self.videoDenied = true;
      self.setState("video-off", { reason: "camera" });
      return navigator.mediaDevices.getUserMedia({ audio: true });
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
  return { filter: f.id, sent: true,
           w: this.filterW, h: this.filterH, fps: this.filterFps,
           stepped: (this.filterScaleIdx || 0) > 0 };
};
Call.prototype.stopFilterPump = function(restore){
  var self = this;
  if (self.pumpTimer) { clearInterval(self.pumpTimer); self.pumpTimer = null; }
  if (restore && self.filterMode === "sent" && self.pc && self.stream) {
    var sender = self.videoSender();
    var raw = self.stream.getVideoTracks()[0];
    if (sender && raw && sender.track !== raw)
      sender.replaceTrack(raw).then(function(){ self.tuneVideoSender(); }).catch(function(){});
  }
  if (self.filterTrack) { try { self.filterTrack.stop(); } catch(e){} self.filterTrack = null; }
  if (self.filterVideo) { try { self.filterVideo.srcObject = null; } catch(e){} self.filterVideo = null; }
  self.filterStream = null; self.filterCanvas = null; self.filterCtx = null;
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
    self.setState("filter", { filter: f.id, sent: false });
    return;
  }
  self.filterW = t.w; self.filterH = t.h; self.filterFps = t.fps;
  var vid = document.createElement("video");
  vid.muted = true; vid.playsInline = true;
  vid.srcObject = new MediaStream([raw]);
  var started = vid.play ? vid.play() : null;
  if (started && started.catch) started.catch(function(){});
  self.filterCanvas = canvas; self.filterCtx = ctx; self.filterVideo = vid;
  self.pumpFrames = 0; self.pumpDrawMs = 0; self.pumpWindowStart = Date.now();
  var frameMs = Math.max(10, Math.round(1000 / t.fps));
  self.pumpTimer = setInterval(function(){
    if (vid.readyState < 2) return;
    var t0 = (typeof performance !== "undefined" && performance.now) ? performance.now() : Date.now();
    try { ctx.drawImage(vid, 0, 0, canvas.width, canvas.height); } catch(e){ return; }
    var t1 = (typeof performance !== "undefined" && performance.now) ? performance.now() : Date.now();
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
        try { ctx.filter = f.css; } catch(e){}
        self.filterW = nt.w; self.filterH = nt.h;
        self.setState("filter", self.filterStateInfo(f));
      }
      self.pumpFrames = 0; self.pumpDrawMs = 0; self.pumpWindowStart = now;
    }
  }, frameMs);
  var cs = null;
  try { cs = canvas.captureStream(t.fps); } catch(e){}
  var ct = cs ? cs.getVideoTracks()[0] : null;
  if (!ct) { self.stopFilterPump(false); self.filterMode = "preview";
    self.setState("filter", { filter: f.id, sent: false }); return; }
  self.filterStream = cs; self.filterTrack = ct;
  if (self.cameraOff) { try { ct.enabled = false; } catch(e){} }
  sender.replaceTrack(ct).then(function(){
    self.filterMode = "sent";
    self.tuneVideoSender();
    self.onLocalStream(new MediaStream([ct]));   /* preview shows the sent look */
    self.setState("filter", self.filterStateInfo(f));
  }).catch(function(){
    self.stopFilterPump(false);
    self.filterMode = "preview";
    self.setState("filter", { filter: f.id, sent: false });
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
    self.setState("filter", { filter: "none", sent: true });
    return;
  }
  if (self.filterMode === "sent" && self.filterCtx) {
    /* already pumping: just lay the new look on */
    try { self.filterCtx.filter = f.css; } catch(e){}
    self.setState("filter", self.filterStateInfo(f));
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
    setDropGraceMs: function(ms){ if (ms > 0) DROP_GRACE_MS = ms; }
  },
  setDefaultQuality: function(q){ if (q === "clear" || q === "lean") qualityDefault = q; },
  getDefaultQuality: function(){ return qualityDefault; },
  FILTERS: FILTERS,
  filterById: filterById,
  _Call: Call,
  _b64enc: b64enc, _b64dec: b64dec
};
})();
