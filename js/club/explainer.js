/*
 * Scamboo Club — "Why it matters", an explainer that plays on the club's TV.
 * Six short animated scenes are drawn on the TV screen (canvas), with spoken
 * narration and captions. SB.tvPlayer runs the timing; the 3D scene calls
 * SB.explainer.draw() to paint the current frame.
 */
(function (root) {
  'use strict';
  var SB = root.SB, D = SB.data;
  function t(k, p) { return SB.i18n.t(k, p); }
  function asset(p) { return SB.ui && SB.ui.asset ? SB.ui.asset(p) : 'assets/img/' + p; }
  var DISPLAY = '"Bricolage Grotesque", "Arial Black", "PingFang SC", "Microsoft YaHei", sans-serif';
  var BODY = '"Atkinson Hyperlegible Next", "PingFang SC", "Microsoft YaHei", sans-serif';
  var imgs = {};
  function load(key, src) { var i = new Image(); i.onload = function () { imgs[key] = i; }; i.src = src; }
  D.TACTICS.forEach(function (tac) { load('chip:' + tac.id, asset('chips/' + tac.chip + '.svg')); });
  D.SCAMMERS.forEach(function (s) { load('s:' + s.id, asset('scammers/' + s.img + '.webp')); });

  function clamp(x) { return Math.max(0, Math.min(1, x)); }
  function easeOut(k) { return 1 - Math.pow(1 - clamp(k), 3); }
  function fit(g, text, maxW, size, font) { var s = size; do { g.font = font.replace('{s}', s); s -= 2; } while (g.measureText(text).width > maxW && s > 10); }
  function bg(g, w, h, a, b) { var gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, a); gr.addColorStop(1, b); g.fillStyle = gr; g.fillRect(0, 0, w, h); }
  function banner(g, w, label, k) {
    var x = -w + w * easeOut(k * 2);
    g.fillStyle = '#e0101c'; g.fillRect(x, 18, w, 44);
    g.fillStyle = '#fff'; g.textAlign = 'left'; g.textBaseline = 'middle'; fit(g, label, w - 60, 30, '{s}px ' + DISPLAY); g.fillText(label, x + 20, 41);   // longer labels (Spanish) shrink to fit
  }
  function center(g, text, x, y, maxW, size, color, font) { g.fillStyle = color; g.textAlign = 'center'; g.textBaseline = 'middle'; fit(g, text, maxW, size, (font || DISPLAY) === DISPLAY ? '{s}px ' + DISPLAY : 'bold {s}px ' + BODY); g.fillText(text, x, y); }
  function wrap(g, text, x, y, maxW, lh, color, size) {
    g.fillStyle = color; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = 'bold ' + size + 'px ' + BODY;
    var zh = SB.i18n.lang() === 'zh', parts = zh ? text.split('') : text.split(' '), lines = [], cur = '';
    parts.forEach(function (p) { var nx = cur ? cur + (zh ? '' : ' ') + p : p; if (g.measureText(nx).width > maxW && cur) { lines.push(cur); cur = p; } else cur = nx; });
    if (cur) lines.push(cur);
    lines.forEach(function (ln, i) { g.fillText(ln, x, y + (i - (lines.length - 1) / 2) * lh); });
  }

  var SCENES = [
    { key: 'tv.s1', draw: function (g, w, h, s) {
      bg(g, w, h, '#0c1a3a', '#06122a');
      banner(g, w, t('tv.special'), s);
      var k = easeOut(s * 1.4);
      g.save(); g.translate(w / 2, h / 2 - 10); g.scale(0.6 + 0.4 * k, 0.6 + 0.4 * k); g.globalAlpha = k;
      center(g, t('tv.t1'), 0, -30, w * 0.85, 76, '#ffe135');
      center(g, t('tv.t1b'), 0, 40, w * 0.8, 28, '#dce8ff', BODY);
      g.restore(); g.globalAlpha = 1;
    } },
    { key: 'tv.s2', draw: function (g, w, h, s) {
      bg(g, w, h, '#0c1a3a', '#06122a'); banner(g, w, t('tv.special'), 1);
      var k = easeOut(s * 1.6);
      if (SB.i18n.lang() === 'es') {
        // "$7.7B" does not read as Spanish ("billón" means a million million): count up to 7700 "millones de dólares"
        center(g, String(Math.round(7700 * k)), w / 2, h / 2 - 50, w * 0.9, 130, '#ffe135');
        center(g, 'millones de dólares', w / 2, h / 2 + 32, w * 0.86, 40, '#ffe135');
      } else center(g, '$' + (7.7 * k).toFixed(1) + 'B', w / 2, h / 2 - 30, w * 0.9, 150, '#ffe135');
      center(g, t('tv.t2'), w / 2, h / 2 + 70, w * 0.86, 28, '#dce8ff', BODY);
      g.globalAlpha = clamp(s * 3 - 1); center(g, t('tv.src2'), w / 2, h / 2 + 112, w * 0.8, 20, 'rgba(220,232,255,.75)', BODY); g.globalAlpha = 1;
    } },
    { key: 'tv.s3', draw: function (g, w, h, s) {
      bg(g, w, h, '#0b2346', '#041021'); banner(g, w, t('tv.special'), 1);
      var sea = h * 0.48;
      g.fillStyle = '#0a3a6b'; g.fillRect(0, sea, w, h - sea);
      var k = easeOut(s * 1.3);
      // tip of the iceberg (reported) and the much bigger part under water (not reported)
      g.fillStyle = '#e8f6ff'; g.beginPath(); g.moveTo(w / 2 - 70, sea); g.lineTo(w / 2 - 10, sea - 70); g.lineTo(w / 2 + 30, sea - 40); g.lineTo(w / 2 + 70, sea); g.closePath(); g.fill();
      g.fillStyle = 'rgba(180,220,255,' + (0.25 + 0.45 * k) + ')'; g.beginPath(); g.moveTo(w / 2 - 70, sea); g.lineTo(w / 2 - 170 * k, sea + 150 * k); g.lineTo(w / 2 + 40, sea + 175 * k); g.lineTo(w / 2 + 190 * k, sea + 110 * k); g.lineTo(w / 2 + 70, sea); g.closePath(); g.fill();
      center(g, t('tv.t3a'), w / 2, sea - 100, w * 0.8, 26, '#ffe135', BODY);
      g.globalAlpha = k; center(g, t('tv.t3b'), w / 2, sea + 120, w * 0.8, 30, '#ffffff', BODY); g.globalAlpha = 1;
    } },
    { key: 'tv.s4', draw: function (g, w, h, s) {
      bg(g, w, h, '#1a0b33', '#0b0418'); banner(g, w, t('tv.special'), 1);
      center(g, t('tv.t4'), w / 2, 100, w * 0.86, 44, '#ffcf3a');
      D.TACTICS.forEach(function (tac, i) {
        var k = easeOut(s * 2.2 - i * 0.08); if (k <= 0) return;
        var a = -Math.PI / 2 + i / 10 * Math.PI * 2, rx = 210, ry = 110, cx = w / 2 + Math.cos(a) * rx, cy = 275 + Math.sin(a) * ry, r = 30 * k;
        var im = imgs['chip:' + tac.id]; if (im) g.drawImage(im, cx - r, cy - r, r * 2, r * 2);
      });
      g.globalAlpha = clamp(s * 2 - 0.6); wrap(g, t('tv.t4b'), w / 2, 275, 220, 30, '#ffffff', 22); g.globalAlpha = 1;
    } },
    { key: 'tv.s5', draw: function (g, w, h, s) {
      bg(g, w, h, '#0a2a2e', '#04141a'); banner(g, w, t('tv.special'), 1);
      center(g, t('tv.t5'), w / 2, 100, w * 0.86, 40, '#7ff6ff');
      var cx = w / 2, cy = 270;
      g.save(); g.translate(cx, cy); g.strokeStyle = '#7ff6ff'; g.lineWidth = 10; g.shadowColor = '#34e7ff'; g.shadowBlur = 20;
      g.stroke(new Path2D('M0 -80 L64 -54 L64 0 C64 46 34 74 0 86 C-34 74 -64 46 -64 0 L-64 -54 Z')); g.restore();
      ['urgency', 'fear', 'flattery', 'moneyReward'].forEach(function (id, i) {
        var ph = ((s * 2.4 + i * 0.25) % 1), side = i % 2 ? 1 : -1;
        var x = cx + side * (260 - 190 * Math.min(1, ph * 1.6)) + (ph > 0.62 ? side * (ph - 0.62) * 260 : 0);
        var y = cy - 60 + i * 40 - (ph > 0.62 ? (ph - 0.62) * 120 : 0);
        var im = imgs['chip:' + id]; if (im) { g.globalAlpha = ph > 0.85 ? (1 - ph) * 6 : 1; g.drawImage(im, x - 24, y - 24, 48, 48); g.globalAlpha = 1; }
      });
      center(g, t('tv.t5b'), w / 2, 400, w * 0.84, 24, '#dce8ff', BODY);
    } },
    { key: 'tv.s6', draw: function (g, w, h, s) {
      bg(g, w, h, '#2a0f3f', '#10061c');
      center(g, 'SCAMBOO!', w / 2, 92, w * 0.8, 86, '#ff7cc4');
      D.SCAMMERS.forEach(function (sc, i) {
        var k = easeOut(s * 2.4 - i * 0.12); if (k <= 0) return;
        var x = 70 + i * 100, y = 220 - (1 - k) * 40, im = imgs['s:' + sc.id];
        g.save(); g.globalAlpha = k; g.beginPath(); g.arc(x, y, 40, 0, Math.PI * 2); g.clip(); g.fillStyle = '#263248'; g.fill(); if (im) g.drawImage(im, x - 40, y - 40, 80, 80); g.restore();
        g.strokeStyle = '#ff3ea5'; g.lineWidth = 4; g.beginPath(); g.arc(x, y, 40, 0, Math.PI * 2); g.stroke(); g.globalAlpha = 1;
      });
      center(g, t('tv.t6'), w / 2, 320, w * 0.88, 34, '#ffffff');
      g.globalAlpha = clamp(s * 2 - 0.8); center(g, t('tv.t6b'), w / 2, 380, w * 0.86, 26, '#ffe135', BODY); g.globalAlpha = 1;
    } }
  ];

  function narration(i) { return t(SCENES[i].key); }
  /* a scene lasts as long as its recorded narration and a breath (or a reading pace where it is not recorded) */
  function durationOf(i) {
    var n = narration(i), zh = SB.i18n.lang() === 'zh', sp = SB.services && SB.services.speech;
    var rec = sp && sp.duration ? sp.duration(n, 'narrator') : null;
    if (rec) return rec / Math.max(0.6, Math.min(1.6, ((SB.app && SB.app.settings().rate) || 0.95) / 0.95)) + 0.9;
    return Math.max(6.5, n.length / (zh ? 4.6 : 14));
  }

  /* the player: scene timing, narration, captions */
  var P = { idx: 0, playing: false, active: false, ended: false, acc: 0, t0: 0, narrDone: true, token: 0, listeners: [] };
  function emit() { P.listeners.forEach(function (f) { f(P); }); }
  function now() { return performance.now() / 1000; }
  P.time = function () { return P.acc + (P.playing ? now() - P.t0 : 0); };
  P.voices = function () { return SB.app && SB.app.voicesOn ? SB.app.voicesOn() : false; };
  function narrate() {
    var tok = ++P.token; P.narrDone = true;
    if (!P.voices() || !SB.services || !SB.services.speech.supported) return;
    P.narrDone = false;
    SB.services.speech.speak(narration(P.idx), { onDone: function () { if (tok === P.token) P.narrDone = true; } });
    if (P.idx + 1 < SCENES.length) SB.services.speech.prefetch(narration(P.idx + 1), 'narrator');
  }
  P.go = function (i) { P.idx = Math.max(0, Math.min(SCENES.length - 1, i)); P.acc = 0; P.t0 = now(); P.ended = false; P.held = false; if (P.playing) narrate(); else { P.token++; SB.services && SB.services.speech.stop(); } emit(); };
  /* pausing holds the recorded narration where it is, and play goes on from there */
  P.play = function () {
    var sp = SB.services && SB.services.speech, held = P.held; P.held = false;
    if (P.ended) { P.idx = 0; P.acc = 0; P.ended = false; held = false; }
    P.playing = true; P.t0 = now();
    if (held === 'done') { /* this scene's narration was already over */ } else if (!(held === 'clip' && sp.resume())) narrate();
    emit();
  };
  P.pause = function () {
    if (!P.playing) return; P.acc = P.time(); P.playing = false;
    var sp = SB.services && SB.services.speech;
    P.held = P.narrDone && P.voices() ? 'done' : !P.narrDone && sp && sp.pause() ? 'clip' : false;
    if (P.held !== 'clip') { P.token++; sp && sp.stop(); }
    emit();
  };
  P.start = function () { P.active = true; P.idx = 0; P.acc = 0; P.ended = false; P.held = false; P.play(); };
  P.stop = function () { P.pause(); if (P.held === 'clip') { P.token++; SB.services.speech.stop(); } P.held = false; P.active = false; emit(); };
  P.subscribe = function (f) { P.listeners.push(f); return function () { P.listeners = P.listeners.filter(function (x) { return x !== f; }); }; };
  P.tick = function () {
    if (!P.active || !P.playing) return;
    if (P.time() >= durationOf(P.idx) && (P.narrDone || P.time() > durationOf(P.idx) + 12)) {
      if (P.idx < SCENES.length - 1) P.go(P.idx + 1);
      else { P.acc = durationOf(P.idx); P.playing = false; P.ended = true; emit(); }
    }
  };
  setInterval(P.tick, 200);

  SB.tvPlayer = P;
  SB.explainer = {
    count: SCENES.length, narration: narration, duration: durationOf,
    draw: function (g, w, h) {
      var sc = SCENES[P.idx]; if (!sc) return;
      var s = Math.min(1, P.time() / Math.max(2.5, durationOf(P.idx) * 0.6));
      g.save(); g.scale(w / 640, h / 460); sc.draw(g, 640, 460, s); g.restore();
      // progress bar
      g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(0, h - 8, w, 8);
      g.fillStyle = '#ffe135'; g.fillRect(0, h - 8, w * ((P.idx + Math.min(1, P.time() / durationOf(P.idx))) / SCENES.length), 8);
    }
  };
})(window);
