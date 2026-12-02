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
 * The mats and cards are drawn in the print edition's flat style (cream board,
 * navy title plate, dashed card spaces and chip spots; mustard Victim Cards,
 * sage Defense Cards, navy Scammer Cards), following the printed Board Mat:
 * decks, 5 face-up victims and the chip supply; each player keeps a Scammer
 * Card, chips and a Defense Card in front of them.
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
    var NPC_COLORS = { 'yahooze': '#f2c14e', 'scamboo': '#f0874f', 'sagi-sushi': '#4cc3b8', 'officer-whang': '#7aa7ec', 'confidence-man': '#e07a6a', 'perfect-lover-alex': '#ef8fb0' };

    function zh() { return H.lang() === 'zh'; }
    function T(en, zhs) { return zh() ? zhs : en; }

    /* ---------------- the print edition's palette ---------------- */
    var P = {
      paper: '#f4eee2', paper2: '#ece3d1', line: '#c7b99c', navy: '#263248', navy2: '#33415c', ink: '#1d2230', red: '#b8432f', muted: '#6d6352',
      cream: '#f5efe6', victim: '#f0d9a0', victimBox: '#e8c97e', victimInk: '#5a4416', defense: '#8fb3a0', defenseBox: '#a3c2b1', defenseInk: '#1f3a2e',
      scammer: '#263248', scammerBox: '#33415c', gold: '#e0b341'
    };
    var goal = 10;   // the title plate shows the goal of the game being played

    /* ---------------- drawing helpers ---------------- */
    function paperBg(g, w, h, col, r) {
      g.fillStyle = col || P.paper; H.roundRect(g, 0, 0, w, h, r == null ? Math.min(w, h) * 0.035 : r); g.fill();
      g.save(); H.roundRect(g, 0, 0, w, h, r == null ? Math.min(w, h) * 0.035 : r); g.clip();
      for (var n = 0; n < (w * h) / 220; n++) { g.fillStyle = Math.random() < 0.5 ? 'rgba(80,60,30,' + (Math.random() * 0.04) + ')' : 'rgba(255,255,255,' + (Math.random() * 0.08) + ')'; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); }
      g.restore();
    }
    function caps(g, text, x, y, size, col, align, track) {
      g.save(); g.fillStyle = col; g.textAlign = align || 'left'; g.textBaseline = 'middle'; g.font = 'bold ' + size + 'px ' + H.BODY;
      if ('letterSpacing' in g) g.letterSpacing = (track || 0.14) * size + 'px';
      g.fillText(text, x, y); g.restore();
    }
    function pill(g, x, y, w, h, bg, fg, text, size) {
      g.save(); g.fillStyle = bg; H.roundRect(g, x, y, w, h, h / 2); g.fill();
      g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; H.fitText(g, text, w - h * 0.6, size, 'bold {s}px ' + H.BODY); g.fillText(text, x + w / 2, y + h / 2 + 1); g.restore();
    }
    // line icons like the printed board's (drawn, so they stay crisp at any size)
    function icon(g, kind, cx, cy, s, col, lw) {
      g.save(); g.translate(cx, cy); g.scale(s / 24, s / 24); g.translate(-12, -12);
      g.strokeStyle = col; g.lineWidth = lw || 1.6; g.lineCap = 'round'; g.lineJoin = 'round';
      var P2 = { person: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8z M4 21a8 8 0 0 1 16 0', shield: 'M12 3l7 3v5c0 5-3 8.5-7 10-4-1.5-7-5-7-10V6z',
        mask: 'M3 8c3-1.5 6-1.5 9 0 3-1.5 6-1.5 9 0v2c0 4-2.5 7-5 7-1.6 0-2.6-1.4-4-1.4S9.6 17 8 17c-2.5 0-5-3-5-7z M7 11h3 M14 11h3', bang: 'M12 4v10 M12 19v.5',
        check: 'M8 12l3 3 5-6' };
      g.stroke(new Path2D(P2[kind])); g.restore();
    }
    function slot(g, k, x, y, w, h, label, opts) {
      // a dashed card space, with its name and size printed faintly inside, as on the Board Mat
      var px = function (m) { return m * k; };
      opts = opts || {};
      g.save();
      g.fillStyle = opts.fill || P.paper2; H.roundRect(g, px(x), px(y), px(w), px(h), px(0.012)); g.fill();
      g.setLineDash([px(0.008), px(0.006)]); g.lineWidth = px(0.0025); g.strokeStyle = opts.line || P.line;
      H.roundRect(g, px(x), px(y), px(w), px(h), px(0.012)); g.stroke(); g.setLineDash([]);
      if (opts.icon) icon(g, opts.icon, px(x + w / 2), px(y + h / 2 - (label ? 0.03 : 0)), px(opts.iconSize || 0.05), opts.iconCol || '#a3967c', 1.5);
      if (label) {
        g.fillStyle = opts.ink || '#4a4234'; g.textAlign = 'center'; g.textBaseline = 'middle';
        H.fitText(g, label, px(w) - px(0.02), px(opts.size || 0.022), 'bold {s}px ' + H.BODY); g.fillText(label, px(x + w / 2), px(y + h / 2 + 0.025));
        if (opts.sub) { g.fillStyle = '#9a8e76'; H.fitText(g, opts.sub, px(w) - px(0.02), px(0.014), '{s}px ' + H.BODY); g.fillText(opts.sub, px(x + w / 2), px(y + h / 2 + 0.05)); }
      }
      g.restore();
    }
    function chipSpot(g, k, cx, cy, r, tac, label, fs) {
      // a dashed ring in the tactic's colour, a pale fill and the tactic's name underneath
      g.save();
      var c = new THREE.Color(tac.color), tint = '#' + c.clone().lerp(new THREE.Color(P.paper), 0.86).getHexString();
      g.fillStyle = tint; g.beginPath(); g.arc(cx * k, cy * k, r * k, 0, Math.PI * 2); g.fill();
      g.setLineDash([r * k * 0.16, r * k * 0.1]); g.lineWidth = Math.max(2, r * k * 0.045); g.strokeStyle = tac.color;
      g.beginPath(); g.arc(cx * k, cy * k, r * k, 0, Math.PI * 2); g.stroke(); g.setLineDash([]);
      var im = imgs['chip:' + tac.id];
      if (im) { g.globalAlpha = 0.28; g.drawImage(im, (cx - r * 0.62) * k, (cy - r * 0.62) * k, r * 1.24 * k, r * 1.24 * k); g.globalAlpha = 1; }
      if (label) {
        g.fillStyle = P.ink; g.textAlign = 'center'; g.textBaseline = 'top';
        var nm = L(tac.name); H.fitText(g, nm, (r * 2.5) * k, fs * k, 'bold {s}px ' + H.BODY); g.fillText(nm, cx * k, (cy + r + 0.01) * k);
      }
      g.restore();
    }

    /* ---------------- center mat (the printed Board Mat) ---------------- */
    var CMK = 1080;   // px per metre
    function cmX(i) { return 0.0775 + 0.295 * i; }           // victim slot left edge (6 slots: 5 victims + deck)
    function supplyX(k) { return 0.95 + (k - 4.5) * 0.17; }
    var centerTex = H.canvasTex(Math.round(CM.w * CMK), Math.round(CM.d * CMK), function (g, w, h) {
      var k = CMK, px = function (m) { return m * k; };
      paperBg(g, w, h, P.paper, px(0.03));
      g.strokeStyle = P.navy; g.lineWidth = px(0.004); H.roundRect(g, px(0.012), px(0.012), w - px(0.024), h - px(0.024), px(0.022)); g.stroke();
      // decks in the top corners
      caps(g, T('DEFENSE DECK', '防御牌堆'), px(0.05), px(0.038), px(0.018), P.red);
      slot(g, k, 0.05, 0.055, 0.4, 0.265, T('Defense deck', '防御牌堆'), { icon: 'shield', iconSize: 0.06, sub: '57 × 89 mm' });
      caps(g, T('SCAMMER DECK', '骗子牌堆'), px(1.85), px(0.038), px(0.018), P.red, 'right');
      slot(g, k, 1.45, 0.055, 0.4, 0.265, T('Scammer deck', '骗子牌堆'), { icon: 'mask', iconSize: 0.06, sub: '70 × 70 mm' });
      // the navy title plate
      g.fillStyle = P.navy; H.roundRect(g, px(0.5), px(0.055), px(0.9), px(0.265), px(0.024)); g.fill();
      g.fillStyle = P.cream; g.textAlign = 'center'; g.textBaseline = 'middle';
      H.fitText(g, 'Scamboo!', px(0.8), px(0.105), '800 {s}px ' + H.DISPLAY); g.fillText('Scamboo!', px(0.95), px(0.15));
      g.fillStyle = 'rgba(245,239,230,.85)'; var tag = T('Think like a scammer. Learn to defend.', '像骗子一样思考，学会保护自己。');
      H.fitText(g, tag, px(0.78), px(0.026), '{s}px ' + H.BODY); g.fillText(tag, px(0.95), px(0.225));
      pill(g, px(0.69), px(0.255), px(0.52), px(0.042), P.cream, P.navy, T('FIRST TO ' + goal + ' POINTS WINS', '先拿到 ' + goal + ' 分获胜'), px(0.02));
      // victims: the deck and five face up
      caps(g, T('VICTIMS', '受害者'), px(0.08), px(0.375), px(0.02), P.red);
      g.fillStyle = P.muted; g.font = px(0.017) + 'px ' + H.BODY; g.textAlign = 'left'; g.fillText(T('· deck + 5 face up', '· 牌堆 + 5 张翻开'), px(0.08) + g.measureText('VICTIMS').width * 1.9 + px(0.03), px(0.376));
      for (var i = 0; i < 5; i++) slot(g, k, cmX(i), 0.4, 0.27, 0.35, T('Victim ', '受害者 ') + (i + 1), { icon: 'person', iconSize: 0.05, sub: '88 × 63 mm' });
      slot(g, k, cmX(5), 0.4, 0.27, 0.35, T('Victim deck', '受害者牌堆'), { icon: 'bang', iconSize: 0.05, sub: T('face down', '背面朝上') });
      // the chip supply
      caps(g, T('SCAM TACTIC SUPPLY', '骗术筹码'), px(0.08), px(0.81), px(0.02), P.red);
      g.fillStyle = P.muted; g.textAlign = 'right'; g.font = 'bold ' + px(0.019) + 'px ' + H.BODY;
      g.fillText(T('Take 3 different, or 2 of the same', '拿 3 枚不同的，或 2 枚相同的'), px(1.84), px(0.81));
      D.TACTICS.forEach(function (tac, j) { chipSpot(g, k, supplyX(j), 0.96, 0.066, tac, true, 0.021); });
    }, { text: true });
    var centerMat = new THREE.Mesh(new THREE.PlaneGeometry(CM.w * CMS, CM.d * CMS), new THREE.MeshStandardMaterial({ map: centerTex, color: 0xcfc8bc, roughness: 0.95, envMapIntensity: 0.12, emissive: 0xffffff, emissiveMap: centerTex, emissiveIntensity: 0.035 }));
    centerMat.rotation.x = -Math.PI / 2; centerMat.position.y = TOP + 0.001; centerMat.receiveShadow = true; group.add(centerMat);
    // the board's thickness: a navy edge under the paper
    var matEdge = new THREE.Mesh(new THREE.BoxGeometry(CM.w * CMS + 0.012, 0.006, CM.d * CMS + 0.012), new THREE.MeshStandardMaterial({ color: 0x263248, roughness: 0.6 }));
    matEdge.position.y = TOP - 0.0022; matEdge.receiveShadow = true; group.add(matEdge);
    function cm(x, y) { return new THREE.Vector3((x - CM.w / 2) * CMS, TOP, (y - CM.d / 2) * CMS); }   // center-mat canvas metres → table-local

    /* ---------------- player mats ---------------- */
    function matTexture(kind, color, title) {
      var w = kind === 'you' ? PM.w : BM.w, d = kind === 'you' ? PM.d : BM.d, k = kind === 'you' ? 1230 : 1100;
      return H.canvasTex(Math.round(w * k), Math.round(d * k), function (g, cw, ch) {
        var px = function (m) { return m * k; };
        paperBg(g, cw, ch, P.paper, px(0.025));
        g.strokeStyle = P.navy; g.lineWidth = px(0.004); H.roundRect(g, px(0.01), px(0.01), cw - px(0.02), ch - px(0.02), px(0.02)); g.stroke();
        if (kind === 'you') {
          caps(g, T('SCAMMER CARD', '骗子牌'), px(0.18), px(0.035), px(0.016), P.red, 'center');
          slot(g, k, 0.04, 0.05, 0.28, 0.43, null, { icon: 'mask', iconSize: 0.06 });
          caps(g, T('YOUR CHIPS · MAX 10', '你的筹码 · 最多 10 枚'), px(0.65), px(0.035), px(0.016), P.red, 'center');
          slot(g, k, 0.36, 0.05, 0.58, 0.43, null, {});
          D.TACTICS.forEach(function (tac, j) { var c = j % 5, r = Math.floor(j / 5); chipSpot(g, k, 0.65 + (c - 2) * 0.112, 0.19 + r * 0.17, 0.044, tac, true, 0.016); });
          caps(g, T('DEFENSE CARD', '防御牌'), px(1.12), px(0.035), px(0.016), P.red, 'center');
          slot(g, k, 0.98, 0.05, 0.28, 0.43, null, { icon: 'shield', iconSize: 0.06 });
          // "your turn: choose one", as on the printed board
          var steps = [['1', T('Collect chips', '收集筹码')], ['2', T('Scam a victim', '诈骗受害者')], ['3', T('Block a scam', '挡住骗局')]];
          g.fillStyle = P.navy; H.roundRect(g, px(0.04), px(0.515), px(1.22), px(0.095), px(0.022)); g.fill();
          caps(g, T('YOUR TURN', '轮到你'), px(0.07), px(0.562), px(0.017), 'rgba(245,239,230,.75)');
          steps.forEach(function (st2, i) {
            var x = 0.3 + i * 0.32;
            g.fillStyle = P.gold; g.beginPath(); g.arc(px(x), px(0.562), px(0.024), 0, Math.PI * 2); g.fill();
            g.fillStyle = P.navy; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '800 ' + px(0.03) + 'px ' + H.DISPLAY; g.fillText(st2[0], px(x), px(0.564));
            g.fillStyle = P.cream; g.textAlign = 'left'; H.fitText(g, st2[1], px(0.24), px(0.03), '800 {s}px ' + H.DISPLAY); g.fillText(st2[1], px(x + 0.038), px(0.564));
          });
        } else {
          slot(g, k, 0.03, 0.03, 0.18, 0.3, null, { icon: 'mask', iconSize: 0.05 });
          D.TACTICS.forEach(function (tac, j) { var c = j % 5, r = Math.floor(j / 5); chipSpot(g, k, 0.44 + (c - 2) * 0.08, 0.11 + r * 0.14, 0.032, tac, false); });
          slot(g, k, 0.665, 0.03, 0.105, 0.3, null, { icon: 'shield', iconSize: 0.04 });
          g.save(); g.fillStyle = P.navy; H.roundRect(g, px(0.22), px(0.29), px(0.44), px(0.05), px(0.025)); g.fill();
          g.fillStyle = color; g.beginPath(); g.arc(px(0.25), px(0.315), px(0.012), 0, Math.PI * 2); g.fill();
          g.fillStyle = P.cream; g.textAlign = 'center'; g.textBaseline = 'middle'; H.fitText(g, title, px(0.36), px(0.028), '800 {s}px ' + H.DISPLAY);
          g.fillText(title, px(0.455), px(0.317)); g.restore();
        }
      }, { text: true });
    }

    /* ---------------- card faces (the printed cards, redrawn upright) ---------------- */
    function chipIcon(g, id, x, y, s) { var im = imgs['chip:' + id]; if (im) g.drawImage(im, x, y, s, s); else { g.fillStyle = D.tactic[id].color; g.beginPath(); g.arc(x + s / 2, y + s / 2, s / 2, 0, Math.PI * 2); g.fill(); } }
    function art(g, key, x, y, w, h) {
      var im = imgs[key]; if (!im) return;
      var r = Math.min(w / im.width, h / im.height), dw = im.width * r, dh = im.height * r;
      g.drawImage(im, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
    }
    function cardBase(g, w, h, bg, edge) {
      g.fillStyle = edge || bg; H.roundRect(g, 0, 0, w, h, 18); g.fill();
      g.fillStyle = bg; H.roundRect(g, 5, 5, w - 10, h - 10, 14); g.fill();
      for (var n = 0; n < 900; n++) { g.fillStyle = 'rgba(0,0,0,' + (Math.random() * 0.035) + ')'; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); }
    }
    function kicker(g, text, x, y, bg, fg) {
      g.save(); g.font = 'bold 15px ' + H.BODY; if ('letterSpacing' in g) g.letterSpacing = '2px';
      var tw = g.measureText(text).width + 22; g.fillStyle = bg; H.roundRect(g, x, y, tw, 26, 13); g.fill();
      g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, x + tw / 2 + 1, y + 14); g.restore(); return tw;
    }
    function victimFront(id) {
      return H.canvasTex(300, 360, function (g, w, h) {
        var v = D.victim[id];
        cardBase(g, w, h, P.victim, '#e2c37a');
        kicker(g, T('VICTIM', '受害者'), 16, 16, P.cream, P.ink);
        // points
        g.fillStyle = P.navy; g.beginPath(); g.arc(w - 40, 40, 26, 0, Math.PI * 2); g.fill();
        g.fillStyle = P.cream; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '800 30px ' + H.DISPLAY; g.fillText(String(v.score), w - 40, 35);
        g.font = 'bold 10px ' + H.BODY; g.fillText(T('PTS', '分'), w - 40, 55);
        g.fillStyle = P.ink; g.textAlign = 'left'; H.fitText(g, L(v.name), w - 96, 30, '800 {s}px ' + H.DISPLAY); g.fillText(L(v.name), 18, 66);
        g.fillStyle = P.victimBox; H.roundRect(g, 18, 88, w - 36, 156, 16); g.fill();
        art(g, 'v:' + id, 26, 92, w - 52, 148);
        pill(g, 40, 252, w - 80, 28, P.cream, P.ink, L(v.trait), 16);
        // what they fall for
        caps(g, T('VULNERABLE TO', '容易被这些骗到'), w / 2, 296, 11, P.victimInk, 'center', 0.16);
        var needs = Object.keys(v.needs), s = 42, gap = 6, tw = 0;
        needs.forEach(function (t) { tw += s + (v.needs[t] > 1 ? 26 : 0) + gap; }); tw -= gap;
        var x = w / 2 - tw / 2;
        needs.forEach(function (t) {
          chipIcon(g, t, x, 308, s); x += s;
          if (v.needs[t] > 1) { g.fillStyle = P.ink; g.font = '800 22px ' + H.DISPLAY; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText('×' + v.needs[t], x + 2, 330); x += 26; }
          x += gap;
        });
      }, { text: true });
    }
    function backFace(w, h, bg, mark, label, labelBg, labelFg, markScale) {
      return H.canvasTex(w, h, function (g) {
        cardBase(g, w, h, bg);
        g.save(); g.strokeStyle = 'rgba(0,0,0,.07)'; for (var y = 14; y < h; y += 14) for (var x = 14; x < w; x += 14) { g.beginPath(); g.arc(x, y, 1.2, 0, 7); g.stroke(); } g.restore();
        var im = imgs['b:' + mark]; if (im) { var ms = (markScale || 0.36) * w, r = im.height / im.width; g.drawImage(im, w / 2 - ms / 2, h * 0.4 - ms * r / 2, ms, ms * r); }
        g.fillStyle = labelFg === P.cream ? P.cream : P.navy; g.textAlign = 'center'; g.textBaseline = 'middle';
        H.fitText(g, 'Scamboo!', w - 40, Math.round(w * 0.15), '800 {s}px ' + H.DISPLAY); g.fillText('Scamboo!', w / 2, h * 0.66);
        g.font = 'bold ' + Math.round(w * 0.05) + 'px ' + H.BODY; var tw = Math.min(w - 40, g.measureText(label).width + 30);
        pill(g, w / 2 - tw / 2, h * 0.73, tw, Math.round(w * 0.085), labelBg, labelFg, label, Math.round(w * 0.05));
      }, { text: true });
    }
    var victimBack = backFace(300, 360, P.victimBox, 'victim', T('VICTIM CARD', '受害者牌'), P.navy, P.cream, 0.18);
    function scammerFront(id) {
      return H.canvasTex(300, 396, function (g, w, h) {
        var s = D.scammer[id], col = NPC_COLORS[id];
        cardBase(g, w, h, P.scammer, '#1c2638');
        kicker(g, T('SCAMMER', '骗子'), 16, 16, P.cream, P.ink);
        g.fillStyle = 'rgba(245,239,230,.6)'; g.textAlign = 'right'; g.textBaseline = 'middle'; g.font = 'bold 14px ' + H.BODY;
        g.fillText('No. 0' + (D.SCAMMERS.indexOf(s) + 1), w - 18, 30);
        g.fillStyle = P.scammerBox; H.roundRect(g, 18, 54, w - 36, 190, 16); g.fill();
        g.fillStyle = col; g.fillRect(18, 240, w - 36, 4);
        art(g, 's:' + id, 26, 58, w - 52, 184);
        g.fillStyle = P.cream; g.textAlign = 'center'; H.fitText(g, L(s.name), w - 30, 30, '800 {s}px ' + H.DISPLAY); g.fillText(L(s.name), w / 2, 270);
        caps(g, T('SIGNATURE TACTICS', '招牌骗术'), w / 2, 300, 11, 'rgba(245,239,230,.7)', 'center', 0.16);
        var cs = 52; s.tactics.forEach(function (t, i) { chipIcon(g, t, w / 2 - cs - 8 + i * (cs + 16), 316, cs); });
      }, { text: true });
    }
    var scammerBack = backFace(300, 396, '#2d3a55', 'scammer', T('SCAMMER CARD', '骗子牌'), P.cream, P.navy, 0.42);
    function defenseFront(id) {
      return H.canvasTex(180, 424, function (g, w, h) {
        var d = D.defense[id];
        cardBase(g, w, h, P.defense, '#7da390');
        kicker(g, T('DEFENSE', '防御'), 12, 12, P.cream, P.ink);
        g.fillStyle = P.ink; g.textAlign = 'center'; g.textBaseline = 'middle';
        var words = L(d.name).split(zh() ? '' : ' '), lines = [], cur = '';
        g.font = '800 24px ' + H.DISPLAY;
        words.forEach(function (wd) { var t2 = cur ? cur + (zh() ? '' : ' ') + wd : wd; if (g.measureText(t2).width > w - 24 && cur) { lines.push(cur); cur = wd; } else cur = t2; });
        if (cur) lines.push(cur);
        lines.slice(0, 3).forEach(function (ln, i) { H.fitText(g, ln, w - 20, 24, '800 {s}px ' + H.DISPLAY); g.fillText(ln, w / 2, 62 + i * 26); });
        var top = 62 + Math.min(3, lines.length) * 26 - 6;
        g.fillStyle = P.defenseBox; H.roundRect(g, 12, top, w - 24, 140, 14); g.fill();
        art(g, 'd:' + id, 16, top + 4, w - 32, 132);
        pill(g, 16, top + 148, w - 32, 26, P.cream, P.ink, L(d.tip), 13);
        caps(g, T('PROTECTS AGAINST', '防住'), w / 2, 352, 10, P.defenseInk, 'center', 0.16);
        chipIcon(g, d.counters, w / 2 - 22, 362, 44);
        g.fillStyle = P.ink; g.textAlign = 'center'; H.fitText(g, L(D.tactic[d.counters].name), w - 20, 15, 'bold {s}px ' + H.BODY); g.fillText(L(D.tactic[d.counters].name), w / 2, 413);
      }, { text: true });
    }
    var defenseBack = backFace(180, 424, P.defense, 'defense', T('DEFENSE CARD', '防御牌'), P.navy, P.cream, 0.5);

    /* ---------------- meshes ---------------- */
    var edgeM = new THREE.MeshStandardMaterial({ color: 0xd8cfbd, roughness: 0.7 });
    function cardMesh(w, h, front, back) {
      var fm = new THREE.MeshStandardMaterial({ map: front, color: 0xe2ddd6, roughness: 0.6, envMapIntensity: 0.22, emissive: 0xffffff, emissiveMap: front, emissiveIntensity: 0.06 });
      var bm = new THREE.MeshStandardMaterial({ map: back, color: 0xe2ddd6, roughness: 0.6, envMapIntensity: 0.22, emissive: 0xffffff, emissiveMap: back, emissiveIntensity: 0.05 });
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
        var m = new THREE.Mesh(new THREE.PlaneGeometry(w * f.s, d * f.s), new THREE.MeshStandardMaterial({ map: tex, color: 0xcfc8bc, roughness: 0.95, envMapIntensity: 0.12, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.035 }));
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
    function redrawTex(tx) { var c = tx.userData.canvas, g2 = c.getContext('2d'); g2.setTransform(1, 0, 0, 1, 0, 0); g2.clearRect(0, 0, c.width, c.height); tx.userData.draw(g2, c.width, c.height); tx.needsUpdate = true; }
    function sync(g, ui) {
      if (!g) return;
      var gl0 = g.targetScore || 10; if (gl0 !== goal) { goal = gl0; redrawTex(centerTex); }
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
    ['victim', 'defense', 'scammer'].forEach(function (b) { jobs.push(['b:' + b, 'backs/' + b + '.webp']); });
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
