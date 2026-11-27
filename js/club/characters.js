/*
 * Scamboo Club — the six regulars as 3D characters, built from primitives
 * (no model files). Classic script: the 3D module calls
 * SB.club3d.makeCharacter(THREE, id) and gets back { root, update, ... }.
 *
 * Looks follow the Scammer Card art: Confidence Man (bear in a suit with a
 * TRUST mug), Officer Whang (owl in a police cap), The Perfect Lover Alex
 * (bunny with a heart), Sagi-Sushi (cat in a cap and shades with a laptop),
 * Scamboo… (panda in an orange hoodie with a phone), Yahooze! (shiba with a
 * gold chain and cash).
 */
(function (root) {
  'use strict';
  var SB = root.SB = root.SB || {};
  SB.club3d = SB.club3d || {};

  var LOOKS = {
    'confidence-man':     { animal: 'bear',  fur: 0x8a5a33, fur2: 0xd2a473, inner: 0x5a3519, outfit: 0x1d1d27, pants: 0x15151c, eye: '#ff3b3b', prop: 'mug',    suit: true },
    'officer-whang':      { animal: 'owl',   fur: 0x8d6a47, fur2: 0xead3a6, inner: 0x5b4029, outfit: 0x1f3168, pants: 0x18244d, eye: '#ffc21a', prop: 'badge',  hat: 'police' },
    'perfect-lover-alex': { animal: 'bunny', fur: 0xf6ecef, fur2: 0xffffff, inner: 0xffa9c4, outfit: 0xa3123a, pants: 0x6e0b27, eye: '#ff2d55', prop: 'heart' },
    'sagi-sushi':         { animal: 'cat',   fur: 0xeeeef3, fur2: 0xffffff, inner: 0xffb3c7, outfit: 0x1a1a21, pants: 0x121217, eye: '#2be38b', prop: 'laptop', hat: 'cap', shades: true, patch: 0x8d8d99 },
    'scamboo':            { animal: 'panda', fur: 0xf8f8f3, fur2: 0xffffff, inner: 0x1b1b20, outfit: 0xe5661b, pants: 0x2a2a30, eye: '#ff2a2a', prop: 'phone',  hood: true },
    'yahooze':            { animal: 'shiba', fur: 0xdc8532, fur2: 0xfff2de, inner: 0xfff2de, outfit: 0x17171b, pants: 0x101014, eye: '#3a1a08', prop: 'cash',   shades: true, chain: true }
  };

  SB.club3d.LOOKS = LOOKS;

  SB.club3d.makeCharacter = function (THREE, id) {
    var look = LOOKS[id];
    var shadowed = [];

    function M(color, o) {
      var c = new THREE.Color(color), lum = 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b;
      var light = lum > 0.7;   // white fur blooms under the lamp: keep it matte and unlit
      return new THREE.MeshStandardMaterial(Object.assign({ color: light ? c.clone().multiplyScalar(0.82) : c, roughness: light ? 0.9 : 0.72, metalness: 0.02,
        envMapIntensity: light ? 0.3 : 0.5, emissive: c, emissiveIntensity: light ? 0.0 : 0.1 }, o || {}));
    }
    function glow(hex, k) { return new THREE.MeshBasicMaterial({ color: new THREE.Color(hex).multiplyScalar(k || 1.6), toneMapped: false }); }
    function add(parent, geo, mat, x, y, z) {
      var m = new THREE.Mesh(geo, mat); m.position.set(x || 0, y || 0, z || 0);
      m.castShadow = true; m.receiveShadow = true; shadowed.push(m); parent.add(m); return m;
    }
    function sphere(r, ws, hs) { return new THREE.SphereGeometry(r, ws || 28, hs || 20); }
    function capsule(r, len) { return new THREE.CapsuleGeometry(r, len, 6, 16); }
    function textTex(w, h, draw) {
      var c = document.createElement('canvas'); c.width = w; c.height = h;
      draw(c.getContext('2d'), w, h);
      var tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; return tx;
    }

    var fur = M(look.fur), fur2 = M(look.fur2), inner = M(look.inner), outfit = M(look.outfit, { roughness: 0.8 }), pants = M(look.pants, { roughness: 0.85 });
    var black = M(0x111116, { roughness: 0.4, emissiveIntensity: 0 });
    var gold = M(0xf2c14e, { metalness: 0.85, roughness: 0.28, emissiveIntensity: 0.15 });
    var white = M(0xffffff, { emissiveIntensity: 0.15 });

    var root3 = new THREE.Group();          // stands on the floor, faces +z
    var hips = new THREE.Group(); hips.position.y = 0.42; root3.add(hips);

    /* legs */
    function leg(side) {
      var g = new THREE.Group(); g.position.set(0.085 * side, 0.02, 0); hips.add(g);
      add(g, new THREE.CylinderGeometry(0.058, 0.052, 0.3, 14), pants, 0, -0.17, 0);
      var foot = add(g, sphere(0.075, 18, 12), look.animal === 'owl' ? M(0xf0a62a) : black, 0, -0.34, 0.035);
      foot.scale.set(1, 0.6, 1.35);
      return g;
    }
    var legL = leg(-1), legR = leg(1);

    /* torso */
    var torso = new THREE.Group(); hips.add(torso);
    var body = add(torso, capsule(0.165, 0.2), outfit, 0, 0.24, 0); body.scale.set(1, 1, 0.86);
    var belly = add(torso, sphere(0.12, 20, 14), look.suit ? white : fur2, 0, 0.22, 0.075); belly.scale.set(0.9, 1.1, 0.6);
    if (look.animal === 'owl' || look.animal === 'panda' || look.animal === 'cat' || look.animal === 'shiba' || look.animal === 'bunny') belly.visible = false;

    // outfit details on the chest (front of the body is at z ≈ 0.14)
    if (look.suit) {
      var tie = new THREE.Shape(); tie.moveTo(0, 0.1); tie.lineTo(0.025, 0.07); tie.lineTo(0.018, -0.08); tie.lineTo(0, -0.11); tie.lineTo(-0.018, -0.08); tie.lineTo(-0.025, 0.07); tie.closePath();
      var tm = add(torso, new THREE.ShapeGeometry(tie), M(0xc8102e, { emissiveIntensity: 0.25 }), 0, 0.27, 0.142); tm.rotation.x = -0.12;
      var lap = M(0x0f0f15);
      [-1, 1].forEach(function (s) { var l = add(torso, new THREE.BoxGeometry(0.05, 0.2, 0.02), lap, 0.06 * s, 0.3, 0.13); l.rotation.z = 0.35 * s; l.rotation.x = -0.2; });
    }
    if (look.animal === 'owl') {
      var badge = add(torso, new THREE.CylinderGeometry(0.035, 0.035, 0.012, 6), gold, -0.07, 0.33, 0.135); badge.rotation.x = Math.PI / 2;
      for (var bi = 0; bi < 3; bi++) add(torso, sphere(0.012, 8, 6), gold, 0, 0.36 - bi * 0.08, 0.142);
    }
    if (look.hood) {
      // hoodie pocket and strings
      var pocket = add(torso, new THREE.BoxGeometry(0.2, 0.08, 0.02), M(0xc8530f), 0, 0.15, 0.14); pocket.rotation.x = -0.15;
      [-1, 1].forEach(function (s) { add(torso, new THREE.CylinderGeometry(0.006, 0.006, 0.12, 6), white, 0.035 * s, 0.36, 0.145); });
    }
    if (look.chain) {
      var ch = add(torso, new THREE.TorusGeometry(0.11, 0.012, 8, 28), gold, 0, 0.4, 0.06); ch.rotation.x = Math.PI / 2 - 0.5;
      var pend = add(torso, new THREE.CylinderGeometry(0.035, 0.035, 0.012, 20), gold, 0, 0.3, 0.145); pend.rotation.x = Math.PI / 2;
      var dollar = textTex(64, 64, function (g, w, h) { g.fillStyle = '#7a5200'; g.font = 'bold 52px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('$', w / 2, h / 2 + 3); });
      var dm = new THREE.Mesh(new THREE.PlaneGeometry(0.05, 0.05), new THREE.MeshBasicMaterial({ map: dollar, transparent: true })); dm.position.set(0, 0.3, 0.153); torso.add(dm);
    }

    /* arms */
    function arm(side) {
      var g = new THREE.Group(); g.position.set(0.19 * side, 0.4, 0); torso.add(g);
      var a = add(g, capsule(0.05, 0.17), outfit, 0, -0.12, 0); a.rotation.z = 0.12 * side;
      var hand = add(g, sphere(0.058, 16, 12), look.animal === 'owl' ? fur : fur, 0.02 * side, -0.25, 0);
      g.rotation.z = 0.18 * side;
      return { g: g, hand: hand };
    }
    var armL = arm(-1), armR = arm(1);

    /* head */
    var neck = new THREE.Group(); neck.position.y = 0.6; torso.add(neck);
    var head = new THREE.Group(); neck.add(head);
    var skull = add(head, sphere(0.235, 36, 26), fur, 0, 0.0, 0); skull.scale.set(1.06, 0.95, 1);

    var eyes = new THREE.Group(); head.add(eyes);
    var eyeMat = glow(look.eye, look.animal === 'shiba' ? 1 : 1.9);
    function eye(x, y, z, r) {
      var e = add(eyes, sphere(r, 16, 12), eyeMat, x, y, z); e.scale.set(1, 1.1, 0.55); e.castShadow = false;
      var hl = add(eyes, sphere(r * 0.32, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff }), x - r * 0.3, y + r * 0.35, z + r * 0.45); hl.castShadow = false;
    }
    function brow(side, y, z) {
      var b = add(head, new THREE.BoxGeometry(0.075, 0.016, 0.02), black, 0.085 * side, y, z); b.rotation.z = -0.38 * side; b.rotation.x = -0.25;
    }
    var mouth = null;
    function smirk(y, z, col) {
      var m = add(head, new THREE.TorusGeometry(0.035, 0.008, 6, 16, Math.PI * 0.85), M(col || 0x2a0f10, { emissiveIntensity: 0 }), 0.01, y, z);
      m.rotation.z = Math.PI + 0.35; mouth = m; return m;
    }

    var A = look.animal;
    if (A === 'bear') {
      [-1, 1].forEach(function (s) { add(head, sphere(0.075, 16, 12), fur, 0.165 * s, 0.17, -0.02); var ie = add(head, sphere(0.045, 12, 10), inner, 0.17 * s, 0.17, 0.02); ie.scale.z = 0.5; });
      var mz = add(head, sphere(0.105, 20, 14), fur2, 0, -0.07, 0.17); mz.scale.set(1.05, 0.75, 0.75);
      add(head, sphere(0.034, 12, 10), black, 0, -0.035, 0.245).scale.set(1.3, 0.9, 0.8);
      eye(-0.085, 0.045, 0.205, 0.03); eye(0.085, 0.045, 0.205, 0.03); brow(-1, 0.1, 0.215); brow(1, 0.1, 0.215);
      smirk(-0.105, 0.235);
    }
    if (A === 'owl') {
      var face = add(head, sphere(0.2, 28, 20), fur2, 0, -0.01, 0.07); face.scale.set(1.05, 0.9, 0.7);
      [-1, 1].forEach(function (s) {
        var ring = add(head, sphere(0.072, 18, 14), white, 0.085 * s, 0.02, 0.18); ring.scale.set(1, 1, 0.45);
        var tuft = add(head, new THREE.ConeGeometry(0.05, 0.13, 10), fur, 0.15 * s, 0.22, -0.02); tuft.rotation.z = -0.55 * s;
      });
      eye(-0.085, 0.02, 0.205, 0.042); eye(0.085, 0.02, 0.205, 0.042);
      var pupils = M(0x111111, { emissiveIntensity: 0 });
      add(eyes, sphere(0.018, 10, 8), pupils, -0.085, 0.02, 0.228); add(eyes, sphere(0.018, 10, 8), pupils, 0.085, 0.02, 0.228);
      var beak = add(head, new THREE.ConeGeometry(0.035, 0.08, 10), M(0xf0a62a, { emissiveIntensity: 0.2 }), 0, -0.07, 0.235); beak.rotation.x = Math.PI / 2 + 0.5;
      brow(-1, 0.095, 0.21); brow(1, 0.095, 0.21);
    }
    if (A === 'bunny') {
      [-1, 1].forEach(function (s) {
        var e = new THREE.Group(); e.position.set(0.09 * s, 0.17, -0.03); e.rotation.z = -0.18 * s; e.rotation.x = -0.12; head.add(e);
        add(e, capsule(0.048, 0.26), fur, 0, 0.17, 0);
        var ie = add(e, capsule(0.026, 0.2), inner, 0, 0.17, 0.03); ie.scale.z = 0.5;
      });
      var mz2 = add(head, sphere(0.085, 18, 12), fur2, 0, -0.08, 0.17); mz2.scale.set(1.2, 0.7, 0.7);
      add(head, sphere(0.022, 10, 8), inner, 0, -0.05, 0.235);
      eye(-0.08, 0.035, 0.2, 0.032); eye(0.08, 0.035, 0.2, 0.032); brow(-1, 0.095, 0.21); brow(1, 0.095, 0.21);
      [-1, 1].forEach(function (s) { var bl = add(head, sphere(0.03, 10, 8), M(0xff7aa0, { emissiveIntensity: 0.3 }), 0.14 * s, -0.04, 0.165); bl.scale.set(1.2, 0.6, 0.4); bl.castShadow = false; });
      smirk(-0.11, 0.225);
    }
    if (A === 'cat' || A === 'shiba') {
      [-1, 1].forEach(function (s) {
        var ear = add(head, new THREE.ConeGeometry(0.08, 0.15, 4), A === 'cat' && s === 1 && look.patch ? M(look.patch) : fur, 0.14 * s, 0.2, -0.01);
        ear.rotation.z = -0.35 * s; ear.rotation.y = Math.PI / 4;
        var ie = add(head, new THREE.ConeGeometry(0.045, 0.09, 4), inner, 0.14 * s, 0.19, 0.03); ie.rotation.z = -0.35 * s; ie.rotation.y = Math.PI / 4; ie.scale.z = 0.4;
      });
      if (A === 'cat' && look.patch) { var pt = add(head, sphere(0.1, 16, 12), M(look.patch), 0.11, 0.08, 0.13); pt.scale.set(1, 0.8, 0.5); }
      var mz3 = add(head, sphere(A === 'shiba' ? 0.11 : 0.085, 20, 14), fur2, 0, -0.075, 0.165); mz3.scale.set(1.25, 0.72, A === 'shiba' ? 0.95 : 0.7);
      if (A === 'shiba') [-1, 1].forEach(function (s) { var ck = add(head, sphere(0.07, 14, 10), fur2, 0.12 * s, -0.06, 0.13); ck.scale.set(1, 0.8, 0.6); });
      add(head, sphere(A === 'shiba' ? 0.03 : 0.02, 10, 8), A === 'shiba' ? black : inner, 0, -0.04, A === 'shiba' ? 0.265 : 0.235);
      eye(-0.085, 0.04, 0.2, 0.032); eye(0.085, 0.04, 0.2, 0.032);
      if (A === 'cat') { var wh = M(0x333333, { emissiveIntensity: 0 }); [-1, 1].forEach(function (s) { for (var k = 0; k < 2; k++) { var w = add(head, new THREE.BoxGeometry(0.1, 0.004, 0.004), wh, 0.12 * s, -0.07 - k * 0.02, 0.2); w.rotation.z = (0.12 - k * 0.2) * s; } }); }
      smirk(-0.11, A === 'shiba' ? 0.27 : 0.225);
    }
    if (A === 'panda') {
      [-1, 1].forEach(function (s) {
        add(head, sphere(0.075, 16, 12), inner, 0.165 * s, 0.17, -0.02);
        var patch = add(head, sphere(0.06, 16, 12), inner, 0.085 * s, 0.03, 0.19); patch.scale.set(1.15, 0.85, 0.5); patch.rotation.z = 0.5 * s;
      });
      var mz4 = add(head, sphere(0.08, 18, 12), fur2, 0, -0.08, 0.175); mz4.scale.set(1.2, 0.7, 0.7);
      add(head, sphere(0.026, 10, 8), inner, 0, -0.05, 0.24).scale.set(1.3, 0.9, 0.8);
      eye(-0.085, 0.035, 0.215, 0.026); eye(0.085, 0.035, 0.215, 0.026);
      smirk(-0.11, 0.23);
    }

    /* hats, hoods, shades */
    if (look.hat === 'police') {
      var cap = new THREE.Group(); cap.position.set(0, 0.17, 0); cap.rotation.x = -0.12; head.add(cap);
      add(cap, new THREE.CylinderGeometry(0.2, 0.17, 0.08, 28), M(0x1a2859), 0, 0, 0);
      add(cap, new THREE.CylinderGeometry(0.25, 0.25, 0.04, 28), M(0x1a2859), 0, 0.055, 0.02);
      add(cap, new THREE.CylinderGeometry(0.172, 0.172, 0.022, 28), black, 0, -0.03, 0);
      var vis = add(cap, new THREE.CylinderGeometry(0.15, 0.15, 0.012, 24, 1, false, -Math.PI / 2, Math.PI), black, 0, -0.04, 0.1); vis.rotation.x = 0.25;
      var cb = add(cap, new THREE.CylinderGeometry(0.03, 0.03, 0.01, 6), gold, 0, 0.01, 0.19); cb.rotation.x = Math.PI / 2;
    }
    if (look.hat === 'cap') {
      var cap2 = new THREE.Group(); cap2.position.set(0, 0.07, 0); cap2.rotation.x = -0.18; head.add(cap2);
      var dome = add(cap2, new THREE.SphereGeometry(0.245, 28, 16, 0, Math.PI * 2, 0, Math.PI / 2), M(0x101014, { roughness: 0.6 }), 0, 0.02, 0); dome.scale.set(1.06, 0.85, 1.02);
      var bill = add(cap2, new THREE.CylinderGeometry(0.17, 0.17, 0.014, 24, 1, false, -Math.PI / 2, Math.PI), M(0x101014), 0, 0.02, 0.17); bill.scale.set(1, 1, 0.9);
      add(cap2, sphere(0.02, 8, 6), M(0x2be38b, { emissiveIntensity: 0.6 }), 0, 0.23, 0);
    }
    if (look.hood) {
      var hood = add(head, new THREE.SphereGeometry(0.285, 30, 20, 0, Math.PI * 2, 0, Math.PI * 0.62), M(look.outfit, { side: THREE.DoubleSide }), 0, -0.01, -0.05);
      hood.rotation.x = -1.15; hood.scale.set(1.02, 1, 1.05);
    }
    if (look.shades) {
      var sh = new THREE.Group(); sh.position.set(0, 0.04, 0.215); head.add(sh);
      var lens = M(0x050507, { metalness: 0.6, roughness: 0.15, emissiveIntensity: 0 });
      [-1, 1].forEach(function (s) { var l = add(sh, new THREE.BoxGeometry(0.1, 0.055, 0.02), lens, 0.07 * s, 0, 0); l.rotation.y = -0.18 * s; });
      add(sh, new THREE.BoxGeometry(0.06, 0.012, 0.012), lens, 0, 0.015, 0);
      add(sh, new THREE.BoxGeometry(0.03, 0.008, 0.005), white, -0.08, 0.012, 0.012);
      eyes.visible = false;
    }

    /* props in the right hand */
    var prop = new THREE.Group(); armR.hand.add(prop); prop.position.set(0, -0.03, 0.06);
    if (look.prop === 'mug') {
      var trust = textTex(256, 96, function (g, w, h) { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.fillStyle = '#1b1b1b'; g.font = 'bold 64px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('TRUST', w / 2, h / 2 + 4); });
      var mugM = new THREE.MeshStandardMaterial({ map: trust, roughness: 0.4 });
      var mug = add(prop, new THREE.CylinderGeometry(0.055, 0.05, 0.11, 24, 1, true), [mugM], 0, 0.02, 0.02); mug.material = mugM; mug.material.side = THREE.DoubleSide;
      mug.rotation.y = -Math.PI / 2;
      add(prop, new THREE.CylinderGeometry(0.05, 0.05, 0.01, 20), white, 0, -0.035, 0.02);
      var hnd = add(prop, new THREE.TorusGeometry(0.03, 0.009, 8, 16), white, -0.06, 0.02, 0.02); hnd.rotation.y = Math.PI / 2;
    }
    if (look.prop === 'badge') {
      var off = textTex(200, 256, function (g, w, h) {
        g.fillStyle = '#eaf4ff'; g.fillRect(0, 0, w, h); g.strokeStyle = '#2b5fd9'; g.lineWidth = 10; g.strokeRect(5, 5, w - 10, h - 10);
        g.fillStyle = '#1b2a55'; g.font = 'bold 34px Arial'; g.textAlign = 'center'; g.fillText('OFFICIAL', w / 2, 52);
        g.fillStyle = '#e8b020'; g.beginPath(); g.moveTo(w / 2, 80); g.lineTo(w / 2 + 50, 100); g.lineTo(w / 2 + 44, 170); g.lineTo(w / 2, 215); g.lineTo(w / 2 - 44, 170); g.lineTo(w / 2 - 50, 100); g.closePath(); g.fill();
      });
      var card = add(prop, new THREE.BoxGeometry(0.11, 0.14, 0.008), [M(0x2b5fd9), M(0x2b5fd9), M(0x2b5fd9), M(0x2b5fd9), new THREE.MeshStandardMaterial({ map: off, roughness: 0.4, emissive: 0xffffff, emissiveMap: off, emissiveIntensity: 0.25 }), M(0x2b5fd9)], 0, 0.05, 0.03);
      card.rotation.x = -0.2;
    }
    if (look.prop === 'heart') {
      var hs = new THREE.Shape(); hs.moveTo(0, -0.07); hs.bezierCurveTo(-0.02, -0.05, -0.09, -0.01, -0.09, 0.03); hs.bezierCurveTo(-0.09, 0.08, -0.03, 0.09, 0, 0.05);
      hs.bezierCurveTo(0.03, 0.09, 0.09, 0.08, 0.09, 0.03); hs.bezierCurveTo(0.09, -0.01, 0.02, -0.05, 0, -0.07);
      var hg = new THREE.ExtrudeGeometry(hs, { depth: 0.03, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 3, curveSegments: 16 }); hg.center();
      add(prop, hg, M(0xff1f4b, { emissiveIntensity: 0.45, roughness: 0.35 }), 0, 0.05, 0.04);
    }
    if (look.prop === 'laptop') {
      var lp = new THREE.Group(); lp.position.set(-0.02, 0.0, 0.05); lp.rotation.y = 0.3; prop.add(lp);
      add(lp, new THREE.BoxGeometry(0.2, 0.012, 0.14), M(0x2a2a33, { metalness: 0.5, roughness: 0.3 }), 0, 0, 0);
      var scr = add(lp, new THREE.BoxGeometry(0.2, 0.13, 0.01), M(0x2a2a33, { metalness: 0.5, roughness: 0.3 }), 0, 0.065, -0.07); scr.rotation.x = -0.25;
      var glowS = new THREE.Mesh(new THREE.PlaneGeometry(0.18, 0.11), glow('#2be38b', 0.9)); glowS.position.set(0, 0.065, -0.063); glowS.rotation.x = -0.25; glowS.rotation.y = 0; lp.add(glowS);
      glowS.rotation.order = 'YXZ';
    }
    if (look.prop === 'phone') {
      add(prop, new THREE.BoxGeometry(0.075, 0.14, 0.014), M(0x15151a, { metalness: 0.4, roughness: 0.3 }), 0, 0.04, 0.02);
      var hrt = textTex(64, 128, function (g, w, h) { g.fillStyle = '#1a0f2e'; g.fillRect(0, 0, w, h); g.fillStyle = '#ff3b6b'; g.font = '48px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('♥', w / 2, h / 2); });
      var scr2 = new THREE.Mesh(new THREE.PlaneGeometry(0.064, 0.125), new THREE.MeshBasicMaterial({ map: hrt, toneMapped: false })); scr2.position.set(0, 0.04, 0.028); prop.add(scr2);
    }
    if (look.prop === 'cash') {
      var bill = M(0x3c9a4a, { emissiveIntensity: 0.2 });
      for (var ci = 0; ci < 4; ci++) { var b2 = add(prop, new THREE.BoxGeometry(0.15, 0.008, 0.07), bill, 0, 0.0 + ci * 0.012, 0.03); b2.rotation.y = (ci - 1.5) * 0.25; b2.rotation.z = 0.6; }
    }

    /* glowing ring on the floor (the character's colour) */
    var NPC_COLORS = { 'yahooze': '#ffb020', 'scamboo': '#ff7a1a', 'sagi-sushi': '#2be38b', 'officer-whang': '#3d8bff', 'confidence-man': '#a25bff', 'perfect-lover-alex': '#ff3b6b' };
    var ringM = glow(NPC_COLORS[id], 2.2);
    var floorRing = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.016, 8, 40), ringM); floorRing.rotation.x = Math.PI / 2; floorRing.position.y = 0.012;
    root3.add(floorRing);

    /* ------------------------- animation ------------------------- */
    var st = { pose: 'idle', walkT: Math.random() * 10, talkUntil: 0, react: null, reactStart: 0, blinkAt: 0, phase: Math.random() * 6 };

    function update(dt, now) {
      var rm = SB.services && SB.services.reducedMotion(SB.app && SB.app.settings());
      var t = now / 1000;
      var sitting = st.pose === 'sit';
      var walking = st.pose === 'walk' && !rm;
      // reset
      legL.rotation.set(0, 0, 0); legR.rotation.set(0, 0, 0);
      armL.g.rotation.set(0, 0, -0.18); armR.g.rotation.set(0, 0, 0.18);
      torso.rotation.set(0, 0, 0); head.rotation.set(0, 0, 0); hips.position.y = 0.42; root3.position.y = root3.position.y;
      prop.visible = true;

      if (walking) {
        st.walkT += dt * 9;
        var s = Math.sin(st.walkT);
        legL.rotation.x = s * 0.55; legR.rotation.x = -s * 0.55;
        armL.g.rotation.x = -s * 0.45; armR.g.rotation.x = s * 0.25 - 0.35;
        hips.position.y = 0.42 + Math.abs(Math.cos(st.walkT)) * 0.03;
        torso.rotation.z = s * 0.04; head.rotation.z = -s * 0.03;
      } else if (sitting) {
        hips.position.y = 0.56;
        legL.rotation.x = -1.4; legR.rotation.x = -1.4;
        armL.g.rotation.x = -1.05; armR.g.rotation.x = -1.05;
        armL.g.rotation.z = -0.05; armR.g.rotation.z = 0.05;
        torso.rotation.x = 0.06;
        if (!rm) { torso.rotation.z = Math.sin(t * 0.9 + st.phase) * 0.015; head.rotation.y = Math.sin(t * 0.4 + st.phase) * 0.18; }
        prop.visible = st.react === 'cheer';
      } else if (!rm) {
        // idle: breathe and glance around
        var br = Math.sin(t * 1.6 + st.phase);
        torso.scale.y = 1 + br * 0.012;
        head.rotation.y = Math.sin(t * 0.35 + st.phase) * 0.35;
        head.rotation.x = Math.sin(t * 0.5 + st.phase) * 0.04;
        armR.g.rotation.x = -0.35;
      } else armR.g.rotation.x = -0.35;

      // talking: head bob and mouth
      var talking = now < st.talkUntil && !rm;
      if (talking) { head.rotation.x += Math.sin(t * 14) * 0.05; if (mouth) mouth.scale.set(1, 1 + Math.abs(Math.sin(t * 16)) * 1.4, 1); if (sitting) { armR.g.rotation.x = -1.6 + Math.sin(t * 7) * 0.25; armR.g.rotation.z = 0.35; } }
      else if (mouth) mouth.scale.set(1, 1, 1);

      // one-off reactions
      if (st.react) {
        var k = (now - st.reactStart) / 1000, dur = (st.reactMs || 1400) / 1000;
        if (k > dur) st.react = null;
        else if (st.react === 'think') {
          // hand on chin, head tilted, looking up a little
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

      // blink
      if (!look.shades) {
        if (now > st.blinkAt) st.blinkAt = now + 2500 + Math.random() * 4000;
        eyes.scale.y = (st.blinkAt - now < 120) ? 0.15 : 1;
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
