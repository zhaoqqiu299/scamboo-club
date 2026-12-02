/*
 * Scamboo Club — the six regulars as 3D characters, modelled in code (no model files).
 * Classic script: the 3D module calls SB.club3d.makeCharacter(THREE, id) and gets back
 * { root, update, setPose, pose, talk, react, meshes, look }.
 *
 * The looks follow the print edition's Scammer Cards (flat, navy and cream):
 *   Yahooze!            eagle: dark feathers, shades, gold $ chain, black hoodie
 *   Scamboo…            elephant: grey, pink ears, tusks, orange hoodie, phone with a heart
 *   Sagi-Sushi          red-crowned crane: shades, long beak, black suit
 *   Officer Whang       panda: police cap with a gold badge, navy uniform
 *   Confidence Man      bear: navy suit, red tie, coffee mug
 *   The Perfect Lover Alex   bunny: long pink ears, berry sweater, a red heart
 *
 * Modelling: smooth high-resolution surfaces (lathed bodies, sculpted heads, tapered tubes,
 * bevelled shapes), surface patches that follow the body, eyes with lids that blink and squint,
 * soft "fur" and "cloth" sheen, glossy shades and phones. Proportions are chibi, like a vinyl toy.
 */
(function (root) {
  'use strict';
  var SB = root.SB = root.SB || {};
  SB.club3d = SB.club3d || {};

  var NAVY = 0x27324d, NAVY2 = 0x1f2840, CREAM = 0xf2ede3, GOLD = 0xe2b54a, INK = 0x1d2230;
  var LOOKS = {
    'yahooze':            { animal: 'eagle',    fur: 0x5b4535, fur2: 0x7d5d44, top: 0x2b2e36, pants: 0x22252c, shoe: 0x17191e, hand: 0x5b4535, prop: 'cash',  shades: true, chain: true, ring: '#f2c14e' },
    'scamboo':            { animal: 'elephant', fur: 0x949daa, fur2: 0x838c99, inner: 0xd89a9c, top: 0xc9623f, top2: 0xb3533a, pants: 0x2b3041, shoe: 0x1d2230, hand: 0xa6aeb7, prop: 'phone', hood: true, ring: '#f0874f' },
    'sagi-sushi':         { animal: 'crane',    fur: 0xf1ece2, fur2: 0x262a33, crown: 0xd04a3b, beak: 0x9d9c86, top: 0x262a33, pants: 0x20232b, shoe: 0x15171c, hand: 0x262a33, prop: null, shades: true, suit: 'crane', ring: '#4cc3b8' },
    'officer-whang':      { animal: 'panda',    fur: 0xf2ede3, fur2: 0x23262d, top: NAVY, pants: NAVY2, shoe: 0x15171c, hand: 0x23262d, prop: null, hat: 'police', ring: '#7aa7ec' },
    'confidence-man':     { animal: 'bear',     fur: 0x8b5a3c, fur2: 0xc48d60, inner: 0xc48d60, top: NAVY, pants: NAVY2, shoe: 0x15171c, hand: 0x8b5a3c, prop: 'mug', suit: 'tie', ring: '#e07a6a' },
    'perfect-lover-alex': { animal: 'bunny',    fur: 0xf3eee6, fur2: 0xffffff, inner: 0xdc9aa1, top: 0x9a4558, top2: 0x7f3446, pants: 0x3a2f45, shoe: 0x2a2232, hand: 0xf3eee6, prop: 'heart', ring: '#ef8fb0' }
  };
  SB.club3d.LOOKS = LOOKS;

  SB.club3d.makeCharacter = function (THREE, id) {
    var look = LOOKS[id], A = look.animal, V3 = THREE.Vector3;
    var shadowed = [];

    /* ------------------------------------------------------------ materials */
    function lum(c) { return 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b; }
    function M(hex, o) {
      var c = new THREE.Color(hex), light = lum(c) > 0.62;
      // the club is dark: a touch of self-light keeps colours readable; pale fur stays matte so it never blooms
      return new THREE.MeshPhysicalMaterial(Object.assign({
        color: light ? c.clone().multiplyScalar(0.84) : c, roughness: 0.62, metalness: 0, envMapIntensity: light ? 0.35 : 0.6,
        emissive: c, emissiveIntensity: light ? 0.0 : 0.07
      }, o || {}));
    }
    function furM(hex) { var c = new THREE.Color(hex); return M(hex, { roughness: 0.82, sheen: 0.8, sheenRoughness: 0.55, sheenColor: c.clone().lerp(new THREE.Color(0xffffff), 0.45) }); }
    function clothM(hex) { var c = new THREE.Color(hex); return M(hex, { roughness: 0.9, sheen: 0.55, sheenRoughness: 0.7, sheenColor: c.clone().lerp(new THREE.Color(0xffffff), 0.3) }); }
    function glossM(hex, o) { return M(hex, Object.assign({ roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.12, emissiveIntensity: 0.02 }, o || {})); }
    function metalM(hex) { return M(hex, { metalness: 0.9, roughness: 0.26, envMapIntensity: 1.1, emissiveIntensity: 0.12 }); }
    function basic(hex) { return new THREE.MeshBasicMaterial({ color: hex }); }

    var mFur = furM(look.fur), mFur2 = furM(look.fur2 || look.fur), mTop = clothM(look.top), mPants = clothM(look.pants);
    var mShoe = glossM(look.shoe, { roughness: 0.4, clearcoat: 0.6 }), mHand = furM(look.hand);
    var mInk = glossM(INK, { roughness: 0.3 }), mWhite = M(0xffffff, { roughness: 0.3, clearcoat: 0.5 }), mGold = metalM(GOLD), mCream = clothM(CREAM);

    /* ------------------------------------------------------------ geometry helpers */
    function add(parent, geo, mat, x, y, z) {
      var m = new THREE.Mesh(geo, mat); m.position.set(x || 0, y || 0, z || 0);
      m.castShadow = true; m.receiveShadow = true; shadowed.push(m); parent.add(m); return m;
    }
    // average the normals of vertices that share a position, so seams of lathes and spheres vanish
    function smooth(g) {
      g.computeVertexNormals();
      var p = g.attributes.position, n = g.attributes.normal, map = {}, i, k;
      for (i = 0; i < p.count; i++) {
        k = Math.round(p.getX(i) * 1e4) + ',' + Math.round(p.getY(i) * 1e4) + ',' + Math.round(p.getZ(i) * 1e4);
        (map[k] = map[k] || []).push(i);
      }
      Object.keys(map).forEach(function (key) {
        var ids = map[key]; if (ids.length < 2) return;
        var s = new V3();
        ids.forEach(function (j) { s.x += n.getX(j); s.y += n.getY(j); s.z += n.getZ(j); });
        s.normalize(); ids.forEach(function (j) { n.setXYZ(j, s.x, s.y, s.z); });
      });
      n.needsUpdate = true; return g;
    }
    function deform(g, fn) {
      var p = g.attributes.position, v = new V3();
      for (var i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); fn(v); p.setXYZ(i, v.x, v.y, v.z); }
      p.needsUpdate = true; return smooth(g);
    }
    function ball(r, w, h) { return new THREE.SphereGeometry(r, w || 48, h || 32); }
    function blob(r, sx, sy, sz, fn) {
      var g = ball(r); return deform(g, function (v) { v.x *= sx; v.y *= sy; v.z *= sz; if (fn) fn(v); });
    }
    // a lathe from a smooth profile [[r, y], ...]
    function lathe(pts, seg, phiStart, phiLen) {
      var curve = new THREE.SplineCurve(pts.map(function (p) { return new THREE.Vector2(p[0], p[1]); }));
      var g = new THREE.LatheGeometry(curve.getPoints(40), seg || 56, phiStart || 0, phiLen || Math.PI * 2);
      return smooth(g);
    }
    // r(y) of a profile, for surface patches that follow the body
    function profileFn(pts) {
      var curve = new THREE.SplineCurve(pts.map(function (p) { return new THREE.Vector2(p[0], p[1]); })), s = curve.getPoints(120);
      return function (y) {
        for (var i = 1; i < s.length; i++) if ((s[i - 1].y - y) * (s[i].y - y) <= 0) { var a = s[i - 1], b = s[i], k = (y - a.y) / ((b.y - a.y) || 1); return a.x + (b.x - a.x) * k; }
        return s[s.length - 1].x;
      };
    }
    // a patch on a lathed body: rows from y0..y1, half-width in radians halfPhi(y), offset off(y)
    function band(R, y0, y1, halfPhi, off, sz, rows, cols, phi0) {
      rows = rows || 18; cols = cols || 24; phi0 = phi0 || 0;
      var pos = [], idx = [], i, j;
      for (i = 0; i <= rows; i++) {
        var y = y0 + (y1 - y0) * i / rows, hp = halfPhi(y), r = R(y) + off(y);
        for (j = 0; j <= cols; j++) { var ph = phi0 - hp + 2 * hp * j / cols; pos.push(Math.sin(ph) * r, y, Math.cos(ph) * r * sz); }
      }
      for (i = 0; i < rows; i++) for (j = 0; j < cols; j++) { var a = i * (cols + 1) + j, b = a + cols + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); }
      var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
      return smooth(g);
    }
    // a tube along a curve whose radius follows rFn(t), closed with round caps
    function taper(points, rFn, segs, radial) {
      segs = segs || 32; radial = radial || 18;
      var curve = new THREE.CatmullRomCurve3(points), fr = curve.computeFrenetFrames(segs, false), pos = [], idx = [], i, j;
      for (i = 0; i <= segs; i++) {
        var t = i / segs, P = curve.getPointAt(t), N = fr.normals[i], B = fr.binormals[i], r = rFn(t);
        for (j = 0; j <= radial; j++) { var a = j / radial * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); pos.push(P.x + (N.x * c + B.x * s) * r, P.y + (N.y * c + B.y * s) * r, P.z + (N.z * c + B.z * s) * r); }
      }
      for (i = 0; i < segs; i++) for (j = 0; j < radial; j++) { var q = i * (radial + 1) + j, w = q + radial + 1; idx.push(q, w, q + 1, q + 1, w, w + 1); }
      var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
      g.userData.ends = [curve.getPointAt(0), curve.getPointAt(1)];
      return smooth(g);
    }
    function tube(parent, points, rFn, mat, capEnds) {
      var g = taper(points, rFn), m = add(parent, g, mat);
      if (capEnds) { [0, 1].forEach(function (e) { var r = rFn(e); if (r > 0.002) { var c = add(parent, ball(r, 20, 14), mat); c.position.copy(g.userData.ends[e]); } }); }
      return m;
    }
    function rounded(w, h, r) {
      var s = new THREE.Shape(), x = -w / 2, y = -h / 2;
      s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
      s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y); return s;
    }
    function extrude(shape, depth, bevel, curveSeg) {
      var g = new THREE.ExtrudeGeometry(shape, { depth: depth, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 4, curveSegments: curveSeg || 18 });
      g.center(); return g;
    }
    function heartShape(k) {
      var s = new THREE.Shape(); k = k || 1;
      s.moveTo(0, -0.07 * k); s.bezierCurveTo(-0.02 * k, -0.05 * k, -0.09 * k, -0.01 * k, -0.09 * k, 0.03 * k); s.bezierCurveTo(-0.09 * k, 0.08 * k, -0.03 * k, 0.09 * k, 0, 0.05 * k);
      s.bezierCurveTo(0.03 * k, 0.09 * k, 0.09 * k, 0.08 * k, 0.09 * k, 0.03 * k); s.bezierCurveTo(0.09 * k, -0.01 * k, 0.02 * k, -0.05 * k, 0, -0.07 * k); return s;
    }
    function shieldShape(k) {
      var s = new THREE.Shape(); k = k || 1;
      s.moveTo(0, 0.05 * k); s.quadraticCurveTo(0.025 * k, 0.04 * k, 0.045 * k, 0.04 * k); s.lineTo(0.045 * k, 0.0); s.quadraticCurveTo(0.042 * k, -0.035 * k, 0, -0.055 * k);
      s.quadraticCurveTo(-0.042 * k, -0.035 * k, -0.045 * k, 0.0); s.lineTo(-0.045 * k, 0.04 * k); s.quadraticCurveTo(-0.025 * k, 0.04 * k, 0, 0.05 * k); return s;
    }
    function tex(w, h, draw) {
      var c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
      var t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
    }
    // where a point on a sphere of radius R sits, and the turn that faces its normal
    function onSphere(R, lat, lon) { return new V3(R * Math.cos(lat) * Math.sin(lon), R * Math.sin(lat), R * Math.cos(lat) * Math.cos(lon)); }
    function face(obj, normal, roll) {
      obj.quaternion.setFromUnitVectors(new V3(0, 0, 1), normal.clone().normalize());
      if (roll) obj.quaternion.multiply(new THREE.Quaternion().setFromAxisAngle(new V3(0, 0, 1), roll));
      return obj;
    }
    // a flat patch lying on the head (eye patches, blush, cheek feathers): an ellipsoid sunk into the surface
    function decal(parent, R, lat, lon, rx, ry, mat, roll, depth) {
      var n = onSphere(1, lat, lon), m = add(parent, blob(1, rx, ry, depth || 0.02, null), mat);
      m.position.copy(n.clone().multiplyScalar(R)); face(m, n, roll || 0); m.castShadow = false; return m;
    }

    /* ------------------------------------------------------------ rig */
    var root3 = new THREE.Group();                    // stands on the floor, faces +z
    var hips = new THREE.Group(); hips.position.y = 0.42; root3.add(hips);

    // legs: trousers and rounded shoes
    function leg(side) {
      var g = new THREE.Group(); g.position.set(0.088 * side, 0.03, 0); hips.add(g);
      add(g, lathe([[0.0, -0.33], [0.05, -0.32], [0.055, -0.2], [0.062, -0.05], [0.07, 0.04], [0.0, 0.06]], 32), mPants);
      var shoe = add(g, blob(0.08, 0.95, 0.55, 1.45, function (v) { if (v.y < -0.01) v.y = -0.01 - (-0.01 - v.y) * 0.35; }), mShoe, 0, -0.355, 0.04);
      shoe.rotation.x = 0.04;
      return g;
    }
    var legL = leg(-1), legR = leg(1);

    // torso: a lathed body; the profile drives every patch laid on it
    var torso = new THREE.Group(); hips.add(torso);
    var BODY = [[0.0, -0.03], [0.12, -0.02], [0.162, 0.04], [0.178, 0.14], [0.176, 0.26], [0.168, 0.36], [0.142, 0.45], [0.09, 0.52], [0.04, 0.55], [0.0, 0.555]];
    var R = profileFn(BODY), SZ = 0.84;
    var body = add(torso, lathe(BODY, 64), mTop); body.scale.z = SZ;
    // hem and waistband
    var hem = add(torso, new THREE.TorusGeometry(1, 0.012, 10, 64), clothM(look.top2 || look.top), 0, 0.005, 0);
    hem.rotation.x = Math.PI / 2; hem.scale.set(0.168, 0.168 * SZ, 1); hem.scale.z = 1;
    var hip = add(torso, lathe([[0.0, -0.06], [0.13, -0.05], [0.15, 0.0], [0.155, 0.04], [0.0, 0.05]], 48), mPants); hip.scale.z = SZ;

    var NECK_Y = 0.57;
    function chest(y0, y1, half, mat, off, phi0) { var m = add(torso, band(R, y0, y1, half, function (y) { return (off || 0.004) + 0 * y; }, SZ, 18, 28, phi0), mat); return m; }

    /* outfits */
    if (look.suit === 'tie' || look.suit === 'crane') {
      // the shirt shows in a V between the lapels; the tie (bear) or a white front (crane) sits in it
      var vHalf = function (y) { var k = Math.max(0, Math.min(1, (y - 0.2) / 0.33)); return 0.06 + 0.42 * k; };
      chest(0.2, 0.53, vHalf, look.suit === 'crane' ? M(CREAM, { roughness: 0.8 }) : mWhite, 0.004);
      // lapels: thin folds along both edges of the V
      [-1, 1].forEach(function (s) {
        var lp = add(torso, band(R, 0.22, 0.52, function () { return 0.09; }, function (y) { return 0.012 + 0.006 * Math.sin((y - 0.22) / 0.3 * Math.PI); }, SZ, 12, 8,
          s * 0.0), clothM(NAVY2));
        lp.userData.side = s;
        // move the lapel to the V's edge, row by row
        var p = lp.geometry.attributes.position;
        for (var i = 0; i < p.count; i++) {
          var y = p.getY(i), r = Math.hypot(p.getX(i), p.getZ(i) / SZ), ph = Math.atan2(p.getX(i), p.getZ(i) / SZ), edge = s * (vHalf(y) + 0.045);
          var nph = edge + ph * 0.55; p.setXYZ(i, Math.sin(nph) * r, y, Math.cos(nph) * r * SZ);
        }
        p.needsUpdate = true; smooth(lp.geometry);
        if (look.suit === 'crane') lp.material = clothM(0x1a1d24);
      });
      if (look.suit === 'tie') {
        var knot = add(torso, blob(0.024, 1.1, 0.9, 0.7), M(0xc0392b, { roughness: 0.55, sheen: 0.4 }), 0, 0.5, R(0.5) * SZ + 0.006);
        var ts = new THREE.Shape(); ts.moveTo(-0.018, 0.0); ts.lineTo(0.018, 0.0); ts.lineTo(0.034, -0.2); ts.lineTo(0, -0.24); ts.lineTo(-0.034, -0.2); ts.closePath();
        var tie = add(torso, extrude(ts, 0.008, 0.004), M(0xc0392b, { roughness: 0.5, sheen: 0.4 }), 0, 0.37, R(0.37) * SZ + 0.012);
        tie.rotation.x = -0.12; knot.rotation.x = -0.2;
        // a pocket square and two buttons
        add(torso, blob(0.02, 1, 0.6, 0.4), mWhite, -0.1, 0.4, R(0.4) * SZ - 0.01).rotation.y = -0.5;
        [0.16, 0.09].forEach(function (y) { add(torso, new THREE.CylinderGeometry(0.011, 0.011, 0.006, 20), mInk, 0.0, y, R(y) * SZ + 0.008).rotation.x = Math.PI / 2; });
      }
    }
    if (look.hood) {
      // hoodie: kangaroo pocket, drawstrings, ribbed cuffs (the hood itself is on the head)
      var pocket = add(torso, band(R, 0.07, 0.2, function (y) { return 0.36 - (y - 0.07) * 0.9; }, function () { return 0.008; }, SZ, 8, 20), clothM(look.top2));
      pocket.userData.k = 1;
      [-1, 1].forEach(function (s) {
        var x = 0.04 * s, z0 = R(0.5) * SZ + 0.02;
        tube(torso, [new V3(x, 0.52, z0 - 0.01), new V3(x * 1.2, 0.44, z0 + 0.012), new V3(x * 1.05, 0.36, z0 + 0.004)], function () { return 0.0065; }, mCream, true);
      });
    }
    if (look.hat === 'police') {
      // uniform: front seam, gold buttons, chest badge, collar
      chest(0.06, 0.52, function () { return 0.006; }, clothM(NAVY2), 0.003);
      [0.44, 0.34, 0.24, 0.14].forEach(function (y) { add(torso, ball(0.012, 16, 12), mGold, 0.03, y, R(y) * SZ + 0.008); });
      var badge = add(torso, extrude(shieldShape(1.05), 0.008, 0.004), mGold, 0.085, 0.36, R(0.36) * SZ + 0.006);
      badge.rotation.y = 0.5;
      [-1, 1].forEach(function (s) { var c = add(torso, blob(0.05, 1.2, 0.5, 0.5), clothM(NAVY2), 0.05 * s, 0.53, 0.08); c.rotation.z = 0.5 * s; c.rotation.x = -0.3; });
    }
    if (A === 'bunny') {
      // sweater: a rolled collar and a knit band
      var col = add(torso, new THREE.TorusGeometry(0.075, 0.022, 14, 40), clothM(look.top2), 0, 0.535, 0.0); col.rotation.x = Math.PI / 2;
      add(torso, band(R, 0.02, 0.07, function () { return Math.PI; }, function () { return 0.005; }, SZ, 4, 64), clothM(look.top2));
    }
    if (A === 'eagle') {
      // a black hoodie, and a heavy gold chain with a $ medallion
      add(torso, band(R, 0.02, 0.07, function () { return Math.PI; }, function () { return 0.005; }, SZ, 4, 64), clothM(0x22252c));
      var links = 26;
      for (var li = 0; li < links; li++) {
        var a = li / (links - 1) * Math.PI * 1.6 - Math.PI * 0.8;   // around the neck, low at the front
        var yy = 0.5 - 0.16 * Math.cos(a / 1.6 * 0.95) * 0.9, rr = R(yy) + 0.012;
        var lk = add(torso, new THREE.TorusGeometry(0.012, 0.0045, 8, 16), mGold, Math.sin(a) * rr, yy, Math.cos(a) * rr * SZ);
        lk.rotation.y = a; lk.rotation.x = li % 2 ? Math.PI / 2 : 0; lk.castShadow = false;
      }
      var my = 0.32, med = new THREE.Group(); med.position.set(0, my, R(my) * SZ + 0.022); torso.add(med);
      add(med, new THREE.CylinderGeometry(0.048, 0.048, 0.012, 40), mGold).rotation.x = Math.PI / 2;
      add(med, new THREE.TorusGeometry(0.046, 0.006, 10, 40), mGold);
      var dol = tex(128, 128, function (g, w, h) { g.fillStyle = '#c99a2e'; g.beginPath(); g.arc(w / 2, h / 2, w / 2, 0, 7); g.fill(); g.fillStyle = '#5a3f0c'; g.font = '900 96px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('$', w / 2, h / 2 + 6); });
      var dm = new THREE.Mesh(new THREE.CircleGeometry(0.04, 40), new THREE.MeshStandardMaterial({ map: dol, metalness: 0.6, roughness: 0.35, emissive: 0x3a2a08, emissiveIntensity: 0.4 }));
      dm.position.z = 0.0075; med.add(dm);
    }

    /* arms: sleeves with cuffs and mitten hands (with a thumb) */
    function arm(side) {
      var g = new THREE.Group(); g.position.set(0.152 * side, 0.425, 0); torso.add(g);
      add(g, ball(0.05, 24, 18), mTop, 0, -0.004, 0);
      tube(g, [new V3(0, 0, 0), new V3(0.018 * side, -0.1, 0.005), new V3(0.026 * side, -0.2, 0.012)], function (t) { return 0.05 - 0.008 * t; }, mTop);
      var cuff = add(g, new THREE.TorusGeometry(0.043, 0.011, 10, 28), clothM(look.top2 || look.top), 0.026 * side, -0.205, 0.012); cuff.rotation.x = Math.PI / 2;
      var hand = new THREE.Group(); hand.position.set(0.028 * side, -0.255, 0.014); g.add(hand);
      add(hand, blob(0.05, 0.92, 1.05, 0.8), mHand);
      add(hand, blob(0.02, 1, 1.25, 1), mHand, -0.036 * side, 0.012, 0.022).rotation.z = 0.5 * side;
      g.rotation.z = 0.16 * side;
      return { g: g, hand: hand };
    }
    var armL = arm(-1), armR = arm(1);

    /* head */
    var neck = new THREE.Group(); neck.position.y = NECK_Y; torso.add(neck);
    var head = new THREE.Group(); neck.add(head);
    var HR = 0.235, HY = 0.2;            // head radius and height of its centre above the neck
    var mouth = null, jaw = null, lids = [], eyesG = new THREE.Group(), ears = [], trunk = null, flap = [];
    head.add(eyesG);

    // eyes: white, pupil, a highlight and an upper lid that blinks; open: 0 shut .. 1 wide
    var mSclera = M(0xffffff, { roughness: 0.2, clearcoat: 1, emissiveIntensity: 0.0 }), mPupil = glossM(INK, { roughness: 0.15 });
    function eye(parent, R0, lat, lon, r, lidMat, open, tilt) {
      var g = new THREE.Group(), n = onSphere(1, lat, lon); g.position.copy(n.clone().multiplyScalar(R0 - r * 0.25)); face(g, n, tilt || 0); parent.add(g);
      var s = new THREE.Group(); s.scale.set(1, 1.08, 0.55); g.add(s);
      add(s, ball(r, 32, 24), mSclera).castShadow = false;
      var p = add(s, ball(r * 0.62, 28, 20), mPupil, 0, -r * 0.02, r * 0.5); p.scale.set(1, 1.05, 0.6); p.castShadow = false;
      var hl = new THREE.Mesh(ball(r * 0.17, 12, 8), basic(0xffffff)); hl.position.set(-r * 0.25, r * 0.25, r * 0.98); s.add(hl);
      var lid = new THREE.Group(); s.add(lid);
      add(lid, new THREE.SphereGeometry(r * 1.07, 32, 16, 0, Math.PI * 2, 0, Math.PI * 0.5), lidMat).castShadow = false;
      var lash = add(lid, new THREE.TorusGeometry(r * 1.07, r * 0.07, 6, 40, Math.PI), mInk); lash.rotation.y = Math.PI / 2; lash.rotation.z = 0; lash.castShadow = false;
      lash.rotation.set(0, Math.PI / 2, 0); lash.rotation.order = 'YXZ'; lash.rotation.x = 0;
      lash.visible = false;
      lids.push({ g: lid, open: open == null ? 0.85 : open, lash: lash });
      return g;
    }
    function setLid(L, open) {   // 1: lid tucked up and back, 0: closed over the eye
      L.g.rotation.x = -1.05 * open + 1.45 * (1 - open);
    }
    function smile(parent, R0, lat, w, curve, mat, thick, lon) {
      var pts = [], i, n = 10;
      for (i = 0; i <= n; i++) { var u = i / n - 0.5, ln = (lon || 0) + u * w, la = lat + curve * (1 - 4 * u * u) * -1; pts.push(onSphere(R0 + 0.003, la, ln)); }
      var m = tube(parent, pts, function () { return thick || 0.0075; }, mat || mInk, true); m.castShadow = false; return m;
    }
    function brow(parent, R0, lat, lon, len, angle, mat) {
      var pts = [onSphere(R0 + 0.004, lat - angle * 0.5, lon - len / 2), onSphere(R0 + 0.008, lat, lon), onSphere(R0 + 0.004, lat + angle * 0.5, lon + len / 2)];
      return tube(parent, pts, function (t) { return 0.008 + 0.004 * Math.sin(t * Math.PI); }, mat || mInk, true);
    }
    function shades(parent, R0, lat, wide) {
      var g = new THREE.Group(); parent.add(g); var mG = glossM(0x111318, { roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.3, envMapIntensity: 0.22, emissiveIntensity: 0 });
      [-1, 1].forEach(function (s) {
        var lon = (wide ? 0.3 : 0.33) * s, n = onSphere(1, lat, lon), lens = add(g, extrude(rounded(wide ? 0.12 : 0.1, wide ? 0.07 : 0.062, 0.026), 0.014, 0.006), mG);
        lens.position.copy(n.clone().multiplyScalar(R0 + 0.012)); face(lens, n, -0.08 * s);
        var glint = new THREE.Mesh(new THREE.PlaneGeometry(0.03, 0.008), new THREE.MeshBasicMaterial({ color: 0x8090a8, transparent: true, opacity: 0.55 }));
        glint.position.set(-0.022, 0.016, 0.0125); glint.rotation.z = 0.0; lens.add(glint);
        tube(g, [onSphere(R0 + 0.016, lat + 0.03, (wide ? 0.56 : 0.58) * s), onSphere(R0 + 0.01, lat + 0.04, 1.0 * s), onSphere(R0 + 0.004, lat + 0.05, 1.45 * s)], function () { return 0.006; }, mG);
      });
      tube(g, [onSphere(R0 + 0.018, lat + 0.03, -0.08), onSphere(R0 + 0.024, lat + 0.045, 0), onSphere(R0 + 0.018, lat + 0.03, 0.08)], function () { return 0.008; }, mG);
      return g;
    }

    var skullMat = mFur;
    if (A === 'bear') {
      add(head, blob(HR, 1.08, 0.95, 0.98, function (v) { if (v.y < 0) { v.x *= 1 + 0.06 * (-v.y / HR); } }), mFur, 0, HY, 0);
      [-1, 1].forEach(function (s) {
        var e = new THREE.Group(); e.position.copy(onSphere(HR * 0.95, 0.72, 0.62 * s)).add(new V3(0, HY, 0)); head.add(e); ears.push(e);
        add(e, blob(0.078, 1, 1, 0.62), mFur);
        add(e, blob(0.05, 1, 1, 0.3), furM(look.inner), 0, -0.004, 0.035);
      });
      var mz = add(head, blob(0.11, 1.08, 0.78, 0.78, function (v) { if (v.y > 0) v.y *= 0.85; }), mFur2, 0, HY - 0.075, HR * 0.78);
      var nose = add(head, blob(0.035, 1.35, 0.85, 0.8, function (v) { if (v.y < 0) v.x *= 1 + v.y / 0.035 * 0.35; }), glossM(0x2a1b14), 0, HY - 0.04, HR * 0.78 + 0.075);
      nose.rotation.x = -0.25;
      var hg = new THREE.Group(); hg.position.y = HY; head.add(hg);
      eye(hg, HR, 0.16, -0.36, 0.032, mFur, 0.55, -0.12); eye(hg, HR, 0.16, 0.36, 0.032, mFur, 0.55, 0.12);
      brow(hg, HR, 0.38, -0.36, 0.2, 0.1); brow(hg, HR, 0.38, 0.36, 0.2, -0.1);
      var mg = new THREE.Group(); mg.position.set(0, HY - 0.075, HR * 0.78); head.add(mg);
      mouth = smile(mg, 0.11 * 0.78, -0.42, 0.62, 0.12, glossM(0x2a1b14)); mouth.rotation.z = 0.06;
    }
    if (A === 'panda') {
      add(head, blob(HR, 1.1, 0.95, 0.97, function (v) { if (v.y < 0) v.x *= 1 + 0.05 * (-v.y / HR); }), mFur, 0, HY, 0);
      [-1, 1].forEach(function (s) {
        var e = new THREE.Group(); e.position.copy(onSphere(HR * 0.96, 0.74, 0.7 * s)).add(new V3(0, HY, 0)); head.add(e); ears.push(e);
        add(e, blob(0.075, 1, 1, 0.7), mFur2);
      });
      var hg2 = new THREE.Group(); hg2.position.y = HY; head.add(hg2);
      // the black patches: tilted teardrops around the eyes
      decal(hg2, HR * 0.992, 0.08, -0.4, 0.088, 0.064, mFur2, -0.6, 0.012);
      decal(hg2, HR * 0.992, 0.08, 0.4, 0.088, 0.064, mFur2, 0.6, 0.012);
      eye(hg2, HR + 0.004, 0.11, -0.38, 0.031, mFur2, 0.5, -0.2); eye(hg2, HR + 0.004, 0.11, 0.38, 0.031, mFur2, 0.5, 0.2);
      add(hg2, blob(0.07, 1.15, 0.72, 0.6), mFur, 0, -0.085, HR * 0.86);
      var pn = add(hg2, blob(0.028, 1.4, 0.85, 0.8, function (v) { if (v.y < 0) v.x *= 1 + v.y / 0.028 * 0.35; }), glossM(0x1b1d22), 0, -0.055, HR * 0.86 + 0.04);
      pn.rotation.x = -0.2;
      mouth = smile(hg2, HR, -0.36, 0.5, 0.1, mInk); mouth.position.z += 0.01; mouth.rotation.z = 0.05;
    }
    if (A === 'bunny') {
      add(head, blob(HR, 1.06, 0.98, 0.98, function (v) { if (v.y < 0) v.x *= 1 + 0.07 * (-v.y / HR); }), mFur, 0, HY, 0);
      [-1, 1].forEach(function (s) {
        var e = new THREE.Group(); e.position.copy(onSphere(HR * 0.86, 1.0, 0.34 * s)).add(new V3(0, HY, 0)); head.add(e); ears.push(e);
        e.rotation.z = -0.12 * s;
        add(e, lathe([[0.0, 0.0], [0.042, 0.03], [0.058, 0.14], [0.05, 0.27], [0.026, 0.33], [0.0, 0.34]], 40), mFur).scale.z = 0.45;
        var inn = add(e, lathe([[0.0, 0.04], [0.026, 0.07], [0.036, 0.15], [0.03, 0.26], [0.0, 0.3]], 32), furM(look.inner), 0, 0, 0.016); inn.scale.z = 0.25;
      });
      var hg3 = new THREE.Group(); hg3.position.y = HY; head.add(hg3);
      eye(hg3, HR, 0.08, -0.36, 0.03, mFur, 0.12, -0.05); eye(hg3, HR, 0.08, 0.36, 0.03, mFur, 0.12, 0.05);
      lids.forEach(function (L) { L.lash.visible = true; });
      decal(hg3, HR * 0.99, -0.12, -0.55, 0.05, 0.032, M(0xe9a3aa, { roughness: 0.9 }), 0, 0.015);
      decal(hg3, HR * 0.99, -0.12, 0.55, 0.05, 0.032, M(0xe9a3aa, { roughness: 0.9 }), 0, 0.015);
      add(hg3, blob(0.06, 1.2, 0.7, 0.6), mFur, 0, -0.07, HR * 0.86);
      var bn = add(hg3, blob(0.018, 1.3, 0.85, 0.8, function (v) { if (v.y < 0) v.x *= 1 + v.y / 0.018 * 0.4; }), glossM(0xd77f8b), 0, -0.04, HR * 0.86 + 0.042);
      bn.rotation.x = -0.25;
      var mg3 = new THREE.Group(); mg3.position.set(0, -0.07, HR * 0.86); hg3.add(mg3);
      mouth = new THREE.Group(); mg3.add(mouth);
      [-1, 1].forEach(function (s) { smile(mouth, 0.06 * 0.6, -0.55, 0.9, 0.16, glossM(0x7a3a45), 0.005, 0.42 * s); });
    }
    if (A === 'elephant') {
      add(head, blob(HR, 1.06, 0.98, 0.98), mFur, 0, HY, 0);
      [-1, 1].forEach(function (s) {
        var e = new THREE.Group(); e.position.copy(onSphere(HR * 0.98, 0.1, 1.08 * s)).add(new V3(0, HY, 0.0)); head.add(e); ears.push(e); flap.push({ g: e, s: s });
        e.rotation.y = 0.55 * s;
        add(e, blob(0.16, 0.78, 1, 0.16, function (v) { if (v.y < 0) v.x *= 1 - 0.25 * (-v.y / 0.16); }), mFur, 0.07 * s, 0, 0.0);
        add(e, blob(0.115, 0.68, 0.86, 0.1), furM(look.inner), 0.065 * s, -0.005, 0.018);
      });
      var hg4 = new THREE.Group(); hg4.position.y = HY; head.add(hg4);
      eye(hg4, HR, 0.12, -0.3, 0.03, mFur, 0.62, 0.3); eye(hg4, HR, 0.12, 0.3, 0.03, mFur, 0.62, -0.3);
      brow(hg4, HR, 0.3, -0.3, 0.16, -0.16, furM(0x5d6571)); brow(hg4, HR, 0.3, 0.3, 0.16, 0.16, furM(0x5d6571));
      // trunk: thick at the face, thin and curling at the tip
      trunk = new THREE.Group(); trunk.position.set(0, -0.03, HR * 0.9); hg4.add(trunk);
      tube(trunk, [new V3(0, 0.02, -0.03), new V3(0, -0.06, 0.05), new V3(0, -0.17, 0.08), new V3(0, -0.26, 0.06), new V3(0, -0.29, 0.1)], function (t) { return 0.058 - 0.034 * t; }, mFur, true);
      for (var ri = 1; ri < 6; ri++) { var rk = add(trunk, new THREE.TorusGeometry(0.05 - ri * 0.0055, 0.0028, 6, 28, Math.PI), furM(look.fur2), 0, -0.04 - ri * 0.04, 0.06 + Math.sin(ri / 5 * 2.6) * 0.03); rk.rotation.x = Math.PI / 2 + 0.5; rk.rotation.y = Math.PI; rk.castShadow = false; }
      [-1, 1].forEach(function (s) {
        tube(hg4, [new V3(0.06 * s, -0.11, HR * 0.8), new V3(0.075 * s, -0.17, HR * 0.86 + 0.04), new V3(0.07 * s, -0.2, HR * 0.86 + 0.09)], function (t) { return 0.016 * (1 - 0.8 * t); }, M(CREAM, { roughness: 0.35, clearcoat: 0.6 }), true);
      });
      mouth = smile(hg4, HR, -0.5, 0.36, -0.06, glossM(0x5d646e)); mouth.position.z += 0.004;
    }
    if (A === 'eagle') {
      add(head, blob(HR, 1.0, 1.02, 1.04, function (v) { if (v.z < 0) v.z *= 1.08; if (v.y > 0.05 && v.z < 0) v.y *= 1.04; }), mFur, 0, HY, 0);
      var hg5 = new THREE.Group(); hg5.position.y = HY; head.add(hg5);
      // a lighter streak across the cheek, and a swept-back crest
      [-0.06, 0, 0.06].forEach(function (x, i) {
        tube(hg5, [new V3(x, HR * 0.72, -HR * 0.55), new V3(x * 1.5, HR * 0.68, -HR * 0.9), new V3(x * 2, HR * 0.5 - i * 0.005, -HR * 1.12)], function (t) { return 0.03 * (1 - t * 0.85); }, mFur, true);
      });
      // the hooked beak: a tapered tube that runs forward and curls down, flattened at the sides
      var beak = new THREE.Group(); beak.position.set(0, -0.05, HR * 0.86); hg5.add(beak);
      tube(beak, [new V3(0, 0.02, -0.03), new V3(0, 0.022, 0.07), new V3(0, -0.005, 0.15), new V3(0, -0.06, 0.185), new V3(0, -0.1, 0.165)],
        function (t) { return 0.078 * Math.pow(1 - t, 0.7) + 0.005; }, glossM(0xe6b23e, { roughness: 0.4, emissiveIntensity: 0.1 }), true);
      beak.scale.set(0.78, 1, 1);
      jaw = new THREE.Group(); jaw.position.set(0, -0.088, HR * 0.86); hg5.add(jaw);
      tube(jaw, [new V3(0, 0, -0.01), new V3(0, -0.01, 0.06), new V3(0, -0.016, 0.11)], function (t) { return 0.04 * (1 - t) + 0.003; }, glossM(0xc99a35, { roughness: 0.45 }), true);
      jaw.scale.set(0.74, 1, 1);
      // a heavy brow over the shades
      tube(hg5, [onSphere(HR * 1.0, 0.33, -0.62), onSphere(HR * 1.05, 0.4, 0), onSphere(HR * 1.0, 0.33, 0.62)], function (t) { return 0.022 + 0.012 * Math.sin(t * Math.PI); }, mFur, true);
      shades(hg5, HR, 0.16, true);
      beak.castShadow = true;
    }
    if (A === 'crane') {
      HR = 0.19; HY = 0.3;
      // a black neck with a white front, curving up into a white head with a red crown
      tube(head, [new V3(0, -0.08, -0.01), new V3(0, 0.06, 0.012), new V3(0, 0.17, 0.0), new V3(0, HY - 0.08, -0.02)], function (t) { return 0.085 - 0.03 * t; }, mFur2, false);
      var throat = add(head, taper([new V3(0, -0.04, 0.062), new V3(0, 0.07, 0.07), new V3(0, 0.17, 0.052), new V3(0, HY - 0.1, 0.03)], function (t) { return 0.036 - 0.012 * t; }, 24, 16), mFur);
      throat.scale.x = 0.9;
      add(head, blob(HR, 0.96, 1.0, 1.1, function (v) { if (v.z > 0 && v.y < 0) v.z *= 1.06; }), mFur, 0, HY, 0);
      var hg6 = new THREE.Group(); hg6.position.y = HY; head.add(hg6);
      decal(hg6, HR * 0.99, 0.78, -0.2, 0.09, 0.07, M(look.crown, { roughness: 0.6 }), 0.3, 0.04);
      var beakG = taper([new V3(0, 0, -0.02), new V3(0, -0.01, 0.11), new V3(0, -0.032, 0.27)], function (t) { return 0.04 * (1 - t) + 0.002; }, 30, 18);
      var cb = add(hg6, beakG, glossM(look.beak, { roughness: 0.4 }), 0, -0.035, HR * 0.86); cb.scale.set(0.8, 1, 1);
      jaw = new THREE.Group(); jaw.position.set(0, -0.045, HR * 0.86); hg6.add(jaw);
      var low = add(jaw, taper([new V3(0, 0, 0), new V3(0, -0.006, 0.1), new V3(0, -0.02, 0.22)], function (t) { return 0.018 * (1 - t) + 0.002; }, 24, 14), glossM(0x8a8973, { roughness: 0.45 }));
      low.scale.set(0.8, 1, 1);
      shades(hg6, HR * 1.07, 0.2, false);
    }
    if (look.shades) lids.length = 0;

    // hats and hoods
    if (look.hat === 'police') {
      var cap = new THREE.Group(); cap.position.set(0, HY + HR * 0.62, -0.01); cap.rotation.x = -0.1; head.add(cap);
      add(cap, lathe([[0.0, 0.0], [0.205, 0.0], [0.214, 0.05], [0.25, 0.115], [0.255, 0.135], [0.2, 0.15], [0.0, 0.152]], 56), clothM(NAVY));
      add(cap, new THREE.CylinderGeometry(0.21, 0.207, 0.045, 56, 1, true), M(GOLD, { metalness: 0.5, roughness: 0.4 }), 0, 0.025, 0).material.side = THREE.DoubleSide;
      var visor = add(cap, lathe([[0.2, 0.0], [0.27, -0.02], [0.3, -0.035], [0.31, -0.04]], 40, -Math.PI * 0.42, Math.PI * 0.84), glossM(0x141821, { roughness: 0.25 }), 0, 0.005, 0);
      visor.material.side = THREE.DoubleSide;
      var cb2 = add(cap, extrude(shieldShape(1.15), 0.01, 0.005), mGold, 0, 0.085, 0.228); cb2.rotation.x = -0.32;
      cap.userData.hat = true;
    }
    if (look.hood) {
      // the hood frames the face: a shell open at the front, with a rolled rim along the opening
      var hood = new THREE.Group(); hood.position.set(0, HY + 0.012, -0.045); head.add(hood);
      var HRH = HR * 1.14, GAP = Math.PI * 0.62, TH = Math.PI * 0.84, PS = Math.PI / 2 + GAP / 2, PL = Math.PI * 2 - GAP;
      var shell = add(hood, new THREE.SphereGeometry(HRH, 64, 40, PS, PL, 0, TH), clothM(look.top2));
      shell.material.side = THREE.DoubleSide;
      function sp(phi, th, r) { return new V3(-r * Math.cos(phi) * Math.sin(th), r * Math.cos(th), r * Math.sin(phi) * Math.sin(th)); }
      var edge = [], i2;
      for (i2 = 0; i2 <= 10; i2++) edge.push(sp(PS, TH * (1 - i2 / 10) + 0.0001, HRH));
      for (i2 = 1; i2 <= 10; i2++) edge.push(sp(PS + PL, TH * (i2 / 10) + 0.0001, HRH));
      tube(hood, edge, function () { return 0.034; }, clothM(look.top), true);
    }
    /* props in the right hand */
    var prop = new THREE.Group(); armR.hand.add(prop); prop.position.set(0, -0.02, 0.05);
    if (look.prop === 'mug') {
      var mug = new THREE.Group(); mug.position.set(0, 0.01, 0.03); prop.add(mug);
      add(mug, new THREE.CylinderGeometry(0.045, 0.04, 0.1, 40), M(CREAM, { roughness: 0.25, clearcoat: 0.8 }));
      add(mug, new THREE.CylinderGeometry(0.0462, 0.0442, 0.026, 40, 1, true), M(0xb5653a, { roughness: 0.4 }), 0, 0.012, 0).material.side = THREE.DoubleSide;
      add(mug, new THREE.CylinderGeometry(0.039, 0.039, 0.004, 32), M(0x4a2a17, { roughness: 0.2, clearcoat: 1 }), 0, 0.046, 0);
      var hdl = add(mug, new THREE.TorusGeometry(0.026, 0.008, 10, 24, Math.PI * 1.2), M(CREAM, { roughness: 0.25, clearcoat: 0.8 }), 0.046, 0, 0); hdl.rotation.z = -Math.PI * 0.6;
      // steam
      [0, 1].forEach(function (i) { var st2 = tube(mug, [new V3(-0.01 + i * 0.02, 0.06, 0), new V3(0.005 + i * 0.02, 0.09, 0), new V3(-0.01 + i * 0.02, 0.12, 0)], function (t) { return 0.004 * (1 - t); }, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.35 })); st2.castShadow = false; });
    }
    if (look.prop === 'phone') {
      var ph = new THREE.Group(); ph.position.set(-0.01, 0.04, 0.035); ph.rotation.y = -0.25; prop.add(ph);
      add(ph, extrude(rounded(0.078, 0.14, 0.014), 0.012, 0.004), glossM(0x1e2638, { roughness: 0.2 }));
      var hrt = tex(128, 224, function (g, w, h) {
        g.fillStyle = '#3d4a6b'; g.fillRect(0, 0, w, h); g.fillStyle = '#e48a9c'; g.save(); g.translate(w / 2, h / 2); g.scale(2.2, 2.2);
        g.beginPath(); g.moveTo(0, 12); g.bezierCurveTo(-4, 8, -18, 0, -18, -8); g.bezierCurveTo(-18, -18, -6, -20, 0, -10); g.bezierCurveTo(6, -20, 18, -18, 18, -8); g.bezierCurveTo(18, 0, 4, 8, 0, 12); g.fill(); g.restore();
      });
      var scr = new THREE.Mesh(new THREE.PlaneGeometry(0.064, 0.118), new THREE.MeshBasicMaterial({ map: hrt, toneMapped: false })); scr.position.z = 0.0102; ph.add(scr);
    }
    if (look.prop === 'heart') {
      var hm = add(prop, extrude(heartShape(1.25), 0.035, 0.016), M(0xd23c3c, { roughness: 0.3, clearcoat: 0.8, emissiveIntensity: 0.18 }), 0, 0.05, 0.05);
      hm.rotation.z = Math.PI;
      hm.rotation.z = 0;
    }
    if (look.prop === 'cash') {
      var bill = tex(128, 64, function (g, w, h) { g.fillStyle = '#5c9a62'; g.fillRect(0, 0, w, h); g.strokeStyle = '#e5efd9'; g.lineWidth = 4; g.strokeRect(6, 6, w - 12, h - 12); g.fillStyle = '#e5efd9'; g.font = '900 40px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('$', w / 2, h / 2 + 2); });
      var bm = new THREE.MeshStandardMaterial({ map: bill, roughness: 0.8, side: THREE.DoubleSide, emissive: 0x1c3a20, emissiveIntensity: 0.4 });
      for (var ci = 0; ci < 4; ci++) { var b2 = add(prop, new THREE.PlaneGeometry(0.15, 0.075), bm, 0, 0.03, 0.04); b2.rotation.set(-0.3, 0.2, 0.7 + (ci - 1.5) * 0.28); b2.position.x = (ci - 1.5) * 0.008; }
    }

    /* the regular's colour as a soft ring on the floor */
    var ringM = new THREE.MeshBasicMaterial({ color: new THREE.Color(look.ring).multiplyScalar(2.0), toneMapped: false });
    var floorRing = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.014, 8, 48), ringM); floorRing.rotation.x = Math.PI / 2; floorRing.position.y = 0.012;
    root3.add(floorRing);

    /* ------------------------------------------------------------ animation */
    var st = { pose: 'idle', walkT: Math.random() * 10, talkUntil: 0, react: null, reactStart: 0, blinkAt: 0, phase: Math.random() * 6 };
    lids.forEach(function (L) { setLid(L, L.open); });

    function update(dt, now) {
      var rm = SB.services && SB.services.reducedMotion(SB.app && SB.app.settings());
      var t = now / 1000;
      var sitting = st.pose === 'sit';
      var walking = st.pose === 'walk' && !rm;
      legL.rotation.set(0, 0, 0); legR.rotation.set(0, 0, 0);
      armL.g.rotation.set(0, 0, -0.16); armR.g.rotation.set(0, 0, 0.16);
      torso.rotation.set(0, 0, 0); torso.scale.set(1, 1, 1); head.rotation.set(0, 0, 0); hips.position.y = 0.42;
      prop.visible = true;

      if (walking) {
        st.walkT += dt * 9;
        var s = Math.sin(st.walkT);
        legL.rotation.x = s * 0.55; legR.rotation.x = -s * 0.55;
        armL.g.rotation.x = -s * 0.45; armR.g.rotation.x = s * 0.25 - 0.35;
        hips.position.y = 0.42 + Math.abs(Math.cos(st.walkT)) * 0.03;
        torso.rotation.z = s * 0.04; torso.rotation.y = s * 0.06; head.rotation.z = -s * 0.03; head.rotation.y = -s * 0.05;
      } else if (sitting) {
        hips.position.y = 0.56;
        legL.rotation.x = -1.4; legR.rotation.x = -1.4;
        armL.g.rotation.x = -1.05; armR.g.rotation.x = -1.05;
        armL.g.rotation.z = -0.05; armR.g.rotation.z = 0.05;
        torso.rotation.x = 0.06;
        if (!rm) { torso.rotation.z = Math.sin(t * 0.9 + st.phase) * 0.015; head.rotation.y = Math.sin(t * 0.4 + st.phase) * 0.18; }
        prop.visible = st.react === 'cheer';
      } else if (!rm) {
        var br = Math.sin(t * 1.6 + st.phase);
        torso.scale.set(1 + br * 0.006, 1 + br * 0.012, 1 + br * 0.006);
        head.rotation.y = Math.sin(t * 0.35 + st.phase) * 0.35;
        head.rotation.x = Math.sin(t * 0.5 + st.phase) * 0.04;
        armR.g.rotation.x = -0.35;
      } else armR.g.rotation.x = -0.35;

      // talking: head bob, mouth or beak
      var talking = now < st.talkUntil && !rm, open = talking ? Math.abs(Math.sin(t * 15)) : 0;
      if (talking) { head.rotation.x += Math.sin(t * 14) * 0.05; if (sitting) { armR.g.rotation.x = -1.6 + Math.sin(t * 7) * 0.25; armR.g.rotation.z = 0.35; } }
      if (mouth) mouth.scale.set(1, 1 + open * 1.6, 1);
      if (jaw) jaw.rotation.x = open * 0.35;

      // ears, trunk and crest move on their own
      if (!rm) {
        ears.forEach(function (e, i) { if (A === 'bunny') e.rotation.x = Math.sin(t * 1.7 + st.phase + i) * 0.06 - (walking ? Math.abs(Math.sin(st.walkT)) * 0.12 : 0); });
        flap.forEach(function (f) { f.g.rotation.y = (0.55 + Math.sin(t * 2.2 + st.phase) * 0.12 + (talking ? Math.sin(t * 9) * 0.08 : 0)) * f.s; });
        if (trunk) { trunk.rotation.x = Math.sin(t * 1.3 + st.phase) * 0.08 - (talking ? open * 0.12 : 0); trunk.rotation.z = Math.sin(t * 0.9 + st.phase) * 0.12; }
      }

      // one-off reactions
      if (st.react) {
        var k = (now - st.reactStart) / 1000, dur = (st.reactMs || 1400) / 1000;
        if (k > dur) st.react = null;
        else if (st.react === 'think') {
          var ease = Math.min(1, k * 4, (dur - k) * 4);
          armR.g.rotation.set(-2.25 * ease + armR.g.rotation.x * (1 - ease), 0, 0.62 * ease + armR.g.rotation.z * (1 - ease));
          head.rotation.z += 0.16 * ease; head.rotation.x -= 0.12 * ease;
          if (!rm) head.rotation.y += Math.sin(k * 2.2) * 0.1 * ease;
          prop.visible = false;
        }
        else if (!rm) {
          if (st.react === 'cheer') { armL.g.rotation.set(0, 0, -2.6 + Math.sin(k * 20) * 0.15); armR.g.rotation.set(0, 0, 2.6 - Math.sin(k * 20) * 0.15); hips.position.y += Math.abs(Math.sin(k * Math.PI * 3)) * 0.08; }
          if (st.react === 'shake') { head.rotation.y = Math.sin(k * 26) * 0.35 * (1 - k / 1.4); armL.g.rotation.z = -0.5; armR.g.rotation.z = 0.5; }
          if (st.react === 'nod') head.rotation.x = Math.sin(k * 16) * 0.2 * (1 - k / 1.4);
        }
      }

      // blink (and squint a little while thinking)
      if (lids.length) {
        if (now > st.blinkAt) st.blinkAt = now + 2500 + Math.random() * 4000;
        var blink = st.blinkAt - now < 130, think = st.react === 'think';
        lids.forEach(function (L) { setLid(L, blink ? 0.02 : (think ? L.open * 0.7 : L.open)); });
      }
    }

    root3.scale.setScalar(1.08);
    return {
      root: root3, update: update, look: look,
      setPose: function (p) { st.pose = p; },
      pose: function () { return st.pose; },
      talk: function (ms) { st.talkUntil = performance.now() + (ms || 2000); },
      react: function (kind, ms) { st.react = kind; st.reactStart = performance.now(); st.reactMs = ms || 1400; },
      meshes: shadowed
    };
  };
})(window);
