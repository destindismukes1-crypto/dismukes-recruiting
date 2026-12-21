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
   The call setup papers can be long, so they travel in
   chunks of 1000 letters (the server keeps one message to
   2000). Both clients hide CALL| bodies from the thread,
   the previews, the read-aloud and the message counts —
   they are machinery, not talk.

   ICE servers: Google's free STUN, plus the free Open Relay
   TURN (openrelayproject). Honest limit: a free TURN is a
   shared public gift, not a promise — on some networks a
   call will not connect. Two phones on the same Wi-Fi is
   the reliable case.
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
  return authed("GET", "/rest/v1/ddchat_messages?" + or +
    "&select=id,sender_id,recipient_id,body,created_at&order=created_at.asc&limit=300", null)
    .then(function(res){ return (res.status === 200 && Array.isArray(res.data)) ? res.data : []; });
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
  } else return null;
  return out;
}
function encodeSignal(callId, kind, payload){
  if (kind === "ICE") return [ "CALL|" + callId + "|ICE|" + payload ];
  if (kind === "END") return [ "CALL|" + callId + "|END|" + (payload || "") ];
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

function Call(opts){
  this.peerId = opts.peerId; this.peerName = opts.peerName || "A friend";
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
}
Call.prototype.setState = function(st, info){
  this.state = st; this.onState(st, info || {});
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
};
Call.prototype.sendBodies = function(bodies){
  var self = this;
  var chain = Promise.resolve();
  bodies.forEach(function(b){
    chain = chain.then(function(){ return sendSignal(self.peerId, b); });
  });
  return chain;
};
Call.prototype.getMic = function(){
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia)
    return Promise.reject(new Error("nomic"));
  return navigator.mediaDevices.getUserMedia({ audio: true });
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
    if (!pc) return;
    if (pc.iceConnectionState === "connected" || pc.iceConnectionState === "completed") {
      if (!self.over) self.setState("talking", {});
    } else if (pc.iceConnectionState === "failed") {
      self.finish("failed");
    }
  };
  return pc;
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
  self.setState("outgoing", {});
  self.startPolling();
  self.ringTimer = setTimeout(function(){
    if (!self.answered && !self.over) { self.sendEnd("noanswer"); self.finish("no-answer"); }
  }, RING_TIMEOUT_MS);
  self.getMic().then(function(stream){
    if (self.over) { stream.getTracks().forEach(function(t){ t.stop(); }); return; }
    self.stream = stream;
    var pc = self.makePc();
    stream.getTracks().forEach(function(t){ pc.addTrack(t, stream); });
    return pc.createOffer().then(function(offer){
      return pc.setLocalDescription(offer).then(function(){
        return self.sendBodies(encodeSignal(self.callId, "OFFER", pc.localDescription.sdp));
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
  this.offerParts[sig.seq] = sig.data;
  this.offerTotal = sig.total;
  var have = Object.keys(this.offerParts).length;
  if (have >= this.offerTotal && !this.offerSdp) {
    var joined = "";
    for (var i = 0; i < this.offerTotal; i++) joined += this.offerParts[i] || "";
    try { this.offerSdp = b64dec(joined); } catch(e){ this.offerSdp = null; }
    if (this.offerSdp && !this.over) {
      this.setState("incoming", {});
      this.startPolling();
    }
  }
};
Call.prototype.accept = function(){
  var self = this;
  if (self.over || !self.offerSdp) return;
  self.answered = true;
  if (self.ringTimer) { clearTimeout(self.ringTimer); self.ringTimer = null; }
  self.setState("connecting", {});
  self.getMic().then(function(stream){
    if (self.over) { stream.getTracks().forEach(function(t){ t.stop(); }); return; }
    self.stream = stream;
    var pc = self.makePc();
    stream.getTracks().forEach(function(t){ pc.addTrack(t, stream); });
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
  this.answerParts[sig.seq] = sig.data;
  this.answerTotal = sig.total;
  var have = Object.keys(this.answerParts).length;
  if (have >= this.answerTotal && this.pc && !this.remoteSet) {
    var joined = "";
    for (var i = 0; i < this.answerTotal; i++) joined += this.answerParts[i] || "";
    var self = this;
    try {
      var sdp = b64dec(joined);
      this.setState("connecting", {});
      this.pc.setRemoteDescription(new RTCSessionDescription({ type: "answer", sdp: sdp }))
        .then(function(){ self.flushIce(); })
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
          onRemoteStream: function(s){ if (onIncomingCb) onIncomingCb.stream(pc2, s); }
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
    onState: callbacks.onState, onRemoteStream: callbacks.onRemoteStream });
  c.setState("incoming-wait", {});
  activeCall = c;
  c.startPolling();
  return c;
}
function startOutgoing(peerId, peerName, callbacks){
  var c = new Call({ peerId: peerId, peerName: peerName,
    onState: callbacks.onState, onRemoteStream: callbacks.onRemoteStream });
  c.startOutgoing();
  return c;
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
  _Call: Call,
  _b64enc: b64enc, _b64dec: b64dec
};
})();
