/*
 * Scamboo Club — the game, played on the club's table in 3D.
 *
 * Classic script. The 3D module calls SB.club3d.makeBoard(THREE, H) once and
 * then board.sync(game, ui) whenever the game changes. The board works out
 * where every chip and card should be and moves it there (chips fly from the
 * supply to a player's mat, victim cards slide to whoever scammed them, and
 * so on). The HTML layer puts real buttons over the chips and cards
 * (data-anchor="…"), so the game works with a keyboard and a screen reader.
 *
 * Mats are drawn in the club's neon look, following the layout of the printed
 * Center Mat and Player Mat (decks, 5 active victims, chip supply; scammer
 * card, chips, defense card).
 */
(function (root) {
  'use strict';
  var SB = root.SB = root.SB || {};
  SB.club3d = SB.club3d || {};

  var A = 2.1, B = 1.75, TOP = 0.805;                  // oval table, half-axes and felt height
  var VW = 0.25, VH = 0.30, SW = 0.25, SH = 0.33, DW = 0.14, DH = 0.33, CT = 0.004;
  var CR = 0.055, CHH = 0.0125;
  var CM = { w: 1.9, d: 1.25 }, CMS = 1.16;             // center mat (drawn at 1.9 × 1.25, shown 16% larger)
  var PM = { w: 1.3, d: 0.64, z: 1.13 }, PMS = 1.12;    // your mat
  var BM = { w: 0.8, d: 0.36 };                         // a regular's mat

  /* seats around the oval (table-local x, z; +z is your side) */
  function seatAt(th) { return [(A + 0.52) * Math.cos(th), (B + 0.55) * Math.sin(th)]; }
  var SEATS = {
    S:  { th: Math.PI / 2 }, W: { th: Math.PI, mat: [-1.5, 0] }, NW: { th: -2.25, mat: [-1.3, -1.02] },
    N:  { th: -Math.PI / 2, mat: [0, -1.08] }, NE: { th: -0.89, mat: [1.3, -1.02] }, E: { th: 0, mat: [1.5, 0] }
  };
  Object.keys(SEATS).forEach(function (k) { SEATS[k].pos = seatAt(SEATS[k].th); });
  var LAYOUTS = { 1: ['N'], 2: ['NW', 'NE'], 3: ['W', 'N', 'E'], 4: ['W', 'NW', 'NE', 'E'] };
  SB.club3d.TABLE = { A: A, B: B, TOP: TOP, SEATS: SEATS, LAYOUTS: LAYOUTS };

  SB.club3d.makeBoard = function (THREE, H) {
    var D = SB.data, L = H.L, tt = H.tt;
    var group = new THREE.Group();
    var imgs = {};
    var NPC_COLORS = { 'yahooze': '#ffb020', 'scamboo': '#ff7a1a', 'sagi-sushi': '#2be38b', 'officer-whang': '#3d8bff', 'confidence-man': '#a25bff', 'perfect-lover-alex': '#ff3b6b' };

    function zh() { return H.lang() === 'zh'; }
    function T(en, zhs) { return zh() ? zhs : en; }

    /* ---------------- drawing helpers ---------------- */
    function feltBg(g, w, h, c1, c2) {
      var gr = g.createRadialGradient(w / 2, h * 0.45, 20, w / 2, h / 2, Math.max(w, h) * 0.7);
      gr.addColorStop(0, c1); gr.addColorStop(1, c2);
      g.fillStyle = gr; H.roundRect(g, 0, 0, w, h, Math.min(w, h) * 0.04); g.fill();
      g.save(); H.roundRect(g, 0, 0, w, h, Math.min(w, h) * 0.04); g.clip();
      g.strokeStyle = 'rgba(255,255,255,.035)'; g.lineWidth = 2;
      for (var i = -h; i < w; i += 46) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + h, h); g.stroke(); }
      for (var n = 0; n < (w * h) / 260; n++) { g.fillStyle = 'rgba(255,255,255,' + (Math.random() * 0.035) + ')'; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); }
      g.restore();
    }
    function neonFrame(g, x, y, w, h, r, col, lw) {
      g.save(); g.shadowColor = col; g.shadowBlur = lw * 3; g.strokeStyle = col; g.lineWidth = lw;
      H.roundRect(g, x, y, w, h, r); g.stroke(); g.restore();
    }
    function slot(g, k, x, y, w, h, col, label, opts) {
      // a dashed card slot with a coloured tab, like the printed mats, in neon
      var px = function (m) { return m * k; };
      g.save();
      g.fillStyle = 'rgba(8,4,18,.55)'; H.roundRect(g, px(x), px(y), px(w), px(h), px(0.018)); g.fill();
      g.setLineDash([px(0.014), px(0.01)]); g.lineWidth = px(0.004); g.strokeStyle = col; g.shadowColor = col; g.shadowBlur = px(0.012);
      H.roundRect(g, px(x), px(y), px(w), px(h), px(0.018)); g.stroke(); g.setLineDash([]);
      if (label) {
        var tabH = px(0.04);
        g.shadowBlur = 0; g.fillStyle = col; H.roundRect(g, px(x), px(y), px(w), tabH, px(0.016)); g.fill();
        g.fillStyle = (opts && opts.ink) || '#140a1e'; g.textAlign = 'center'; g.textBaseline = 'middle';
        H.fitText(g, label, px(w) - px(0.02), px(0.026), '{s}px ' + H.DISPLAY); g.fillText(label, px(x + w / 2), px(y) + tabH / 2 + px(0.002));
      }
      if (opts && opts.icon) { g.globalAlpha = 0.22; g.fillStyle = col; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = px(opts.iconSize || 0.1) + 'px ' + H.DISPLAY; g.fillText(opts.icon, px(x + w / 2), px(y + h / 2 + 0.02)); g.globalAlpha = 1; }
      g.restore();
    }
    function chipRing(g, k, cx, cy, r, tac, label, fs) {
      g.save();
      g.fillStyle = 'rgba(8,4,18,.6)'; g.beginPath(); g.arc(cx * k, cy * k, r * k, 0, Math.PI * 2); g.fill();
      g.setLineDash([r * k * 0.18, r * k * 0.12]); g.lineWidth = r * k * 0.07; g.strokeStyle = tac.color; g.shadowColor = tac.color; g.shadowBlur = r * k * 0.25;
      g.beginPath(); g.arc(cx * k, cy * k, r * k, 0, Math.PI * 2); g.stroke(); g.setLineDash([]);
      var im = imgs['chip:' + tac.id];
      if (im) { g.globalAlpha = 0.22; g.shadowBlur = 0; g.drawImage(im, (cx - r * 0.8) * k, (cy - r * 0.8) * k, r * 1.6 * k, r * 1.6 * k); g.globalAlpha = 1; }
      if (label) {
        g.shadowBlur = 0; g.fillStyle = '#f3ecff'; g.textAlign = 'center'; g.textBaseline = 'top';
        var nm = L(tac.name); H.fitText(g, nm, (r * 2.4) * k, fs * k, 'bold {s}px ' + H.BODY); g.fillText(nm, cx * k, (cy + r + 0.012) * k);
      }
      g.restore();
    }

    /* ---------------- center mat ---------------- */
    var CMK = 1080;   // px per metre
    function cmX(i) { return 0.0775 + 0.295 * i; }           // victim slot left edge (6 slots: 5 victims + deck)
    function supplyX(k) { return 0.95 + (k - 4.5) * 0.17; }
    var centerTex = H.canvasTex(Math.round(CM.w * CMK), Math.round(CM.d * CMK), function (g, w, h) {
      var k = CMK;
      feltBg(g, w, h, '#2b1552', '#100820');
      neonFrame(g, 10, 10, w - 20, h - 20, 40, '#ff3ea5', 7);
      neonFrame(g, 26, 26, w - 52, h - 52, 30, 'rgba(52,231,255,.55)', 2.5);
      // decks (top corners)
      slot(g, k, 0.05, 0.05, 0.4, 0.27, '#34e7ff', T('DEFENSE DECK', '防御牌堆'), { icon: '⛨', iconSize: 0.14 });
      slot(g, k, 1.45, 0.05, 0.4, 0.27, '#b26bff', T('SCAMMER DECK', '骗子牌堆'), { icon: '☻', iconSize: 0.14 });
      // title with the mascots
      g.save(); g.textAlign = 'center'; g.textBaseline = 'middle';
      g.font = (0.105 * k) + 'px ' + H.DISPLAY; g.lineJoin = 'round';
      g.shadowColor = '#ff3ea5'; g.shadowBlur = 30; g.lineWidth = 0.012 * k; g.strokeStyle = '#ff3ea5'; g.strokeText('SCAMBOO!', 0.95 * k, 0.13 * k);
      g.shadowBlur = 8; g.fillStyle = '#ffe9f6'; g.fillText('SCAMBOO!', 0.95 * k, 0.13 * k);
      g.shadowColor = '#34e7ff'; g.shadowBlur = 12; g.fillStyle = '#c9fbff';
      var tag = T('THINK LIKE A SCAMMER · LEARN TO DEFEND', '像骗子一样思考 · 学会保护自己');
      H.fitText(g, tag, 0.56 * k, 0.03 * k, '{s}px ' + H.DISPLAY); g.fillText(tag, 0.95 * k, 0.255 * k);
      g.restore();
      if (imgs['m:panda']) g.drawImage(imgs['m:panda'], 0.47 * k, 0.17 * k, 0.17 * k, 0.17 * k * 259 / 420);
      if (imgs['m:fox']) g.drawImage(imgs['m:fox'], 1.26 * k, 0.17 * k, 0.17 * k, 0.17 * k * 252 / 420);
      // active victims + victim deck
      g.save(); g.fillStyle = '#ffcf3a'; g.textBaseline = 'middle'; g.textAlign = 'left'; g.font = (0.034 * k) + 'px ' + H.DISPLAY;
      g.shadowColor = '#ffcf3a'; g.shadowBlur = 10; g.fillText('★ ' + T('ACTIVE VICTIMS', '当前受害者'), 0.08 * k, 0.375 * k); g.restore();
      for (var i = 0; i < 5; i++) slot(g, k, cmX(i), 0.405, 0.27, 0.345, '#ffcf3a', null, { icon: '?', iconSize: 0.12 });
      slot(g, k, cmX(5), 0.405, 0.27, 0.345, '#34e7ff', T('VICTIM DECK', '受害者牌堆'), {});
      // chip supply
      g.save(); g.fillStyle = '#ffcf3a'; g.textBaseline = 'middle'; g.textAlign = 'left'; g.font = (0.034 * k) + 'px ' + H.DISPLAY;
      g.shadowColor = '#ffcf3a'; g.shadowBlur = 10; g.fillText('★ ' + T('SCAM TACTIC CHIPS', '骗术筹码'), 0.08 * k, 0.81 * k);
      g.shadowBlur = 0; g.fillStyle = 'rgba(243,236,255,.8)'; g.textAlign = 'right'; g.font = 'bold ' + (0.024 * k) + 'px ' + H.BODY;
      g.fillText(T('take 3 different, or 2 of the same', '拿 3 枚不同的，或 2 枚相同的'), 1.84 * k, 0.812 * k); g.restore();
      D.TACTICS.forEach(function (tac, j) { chipRing(g, k, supplyX(j), 0.96, 0.068, tac, true, 0.024); });
    }, { text: true });
    var centerMat = new THREE.Mesh(new THREE.PlaneGeometry(CM.w * CMS, CM.d * CMS), new THREE.MeshStandardMaterial({ map: centerTex, roughness: 0.9, envMapIntensity: 0.2, emissive: 0xffffff, emissiveMap: centerTex, emissiveIntensity: 0.14 }));
    centerMat.rotation.x = -Math.PI / 2; centerMat.position.y = TOP + 0.001; centerMat.receiveShadow = true; group.add(centerMat);
    function cm(x, y) { return new THREE.Vector3((x - CM.w / 2) * CMS, TOP, (y - CM.d / 2) * CMS); }   // center-mat canvas metres → table-local

    /* ---------------- player mats ---------------- */
    function matTexture(kind, color, title) {
      var w = kind === 'you' ? PM.w : BM.w, d = kind === 'you' ? PM.d : BM.d, k = kind === 'you' ? 1230 : 1100;
      return H.canvasTex(Math.round(w * k), Math.round(d * k), function (g, cw, ch) {
        feltBg(g, cw, ch, kind === 'you' ? '#2a1648' : '#1f1236', '#0f0820');
        neonFrame(g, 8, 8, cw - 16, ch - 16, 26, color, 5);
        if (kind === 'you') {
          slot(g, k, 0.04, 0.05, 0.28, 0.43, '#ff3ea5', T('SCAMMER CARD', '骗子牌'), {});
          slot(g, k, 0.36, 0.05, 0.58, 0.43, '#ffcf3a', T('YOUR CHIPS · MAX 10', '你的筹码 · 最多 10 枚'), {});
          D.TACTICS.forEach(function (tac, j) { var c = j % 5, r = Math.floor(j / 5); chipRing(g, k, 0.65 + (c - 2) * 0.112, 0.19 + r * 0.17, 0.046, tac, true, 0.017); });
          slot(g, k, 0.98, 0.05, 0.28, 0.43, '#34e7ff', T('DEFENSE CARD', '防御牌'), {});
          // the three steps, as a reminder on the mat itself
          var steps = [['1', T('COLLECT chips', '收集筹码'), '#ffcf3a'], ['2', T('SCAM a victim', '诈骗受害者'), '#ff3ea5'], ['3', T('BLOCK a scam', '挡住骗局'), '#34e7ff']];
          steps.forEach(function (s, i) {
            var x = 0.05 + i * 0.4;
            g.save(); g.fillStyle = 'rgba(8,4,18,.6)'; H.roundRect(g, x * k, 0.52 * k, 0.37 * k, 0.08 * k, 0.04 * k); g.fill();
            g.strokeStyle = s[2]; g.lineWidth = 0.004 * k; g.shadowColor = s[2]; g.shadowBlur = 8; H.roundRect(g, x * k, 0.52 * k, 0.37 * k, 0.08 * k, 0.04 * k); g.stroke();
            g.shadowBlur = 0; g.fillStyle = s[2]; g.beginPath(); g.arc((x + 0.04) * k, 0.56 * k, 0.027 * k, 0, Math.PI * 2); g.fill();
            g.fillStyle = '#140a1e'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = (0.034 * k) + 'px ' + H.DISPLAY; g.fillText(s[0], (x + 0.04) * k, 0.563 * k);
            g.fillStyle = '#f7f2ff'; g.textAlign = 'left'; H.fitText(g, s[1], 0.27 * k, 0.032 * k, '{s}px ' + H.DISPLAY); g.fillText(s[1], (x + 0.08) * k, 0.563 * k);
            if (i < 2) { g.fillStyle = 'rgba(255,255,255,.5)'; g.font = (0.03 * k) + 'px ' + H.DISPLAY; g.fillText('›', (x + 0.375) * k, 0.56 * k); }
            g.restore();
          });
        } else {
          slot(g, k, 0.03, 0.03, 0.18, 0.3, color, null, { icon: '☻', iconSize: 0.08 });
          D.TACTICS.forEach(function (tac, j) { var c = j % 5, r = Math.floor(j / 5); chipRing(g, k, 0.44 + (c - 2) * 0.08, 0.11 + r * 0.14, 0.033, tac, false); });
          slot(g, k, 0.665, 0.03, 0.105, 0.3, '#34e7ff', null, { icon: '⛨', iconSize: 0.06 });
          g.save(); g.fillStyle = color; g.textAlign = 'center'; g.textBaseline = 'middle'; H.fitText(g, title, 0.4 * k, 0.026 * k, '{s}px ' + H.DISPLAY);
          g.shadowColor = color; g.shadowBlur = 8; g.fillText(title, 0.44 * k, 0.325 * k); g.restore();
        }
      }, { text: true });
    }

    /* ---------------- card faces ---------------- */
    function chipIcon(g, id, x, y, s) { var im = imgs['chip:' + id]; if (im) g.drawImage(im, x, y, s, s); else { g.fillStyle = D.tactic[id].color; g.beginPath(); g.arc(x + s / 2, y + s / 2, s / 2, 0, Math.PI * 2); g.fill(); } }
    function victimFront(id) {
      return H.canvasTex(300, 360, function (g, w, h) {
        var v = D.victim[id], tier = v.score >= 4 ? '#ff3ea5' : v.score >= 2 ? '#ffcf3a' : '#34e7ff';
        g.fillStyle = '#fbf7ea'; H.roundRect(g, 0, 0, w, h, 22); g.fill();
        g.fillStyle = tier; H.roundRect(g, 0, 0, w, 64, 22); g.fill(); g.fillRect(0, 40, w, 24);
        g.strokeStyle = tier; g.lineWidth = 8; H.roundRect(g, 4, 4, w - 8, h - 8, 20); g.stroke();
        g.fillStyle = '#17141c'; g.textAlign = 'left'; g.textBaseline = 'middle';
        H.fitText(g, L(v.name), w - 96, 34, '{s}px ' + H.DISPLAY); g.fillText(L(v.name), 16, 34);
        // points coin
        g.fillStyle = '#ffcf3a'; g.beginPath(); g.arc(w - 38, 34, 26, 0, Math.PI * 2); g.fill(); g.strokeStyle = '#8a5a00'; g.lineWidth = 4; g.stroke();
        g.fillStyle = '#3a2600'; g.textAlign = 'center'; g.font = '36px ' + H.DISPLAY; g.fillText(String(v.score), w - 38, 37);
        var im = imgs['v:' + id]; if (im) g.drawImage(im, w / 2 - 82, 72, 164, 164);
        g.fillStyle = '#5b4a3a'; g.textAlign = 'center'; H.fitText(g, L(v.trait), w - 24, 22, 'bold {s}px ' + H.BODY); g.fillText(L(v.trait), w / 2, 250);
        // what they fall for
        g.fillStyle = 'rgba(23,20,28,.08)'; H.roundRect(g, 12, 270, w - 24, 78, 16); g.fill();
        var needs = Object.keys(v.needs), n = needs.length, s = 52, gap = 8, tw = 0;
        needs.forEach(function (t) { tw += s + (v.needs[t] > 1 ? 30 : 0) + gap; }); tw -= gap;
        var x = w / 2 - tw / 2;
        needs.forEach(function (t) {
          chipIcon(g, t, x, 283, s); x += s;
          if (v.needs[t] > 1) { g.fillStyle = '#17141c'; g.font = '28px ' + H.DISPLAY; g.textAlign = 'left'; g.fillText('×' + v.needs[t], x + 2, 311); x += 30; }
          x += gap;
        });
      }, { text: true });
    }
    var victimBack = H.canvasTex(300, 360, function (g, w, h) {
      var gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#0f5d63'); gr.addColorStop(1, '#0a3440');
      g.fillStyle = gr; H.roundRect(g, 0, 0, w, h, 22); g.fill();
      g.strokeStyle = '#9ff6ff'; g.lineWidth = 7; H.roundRect(g, 14, 14, w - 28, h - 28, 14); g.stroke();
      g.fillStyle = '#d9fdff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '130px ' + H.DISPLAY; g.fillText('?', w / 2, h / 2 - 20);
      H.fitText(g, T('VICTIM CARD', '受害者牌'), w - 60, 34, '{s}px ' + H.DISPLAY); g.fillText(T('VICTIM CARD', '受害者牌'), w / 2, h - 64);
    }, { text: true });
    function scammerFront(id) {
      return H.canvasTex(300, 396, function (g, w, h) {
        var s = D.scammer[id], col = NPC_COLORS[id];
        g.fillStyle = '#140a1e'; H.roundRect(g, 0, 0, w, h, 22); g.fill();
        g.save(); g.shadowColor = col; g.shadowBlur = 16; g.strokeStyle = col; g.lineWidth = 8; H.roundRect(g, 6, 6, w - 12, h - 12, 18); g.stroke(); g.restore();
        var im = imgs['s:' + id]; if (im) { g.save(); H.roundRect(g, 18, 18, w - 36, w - 36, 14); g.clip(); g.drawImage(im, 18, 18, w - 36, w - 36); g.restore(); }
        g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; H.fitText(g, L(s.name), w - 30, 34, '{s}px ' + H.DISPLAY); g.fillText(L(s.name), w / 2, w + 6);
        var cs = 52; s.tactics.forEach(function (t, i) { chipIcon(g, t, w / 2 - cs - 6 + i * (cs + 12), w + 30, cs); });
      }, { text: true });
    }
    var scammerBack = H.canvasTex(300, 396, function (g, w, h) {
      var gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#6b0a1c'); gr.addColorStop(1, '#2a0410');
      g.fillStyle = gr; H.roundRect(g, 0, 0, w, h, 22); g.fill();
      g.strokeStyle = '#ffcf3a'; g.lineWidth = 6; H.roundRect(g, 14, 14, w - 28, h - 28, 14); g.stroke();
      H.drawLogo(g, w / 2 - 80, 70, 160, true);
      g.fillStyle = '#ffe9a8'; g.textAlign = 'center'; g.textBaseline = 'middle'; H.fitText(g, T('SCAMMER CARD', '骗子牌'), w - 60, 38, '{s}px ' + H.DISPLAY); g.fillText(T('SCAMMER CARD', '骗子牌'), w / 2, 300);
    }, { text: true });
    function defenseFront(id) {
      return H.canvasTex(180, 424, function (g, w, h) {
        var d = D.defense[id];
        var gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#dff3ff'); gr.addColorStop(1, '#b8dcff');
        g.fillStyle = gr; H.roundRect(g, 0, 0, w, h, 18); g.fill();
        g.strokeStyle = '#2b7bff'; g.lineWidth = 7; H.roundRect(g, 4, 4, w - 8, h - 8, 16); g.stroke();
        g.fillStyle = '#0d2a66'; g.textAlign = 'center'; g.textBaseline = 'middle';
        var words = L(d.name).split(' '), lines = [], cur = '';
        g.font = '30px ' + H.DISPLAY;
        words.forEach(function (wd) { var t2 = cur ? cur + ' ' + wd : wd; if (g.measureText(t2).width > w - 24 && cur) { lines.push(cur); cur = wd; } else cur = t2; });
        if (cur) lines.push(cur);
        lines.slice(0, 3).forEach(function (ln, i) { H.fitText(g, ln, w - 20, 30, '{s}px ' + H.DISPLAY); g.fillText(ln, w / 2, 36 + i * 32); });
        var im = imgs['d:' + id]; if (im) g.drawImage(im, 12, 120, w - 24, (w - 24) * 220 / 251);
        g.fillStyle = '#0d2a66'; g.font = 'bold 20px ' + H.BODY; g.fillText(T('Protects against', '防住'), w / 2, 300);
        chipIcon(g, d.counters, w / 2 - 34, 316, 68);
        H.fitText(g, L(D.tactic[d.counters].name), w - 20, 22, 'bold {s}px ' + H.BODY); g.fillText(L(D.tactic[d.counters].name), w / 2, 402);
      }, { text: true });
    }
    var defenseBack = H.canvasTex(180, 424, function (g, w, h) {
      var gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#2b7bff'); gr.addColorStop(1, '#0d2a66');
      g.fillStyle = gr; H.roundRect(g, 0, 0, w, h, 18); g.fill();
      g.strokeStyle = '#c9e6ff'; g.lineWidth = 6; H.roundRect(g, 12, 12, w - 24, h - 24, 12); g.stroke();
      g.save(); g.translate(w / 2, h / 2 - 30); g.strokeStyle = '#e8f5ff'; g.lineWidth = 9; g.shadowColor = '#9fd2ff'; g.shadowBlur = 14;
      g.stroke(new Path2D('M0 -60 L50 -40 L50 0 C50 35 26 58 0 68 C-26 58 -50 35 -50 0 L-50 -40 Z')); g.restore();
      g.fillStyle = '#e8f5ff'; g.textAlign = 'center'; g.textBaseline = 'middle'; H.fitText(g, T('DEFENSE', '防御'), w - 30, 32, '{s}px ' + H.DISPLAY); g.fillText(T('DEFENSE', '防御'), w / 2, h - 80);
    }, { text: true });

    /* ---------------- meshes ---------------- */
    var edgeM = new THREE.MeshStandardMaterial({ color: 0xf2ead8, roughness: 0.6 });
    function cardMesh(w, h, front, back) {
      var fm = new THREE.MeshStandardMaterial({ map: front, roughness: 0.55, envMapIntensity: 0.3, emissive: 0xffffff, emissiveMap: front, emissiveIntensity: 0.12 });
      var bm = new THREE.MeshStandardMaterial({ map: back, roughness: 0.55, envMapIntensity: 0.3, emissive: 0xffffff, emissiveMap: back, emissiveIntensity: 0.1 });
      var m = new THREE.Mesh(new THREE.BoxGeometry(w, CT, h), [edgeM, edgeM, fm, bm, edgeM, edgeM]);
      m.castShadow = true; m.receiveShadow = true; m.rotation.order = 'YXZ';
      return m;
    }
    function glowPlane(w, h, color) {
      var p = new THREE.Mesh(new THREE.PlaneGeometry(w + 0.035, h + 0.035), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(2.2), toneMapped: false, transparent: true, opacity: 0.0, depthWrite: false }));
      p.rotation.x = -Math.PI / 2; p.position.y = -CT / 2 - 0.0004; p.visible = false; p.renderOrder = 1; return p;
    }

    var victims = {}, scammers = {}, defenses = {}, chips = [];
    D.VICTIMS.forEach(function (v) {
      var m = cardMesh(VW, VH, victimFront(v.id), victimBack); m.userData.kind = 'victim'; m.userData.vid = v.id;
      m.userData.glow = glowPlane(VW, VH, '#34e7ff'); m.add(m.userData.glow);
      victims[v.id] = m; group.add(m);
      m.position.copy(cm(cmX(5) + 0.135, 0.585)); m.rotation.x = Math.PI; m.userData.flip = 1;
    });
    D.SCAMMERS.forEach(function (s) {
      var m = cardMesh(SW, SH, scammerFront(s.id), scammerBack); scammers[s.id] = m; group.add(m);
      m.position.copy(cm(1.65, 0.205)); m.rotation.x = Math.PI; m.userData.flip = 1;
    });
    D.DEFENSES.forEach(function (d) {
      var m = cardMesh(DW, DH, defenseFront(d.id), defenseBack); defenses[d.id] = m; group.add(m);
      m.position.copy(cm(0.25, 0.205)); m.rotation.x = Math.PI; m.userData.flip = 1;
    });
    var chipGeo = new THREE.CylinderGeometry(CR, CR, CHH, 36);
    var chipMats = {};
    D.TACTICS.forEach(function (tac) {
      var face = new THREE.MeshStandardMaterial({ map: H.chipTex[tac.id], roughness: 0.5, envMapIntensity: 0.35, emissive: 0xffffff, emissiveMap: H.chipTex[tac.id], emissiveIntensity: 0.18 });
      chipMats[tac.id] = [new THREE.MeshStandardMaterial({ color: new THREE.Color(tac.color), roughness: 0.35, emissive: new THREE.Color(tac.color), emissiveIntensity: 0.15 }), face, face];
      for (var i = 0; i < 7; i++) {
        var c = new THREE.Mesh(chipGeo, chipMats[tac.id]); c.castShadow = true; c.receiveShadow = true;
        c.userData = { kind: 'chip', tac: tac.id, loc: null, idx: 0 };
        c.position.copy(cm(supplyX(D.TACTIC_IDS.indexOf(tac.id)), 0.96)); c.position.y = TOP + CHH / 2 + i * CHH; c.scale.setScalar(CMS); chips.push(c); group.add(c);
      }
    });
    // selection rings under the supply piles
    var selRings = {};
    D.TACTICS.forEach(function (tac, j) {
      var r = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.008, 8, 40), new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffcf3a').multiplyScalar(2.4), toneMapped: false }));
      r.rotation.x = Math.PI / 2; r.position.copy(cm(supplyX(j), 0.96)); r.position.y = TOP + 0.004; r.scale.setScalar(CMS); r.visible = false; group.add(r); selRings[tac.id] = r;
    });

    /* ---------------- mats per seat (built when you sit down) ---------------- */
    var seats = [];    // pid → { key, rot, origin(Vector3), mat mesh, kind }
    var matMeshes = [];
    function seatFrame(key) {
      var S = SEATS[key], p = S.pos, len = Math.hypot(p[0], p[1]);
      var rot = Math.atan2(p[0] / len, p[1] / len);
      var o = key === 'S' ? [0, PM.z] : S.mat;
      return { key: key, rot: rot, origin: new THREE.Vector3(o[0], TOP, o[1]), s: key === 'S' ? PMS : 1 };
    }
    function local(seat, x, z) {     // mat-local metres (x right, z toward the seat) → table-local
      var c = Math.cos(seat.rot), s = Math.sin(seat.rot); x *= seat.s; z *= seat.s;
      return new THREE.Vector3(seat.origin.x + x * c + z * s, TOP, seat.origin.z - x * s + z * c);
    }
    function layout(players, keys) {
      matMeshes.forEach(function (m) { group.remove(m); m.geometry.dispose(); }); matMeshes = [];
      seats = players.map(function (p, i) {
        var key = i === 0 ? 'S' : keys[i - 1];
        var f = seatFrame(key);
        f.kind = i === 0 ? 'you' : 'bot';
        f.color = i === 0 ? '#ffcf3a' : NPC_COLORS[p.npc] || '#b26bff';
        var w = i === 0 ? PM.w : BM.w, d = i === 0 ? PM.d : BM.d;
        var tex = matTexture(f.kind, f.color, i === 0 ? '' : (p.npc ? L(D.scammer[p.npc].name) : p.name));
        var m = new THREE.Mesh(new THREE.PlaneGeometry(w * f.s, d * f.s), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9, envMapIntensity: 0.25, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.14 }));
        m.rotation.order = 'YXZ'; m.rotation.y = f.rot; m.rotation.x = -Math.PI / 2;
        m.position.set(f.origin.x, TOP + 0.0015, f.origin.z); m.receiveShadow = true;
        group.add(m); matMeshes.push(m); f.mat = m;
        return f;
      });
      placeAnchorsObjects();
    }

    /* slots on each mat, in mat-local metres */
    function matChipPos(seat, tacIdx) {
      var c = tacIdx % 5, r = Math.floor(tacIdx / 5);
      if (seat.kind === 'you') return local(seat, -PM.w / 2 + 0.65 + (c - 2) * 0.112, -PM.d / 2 + 0.19 + r * 0.17);
      return local(seat, -BM.w / 2 + 0.44 + (c - 2) * 0.08, -BM.d / 2 + 0.11 + r * 0.14);
    }
    function matScammerPos(seat) { return seat.kind === 'you' ? local(seat, -PM.w / 2 + 0.18, -PM.d / 2 + 0.285) : local(seat, -BM.w / 2 + 0.12, -BM.d / 2 + 0.18); }
    function matDefensePos(seat) { return seat.kind === 'you' ? local(seat, -PM.w / 2 + 1.12, -PM.d / 2 + 0.285) : local(seat, -BM.w / 2 + 0.7175, -BM.d / 2 + 0.18); }
    function wonPos(seat) { return seat.kind === 'you' ? local(seat, PM.w / 2 + 0.2, -0.02) : local(seat, BM.w / 2 + 0.17, 0); }

    /* ---------------- tweens ---------------- */
    var moving = [];
    var ease = function (k) { return k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2; };
    function rm() { return SB.services && SB.services.reducedMotion(SB.app && SB.app.settings()); }
    function moveTo(obj, pos, rotY, flip, scale, opt) {
      var ud = obj.userData, tg = ud.tgt;
      if (tg && tg.pos.distanceToSquared(pos) < 1e-8 && Math.abs(tg.rotY - rotY) < 1e-4 && tg.flip === flip && tg.scale === scale) return;
      ud.tgt = { pos: pos.clone(), rotY: rotY, flip: flip, scale: scale };
      var i = moving.indexOf(obj); if (i >= 0) moving.splice(i, 1);
      if ((opt && opt.snap) || rm()) { obj.position.copy(pos); obj.rotation.y = rotY; obj.rotation.x = flip ? Math.PI : 0; obj.scale.setScalar(scale); ud.flip = flip; return; }
      var r0 = obj.rotation.y, dr = rotY - r0; while (dr > Math.PI) dr -= Math.PI * 2; while (dr < -Math.PI) dr += Math.PI * 2;
      ud.tw = { p0: obj.position.clone(), r0: r0, dr: dr, f0: obj.rotation.x, f1: flip ? Math.PI : 0, s0: obj.scale.x,
                start: performance.now() + ((opt && opt.delay) || 0), dur: (opt && opt.dur) || 700, arc: (opt && opt.arc) || 0 };
      ud.flip = flip; moving.push(obj);
    }

    /* ---------------- sync with the game ---------------- */
    var last = null, first = true;
    function sync(g, ui) {
      if (!g) return;
      var snap = first; first = false;
      var you = 0, myTurn = g.phase === 'action' && g.current === you;
      var E = SB.engine;

      // victim cards
      var where = {};
      g.active.forEach(function (vid, slot) { if (vid) where[vid] = { loc: 'slot', i: slot }; });
      g.victimDeck.forEach(function (vid, i) { where[vid] = { loc: 'deck', i: g.victimDeck.length - 1 - i }; });
      g.players.forEach(function (p, pid) { p.victims.forEach(function (vid, i) { where[vid] = { loc: 'won', p: pid, i: i }; }); });
      var delay = 0;
      Object.keys(victims).forEach(function (vid) {
        var m = victims[vid], w = where[vid] || { loc: 'deck', i: 0 }, pos, rot = 0, flip = 0, sc = 1;
        if (w.loc === 'slot') { pos = cm(cmX(w.i) + 0.135, 0.585); pos.y = TOP + CT / 2 + 0.002; sc = CMS; }
        else if (w.loc === 'deck') { pos = cm(cmX(5) + 0.135, 0.59); pos.y = TOP + CT / 2 + 0.002 + w.i * CT * 1.1; flip = 1; sc = CMS; }
        else { var st = seats[w.p]; pos = wonPos(st); rot = st.rot + ((w.i * 37) % 7 - 3) * 0.04; sc = (st.kind === 'you' ? 0.78 : 0.55) * st.s; pos.y = TOP + CT / 2 + 0.002 + w.i * CT * 1.3; }
        if (g.pending && g.pending.victim === vid) pos.y += 0.03;
        var key = w.loc + (w.p != null ? w.p : '');
        var moved = m.userData.where && m.userData.where !== key;
        m.userData.where = key;
        moveTo(m, pos, rot, flip, sc, { snap: snap, dur: moved ? 900 : 500, arc: moved ? 0.35 : 0, delay: moved && w.loc === 'slot' ? 500 : 0 });
        // glow: ready to scam (your turn) / being scammed
        var gl = m.userData.glow, ready = false, target = false;
        if (w.loc === 'slot') {
          ready = myTurn && E.costFor(g, you, vid).affordable;
          target = (g.pending && g.pending.victim === vid) || (ui && ui.mode === 'plan' && ui.slot === w.i && myTurn);
        }
        gl.visible = ready || target; gl.userData.base = target ? '#ff3ea5' : '#34e7ff'; gl.material.color.set(gl.userData.base).multiplyScalar(2.2);
      });

      // scammer cards
      var dealt = {};
      g.players.forEach(function (p, pid) {
        dealt[p.scammer] = pid;
      });
      var deckI = 0;
      Object.keys(scammers).forEach(function (sid) {
        var m = scammers[sid], pid = dealt[sid];
        if (pid != null) {
          var st = seats[pid], sc = (st.kind === 'you' ? 1 : 0.62) * st.s, up = pid === you || g.players[pid].scammerRevealed;
          var pos = matScammerPos(st); pos.y = TOP + CT / 2 + 0.003;
          moveTo(m, pos, st.rot, up ? 0 : 1, sc, { snap: snap, dur: 900, arc: 0.3 });
        } else {
          var p2 = cm(1.65, 0.205); p2.y = TOP + CT / 2 + 0.002 + deckI * CT * 1.1; deckI++;
          moveTo(m, p2, Math.PI / 2, 1, 0.78 * CMS, { snap: snap });
        }
      });

      // defense cards
      var held = {};
      g.players.forEach(function (p, pid) { held[p.defense] = pid; });
      var dI = 0;
      Object.keys(defenses).forEach(function (did) {
        var m = defenses[did], pid = held[did];
        if (pid != null) {
          var st = seats[pid], sc = (st.kind === 'you' ? 1 : 0.6) * st.s, pos = matDefensePos(st); pos.y = TOP + CT / 2 + 0.003;
          moveTo(m, pos, st.rot, pid === you ? 0 : 1, sc, { snap: snap, dur: 900, arc: 0.3 });
        } else {
          var p3 = cm(0.25, 0.205); p3.y = TOP + CT / 2 + 0.002 + dI * CT * 1.1; dI++;
          moveTo(m, p3, Math.PI / 2, 1, CMS, { snap: snap, dur: 900, arc: 0.3 });
        }
      });

      // chips: keep each chip where it is unless the counts changed
      var sel = (ui && myTurn) ? ui.sel || [] : [];
      var chipDelay = 0;
      D.TACTIC_IDS.forEach(function (t, tIdx) {
        var want = { supply: g.supply[t] };
        g.players.forEach(function (p, pid) { want['p' + pid] = p.chips[t] || 0; });
        want.pot = g.pending && g.pending.paid && g.pending.paid[t] ? g.pending.paid[t] : 0;
        var mine = chips.filter(function (c) { return c.userData.tac === t; });
        var byLoc = {}, free = [];
        mine.forEach(function (c) { var l = c.userData.loc; if (!l || want[l] == null) { free.push(c); return; } (byLoc[l] = byLoc[l] || []).push(c); });
        Object.keys(byLoc).forEach(function (l) {
          var arr = byLoc[l].sort(function (a, b) { return a.userData.idx - b.userData.idx; });
          while (arr.length > want[l]) free.push(arr.pop());
        });
        Object.keys(want).forEach(function (l) {
          var arr = byLoc[l] = byLoc[l] || [];
          while (arr.length < want[l] && free.length) { var c = free.shift(); c.userData.fresh = !!c.userData.loc; c.userData.loc = l; arr.push(c); }
        });
        Object.keys(byLoc).forEach(function (l) {
          byLoc[l].forEach(function (c, i) {
            c.userData.idx = i;
            var pos, sc = CMS;
            if (l === 'supply') {
              pos = cm(supplyX(tIdx), 0.96);
              var lifted = sel.filter(function (x) { return x === t; }).length;
              pos.y = TOP + CHH * CMS / 2 + 0.001 + i * CHH * CMS;
              if (lifted && i >= byLoc[l].length - lifted) { pos.y += 0.06 + (i - (byLoc[l].length - lifted)) * 0.02; pos.z += 0.03; }
            } else if (l === 'pot') {
              var vslot = g.pending ? g.pending.slot : 0;
              pos = cm(cmX(vslot) + 0.135 + ((tIdx % 3) - 1) * 0.06, 0.66 + Math.floor(tIdx / 3) * 0.035); pos.y = TOP + 0.04 + i * CHH; sc = 0.75 * CMS;
            } else {
              var st = seats[+l.slice(1)];
              pos = matChipPos(st, tIdx); sc = (st.kind === 'you' ? 0.82 : 0.58) * st.s; pos.y = TOP + (CHH * sc) / 2 + 0.002 + i * CHH * sc;
            }
            var flying = c.userData.fresh; c.userData.fresh = false;
            moveTo(c, pos, 0, 0, sc, { snap: snap, dur: flying ? 750 : 220, arc: flying ? 0.28 : 0, delay: flying ? (chipDelay++) * 90 : 0 });
          });
        });
        selRings[t].visible = sel.indexOf(t) >= 0;
      });
      last = g;
    }

    /* ---------------- anchors for the HTML buttons ---------------- */
    var anchors = {};
    function anchor(id, pos, w, d, rot) { var o = new THREE.Object3D(); o.position.copy(pos); o.rotation.y = rot || 0; o.userData = { w: w, d: d }; group.add(o); anchors[id] = o; return o; }
    D.TACTIC_IDS.forEach(function (t, j) { var p = cm(supplyX(j), 0.96); p.y = TOP + 0.03; anchor('chip:' + t, p, 0.15 * CMS, 0.15 * CMS); });
    for (var s = 0; s < 5; s++) { var p = cm(cmX(s) + 0.135, 0.585); p.y = TOP + 0.01; anchor('victim:' + s, p, VW * CMS, VH * CMS); }
    anchor('deck', (function () { var q = cm(cmX(5) + 0.135, 0.585); q.y = TOP + 0.04; return q; })(), VW * CMS, VH * CMS);
    function placeAnchorsObjects() {
      ['myScammer', 'myDefense', 'myChips'].forEach(function (k) { if (anchors[k]) { group.remove(anchors[k]); delete anchors[k]; } });
      var me = seats[0]; if (!me) return;
      var a1 = matScammerPos(me); a1.y = TOP + 0.01; anchor('myScammer', a1, SW * me.s, SH * me.s, me.rot);
      var a2 = matDefensePos(me); a2.y = TOP + 0.01; anchor('myDefense', a2, DW * me.s, DH * me.s, me.rot);
      var a3 = local(me, -PM.w / 2 + 0.65, -PM.d / 2 + 0.27); a3.y = TOP + 0.01; anchor('myChips', a3, 0.58 * me.s, 0.4 * me.s, me.rot);
    }
    var v3 = new THREE.Vector3();
    function rectOf(id, camera, W, Hh) {
      var o = anchors[id]; if (!o) return null;
      o.updateWorldMatrix(true, false);
      var w = o.userData.w / 2, d = o.userData.d / 2, minX = 1e9, minY = 1e9, maxX = -1e9, maxY = -1e9, behind = false;
      [[-w, -d], [w, -d], [w, d], [-w, d]].forEach(function (c) {
        v3.set(c[0], 0, c[1]).applyMatrix4(o.matrixWorld).project(camera);
        if (v3.z > 1) behind = true;
        var x = (v3.x + 1) / 2 * W, y = (1 - v3.y) / 2 * Hh;
        minX = Math.min(minX, x); maxX = Math.max(maxX, x); minY = Math.min(minY, y); maxY = Math.max(maxY, y);
      });
      return behind ? null : { x: minX, y: minY, w: maxX - minX, h: maxY - minY };
    }

    /* ---------------- per frame ---------------- */
    function update(dt, now) {
      for (var i = moving.length - 1; i >= 0; i--) {
        var o = moving[i], tw = o.userData.tw, tg = o.userData.tgt;
        var k = Math.min(1, Math.max(0, (now - tw.start) / tw.dur)), e = ease(k);
        o.position.lerpVectors(tw.p0, tg.pos, e); o.position.y += tw.arc * Math.sin(Math.PI * k);
        o.rotation.y = tw.r0 + tw.dr * e; o.rotation.x = tw.f0 + (tw.f1 - tw.f0) * e;
        o.scale.setScalar(tw.s0 + (tg.scale - tw.s0) * e);
        if (k >= 1) moving.splice(i, 1);
      }
      var pulse = rm() ? 0.7 : 0.45 + Math.sin(now / 260) * 0.3;
      Object.keys(victims).forEach(function (vid) { var gl = victims[vid].userData.glow; if (gl.visible) gl.material.opacity = pulse; });
    }

    // load the art, then redraw every texture that uses it
    var jobs = [];
    D.VICTIMS.forEach(function (v) { jobs.push(['v:' + v.id, 'victims/' + v.id + '.webp']); });
    D.SCAMMERS.forEach(function (s) { jobs.push(['s:' + s.id, 'scammers/' + s.img + '.webp']); });
    D.DEFENSES.forEach(function (d) { jobs.push(['d:' + d.id, 'defense/' + d.img + '.webp']); });
    D.TACTICS.forEach(function (t) { jobs.push(['chip:' + t.id, 'chips/' + t.chip + '.webp']); });
    ['panda', 'fox'].forEach(function (m) { jobs.push(['m:' + m, 'mascots/' + m + '.webp']); });
    var loaded = Promise.all(jobs.map(function (j) { return H.loadImg(H.asset(j[1])).then(function (im) { imgs[j[0]] = im; }); })).then(function () { H.relabel(); });

    function idle() {
      var ids = D.VICTIMS.map(function (v) { return v.id; });
      var sup = {}; D.TACTIC_IDS.forEach(function (t) { sup[t] = 7; });
      sync({ phase: 'idle', current: -1, active: ids.slice(0, 5), victimDeck: ids.slice(5), players: [], supply: sup, pending: null }, null);
    }

    return {
      group: group, sync: sync, layout: layout, idle: idle, update: update, rectOf: rectOf, anchors: anchors, loaded: loaded,
      seats: function () { return seats; }, resetSnap: function () { first = true; },
      /* the part of the table the seated camera must show: every mat and the won piles */
      fitPoints: function () {
        var pts = [];
        [[-CM.w / 2, -CM.d / 2], [CM.w / 2, -CM.d / 2], [CM.w / 2, CM.d / 2], [-CM.w / 2, CM.d / 2]].forEach(function (c) { pts.push(new THREE.Vector3(c[0] * CMS, TOP, c[1] * CMS)); });
        seats.forEach(function (st) {
          var w = st.kind === 'you' ? PM.w : BM.w, d = st.kind === 'you' ? PM.d : BM.d, extra = st.kind === 'you' ? 0.36 : 0.28;
          [[-w / 2 - 0.04, -d / 2], [w / 2 + extra, -d / 2], [w / 2 + extra, d / 2 + 0.02], [-w / 2 - 0.04, d / 2 + 0.02]].forEach(function (c) { pts.push(local(st, c[0], c[1])); });
        });
        return pts;
      },
      hoverObject: function (id) {
        if (!id) return null;
        if (id.indexOf('victim:') === 0 && last) { var vid = last.active[+id.split(':')[1]]; return vid ? victims[vid] : null; }
        if (id.indexOf('chip:') === 0) { var t = id.split(':')[1]; return chips.filter(function (c) { return c.userData.tac === t && c.userData.loc === 'supply'; }); }
        if (id === 'myScammer' && last) return scammers[last.players[0].scammer];
        if (id === 'myDefense' && last) return defenses[last.players[0].defense];
        if (id === 'deck' && last) return last.victimDeck.map(function (v) { return victims[v]; });
        return null;
      }
    };
  };
})(window);
