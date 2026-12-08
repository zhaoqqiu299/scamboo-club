/*
 * Scamboo Club — the game, played on the club's table in 3D.
 *
 * Classic script. The 3D module calls SB.club3d.makeBoard(THREE, H) once and then board.sync(game, ui)
 * whenever the game changes. The board works out where every chip and card should be and moves it there
 * (chips fly from their wells to a player's tray, victim cards slide to whoever scammed them, and so on).
 * The HTML layer puts real buttons over the chips and cards (data-anchor="…"), so the game works with a
 * keyboard and a screen reader.
 *
 * The board is the 3D-printed Game Mat, modelled from its top view: a charcoal plate in six tiles on a
 * blue chamfered frame, with recessed wells (each with a finger notch and a light outline), labels on the
 * well floors and braille beside every well. Top row: Victim 1–5. Bottom row: Defense Discard, the ten
 * chip wells (A–Z), the Victim Pile and the Defense Deck. The chips are the 3D-printed chips (chip3d.js).
 * Cards are their printed sizes: Victim 88 × 63 mm, Defense 57 × 89 mm, Scammer 70 × 70 mm. Each player
 * has the 3D-printed Player Mat in the same style: a Scammer Profile slot and a Defense Card slot (the card
 * lies sideways in it), each with a finger notch at the side and a braille label, ten round chip wells in
 * two rows, and a point track along the near edge: holes 0–10 for the white point tracker peg.
 */
(function (root) {
  'use strict';
  var SB = root.SB = root.SB || {};
  SB.club3d = SB.club3d || {};

  var A = 2.1, B = 1.75, TOP = 0.805;                  // oval table, half-axes and felt height

  /* ---------------- the Game Mat, in the pixels of its top view ---------------- */
  var BW = 2360, BH = 1567, BX = 19, BY = 44;          // outer edge of the frame in the top view
  var CXp = BX + BW / 2, CYp = BY + BH / 2;            // board centre (px)
  var MPP = 2.2 / BW;                                  // metres per board pixel (the board is 2.2 m across here)
  var PXMM = 4.1;                                      // board pixels per millimetre
  var PLATE = { x: 80, y: 96, w: 2240, h: 1452 };      // the charcoal plate inside the frame
  var FLOOR = 0.006, TOPZ = 0.034, CARD_FLOOR = TOPZ - 0.011;   // heights above the felt: chip-well floor, plate top, card-well floor
  function mm(v) { return v * PXMM * MPP; }
  var VW = mm(88), VH = mm(63), DW = mm(57), DH = mm(89), SW = mm(70), SH = mm(70), CT = 0.0035;
  var CR = 0.074, CHH = 0;                              // chip radius (m); height comes from chip3d

  var VICTIM_X = [165, 574, 984, 1393, 1802];
  var WELLS = {
    victims: VICTIM_X.map(function (x, i) { return { kind: 'card', x: x, y: 310, w: 386, h: 287, label: ['VICTIM ' + (i + 1)], braille: ['victim #' + (i + 1)], by: 690 }; }),
    discard: { kind: 'card', x: 110, y: 963, w: 295, h: 393, label: ['DEFENSE', 'DISCARD'], braille: ['defense', 'discard'], by: 1435 },
    pile: { kind: 'card', x: 1554, y: 1018, w: 386, h: 287, label: ['VICTIM', 'PILE'], braille: ['victim', 'pile'], by: 1395 },
    deck: { kind: 'card', x: 1995, y: 963, w: 295, h: 393, label: ['DEFENSE', 'DECK'], braille: ['defense', 'deck'], by: 1435 }
  };
  // the chip wells, in the order printed on the board (A–Z)
  var CHIP_ORDER = ['authority', 'falseIdentity', 'fear', 'flattery', 'moneyReward', 'reciprocity', 'scarcity', 'secrecy', 'socialProof', 'urgency'];
  var CHIP_NAMES = { authority: ['AUTHORITY'], falseIdentity: ['FALSE', 'IDENTITY'], fear: ['FEAR'], flattery: ['FLATTERY'], moneyReward: ['MONEY', 'REWARD'],
    reciprocity: ['RECIPROCITY'], scarcity: ['SCARCITY'], secrecy: ['SECRECY'], socialProof: ['SOCIAL', 'PROOF'], urgency: ['URGENCY'] };
  var CHIP_BRAILLE = { authority: 'au', falseIdentity: 'fi', fear: 'fe', flattery: 'fl', moneyReward: 'mr', reciprocity: 're', scarcity: 'sc', secrecy: 'se', socialProof: 'sp', urgency: 'ur' };
  var CHIP_WELLS = {};
  CHIP_ORDER.forEach(function (t, i) { var row = Math.floor(i / 5); CHIP_WELLS[t] = { kind: 'chip', tac: t, cx: 554.5 + (i % 5) * 212.5, cy: row ? 1289.5 : 1029.5, R: 94.5, by: row ? 1435 : 890 }; });

  /* seats around the oval (table-local x, z; +z is your side) */
  function seatAt(th) { return [(A + 0.52) * Math.cos(th), (B + 0.55) * Math.sin(th)]; }
  var SEATS = {
    S:  { th: Math.PI / 2 }, W: { th: Math.PI, mat: [-1.52, 0] }, NW: { th: -2.25, mat: [-1.42, -1.1] },
    N:  { th: -Math.PI / 2, mat: [0, -1.1] }, NE: { th: -0.89, mat: [1.42, -1.1] }, E: { th: 0, mat: [1.52, 0] }
  };
  Object.keys(SEATS).forEach(function (k) { SEATS[k].pos = seatAt(SEATS[k].th); });
  var LAYOUTS = { 1: ['N'], 2: ['NW', 'NE'], 3: ['W', 'N', 'E'], 4: ['W', 'NW', 'NE', 'E'] };
  SB.club3d.TABLE = { A: A, B: B, TOP: TOP, SEATS: SEATS, LAYOUTS: LAYOUTS };

  /* a player's mat, in mat pixels (same scale as the board; measured from the Player Mat's top view): the plate
     is TRAY.w × TRAY.h, the blue frame runs round it */
  var TRAY = { w: 906, h: 803, frame: 43,
    scammer: { kind: 'slot', x: 48.5, y: 19.8, w: 313.7, h: 314.3, notch: 'left', ncy: 177.2, nr: 34.5, label: ['SCAMMER', 'PROFILE'], braille: 'scammer' },
    defense: { kind: 'slot', x: 378.7, y: 30, w: 392.2, h: 294.5, notch: 'right', ncy: 177.2, nr: 34, label: ['DEFENSE', 'CARD'], braille: 'defense' } };
  var TRAY_CHIPS = {};   // ten round wells in two rows (they touch, like the printed mat's)
  CHIP_ORDER.forEach(function (t, i) { TRAY_CHIPS[t] = { kind: 'disc', union: true, tac: t, cx: 102.7 + (i % 5) * 175.3, cy: i < 5 ? 441.9 : 614, ro: 94 }; });
  var TRACK = { y: 768.3, x0: 58.7, dx: 78.87, r: 8 };   // the point track: hole n is at x0 + n·dx
  function trackX(n) { return TRACK.x0 + Math.max(0, Math.min(10, n)) * TRACK.dx; }
  var YOU_S = 0.7, BOT_S = 0.45;

  /* braille (grade 1): letters, the number sign and digits */
  var BR = { a: '1', b: '12', c: '14', d: '145', e: '15', f: '124', g: '1245', h: '125', i: '24', j: '245', k: '13', l: '123', m: '134', n: '1345', o: '135', p: '1234',
    q: '12345', r: '1235', s: '234', t: '2345', u: '136', v: '1236', w: '2456', x: '1346', y: '13456', z: '1356', '#': '3456' };
  var DIGIT = { '1': 'a', '2': 'b', '3': 'c', '4': 'd', '5': 'e', '6': 'f', '7': 'g', '8': 'h', '9': 'i', '0': 'j' };
  function brailleDots(text, cx, cy) {   // centred on (cx, cy) in px; cells 6.2 mm apart, dots 2.5 mm
    var cells = [];
    text.split('').forEach(function (ch) { if (ch === ' ') cells.push(''); else if (DIGIT[ch]) cells.push(BR[DIGIT[ch]]); else cells.push(BR[ch] || ''); });
    var cw = 6.2 * PXMM, dp = 2.5 * PXMM, x0 = cx - (cells.length * cw - (cw - dp)) / 2, out = [];
    cells.forEach(function (dots, i) {
      dots.split('').forEach(function (d) { var n = +d, col = n > 3 ? 1 : 0, row = (n - 1) % 3; out.push([x0 + i * cw + col * dp, cy - dp + row * dp]); });
    });
    return out;
  }

  SB.club3d.makeBoard = function (THREE, H) {
    var D = SB.data, L = H.L;
    var group = new THREE.Group();
    var imgs = {};
    var NPC_COLORS = { 'yahooze': '#f2c14e', 'scamboo': '#f0874f', 'sagi-sushi': '#4cc3b8', 'officer-whang': '#7aa7ec', 'confidence-man': '#e07a6a', 'perfect-lover-alex': '#ef8fb0' };
    CHH = SB.club3d.CHIP_H(CR);
    function zh() { return H.lang() === 'zh'; }
    function T(en, zhs, es) { return H.lang() === 'es' && es != null ? es : zh() ? zhs : en; }

    /* ---------------- outlines: card wells (rounded rectangle + finger notch) and chip wells (circle + lobe) ---------------- */
    function arc(cx, cy, r, a0, a1, n, out) { for (var i = 0; i <= n; i++) { var a = (a0 + (a1 - a0) * i / n) * Math.PI / 180; out.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); } return out; }
    function cardOutline(w, inset) {   // image coordinates (y down)
      var x = w.x + inset, y = w.y + inset, ww = w.w - 2 * inset, hh = w.h - 2 * inset, r = Math.max(4, 20 - inset);
      var ncx = w.x + w.w / 2, ncy = w.y + w.h - 14, nr = 53 - inset, yb = y + hh, dx = Math.sqrt(Math.max(1, nr * nr - (yb - ncy) * (yb - ncy)));
      var a1 = Math.atan2(yb - ncy, dx) * 180 / Math.PI, p = [];
      arc(x + r, y + r, r, 180, 270, 6, p); arc(x + ww - r, y + r, r, 270, 360, 6, p); arc(x + ww - r, yb - r, r, 0, 90, 6, p);
      arc(ncx, ncy, nr, a1, 180 - a1, 28, p); arc(x + r, yb - r, r, 90, 180, 6, p);
      return p;
    }
    function chipOutline(w, inset) {
      var R = w.R - inset, r = 50 - inset, d = 71.5, yi = (R * R - r * r + d * d) / (2 * d), xi = Math.sqrt(Math.max(1, R * R - yi * yi));
      var tr = Math.atan2(yi, xi) * 180 / Math.PI, fr = Math.atan2(yi - d, xi) * 180 / Math.PI, p = [];
      arc(w.cx, w.cy, R, 180 - tr, 360 + tr, 64, p); arc(w.cx, w.cy + d, r, fr, 180 - fr, 26, p);
      return p;
    }
    function slotOutline(w, inset) {   // a card slot with a round finger notch half out of one side
      var x = w.x + inset, y = w.y + inset, ww = w.w - 2 * inset, hh = w.h - 2 * inset, r = Math.max(4, 18 - inset), nr = w.nr - inset;
      var dy = Math.sqrt(Math.max(1, nr * nr - inset * inset)), th = Math.atan2(dy, inset) * 180 / Math.PI, p = [];
      arc(x + r, y + r, r, 180, 270, 6, p); arc(x + ww - r, y + r, r, 270, 360, 6, p);
      if (w.notch === 'right') arc(w.x + w.w, w.ncy, nr, -(180 - th), 180 - th, 28, p);
      arc(x + ww - r, y + hh - r, r, 0, 90, 6, p); arc(x + r, y + hh - r, r, 90, 180, 6, p);
      if (w.notch === 'left') arc(w.x, w.ncy, nr, th, 360 - th, 28, p);
      return p;
    }
    function discOutline(w, inset) { return arc(w.cx, w.cy, (w.ro || w.r) - inset, 0, 360, 64, []).slice(0, -1); }
    function outlineOf(w, inset) { return w.kind === 'chip' ? chipOutline(w, inset) : w.kind === 'slot' ? slotOutline(w, inset) : w.kind === 'disc' ? discOutline(w, inset) : w.kind === 'hole' ? arc(w.cx, w.cy, w.r, 0, 360, 14, []).slice(0, -1) : cardOutline(w, inset); }
    function roundRectPts(x, y, w, h, r) { var p = []; arc(x + r, y + r, r, 180, 270, 6, p); arc(x + w - r, y + r, r, 270, 360, 6, p); arc(x + w - r, y + h - r, r, 0, 90, 6, p); arc(x + r, y + h - r, r, 90, 180, 6, p); return p; }
    function pathOn(g, pts) { g.beginPath(); pts.forEach(function (q, i) { if (i) g.lineTo(q[0], q[1]); else g.moveTo(q[0], q[1]); }); g.closePath(); }

    /* ---------------- a printed plate (the board, or a tray): geometry and its top texture ---------------- */
    var plateSide = new THREE.MeshStandardMaterial({ color: 0x242427, roughness: 0.72, metalness: 0 });
    function printedPlate(o) {
      // o: { w, h (texture px), ox, oy (texture origin in px), cx, cy (centre px), plate: {x,y,w,h}, wells: [...], frame, frameW, draw(g) }
      var grp = new THREE.Group();
      var tex = H.canvasTex(o.w, o.h, function (g) {
        g.fillStyle = '#303033'; g.fillRect(0, 0, o.w, o.h);
        g.globalAlpha = 0.06; g.fillStyle = '#000';
        for (var yy = 0; yy < o.h; yy += 3) g.fillRect(0, yy, o.w, 1);   // the printer's fine layer lines
        g.globalAlpha = 1;
        g.save(); g.translate(-o.ox, -o.oy);
        o.wells.forEach(function (w) {
          if (w.union) return;
          if (w.kind === 'hole') { g.fillStyle = '#0d0d0f'; pathOn(g, outlineOf(w, 0)); g.fill(); return; }
          g.fillStyle = '#29292c'; pathOn(g, outlineOf(w, 9)); g.fill();                       // the well floor
          g.strokeStyle = '#c4c4c6'; g.lineWidth = 4; pathOn(g, outlineOf(w, 2)); g.stroke();  // the light outline
        });
        // wells that touch share one outline round the outside of the group
        var un = o.wells.filter(function (w) { return w.union; });
        g.strokeStyle = '#c4c4c6'; g.lineWidth = 4; un.forEach(function (w) { pathOn(g, outlineOf(w, 2)); g.stroke(); });
        g.fillStyle = '#303033'; un.forEach(function (w) { pathOn(g, outlineOf(w, 4.5)); g.fill(); });
        g.fillStyle = '#29292c'; un.forEach(function (w) { pathOn(g, outlineOf(w, 9)); g.fill(); });
        if (o.draw) o.draw(g);
        g.restore();
      }, { text: true });
      tex.repeat.set(1 / o.w, 1 / o.h); tex.offset.set((o.cx - o.ox) / o.w, 1 - (o.cy - o.oy) / o.h);
      var top = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.78, metalness: 0, envMapIntensity: 0.25, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.05 });
      function v2(q) { return new THREE.Vector2(q[0] - o.cx, -(q[1] - o.cy)); }
      function shapeOf(pts) { return new THREE.Shape(pts.map(v2)); }
      function geoUp(geo, y0) { geo.rotateX(-Math.PI / 2); geo.scale(MPP, 1, MPP); geo.translate(0, y0, 0); geo.computeVertexNormals(); return geo; }
      function extrude(shapes, depth) { return new THREE.ExtrudeGeometry(shapes, { depth: depth, bevelEnabled: false, curveSegments: 1 }); }
      var P = o.plate, outer = shapeOf(roundRectPts(P.x, P.y, P.w, P.h, 10));
      o.wells.forEach(function (w) { outer.holes.push(new THREE.Path(outlineOf(w, w.kind === 'hole' ? 0 : 9).map(v2))); });
      var plate = new THREE.Mesh(geoUp(extrude(outer, TOPZ - FLOOR), FLOOR), [top, plateSide]); plate.castShadow = true; plate.receiveShadow = true; grp.add(plate);
      // the floor under every well, and a raised floor in the card wells (they are shallow)
      var floor = new THREE.Mesh(geoUp(extrude(shapeOf(roundRectPts(P.x, P.y, P.w, P.h, 10)), FLOOR), 0), [top, plateSide]); floor.receiveShadow = true; grp.add(floor);
      var cardHoles = o.wells.filter(function (w) { return w.kind === 'card' || w.kind === 'slot'; }).map(function (w) { return shapeOf(outlineOf(w, 9)); });
      if (cardHoles.length) { var ins = new THREE.Mesh(geoUp(extrude(cardHoles, CARD_FLOOR - FLOOR), FLOOR), [top, plateSide]); ins.receiveShadow = true; grp.add(ins); }
      // the chamfered frame: from the plate's top edge down and out to the felt
      var fw = o.frameW || 60, ring = roundRectPts(P.x, P.y, P.w, P.h, 10), n = ring.length, pos = [], idx = [];
      var mx = P.x + P.w / 2, my = P.y + P.h / 2;
      ring.forEach(function (q) {
        var dx = q[0] - mx, dy = q[1] - my, ex = Math.max(0, Math.abs(dx) - (P.w / 2 - 10)) * Math.sign(dx), ey = Math.max(0, Math.abs(dy) - (P.h / 2 - 10)) * Math.sign(dy);
        var len = Math.hypot(ex, ey) || 1, nx = ex / len, ny = ey / len;
        pos.push((q[0] - o.cx) * MPP, TOPZ, (q[1] - o.cy) * MPP, (q[0] + nx * fw - o.cx) * MPP, 0.0006, (q[1] + ny * fw - o.cy) * MPP);
      });
      for (var i = 0; i < n; i++) { var a = i * 2, b = ((i + 1) % n) * 2; idx.push(a, b, a + 1, b, b + 1, a + 1); }
      var fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); fg.setIndex(idx); fg.computeVertexNormals();
      var fc = o.frame == null ? 0x4f86cf : o.frame;
      var frame = new THREE.Mesh(fg, new THREE.MeshStandardMaterial({ color: fc, roughness: 0.5, metalness: 0, envMapIntensity: 0.5, emissive: fc, emissiveIntensity: 0.06, side: THREE.DoubleSide }));
      frame.receiveShadow = true; grp.add(frame);
      grp.userData.tex = tex;
      return grp;
    }
    function wellLabel(g, lines, x, y, size) {
      g.fillStyle = '#c4c4c6'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '800 ' + size + 'px ' + H.DISPLAY;
      if ('letterSpacing' in g) g.letterSpacing = (size * 0.06) + 'px';
      lines.forEach(function (ln, i) { g.fillText(ln, x, y + (i - (lines.length - 1) / 2) * size * 1.45); });
      if ('letterSpacing' in g) g.letterSpacing = '0px';
    }
    function chipLabel(g, w, size) {
      var c = SB.club3d.CHIPS[w.tac], vb = c.icon.vb, s = 46 / Math.max(vb[2], vb[3]);
      g.save(); g.translate(w.cx - (vb[0] + vb[2] / 2) * s, w.cy - 30 - (vb[1] + vb[3] / 2) * s); g.scale(s, s); g.fillStyle = '#c4c4c6'; g.fill(new Path2D(c.icon.d), 'evenodd'); g.restore();
      var lines = CHIP_NAMES[w.tac];
      wellLabel(g, lines, w.cx, w.cy + 18 + (lines.length - 1) * 8, size);
    }

    /* ---------------- the Game Mat ---------------- */
    var boardWells = WELLS.victims.concat([WELLS.discard, WELLS.pile, WELLS.deck]).concat(CHIP_ORDER.map(function (t) { return CHIP_WELLS[t]; }));
    var boardMesh = printedPlate({
      w: BW, h: BH, ox: BX, oy: BY, cx: CXp, cy: CYp, plate: PLATE, wells: boardWells, frame: 0x4f86cf,
      draw: function (g) {
        // the six tiles: two rows, with the seams offset like the printed jigsaw joints
        g.strokeStyle = '#19191b'; g.lineWidth = 3;
        [[PLATE.x, 826, PLATE.x + PLATE.w, 826], [971, PLATE.y, 971, 826], [1789, PLATE.y, 1789, 826], [872, 826, 872, PLATE.y + PLATE.h], [1524, 826, 1524, PLATE.y + PLATE.h]].forEach(function (l) { g.beginPath(); g.moveTo(l[0], l[1]); g.lineTo(l[2], l[3]); g.stroke(); });
        WELLS.victims.concat([WELLS.discard, WELLS.pile, WELLS.deck]).forEach(function (w) { wellLabel(g, w.label, w.x + w.w / 2, w.y + w.h / 2 - 8, 30); });
        CHIP_ORDER.forEach(function (t) { chipLabel(g, CHIP_WELLS[t], 21); });
      }
    });
    boardMesh.position.y = TOP; group.add(boardMesh);
    // raised braille beside every well
    var dots = [];
    boardWells.forEach(function (w) {
      var cx = w.kind === 'chip' ? w.cx : w.x + w.w / 2, lines = w.kind === 'chip' ? [CHIP_BRAILLE[w.tac]] : w.braille;
      lines.forEach(function (txt, i) { dots = dots.concat(brailleDots(txt, cx, w.by + i * 40)); });
    });
    var dotGeo = new THREE.SphereGeometry(3 * MPP, 10, 5, 0, Math.PI * 2, 0, Math.PI / 2); dotGeo.scale(1, 0.62, 1);
    var dotMesh = new THREE.InstancedMesh(dotGeo, new THREE.MeshStandardMaterial({ color: 0x38383b, roughness: 0.5 }), dots.length);
    var mtx = new THREE.Matrix4();
    dots.forEach(function (d, i) { mtx.makeTranslation((d[0] - CXp) * MPP, TOP + TOPZ, (d[1] - CYp) * MPP); dotMesh.setMatrixAt(i, mtx); });
    dotMesh.receiveShadow = true; group.add(dotMesh);
    // board pixels → table-local metres (h: height above the felt; the plate top by default)
    function bp(x, y, h) { return new THREE.Vector3((x - CXp) * MPP, TOP + (h == null ? TOPZ : h), (y - CYp) * MPP); }
    function wellCentre(w) { return w.kind === 'chip' ? [w.cx, w.cy] : [w.x + w.w / 2, w.y + (w.h - 14) / 2 + 4]; }

    /* ---------------- card faces, laid out like the printed cards (in both languages) ---------------- */
    var CREAM = '#f5efe6', NAVY = '#263248', INK = '#1d2230';
    function chipImg(g, id, x, y, s) { var im = imgs['chip:' + id]; if (im) g.drawImage(im, x, y, s, s); else { g.fillStyle = D.tactic[id].color; g.beginPath(); g.arc(x + s / 2, y + s / 2, s / 2, 0, Math.PI * 2); g.fill(); } }
    function art(g, key, x, y, w, h) {
      var im = imgs[key]; if (!im) return;
      var r = Math.min(w / im.width, h / im.height), dw = im.width * r, dh = im.height * r;
      g.drawImage(im, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
    }
    function fill(g, col, x, y, w, h, r) { g.fillStyle = col; H.roundRect(g, x, y, w, h, r); g.fill(); }
    function grain(g, w, h, a) { for (var n = 0; n < (w * h) / 300; n++) { g.fillStyle = 'rgba(0,0,0,' + (Math.random() * (a || 0.03)) + ')'; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); } }
    function pill(g, text, x, y, h, bg, fg, size, center) {
      g.save(); g.font = 'bold ' + size + 'px ' + H.BODY; if ('letterSpacing' in g) g.letterSpacing = (size * 0.12) + 'px';
      var tw = g.measureText(text).width + h * 0.9, x0 = center ? x - tw / 2 : x;
      fill(g, bg, x0, y, tw, h, h / 2); g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, x0 + tw / 2 + size * 0.06, y + h / 2 + 1); g.restore(); return tw;
    }
    function caps(g, text, x, y, size, col, align) {
      g.save(); g.fillStyle = col; g.textAlign = align || 'left'; g.textBaseline = 'middle'; g.font = 'bold ' + size + 'px ' + H.BODY;
      if ('letterSpacing' in g) g.letterSpacing = (size * 0.18) + 'px'; g.fillText(text, x, y); g.restore();
    }
    function wrap(g, text, maxW) {
      var words = zh() ? text.split('') : text.split(' '), lines = [], cur = '';
      words.forEach(function (wd) {
        var t2 = cur ? cur + (zh() ? '' : ' ') + wd : wd;
        // Chinese punctuation never starts a line
        if (g.measureText(t2).width > maxW && cur && !(zh() && /^[，。、；：！？”’）》]$/.test(wd))) { lines.push(cur); cur = wd; } else cur = t2;
      });
      if (cur) lines.push(cur); return lines;
    }
    function chipRow(g, list, cx, y, s, label, ink, maxW) {   // [[tactic, count], …] centred on cx; names under the chips
      g.save(); g.font = 'bold ' + label + 'px ' + H.BODY;
      var items = list.map(function (it) { return { t: it[0], nm: L(D.tactic[it[0]].name) + (it[1] ? ' ×' + it[1] : '') }; });
      function measure() { items.forEach(function (it) { it.w = Math.max(s, g.measureText(it.nm).width); }); return items.reduce(function (a, b) { return a + b.w; }, 0) + s * 0.35 * (items.length - 1); }
      var total = measure();
      if (total > maxW) { var k = maxW / total; s *= k; label *= k; g.font = 'bold ' + label + 'px ' + H.BODY; total = measure(); }
      var x = cx - total / 2;
      items.forEach(function (it) {
        chipImg(g, it.t, x + it.w / 2 - s / 2, y, s);
        g.fillStyle = ink; g.textAlign = 'center'; g.textBaseline = 'top'; g.fillText(it.nm, x + it.w / 2, y + s + 4);
        x += it.w + s * 0.35;
      });
      g.restore();
    }
    function victimFront(id) {
      return H.canvasTex(704, 504, function (g, w, h) {   // 88 × 63 mm at 8 px/mm
        var v = D.victim[id];
        fill(g, '#e6cb88', 0, 0, w, h, 26); fill(g, '#f0d9a0', 4, 4, w - 8, h - 8, 22); grain(g, w, h);
        var kw = pill(g, T('VICTIM', '受害者', 'VÍCTIMA'), 24, 22, 34, CREAM, INK, 16);
        g.fillStyle = INK; g.textAlign = 'left'; g.textBaseline = 'middle'; H.fitText(g, L(v.name), w - kw - 150, 44, '800 {s}px ' + H.DISPLAY); g.fillText(L(v.name), 24 + kw + 16, 40);
        g.fillStyle = NAVY; g.beginPath(); g.arc(w - 58, 50, 36, 0, Math.PI * 2); g.fill();
        g.fillStyle = CREAM; g.textAlign = 'center'; g.font = '800 34px ' + H.DISPLAY; g.fillText(String(v.score), w - 58, 44); g.font = 'bold 12px ' + H.BODY; g.fillText(T('PTS', '分', 'PTS'), w - 58, 70);
        fill(g, '#e8c97e', 24, 92, 196, 180, 22); art(g, 'v:' + id, 32, 98, 180, 168);
        var x = 244, mw = w - x - 24;
        g.fillStyle = '#5a4416'; g.textAlign = 'left'; g.textBaseline = 'top'; g.font = 'italic 21px ' + H.BODY;
        var q = wrap(g, '“' + L(v.quote) + '”', mw); q.slice(0, 2).forEach(function (ln, i) { g.fillText(ln, x, 100 + i * 26); });
        var ty = 100 + Math.min(2, q.length) * 26 + 10;
        pill(g, L(v.trait), x, ty, 34, CREAM, INK, 18);
        g.fillStyle = INK; g.textBaseline = 'top'; g.font = '20px ' + H.BODY; wrap(g, L(v.desc), mw).slice(0, 3).forEach(function (ln, i) { g.fillText(ln, x, ty + 46 + i * 25); });
        caps(g, T('VULNERABLE TO', '容易被这些骗到', 'VULNERABLE A'), 24, 296, 15, '#6e5418');
        chipRow(g, Object.keys(v.needs).map(function (t) { return [t, v.needs[t]]; }), w / 2, 314, 62, 17, INK, w - 48);
        fill(g, CREAM, 24, h - 64, w - 48, 44, 16);
        g.fillStyle = INK; g.textAlign = 'left'; g.textBaseline = 'middle'; g.font = 'bold 17px ' + H.BODY;
        var lead = T('Say: ', '说：', 'Di: '), sw = g.measureText(lead).width; g.fillText(lead, 40, h - 42);
        var say = T('“I’m going to scam ____ using ____ because this victim ____.”', '“我要用 ____ 骗 ____，因为这位受害者 ____。”', '“Voy a estafar a ____ con ____ porque esta víctima ____.”');
        H.fitText(g, say, w - 90 - sw, 17, '{s}px ' + H.BODY); g.fillText(say, 40 + sw, h - 42);
      }, { text: true });
    }
    function defenseFront(id) {
      return H.canvasTex(456, 712, function (g, w, h) {   // 57 × 89 mm at 8 px/mm
        var d = D.defense[id];
        fill(g, '#7fa592', 0, 0, w, h, 24); fill(g, '#8fb3a0', 4, 4, w - 8, h - 8, 20); grain(g, w, h);
        pill(g, T('DEFENSE', '防御', 'DEFENSA'), 22, 20, 30, CREAM, INK, 14);
        g.save(); g.translate(w - 44, 36); g.fillStyle = NAVY; g.fill(new Path2D('M0 -16 L13 -11 L13 0 C13 9 7 15 0 18 C-7 15 -13 9 -13 0 L-13 -11 Z'));
        g.strokeStyle = CREAM; g.lineWidth = 3; g.lineCap = 'round'; g.beginPath(); g.moveTo(-6, 1); g.lineTo(-1, 6); g.lineTo(7, -4); g.stroke(); g.restore();
        g.fillStyle = INK; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '800 34px ' + H.DISPLAY;
        var nl = wrap(g, L(d.name), w - 48).slice(0, 2);
        nl.forEach(function (ln, i) { H.fitText(g, ln, w - 40, 34, '800 {s}px ' + H.DISPLAY); g.fillText(ln, w / 2, 90 + (i - (nl.length - 1) / 2) * 38); });
        fill(g, '#a3c2b1', 22, 140, w - 44, 230, 20); art(g, 'd:' + id, 30, 146, w - 60, 218);
        pill(g, L(d.tip), w / 2, 352, 34, CREAM, INK, 17, true);
        g.fillStyle = INK; g.font = '19px ' + H.BODY; g.textAlign = 'center'; g.textBaseline = 'top';
        wrap(g, L(d.desc), w - 60).slice(0, 3).forEach(function (ln, i) { g.fillText(ln, w / 2, 402 + i * 24); });
        caps(g, T('BLOCKS ONE OF', '可防住其中一种', 'BLOQUEA UNO DE'), w / 2, 536, 14, '#1f3a2e', 'center');
        chipRow(g, d.blocks.map(function (t) { return [t, 0]; }), w / 2, 558, 96, 17, INK, w - 36);
      }, { text: true });
    }
    function scammerFront(id) {
      return H.canvasTex(560, 560, function (g, w, h) {   // 70 × 70 mm at 8 px/mm
        var s = D.scammer[id];
        fill(g, '#1c2638', 0, 0, w, h, 26); fill(g, NAVY, 4, 4, w - 8, h - 8, 22); grain(g, w, h, 0.05);
        pill(g, T('SCAMMER', '骗子', 'ESTAFADOR'), 24, 22, 30, CREAM, INK, 14);
        g.fillStyle = 'rgba(245,239,230,.65)'; g.textAlign = 'right'; g.textBaseline = 'middle'; g.font = 'bold 16px ' + H.BODY; g.fillText('No. 0' + (D.SCAMMERS.indexOf(s) + 1), w - 26, 38);
        fill(g, '#33415c', 24, 72, 212, 236, 22); art(g, 's:' + id, 30, 78, 200, 224);
        g.fillStyle = NPC_COLORS[id]; g.fillRect(24, 304, 212, 4);
        var x = 258, mw = w - x - 24;
        g.fillStyle = CREAM; g.textAlign = 'left'; g.textBaseline = 'top'; g.font = '800 38px ' + H.DISPLAY;
        var nl = wrap(g, L(s.name), mw).slice(0, 2); nl.forEach(function (ln, i) { H.fitText(g, ln, mw, 38, '800 {s}px ' + H.DISPLAY); g.fillText(ln, x, 84 + i * 42); });
        g.fillStyle = 'rgba(245,239,230,.82)'; g.font = 'italic 20px ' + H.BODY;
        wrap(g, '“' + L(s.quote) + '”', mw).slice(0, 4).forEach(function (ln, i) { g.fillText(ln, x, 96 + nl.length * 42 + i * 26); });
        caps(g, T('SIGNATURE TACTICS', '招牌骗术', 'TÁCTICAS PROPIAS'), 24, 352, 15, 'rgba(245,239,230,.72)');
        chipRow(g, s.tactics.map(function (t) { return [t, 1]; }), w / 2, 378, 96, 19, CREAM, w - 48);
      }, { text: true });
    }
    function backFace(w, h, bg, mark, label, labelBg, labelFg, markScale, ink) {
      return H.canvasTex(w, h, function (g) {
        fill(g, bg, 0, 0, w, h, 24);
        g.fillStyle = 'rgba(0,0,0,.07)'; for (var y = 16; y < h; y += 16) for (var x = 16; x < w; x += 16) { g.beginPath(); g.arc(x, y, 1.6, 0, 7); g.fill(); }
        var im = imgs['b:' + mark]; if (im) { var ms = markScale * Math.min(w, h), r = im.height / im.width; g.drawImage(im, w / 2 - ms / 2, h * 0.42 - ms * r / 2, ms, ms * r); }
        g.fillStyle = ink; g.textAlign = 'center'; g.textBaseline = 'middle';
        H.fitText(g, 'Scamboo!', w - 60, Math.round(Math.min(w, h) * 0.16), '800 {s}px ' + H.DISPLAY); g.fillText('Scamboo!', w / 2, h * 0.7);
        pill(g, label(), w / 2, h * 0.78, Math.round(Math.min(w, h) * 0.075), labelBg, labelFg, Math.round(Math.min(w, h) * 0.04), true);
      }, { text: true });
    }
    var victimBack = backFace(704, 504, '#e8c97e', 'victim', function () { return T('VICTIM CARD', '受害者牌', 'CARTA DE VÍCTIMA'); }, NAVY, CREAM, 0.16, NAVY);
    var defenseBack = backFace(456, 712, '#8fb3a0', 'defense', function () { return T('DEFENSE CARD', '防御牌', 'CARTA DE DEFENSA'); }, NAVY, CREAM, 0.42, NAVY);
    var scammerBack = backFace(560, 560, '#2d3a55', 'scammer', function () { return T('SCAMMER CARD', '骗子牌', 'CARTA DE ESTAFADOR'); }, CREAM, NAVY, 0.46, CREAM);

    /* ---------------- meshes ---------------- */
    var edgeM = new THREE.MeshStandardMaterial({ color: 0xbdb5a5, roughness: 0.8 });
    function cardMesh(w, h, front, back) {
      var fm = new THREE.MeshStandardMaterial({ map: front, color: 0xe6e1da, roughness: 0.62, envMapIntensity: 0.22, emissive: 0xffffff, emissiveMap: front, emissiveIntensity: 0.06 });
      var bm = new THREE.MeshStandardMaterial({ map: back, color: 0xd4cfc8, roughness: 0.66, envMapIntensity: 0.18, emissive: 0xffffff, emissiveMap: back, emissiveIntensity: 0.025 });
      var m = new THREE.Mesh(new THREE.BoxGeometry(w, CT, h), [edgeM, edgeM, fm, bm, edgeM, edgeM]);
      m.castShadow = true; m.receiveShadow = true; m.rotation.order = 'YXZ';
      return m;
    }
    // a glowing frame around a victim card in its well (ready to scam / being scammed), lying on the plate
    function glowPlane(w, h, color) {
      var o = 0.028, i = 0.008, sh = new THREE.Shape();
      sh.moveTo(-w / 2 - o, -h / 2 - o); sh.lineTo(w / 2 + o, -h / 2 - o); sh.lineTo(w / 2 + o, h / 2 + o); sh.lineTo(-w / 2 - o, h / 2 + o); sh.closePath();
      var hole = new THREE.Path(); hole.moveTo(-w / 2 - i, -h / 2 - i); hole.lineTo(-w / 2 - i, h / 2 + i); hole.lineTo(w / 2 + i, h / 2 + i); hole.lineTo(w / 2 + i, -h / 2 - i); hole.closePath(); sh.holes.push(hole);
      var p = new THREE.Mesh(new THREE.ShapeGeometry(sh), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(2.2), toneMapped: false, transparent: true, opacity: 0.0, depthWrite: false, side: THREE.DoubleSide }));
      p.rotation.x = -Math.PI / 2; p.position.y = (TOPZ - CARD_FLOOR) - CT / 2 + 0.0008; p.visible = false; p.renderOrder = 1; return p;
    }

    var victims = {}, scammers = {}, defenses = {}, chips = [];
    var pileC = wellCentre(WELLS.pile), deckC = wellCentre(WELLS.deck), discardC = wellCentre(WELLS.discard);
    D.VICTIMS.forEach(function (v) {
      var m = cardMesh(VW, VH, victimFront(v.id), victimBack); m.userData.kind = 'victim'; m.userData.vid = v.id;
      m.userData.glow = glowPlane(VW, VH, '#34e7ff'); m.add(m.userData.glow);
      victims[v.id] = m; group.add(m);
      m.position.copy(bp(pileC[0], pileC[1], CARD_FLOOR)); m.rotation.x = Math.PI; m.userData.flip = 1;
    });
    var boxSpot = new THREE.Vector3(0, TOP + 0.45, 0);   // undealt Scammer Cards stay in the box (out of sight)
    D.SCAMMERS.forEach(function (s) {
      var m = cardMesh(SW, SH, scammerFront(s.id), scammerBack); scammers[s.id] = m; group.add(m);
      m.position.copy(boxSpot); m.rotation.x = Math.PI; m.userData.flip = 1; m.visible = false; m.scale.setScalar(0.001);
    });
    D.DEFENSES.forEach(function (d) {
      var m = cardMesh(DW, DH, defenseFront(d.id), defenseBack); defenses[d.id] = m; group.add(m);
      m.position.copy(bp(deckC[0], deckC[1], CARD_FLOOR)); m.rotation.x = Math.PI; m.userData.flip = 1;
    });
    D.TACTICS.forEach(function (tac) {
      for (var i = 0; i < 7; i++) {
        var c = SB.club3d.makeChip(THREE, tac.id, CR);
        Object.assign(c.userData, { kind: 'chip', tac: tac.id, loc: null, idx: 0, spin: (Math.random() - 0.5) * 0.6 });
        var w = CHIP_WELLS[tac.id]; c.position.copy(bp(w.cx, w.cy, FLOOR + i * CHH)); chips.push(c); group.add(c);
      }
    });
    // selection rings around the chosen chip wells
    var selRings = {};
    CHIP_ORDER.forEach(function (t) {
      var w = CHIP_WELLS[t], r = new THREE.Mesh(new THREE.TorusGeometry(w.R * MPP * 1.04, 0.006, 8, 48), new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffcf3a').multiplyScalar(2.4), toneMapped: false }));
      r.rotation.x = Math.PI / 2; r.position.copy(bp(w.cx, w.cy, TOPZ + 0.003)); r.visible = false; group.add(r); selRings[t] = r;
    });

    /* ---------------- a tray for every player (built when you sit down) ---------------- */
    var seats = [];    // pid → { key, rot, origin, s, kind, tray }
    var trayMeshes = [];
    function seatFrame(key) {
      var S = SEATS[key], p = S.pos, len = Math.hypot(p[0], p[1]);
      var rot = Math.atan2(p[0] / len, p[1] / len);
      var o = key === 'S' ? [0, 1.11] : S.mat;
      return { key: key, rot: rot, origin: new THREE.Vector3(o[0], TOP, o[1]), s: key === 'S' ? YOU_S : BOT_S };
    }
    function local(seat, x, z) {     // tray-local metres (x right, z toward the seat) → table-local
      var c = Math.cos(seat.rot), s = Math.sin(seat.rot); x *= seat.s; z *= seat.s;
      return new THREE.Vector3(seat.origin.x + x * c + z * s, TOP, seat.origin.z - x * s + z * c);
    }
    function tp(seat, X, Y, h) { var v = local(seat, (X - TRAY.w / 2) * MPP, (Y - TRAY.h / 2) * MPP); v.y = TOP + (h == null ? TOPZ : h) * seat.s; return v; }
    var trackHoles = []; for (var n = 0; n <= 10; n++) trackHoles.push({ kind: 'hole', cx: trackX(n), cy: TRACK.y, r: TRACK.r });
    var trayDots = [];
    [TRAY.scammer, TRAY.defense].forEach(function (w) { trayDots = trayDots.concat(brailleDots(w.braille, w.x + w.w / 2, w.y + w.h * 0.86)); });
    function trayOf(color) {
      var wells = [TRAY.scammer, TRAY.defense].concat(CHIP_ORDER.map(function (t) { return TRAY_CHIPS[t]; })).concat(trackHoles);
      var t = printedPlate({
        w: TRAY.w + 2, h: TRAY.h + 2, ox: -1, oy: -1, cx: TRAY.w / 2, cy: TRAY.h / 2, plate: { x: 0, y: 0, w: TRAY.w, h: TRAY.h }, wells: wells, frame: color, frameW: TRAY.frame,
        draw: function (g) {
          [TRAY.scammer, TRAY.defense].forEach(function (w) { wellLabel(g, w.label, w.x + w.w / 2, w.y + w.h * 0.5, 25); });
          // the point track: a ring round 0, 5 and 10, and the numbers
          g.strokeStyle = '#1a1a1c'; g.lineWidth = 3;
          [0, 5, 10].forEach(function (n) { g.beginPath(); g.arc(trackX(n), TRACK.y, TRACK.r + 6, 0, Math.PI * 2); g.stroke(); });
          g.fillStyle = '#c4c4c6'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '800 24px ' + H.DISPLAY;
          for (var n = 0; n <= 10; n++) g.fillText(String(n), trackX(n) + (n === 10 ? 36 : 31), TRACK.y + 1);
        }
      });
      // raised braille under the two slot labels
      var dg = new THREE.SphereGeometry(3 * MPP, 10, 5, 0, Math.PI * 2, 0, Math.PI / 2); dg.scale(1, 0.62, 1);
      var dm = new THREE.InstancedMesh(dg, new THREE.MeshStandardMaterial({ color: 0x38383b, roughness: 0.5 }), trayDots.length), mx = new THREE.Matrix4();
      trayDots.forEach(function (d, i) { mx.makeTranslation((d[0] - TRAY.w / 2) * MPP, CARD_FLOOR, (d[1] - TRAY.h / 2) * MPP); dm.setMatrixAt(i, mx); });
      t.add(dm);
      return t;
    }
    /* the point tracker: a white peg, a cap on a stem that fits the track's holes (mat pixels, at scale 1) */
    var pegMat = new THREE.MeshStandardMaterial({ color: 0xf6f6f3, roughness: 0.42, metalness: 0, emissive: 0xffffff, emissiveIntensity: 0.08 });
    function makePeg() {
      var g = new THREE.Group();
      var cap = new THREE.Mesh(new THREE.CylinderGeometry(19 * MPP, 19 * MPP, 13 * MPP, 28), pegMat); cap.position.y = 7.5 * MPP; cap.castShadow = true;
      var stem = new THREE.Mesh(new THREE.CylinderGeometry(6.5 * MPP, 6 * MPP, 26 * MPP, 16), pegMat); stem.position.y = -12 * MPP;
      g.add(cap); g.add(stem); return g;
    }
    var pegs = [];
    function layout(players, keys) {
      trayMeshes.forEach(function (m) { group.remove(m); m.traverse(function (o) { if (o.geometry) o.geometry.dispose(); }); }); trayMeshes = [];
      pegs.forEach(function (m) { group.remove(m); }); pegs = [];
      seats = players.map(function (p, i) {
        var key = i === 0 ? 'S' : keys[i - 1];
        var f = seatFrame(key);
        f.kind = i === 0 ? 'you' : 'bot';
        f.color = i === 0 ? '#4f86cf' : NPC_COLORS[p.npc] || '#8a6cc8';
        var t = trayOf(new THREE.Color(f.color).getHex());
        t.scale.setScalar(f.s); t.rotation.y = f.rot; t.position.set(f.origin.x, TOP, f.origin.z);
        group.add(t); trayMeshes.push(t); f.tray = t;
        f.peg = makePeg(); f.peg.scale.setScalar(f.s); f.peg.position.copy(pegPos(f, 0)); f.peg.rotation.y = f.rot; group.add(f.peg); pegs.push(f.peg);
        return f;
      });
      placeAnchorsObjects();
    }
    function trayChipPos(seat, t) { var w = TRAY_CHIPS[t]; return tp(seat, w.cx, w.cy, FLOOR); }
    function trayScammerPos(seat) { return tp(seat, TRAY.scammer.x + TRAY.scammer.w / 2, TRAY.scammer.y + TRAY.scammer.h / 2, CARD_FLOOR); }
    function trayDefensePos(seat) { return tp(seat, TRAY.defense.x + TRAY.defense.w / 2, TRAY.defense.y + TRAY.defense.h / 2, CARD_FLOOR); }
    var DEF_TURN = Math.PI / 2;   // a Defense Card lies sideways in its slot
    function pegPos(seat, n) { return tp(seat, trackX(n), TRACK.y, TOPZ); }
    function wonPos(seat) { return tp(seat, TRAY.w + TRAY.frame + 210, TRAY.h * 0.42, 0); }

    /* ---------------- tweens ---------------- */
    var moving = [];
    var ease = function (k) { return k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2; };
    function rm() { return SB.services && SB.services.reducedMotion(SB.app && SB.app.settings()); }
    function moveTo(obj, pos, rotY, flip, scale, opt) {
      var ud = obj.userData, tg = ud.tgt, hide = !!(opt && opt.hide);
      if (tg && tg.pos.distanceToSquared(pos) < 1e-8 && Math.abs(tg.rotY - rotY) < 1e-4 && tg.flip === flip && tg.scale === scale && tg.hide === hide) return;
      ud.tgt = { pos: pos.clone(), rotY: rotY, flip: flip, scale: scale, hide: hide };
      if (!hide) obj.visible = true;
      var i = moving.indexOf(obj); if (i >= 0) moving.splice(i, 1);
      if ((opt && opt.snap) || rm()) { obj.position.copy(pos); obj.rotation.y = rotY; obj.rotation.x = flip ? Math.PI : 0; obj.scale.setScalar(scale); ud.flip = flip; if (hide) obj.visible = false; return; }
      var r0 = obj.rotation.y, dr = rotY - r0; while (dr > Math.PI) dr -= Math.PI * 2; while (dr < -Math.PI) dr += Math.PI * 2;
      ud.tw = { p0: obj.position.clone(), r0: r0, dr: dr, f0: obj.rotation.x, f1: flip ? Math.PI : 0, s0: obj.scale.x,
                start: performance.now() + ((opt && opt.delay) || 0), dur: (opt && opt.dur) || 700, arc: (opt && opt.arc) || 0 };
      ud.flip = flip; moving.push(obj);
    }
    function cardY(base, i) { return base + CT / 2 + 0.0008 + i * 0.0012; }   // a pile: cards lie close, like real card stock

    /* ---------------- sync with the game ---------------- */
    var last = null, first = true;
    function sync(g, ui) {
      if (!g) return;
      var snap = first; first = false;
      var you = 0, myTurn = g.phase === 'action' && g.current === you;
      var E = SB.engine;

      // victim cards: five in their wells, the rest face down in the Victim Pile, the scammed ones by their scammer
      var where = {};
      g.active.forEach(function (vid, slot) { if (vid) where[vid] = { loc: 'slot', i: slot }; });
      g.victimDeck.forEach(function (vid, i) { where[vid] = { loc: 'deck', i: g.victimDeck.length - 1 - i }; });
      g.players.forEach(function (p, pid) { p.victims.forEach(function (vid, i) { where[vid] = { loc: 'won', p: pid, i: i }; }); });
      Object.keys(victims).forEach(function (vid) {
        var m = victims[vid], w = where[vid] || { loc: 'deck', i: 0 }, pos, rot = 0, flip = 0, sc = 1;
        if (w.loc === 'slot') { var c = wellCentre(WELLS.victims[w.i]); pos = bp(c[0], c[1], CARD_FLOOR); pos.y = cardY(pos.y, 0); }
        else if (w.loc === 'deck') { pos = bp(pileC[0], pileC[1], CARD_FLOOR); pos.y = cardY(pos.y, w.i); flip = 1; }
        else { var st = seats[w.p]; pos = wonPos(st); rot = st.rot + ((w.i * 37) % 7 - 3) * 0.04; sc = st.kind === 'you' ? 0.62 : 0.5; pos.y = TOP + 0.004 + w.i * CT * 1.3; }
        if (g.pending && g.pending.victim === vid) pos.y += 0.03;
        var key = w.loc + (w.p != null ? w.p : '');
        var moved = m.userData.where && m.userData.where !== key;
        m.userData.where = key;
        moveTo(m, pos, rot, flip, sc, { snap: snap, dur: moved ? 900 : 500, arc: moved ? 0.35 : 0, delay: moved && w.loc === 'slot' ? 500 : 0 });
        var gl = m.userData.glow, ready = false, target = false;
        if (w.loc === 'slot') {
          ready = myTurn && E.costFor(g, you, vid).affordable;
          target = (g.pending && g.pending.victim === vid) || (ui && ui.mode === 'plan' && ui.slot === w.i && myTurn);
        }
        gl.visible = ready || target; gl.userData.base = target ? '#ff3ea5' : '#34e7ff'; gl.material.color.set(gl.userData.base).multiplyScalar(2.2);
      });

      // Scammer Cards: on their player's tray; the rest stay in the box
      var dealt = {};
      g.players.forEach(function (p, pid) { dealt[p.scammer] = pid; });
      Object.keys(scammers).forEach(function (sid) {
        var m = scammers[sid], pid = dealt[sid];
        if (pid != null && seats[pid]) {
          var st = seats[pid], up = pid === you || g.players[pid].scammerRevealed;
          var pos = trayScammerPos(st); pos.y += CT / 2 + 0.001;
          if (!m.visible) { m.position.copy(boxSpot); m.scale.setScalar(0.3); }
          moveTo(m, pos, st.rot, up ? 0 : 1, st.s, { snap: snap, dur: 900, arc: 0.3 });
        } else moveTo(m, boxSpot, 0, 1, 0.001, { snap: true, hide: true });
      });

      // Defense Cards: held on a tray, used ones face up in the Discard, the rest face down in the Deck
      var held = {};
      g.players.forEach(function (p, pid) { held[p.defense] = pid; });
      var discards = g.defenseDiscard || [], deckList = g.defenseDeck || [], dI = 0;
      Object.keys(defenses).forEach(function (did) {
        var m = defenses[did], pid = held[did], di = discards.indexOf(did);
        if (pid != null && seats[pid]) {
          var st = seats[pid], pos = trayDefensePos(st); pos.y += CT / 2 + 0.001;
          moveTo(m, pos, st.rot + DEF_TURN, pid === you ? 0 : 1, st.s, { snap: snap, dur: 900, arc: 0.3 });
        } else if (di >= 0) {
          var p4 = bp(discardC[0], discardC[1], CARD_FLOOR); p4.y = cardY(p4.y, di);
          moveTo(m, p4, ((di * 29) % 5 - 2) * 0.03, 0, 1, { snap: snap, dur: 900, arc: 0.3 });
        } else {
          var k = deckList.indexOf(did); if (k < 0) k = deckList.length + dI++;
          var p3 = bp(deckC[0], deckC[1], CARD_FLOOR); p3.y = cardY(p3.y, Math.max(0, deckList.length - 1 - k));
          moveTo(m, p3, 0, 1, 1, { snap: snap, dur: 900, arc: 0.3 });
        }
      });

      // the point trackers: each peg sits in the hole for its player's points
      g.players.forEach(function (p, pid) {
        var st = seats[pid]; if (!st || !st.peg) return;
        moveTo(st.peg, pegPos(st, p.score || 0), st.rot, 0, st.s, { snap: snap, dur: 900, arc: 0.12, delay: 700 });
      });

      // chips: keep each chip where it is unless the counts changed
      var sel = (ui && myTurn) ? ui.sel || [] : [];
      var chipDelay = 0;
      D.TACTIC_IDS.forEach(function (t) {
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
            var pos, sc = 1, rot = c.userData.spin;
            if (l === 'supply') {
              var w = CHIP_WELLS[t]; pos = bp(w.cx, w.cy, FLOOR + i * CHH);
              var lifted = sel.filter(function (x) { return x === t; }).length;
              if (lifted && i >= byLoc[l].length - lifted) { pos.y += 0.07 + (i - (byLoc[l].length - lifted)) * 0.02; pos.z += 0.03; }
            } else if (l === 'pot') {
              var vslot = g.pending ? g.pending.slot : 0, vc = wellCentre(WELLS.victims[vslot]), ti = D.TACTIC_IDS.indexOf(t);
              pos = bp(vc[0] + ((ti % 3) - 1) * 100, vc[1] + 30 + Math.floor(ti / 3) * 40, CARD_FLOOR + 0.03 + i * CHH * 0.7); sc = 0.7;
            } else {
              var st = seats[+l.slice(1)];
              pos = trayChipPos(st, t); sc = st.s; pos.y += i * CHH * sc; rot += st.rot;
            }
            var flying = c.userData.fresh; c.userData.fresh = false;
            moveTo(c, pos, rot, 0, sc, { snap: snap, dur: flying ? 750 : 220, arc: flying ? 0.28 : 0, delay: flying ? (chipDelay++) * 90 : 0 });
          });
        });
        selRings[t].visible = sel.indexOf(t) >= 0;
      });
      last = g;
    }

    /* ---------------- anchors for the HTML buttons ---------------- */
    var anchors = {};
    function anchor(id, pos, w, d, rot) { var o = new THREE.Object3D(); o.position.copy(pos); o.rotation.y = rot || 0; o.userData = { w: w, d: d }; group.add(o); anchors[id] = o; return o; }
    CHIP_ORDER.forEach(function (t) { var w = CHIP_WELLS[t]; anchor('chip:' + t, bp(w.cx, w.cy + 12, TOPZ), w.R * 2 * MPP, (w.R * 2 + 30) * MPP); });
    WELLS.victims.forEach(function (w, s) { var c = wellCentre(w); anchor('victim:' + s, bp(c[0], c[1], CARD_FLOOR + 0.005), VW, VH); });
    anchor('deck', bp(pileC[0], pileC[1], TOPZ + 0.02), VW, VH);
    function placeAnchorsObjects() {
      ['myScammer', 'myDefense', 'myChips'].forEach(function (k) { if (anchors[k]) { group.remove(anchors[k]); delete anchors[k]; } });
      var me = seats[0]; if (!me) return;
      var a1 = trayScammerPos(me); a1.y += 0.01; anchor('myScammer', a1, SW * me.s, SH * me.s, me.rot);
      var a2 = trayDefensePos(me); a2.y += 0.01; anchor('myDefense', a2, DH * me.s, DW * me.s, me.rot);
      anchor('myChips', tp(me, TRAY.w / 2, 528, TOPZ), 900 * MPP * me.s, 370 * MPP * me.s, me.rot);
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
        if (k >= 1) { moving.splice(i, 1); if (tg.hide) o.visible = false; }
      }
      var pulse = rm() ? 0.7 : 0.45 + Math.sin(now / 260) * 0.3;
      Object.keys(victims).forEach(function (vid) { var gl = victims[vid].userData.glow; if (gl.visible) gl.material.opacity = pulse; });
    }

    // load the art, then redraw every texture that uses it
    var jobs = [];
    D.VICTIMS.forEach(function (v) { jobs.push(['v:' + v.id, 'victims/' + v.id + '.webp']); });
    D.SCAMMERS.forEach(function (s) { jobs.push(['s:' + s.id, 'scammers/' + s.img + '.webp']); });
    D.DEFENSES.forEach(function (d) { jobs.push(['d:' + d.id, 'defense/' + d.img + '.webp']); });
    D.TACTICS.forEach(function (t) { jobs.push(['chip:' + t.id, 'chips/' + t.chip + '.svg']); });
    ['victim', 'defense', 'scammer'].forEach(function (b) { jobs.push(['b:' + b, 'backs/' + b + '.webp']); });
    var loaded = Promise.all(jobs.map(function (j) { return H.loadImg(H.asset(j[1])).then(function (im) { imgs[j[0]] = im; }); })).then(function () { H.relabel(); });

    function idle() {
      var ids = D.VICTIMS.map(function (v) { return v.id; });
      var sup = {}; D.TACTIC_IDS.forEach(function (t) { sup[t] = 7; });
      sync({ phase: 'idle', current: -1, active: ids.slice(0, 5), victimDeck: ids.slice(5), players: [], supply: sup, pending: null,
             defenseDeck: D.DEFENSES.map(function (d) { return d.id; }), defenseDiscard: [] }, null);
    }

    return {
      group: group, sync: sync, layout: layout, idle: idle, update: update, rectOf: rectOf, anchors: anchors, loaded: loaded,
      seats: function () { return seats; }, resetSnap: function () { first = true; },
      cards: function () { return { victims: victims, defenses: defenses, scammers: scammers }; },   // for checks and close-ups
      /* the part of the table the seated camera must show: the board, every tray and the won piles */
      fitPoints: function () {
        var pts = [];
        [[PLATE.x, PLATE.y], [PLATE.x + PLATE.w, PLATE.y], [PLATE.x + PLATE.w, PLATE.y + PLATE.h], [PLATE.x, PLATE.y + PLATE.h]].forEach(function (c) { pts.push(bp(c[0], c[1], 0)); });
        seats.forEach(function (st) {
          var extra = st.kind === 'you' ? 420 : 380;
          [[-TRAY.frame, -TRAY.frame], [TRAY.w + extra, -TRAY.frame], [TRAY.w + extra, TRAY.h + TRAY.frame], [-TRAY.frame, TRAY.h + TRAY.frame]].forEach(function (c) { pts.push(tp(st, c[0], c[1], 0)); });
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
