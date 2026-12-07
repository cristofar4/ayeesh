/* ==========================================================================
   Ayesh — tiny Web Audio engine
   A self-contained lo-fi beat (no audio files) with a 4-band EQ so the
   sound profiles on the page are audible. Only starts after a user gesture.
   ========================================================================== */
(function (global) {
  'use strict';

  var BPM = 90;
  var STEP = 60 / BPM / 4;           // 16th note
  var CHORDS = [
    { root: 41, notes: [53, 57, 60, 64] },   // Fmaj7
    { root: 40, notes: [52, 55, 59, 62] },   // Em7
    { root: 38, notes: [50, 53, 57, 60] },   // Dm7
    { root: 36, notes: [48, 52, 55, 59] }    // Cmaj7
  ];
  var KICK = [1,0,0,0, 0,0,0,1, 0,0,1,0, 0,0,0,0];
  var SNARE = [0,0,0,0, 1,0,0,0, 0,0,0,0, 1,0,0,0];
  var HAT = [1,0,1,0, 1,0,1,1, 1,0,1,0, 1,0,1,0];
  var MELODY = [ // [step, midi offset from chord's 3rd voice]
    [2, 12], [6, 14], [11, 16], [14, 19]
  ];
  var PROFILES = {
    bass:     { low: 9,  mid: -1, pres: 0,  high: 1 },
    balanced: { low: 0,  mid: 0,  pres: 0,  high: 0 },
    vocal:    { low: -4, mid: 4,  pres: 5,  high: 1 },
    studio:   { low: 1,  mid: 0,  pres: 1.5, high: 3.5 }
  };

  function mtof(m) { return 440 * Math.pow(2, (m - 69) / 12); }

  var ctx = null, master, bus, eq = {}, analyser, comp, noiseBuf;
  var timer = null, nextTime = 0, step = 0, playing = false;
  var beatListeners = [];
  var levelData = null;

  function ensure() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return ctx; }
    var AC = global.AudioContext || global.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain(); master.gain.value = 0;
    bus = ctx.createGain(); bus.gain.value = 0.9;
    eq.low = ctx.createBiquadFilter(); eq.low.type = 'lowshelf'; eq.low.frequency.value = 110;
    eq.mid = ctx.createBiquadFilter(); eq.mid.type = 'peaking'; eq.mid.frequency.value = 1100; eq.mid.Q.value = 0.9;
    eq.pres = ctx.createBiquadFilter(); eq.pres.type = 'peaking'; eq.pres.frequency.value = 3200; eq.pres.Q.value = 1.1;
    eq.high = ctx.createBiquadFilter(); eq.high.type = 'highshelf'; eq.high.frequency.value = 8000;
    comp = ctx.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 3; comp.attack.value = 0.01; comp.release.value = 0.2;
    analyser = ctx.createAnalyser(); analyser.fftSize = 512; levelData = new Uint8Array(analyser.fftSize);
    bus.connect(eq.low); eq.low.connect(eq.mid); eq.mid.connect(eq.pres); eq.pres.connect(eq.high);
    eq.high.connect(comp); comp.connect(master); master.connect(analyser); analyser.connect(ctx.destination);
    // noise buffer
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 1, ctx.sampleRate);
    var d = noiseBuf.getChannelData(0);
    for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    setProfile('bass', true);
    return ctx;
  }

  function env(g, t, a, peak, dec, sustain) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + a);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0001, sustain || 0.0001), t + a + dec);
  }

  function kick(t) {
    var o = ctx.createOscillator(), g = ctx.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(150, t);
    o.frequency.exponentialRampToValueAtTime(42, t + 0.14);
    env(g, t, 0.004, 1.0, 0.38);
    o.connect(g); g.connect(bus); o.start(t); o.stop(t + 0.45);
  }
  function snare(t) {
    var n = ctx.createBufferSource(); n.buffer = noiseBuf;
    var bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1900; bp.Q.value = 0.8;
    var g = ctx.createGain(); env(g, t, 0.002, 0.42, 0.2);
    n.connect(bp); bp.connect(g); g.connect(bus); n.start(t); n.stop(t + 0.25);
    var o = ctx.createOscillator(), og = ctx.createGain(); o.type = 'triangle'; o.frequency.setValueAtTime(200, t); o.frequency.exponentialRampToValueAtTime(140, t + 0.08);
    env(og, t, 0.002, 0.25, 0.1); o.connect(og); og.connect(bus); o.start(t); o.stop(t + 0.15);
  }
  function hat(t, open) {
    var n = ctx.createBufferSource(); n.buffer = noiseBuf;
    var hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 7500;
    var g = ctx.createGain(); env(g, t, 0.001, open ? 0.12 : 0.09, open ? 0.22 : 0.045);
    n.connect(hp); hp.connect(g); g.connect(bus); n.start(t, Math.random() * 0.5); n.stop(t + 0.3);
  }
  function pad(t, notes, dur) {
    var lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1500; lp.Q.value = 0.4;
    var g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.11, t + 0.06);
    g.gain.exponentialRampToValueAtTime(0.06, t + dur * 0.6);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.25);
    lp.connect(g); g.connect(bus);
    notes.forEach(function (m, i) {
      [-7, 7].forEach(function (det) {
        var o = ctx.createOscillator(); o.type = i === 0 ? 'triangle' : 'sawtooth';
        o.frequency.value = mtof(m); o.detune.value = det;
        var og = ctx.createGain(); og.gain.value = i === 0 ? 0.5 : 0.16;
        o.connect(og); og.connect(lp); o.start(t); o.stop(t + dur + 0.3);
      });
    });
  }
  function bass(t, m, dur) {
    var o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sine'; o.frequency.value = mtof(m);
    var o2 = ctx.createOscillator(); o2.type = 'triangle'; o2.frequency.value = mtof(m + 12);
    var g2 = ctx.createGain(); g2.gain.value = 0.18;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.55, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); o2.connect(g2); g2.connect(g); g.connect(bus);
    o.start(t); o2.start(t); o.stop(t + dur + 0.05); o2.stop(t + dur + 0.05);
  }
  function keys(t, m) {
    var o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sine'; o.frequency.value = mtof(m);
    var o2 = ctx.createOscillator(); o2.type = 'sine'; o2.frequency.value = mtof(m) * 2.001;
    var g2 = ctx.createGain(); g2.gain.value = 0.25;
    env(g, t, 0.005, 0.16, 0.9);
    o.connect(g); o2.connect(g2); g2.connect(g); g.connect(bus);
    o.start(t); o2.start(t); o.stop(t + 1); o2.stop(t + 1);
  }

  function schedule(s, t) {
    var bar = Math.floor(s / 16) % 4, i = s % 16;
    var swing = (i % 2 === 1) ? STEP * 0.18 : 0;
    var chord = CHORDS[bar];
    if (i === 0) pad(t, chord.notes, STEP * 16);
    if (KICK[i]) kick(t);
    if (SNARE[i]) snare(t);
    if (HAT[i]) hat(t + swing, i === 14);
    if (i === 0) bass(t, chord.root + 12, STEP * 6);
    if (i === 10) bass(t, chord.root + 12, STEP * 5);
    MELODY.forEach(function (mm) { if (mm[0] === i && (bar % 2 === 0 || i > 8)) keys(t + swing, chord.notes[2] + mm[1] - 12); });
    if (i % 4 === 0) {
      var beat = Math.floor(s / 4);
      var delay = Math.max(0, (t - ctx.currentTime) * 1000);
      setTimeout(function () { if (playing) beatListeners.forEach(function (fn) { fn(beat); }); }, delay);
    }
  }

  function tick() {
    while (nextTime < ctx.currentTime + 0.15) {
      schedule(step, nextTime);
      nextTime += STEP; step++;
    }
  }

  function start() {
    if (!ensure()) return false;
    if (playing) return true;
    playing = true; step = 0; nextTime = ctx.currentTime + 0.06;
    master.gain.cancelScheduledValues(ctx.currentTime);
    master.gain.setValueAtTime(master.gain.value, ctx.currentTime);
    master.gain.linearRampToValueAtTime(0.75, ctx.currentTime + 0.4);
    timer = setInterval(tick, 25); tick();
    return true;
  }
  function stop() {
    if (!ctx || !playing) return;
    playing = false;
    clearInterval(timer); timer = null;
    master.gain.cancelScheduledValues(ctx.currentTime);
    master.gain.setValueAtTime(master.gain.value, ctx.currentTime);
    master.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.25);
  }
  function setProfile(name, instant) {
    var p = PROFILES[name] || PROFILES.balanced;
    if (!ctx) return p;
    var t = ctx.currentTime, k = instant ? 0.001 : 0.25;
    eq.low.gain.setTargetAtTime(p.low, t, k);
    eq.mid.gain.setTargetAtTime(p.mid, t, k);
    eq.pres.gain.setTargetAtTime(p.pres, t, k);
    eq.high.gain.setTargetAtTime(p.high, t, k);
    return p;
  }
  function level() {
    if (!ctx || !playing) return 0;
    analyser.getByteTimeDomainData(levelData);
    var sum = 0;
    for (var i = 0; i < levelData.length; i++) { var v = (levelData[i] - 128) / 128; sum += v * v; }
    return Math.min(1, Math.sqrt(sum / levelData.length) * 3.2);
  }

  global.AyeshAudio = {
    BPM: BPM,
    PROFILES: PROFILES,
    ensure: ensure,
    start: start,
    stop: stop,
    setProfile: setProfile,
    level: level,
    isPlaying: function () { return playing; },
    onBeat: function (fn) { beatListeners.push(fn); return function () { beatListeners = beatListeners.filter(function (f) { return f !== fn; }); }; }
  };
})(window);
