/*
 * Scamboo Club — sound made with the Web Audio API (no audio files).
 * A quiet lounge loop, a ringing phone and short game sounds. Starts only after
 * a click on "Enter the club"; the speaker button turns everything off.
 */
(function (root) {
  'use strict';
  var SB = root.SB;
  var ctx = null, master = null, music = null, on = false, playing = false, timer = null, step = 0, nextT = 0, ringTimer = null;
  var BPM = 84, BEAT = 60 / BPM;
  // Am7 – Dm7 – G7 – Cmaj7 (lounge jazz, two bars each)
  var CHORDS = [[57, 60, 64, 67], [50, 57, 60, 65], [55, 59, 62, 65], [48, 55, 59, 64]];
  var BASS = [[45, 52, 48, 50], [38, 45, 41, 43], [43, 50, 47, 45], [36, 43, 40, 38]];
  function hz(m) { return 440 * Math.pow(2, (m - 69) / 12); }

  function ensure() {
    if (ctx) return true;
    try {
      ctx = new (root.AudioContext || root.webkitAudioContext)();
      master = ctx.createGain(); master.gain.value = 0.9; master.connect(ctx.destination);
      music = ctx.createGain(); music.gain.value = 0.05; music.connect(master);
      return true;
    } catch (e) { return false; }
  }
  function note(freq, t0, dur, type, gain, dest, cutoff) {
    var o = ctx.createOscillator(), g = ctx.createGain(), f = ctx.createBiquadFilter();
    o.type = type; o.frequency.value = freq;
    f.type = 'lowpass'; f.frequency.value = cutoff || 1800;
    g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(gain, t0 + 0.03); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(f); f.connect(g); g.connect(dest || master);
    o.start(t0); o.stop(t0 + dur + 0.05);
  }
  function brush(t0, gain) {
    var len = Math.floor(ctx.sampleRate * 0.08), buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
    for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    var s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = buf; f.type = 'highpass'; f.frequency.value = 6000; g.gain.value = gain;
    s.connect(f); f.connect(g); g.connect(music); s.start(t0);
  }
  function schedule() {
    while (nextT < ctx.currentTime + 0.25) {
      var bar = Math.floor(step / 8) % 4, beat = step % 8; // 8 eighth-notes per bar
      if (beat === 0) CHORDS[bar].forEach(function (m) { note(hz(m), nextT, BEAT * 3.6, 'triangle', 0.22, music, 1400); note(hz(m) * 1.003, nextT, BEAT * 3.6, 'sine', 0.12, music, 1200); });
      if (beat === 4) CHORDS[bar].slice(1).forEach(function (m) { note(hz(m + 12), nextT + 0.02, BEAT * 1.2, 'sine', 0.06, music, 2400); });
      if (beat % 2 === 0) note(hz(BASS[bar][beat / 2]), nextT, BEAT * 0.9, 'triangle', 0.5, music, 600);
      brush(nextT + (beat % 2 ? BEAT * 0.16 : 0), beat % 2 ? 0.05 : 0.09);
      nextT += BEAT / 2; step++;
    }
  }
  function startMusic() {
    if (playing || !ctx) return;
    playing = true; nextT = ctx.currentTime + 0.1; step = 0;
    timer = setInterval(schedule, 90);
  }
  function stopMusic() { playing = false; clearInterval(timer); }

  function ringOnce() {
    if (!ctx || !on) return;
    var t0 = ctx.currentTime;
    for (var i = 0; i < 2; i++) {
      for (var k = 0; k < 12; k++) {
        note(440, t0 + i * 0.6 + k * 0.035, 0.03, 'square', 0.035, master, 3000);
        note(480, t0 + i * 0.6 + k * 0.035, 0.03, 'square', 0.035, master, 3000);
      }
    }
  }

  SB.sound = {
    start: function (withSound) { on = !!withSound; if (on && ensure()) { if (ctx.state === 'suspended') ctx.resume(); startMusic(); } },
    setOn: function (b) {
      on = !!b;
      if (on && ensure()) { if (ctx.state === 'suspended') ctx.resume(); startMusic(); }
      else stopMusic();
    },
    duck: function (b) { if (music && ctx) music.gain.setTargetAtTime(b ? 0.025 : 0.05, ctx.currentTime, 0.4); },
    ring: function (b) {
      clearInterval(ringTimer);
      if (b && on) { ringOnce(); ringTimer = setInterval(ringOnce, 2200); }
    },
    sfx: function (name) {
      if (!on || !ensure()) return;
      var t0 = ctx.currentTime;
      if (name === 'chip' || name === 'tick') { note(name === 'chip' ? 1320 : 990, t0, 0.07, 'sine', 0.12); if (name === 'chip') note(1760, t0 + 0.05, 0.06, 'sine', 0.08); }
      else if (name === 'scam') { note(220, t0, 0.18, 'sawtooth', 0.06, master, 900); note(330, t0 + 0.08, 0.22, 'sawtooth', 0.05, master, 1200); }
      else if (name === 'block') { note(330, t0, 0.12, 'square', 0.05, master, 1500); note(247, t0 + 0.1, 0.3, 'square', 0.05, master, 1200); }
      else if (name === 'win') { [523, 659, 784].forEach(function (f, i) { note(f, t0 + i * 0.09, 0.25, 'triangle', 0.12); }); }
      else if (name === 'turn') { note(660, t0, 0.12, 'sine', 0.08); note(880, t0 + 0.1, 0.14, 'sine', 0.07); }
      else if (name === 'fanfare') { [523, 659, 784, 1046].forEach(function (f, i) { note(f, t0 + i * 0.13, 0.35, 'triangle', 0.13); }); }
    }
  };
  // the old services API forwards to the new one
  if (SB.services) SB.services.sound = { play: function (n) { SB.sound.sfx(n === 'success' ? 'win' : n); } };
})(window);
