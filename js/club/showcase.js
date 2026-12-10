/*
 * Scamboo Club — things you can take down and look at closely.
 *
 * - The evidence board: 27 separate polaroids pinned to cork, with red string between victims who fall for the same trick.
 * - The defense shield: a big neon shield on the wall holding the 20 Defense Cards.
 * - pick(key, rectFn): the item comes off the wall and flies to the camera, so it
 *   lands exactly inside a screen rectangle (the HTML close-up card sits beside
 *   it); the room is dimmed behind it. drop() puts it back.
 * - Books: a book flies from the shelf or desk, opens in front of you, and the
 *   HTML pages are laid exactly over its open pages.
 *
 * Classic script; the 3D module calls SB.club3d.makeShowcase(THREE, H).
 */
(function (root) {
  'use strict';
  var SB = root.SB = root.SB || {};
  SB.club3d = SB.club3d || {};

  SB.club3d.makeShowcase = function (THREE, H) {
    var D = SB.data, L = H.L, camera = H.camera, scene = H.scene;
    var imgs = {}, items = {};
    function T(en, zh, es) { return H.lang() === 'zh' ? zh : H.lang() === 'es' && es != null ? es : en; }
    function rm() { return SB.services && SB.services.reducedMotion(SB.app && SB.app.settings()); }
    function register(kind, id, obj, w, h) { var k = kind + ':' + id; items[k] = { key: k, kind: kind, id: id, obj: obj, w: w, h: h }; obj.userData.pick = k; return items[k]; }
    function chipIcon(g, id, x, y, s) { var im = imgs['chip:' + id]; if (im) g.drawImage(im, x, y, s, s); }
    function lit(tex, k) { return new THREE.MeshStandardMaterial({ map: tex, roughness: 0.8, envMapIntensity: 0.25, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: k == null ? 0.16 : k }); }

    /* ---------------- the evidence board ---------------- */
    var corkTex = H.canvasTex(1536, 930, function (g, w, h) {
      g.fillStyle = '#a8743f'; g.fillRect(0, 0, w, h);
      for (var i = 0; i < 52000; i++) { g.fillStyle = Math.random() < 0.5 ? 'rgba(70,35,10,.28)' : 'rgba(255,220,170,.2)'; g.fillRect(Math.random() * w, Math.random() * h, 2.4, 2.4); }
      g.save(); g.translate(w / 2, 62); g.rotate(-0.012); g.fillStyle = '#f7f0dc'; H.roundRect(g, -470, -42, 940, 84, 8); g.fill();
      g.fillStyle = '#b3261e'; g.textAlign = 'center'; g.textBaseline = 'middle';
      var title = T('WHO FALLS FOR WHAT?', '谁会被什么骗？', '¿QUIÉN CAE CON QUÉ?'); H.fitText(g, title, 900, 62, '{s}px ' + H.DISPLAY); g.fillText(title, 0, 3); g.restore();
    }, { text: true });
    function polaroidTex(v) {
      return H.canvasTex(512, 614, function (g, w, h) {
        g.fillStyle = '#fbf8f0'; g.fillRect(0, 0, w, h);
        // the photo is the Victim Card's portrait, on its mustard ground
        var gr = g.createLinearGradient(0, 28, 0, w - 28); gr.addColorStop(0, '#efd38f'); gr.addColorStop(1, '#e4c172');
        g.fillStyle = gr; g.fillRect(28, 28, w - 56, w - 56);
        var im = imgs['v:' + v.id]; if (im) g.drawImage(im, 40, 40, w - 80, w - 80);
        g.fillStyle = '#1d2230'; g.textAlign = 'center'; g.textBaseline = 'middle';
        H.fitText(g, L(v.name), w - 60, 54, '800 {s}px ' + H.DISPLAY); g.fillText(L(v.name), w / 2, 552);
        g.fillStyle = '#263248'; g.beginPath(); g.arc(w - 66, 68, 38, 0, Math.PI * 2); g.fill();
        g.fillStyle = '#f5efe6'; g.font = '800 44px ' + H.DISPLAY; g.fillText(String(v.score), w - 66, 70);
      }, { text: true });
    }
    var paperBack = new THREE.MeshStandardMaterial({ color: 0xf3eddf, roughness: 0.9 });
    function makeBoard() {
      var grp = new THREE.Group();
      var cork = new THREE.Mesh(new THREE.PlaneGeometry(2.36, 1.42), new THREE.MeshStandardMaterial({ map: corkTex, roughness: 0.95 }));
      cork.receiveShadow = true; grp.add(cork);
      var COLS = 9, PW = 0.228, PH = PW * 614 / 512, pins = [];
      D.VICTIMS.forEach(function (v, i) {
        var c = i % COLS, r = Math.floor(i / COLS);
        var x = -1.02 + c * 0.255 + (r === 1 ? 0.012 : 0), y = 0.4 - r * 0.43;
        var g2 = new THREE.Group(); g2.position.set(x, y, 0.012); g2.rotation.z = (((i * 37) % 9) - 4) * 0.018;
        var front = new THREE.Mesh(new THREE.PlaneGeometry(PW, PH), lit(polaroidTex(v), 0.12)); front.castShadow = true;
        var back = new THREE.Mesh(new THREE.PlaneGeometry(PW, PH), paperBack); back.rotation.y = Math.PI;
        g2.add(front, back); grp.add(g2);
        register('victim', v.id, g2, PW, PH);
        var pin = new THREE.Mesh(new THREE.SphereGeometry(0.018, 12, 10), new THREE.MeshStandardMaterial({ color: 0xd4142a, roughness: 0.3, metalness: 0.2 }));
        pin.position.set(x, y + PH / 2 - 0.025, 0.03); grp.add(pin); pins.push(pin.position);
      });
      // red string between pins (it stays when a photo is taken down): neighbours who fall for the same trick
      var strM = new THREE.MeshStandardMaterial({ color: 0xc8102e, roughness: 0.6 }), pairs = [];
      function shares(a, b) { return Object.keys(D.VICTIMS[a].needs).some(function (t) { return D.VICTIMS[b].needs[t]; }); }
      D.VICTIMS.forEach(function (v, i) {
        if (i % COLS < COLS - 1 && i + 1 < D.VICTIMS.length && shares(i, i + 1)) pairs.push([i, i + 1]);
        if (i + COLS < D.VICTIMS.length && shares(i, i + COLS)) pairs.push([i, i + COLS]);
        else if (i % COLS < COLS - 1 && i + COLS + 1 < D.VICTIMS.length && shares(i, i + COLS + 1)) pairs.push([i, i + COLS + 1]);
      });
      pairs.forEach(function (pr) {
        var a = pins[pr[0]], b = pins[pr[1]], m = a.clone().add(b).multiplyScalar(0.5); m.y -= 0.05; m.z = 0.032;
        var curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(a.x, a.y, 0.032), m, new THREE.Vector3(b.x, b.y, 0.032));
        grp.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 16, 0.0035, 5, false), strM));
      });
      return grp;
    }

    /* ---------------- the defense shield ---------------- */
    function defenseTex(d) {
      return H.canvasTex(256, 560, function (g, w, h) {
        // the printed Defense Card: sage, a cream kicker, the picture on a lighter panel
        g.fillStyle = '#7da390'; H.roundRect(g, 0, 0, w, h, 22); g.fill();
        g.fillStyle = '#8fb3a0'; H.roundRect(g, 6, 6, w - 12, h - 12, 18); g.fill();
        g.fillStyle = '#1d2230'; g.textAlign = 'center'; g.textBaseline = 'middle';
        var zhs = H.lang() === 'zh', words = L(d.name).split(zhs ? '' : ' '), lines = [], cur = '';
        g.font = '800 38px ' + H.DISPLAY;
        words.forEach(function (wd) { var t2 = cur ? cur + (zhs ? '' : ' ') + wd : wd; if (g.measureText(t2).width > w - 30 && cur) { lines.push(cur); cur = wd; } else cur = t2; });
        if (cur) lines.push(cur);
        lines.slice(0, 3).forEach(function (ln, i) { H.fitText(g, ln, w - 26, 38, '800 {s}px ' + H.DISPLAY); g.fillText(ln, w / 2, 48 + i * 40); });
        g.fillStyle = '#a3c2b1'; H.roundRect(g, 14, 168, w - 28, (w - 28) * 0.9, 16); g.fill();
        var im = imgs['d:' + d.id]; if (im) { var r = Math.min((w - 36) / im.width, ((w - 28) * 0.9 - 8) / im.height); g.drawImage(im, w / 2 - im.width * r / 2, 172, im.width * r, im.height * r); }
        g.fillStyle = '#1f3a2e';
        var bl = T('Blocks one of', '可防住其中一种', 'Bloquea uno de'); H.fitText(g, bl, w - 24, 24, 'bold {s}px ' + H.BODY); g.fillText(bl, w / 2, 410);
        d.blocks.forEach(function (t, k) { chipIcon(g, t, 12 + k * 80, 436, 72); });   // the three tactics on the card
      }, { text: true });
    }
    var cardBack = new THREE.MeshStandardMaterial({ color: 0x7da390, roughness: 0.6 });
    function makeShield() {
      var grp = new THREE.Group(), W = 2.0, Ht = 2.36;
      var s = new THREE.Shape(), hw = W / 2;
      s.moveTo(-hw, Ht * 0.5); s.lineTo(hw, Ht * 0.5); s.lineTo(hw, -Ht * 0.04);
      s.quadraticCurveTo(hw, -Ht * 0.36, 0, -Ht * 0.5); s.quadraticCurveTo(-hw, -Ht * 0.36, -hw, -Ht * 0.04); s.closePath();
      var body = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 0.06, bevelEnabled: true, bevelSize: 0.04, bevelThickness: 0.03, bevelSegments: 3, curveSegments: 24 }),
        new THREE.MeshStandardMaterial({ color: 0x14295c, metalness: 0.55, roughness: 0.35, envMapIntensity: 0.6 }));
      body.position.z = -0.06; body.castShadow = true; body.receiveShadow = true; grp.add(body);
      var pts = s.getPoints(48).map(function (p) { return new THREE.Vector3(p.x * 1.02, p.y * 1.02, 0.045); });
      grp.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 220, 0.016, 8, true), H.glowMat('#34e7ff', 2.2)));
      var titleTex = H.canvasTex(1024, 160, function (g, w, h) {
        g.textAlign = 'center'; g.textBaseline = 'middle'; g.shadowColor = '#34e7ff'; g.shadowBlur = 26; g.fillStyle = '#d9fdff';
        var tx = T('REAL-LIFE DEFENSES', '现实中的防骗招', 'DEFENSAS DE LA VIDA REAL'); H.fitText(g, tx, w - 80, 96, '{s}px ' + H.DISPLAY); g.fillText(tx, w / 2, h / 2 + 4);
      }, { text: true });
      var title = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.25), new THREE.MeshBasicMaterial({ map: titleTex, transparent: true, toneMapped: false, color: new THREE.Color(1.3, 1.3, 1.3) }));
      title.position.set(0, 0.98, 0.05); grp.add(title);
      var CW = 0.172, CH = 0.377, ROWS = [6, 5, 5, 4], RY = [0.62, 0.21, -0.2, -0.61];   // 20 cards: rows of 6, 5, 5 and 4 follow the shield's taper
      D.DEFENSES.forEach(function (d, i) {
        var r = 0, j = i; while (j >= ROWS[r]) { j -= ROWS[r]; r++; }
        var x = (j - (ROWS[r] - 1) / 2) * 0.238, y = RY[r];
        var g2 = new THREE.Group(); g2.position.set(x, y, 0.06); g2.rotation.z = (((i * 29) % 7) - 3) * 0.012;
        var front = new THREE.Mesh(new THREE.PlaneGeometry(CW, CH), lit(defenseTex(d), 0.18)); front.castShadow = true;
        var back = new THREE.Mesh(new THREE.PlaneGeometry(CW, CH), cardBack); back.rotation.y = Math.PI;
        g2.add(front, back); grp.add(g2);
        register('defense', d.id, g2, CW, CH);
        var mag = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.02, 14), H.glowMat('#34e7ff', 1.6)); mag.rotation.x = Math.PI / 2; mag.position.set(x, y + CH / 2 + 0.01, 0.075); grp.add(mag);
      });
      return grp;
    }

    /* ---------------- books ---------------- */
    function coverTex(kind) {
      return H.canvasTex(512, 676, function (g, w, h) {
        if (kind === 'rules') {
          g.fillStyle = '#ffe135'; g.fillRect(0, 0, w, h);
          g.fillStyle = '#17141c'; g.fillRect(0, 26, w, 10); g.fillRect(0, h - 36, w, 10);
          H.drawLogo(g, w / 2 - 110, 120, 220, false);
          g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#17141c';
          var a = T('RULES', '游戏规则', 'REGLAS'), b = T('OF PLAY', 'SCAMBOO!', 'DEL JUEGO');
          H.fitText(g, a, w - 70, 96, '{s}px ' + H.DISPLAY); g.fillText(a, w / 2, 430); H.fitText(g, b, w - 70, 70, '{s}px ' + H.DISPLAY); g.fillText(b, w / 2, 520);
        } else {
          g.fillStyle = '#b98d56'; g.fillRect(0, 0, w, h);
          for (var i = 0; i < 9000; i++) { g.fillStyle = 'rgba(60,35,10,' + (Math.random() * 0.18) + ')'; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); }
          g.fillStyle = '#7a5530'; g.fillRect(0, 0, 44, h);
          g.fillStyle = '#f7efe0'; H.roundRect(g, 90, 220, w - 150, 200, 10); g.fill();
          g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#2a1a0a';
          var c = T('DESIGNER’S', '设计', 'NOTAS'), d = T('NOTES', '笔记', 'DE DISEÑO');
          H.fitText(g, c, w - 200, 64, '{s}px ' + H.DISPLAY); g.fillText(c, w / 2 + 16, 288); H.fitText(g, d, w - 200, 64, '{s}px ' + H.DISPLAY); g.fillText(d, w / 2 + 16, 362);
        }
      }, { text: true });
    }
    var BW = 0.5, BH = 0.66, BT = 0.03;
    function makeBook(kind) {
      var color = kind === 'rules' ? 0xffd21f : 0xa57a45;
      var coverM = new THREE.MeshStandardMaterial({ color: color, roughness: 0.6 });
      var pageM = new THREE.MeshStandardMaterial({ color: 0xfbf6e9, roughness: 0.95 });
      var edgeM = new THREE.MeshStandardMaterial({ color: 0xf1e8d2, roughness: 0.95 });
      var front = lit(coverTex(kind), 0.1);
      var book = new THREE.Group();
      function half(isLeft) {
        var h = new THREE.Group();
        var block = new THREE.Mesh(new THREE.BoxGeometry(BW, BH, BT), [edgeM, edgeM, edgeM, edgeM, pageM, isLeft ? front : coverM]);
        block.position.set(isLeft ? -BW / 2 : BW / 2, 0, -BT / 2); block.castShadow = true;
        h.add(block); return h;
      }
      var right = half(false), left = half(true);
      book.add(right, left);
      book.userData = { left: left, open: 0 };
      book.visible = false;
      scene.add(book);
      return book;
    }
    function setOpen(book, k) { book.userData.open = k; book.userData.left.rotation.y = Math.PI * (1 - k); }

    /* ---------------- fly to the camera and back ---------------- */
    var V = THREE.Vector3, Q = THREE.Quaternion;
    var dim = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: 0x05020c, transparent: true, opacity: 0, depthWrite: false }));
    dim.renderOrder = 5; dim.visible = false; camera.add(dim); if (!camera.parent) scene.add(camera);
    var dimK = 0, dimTarget = 0;
    function spot(rect, objH, out) {
      var fov = THREE.MathUtils.degToRad(camera.fov), tn = Math.tan(fov / 2), W = innerWidth, Hh = innerHeight;
      var d = objH / (2 * tn * (rect.h / Hh));
      var nx = (rect.x + rect.w / 2) / W * 2 - 1, ny = -((rect.y + rect.h / 2) / Hh) * 2 + 1;
      out.set(nx * d * tn * camera.aspect, ny * d * tn, -d);
      return d;
    }
    var ease = function (k) { return k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2; };
    var cur = null;
    function remember(it) { var o = it.obj; if (!it.home) it.home = { parent: o.parent, pos: o.position.clone(), quat: o.quaternion.clone(), scale: o.scale.clone() }; }
    function homeWorld(it, pos, quat) {
      var p = it.home.parent; p.updateWorldMatrix(true, false);
      pos.copy(it.home.pos).applyMatrix4(p.matrixWorld);
      quat.copy(p.getWorldQuaternion(new Q())).multiply(it.home.quat);
    }
    function settle(c) { var it = c.it, o = it.obj; o.traverse(function (m) { if (m.userData.baseEmissive != null) { m.material.emissiveIntensity = m.userData.baseEmissive; m.userData.baseEmissive = null; } }); it.home.parent.add(o); o.position.copy(it.home.pos); o.quaternion.copy(it.home.quat); o.scale.copy(it.home.scale); if (it.after) it.after(); }
    function pick(key, rectFn, opts) {
      var it = items[key]; if (!it) return;
      if (cur && cur.it !== it) { if (cur.state === 'out' || cur.state === 'back') settle(cur); cur = null; }
      remember(it);
      var o = it.obj; scene.attach(o);
      if (!it.book) o.traverse(function (m) { if (m.material && m.material.emissiveIntensity != null && m.userData.baseEmissive == null) { m.userData.baseEmissive = m.material.emissiveIntensity; m.material.emissiveIntensity = Math.max(0.3, m.userData.baseEmissive); } });
      cur = { it: it, rectFn: rectFn, state: 'out', start: performance.now(), p0: o.position.clone(), q0: o.quaternion.clone(), s0: o.scale.x, spin: opts && opts.spin, dur: rm() ? 10 : 800 };
      dimTarget = 1;
    }
    function drop(done) {
      if (!cur) { if (done) done(); return; }
      var o = cur.it.obj;
      cur.state = 'back'; cur.start = performance.now(); cur.p0 = o.position.clone(); cur.q0 = o.quaternion.clone(); cur.s0 = o.scale.x; cur.done = done; cur.dur = rm() ? 10 : 650;
      dimTarget = 0;
    }
    var tp = new V(), tq = new Q(), loc = new V(), spinQ = new Q(), yAxis = new V(0, 1, 0), xAxis = new V(1, 0, 0), peelQ = new Q(), lastNow = 0;
    function update(now) {
      var fdt = Math.min(0.1, lastNow ? (now - lastNow) / 1000 : 0.016); lastNow = now;
      if (cur) {
        var it = cur.it, o = it.obj, k = Math.min(1, (now - cur.start) / cur.dur), e = ease(k), d = 1;
        camera.updateMatrixWorld();
        if (cur.state === 'out') {
          d = spot(cur.rectFn(), it.h, loc);
          if (it.book) loc.x -= (BW / 2) * (1 - it.book.userData.open) * (it.h / BH);
          tp.copy(loc).applyMatrix4(camera.matrixWorld); tq.copy(camera.quaternion);
          if (cur.spin && !rm()) { spinQ.setFromAxisAngle(yAxis, Math.sin(now / 900) * 0.35); tq.multiply(spinQ); }
        } else homeWorld(it, tp, tq);
        o.position.lerpVectors(cur.p0, tp, e); o.quaternion.slerpQuaternions(cur.q0, tq, e);
        var s1 = cur.state === 'out' ? 1 : it.home.scale.x; o.scale.setScalar(cur.s0 + (s1 - cur.s0) * e);
        if (k < 1 && !rm()) {   // lift off the wall like a photo being peeled away
          var bump = Math.sin(Math.PI * k);
          peelQ.setFromAxisAngle(xAxis, -bump * (cur.state === 'out' ? 0.55 : 0.3)); o.quaternion.multiply(peelQ);
        }
        if (cur.state === 'out') { dim.position.set(0, 0, -(d * 1.25 + 0.05)); }
        if (k >= 1 && cur.state === 'out' && !cur.arrived) { cur.arrived = true; if (it.onArrive) it.onArrive(); }
        if (k >= 1 && cur.state === 'back') { var c = cur; cur = null; settle(c); if (c.done) c.done(); }
      }
      // dim the room behind the item
      dimK += (dimTarget - dimK) * (1 - Math.pow(0.0002, fdt));
      if (H.onDim) H.onDim(dimK);
      dim.visible = dimK > 0.01;
      if (dim.visible) {
        var z = -dim.position.z, fov = THREE.MathUtils.degToRad(camera.fov), hh = 2 * z * Math.tan(fov / 2) * 1.2;
        dim.scale.set(hh * camera.aspect, hh, 1); dim.material.opacity = 0.74 * dimK;
      }
      // books opening and closing
      Object.keys(books).forEach(function (k2) {
        var b = books[k2], u = b.book.userData; if (u.openTarget == null) return;
        var nk = u.open + (u.openTarget - u.open) * (rm() ? 1 : 1 - Math.pow(0.0001, fdt));
        if (Math.abs(nk - u.openTarget) < 0.003) nk = u.openTarget;
        setOpen(b.book, nk);
        if (nk === u.openTarget && u.openDone) { var f = u.openDone; u.openDone = null; f(); }
      });
    }

    /* books ride the same flight: the closed book flies in, then opens */
    var books = {};
    function addBook(kind, homeObj, fix, scale) {
      var book = makeBook(kind);
      var it = register('book', kind, book, BW * 2, BH);
      it.h = BH; it.book = book; books[kind] = { book: book, home: homeObj, it: it, fix: fix || new Q(), scale: scale || 0.7 };
      return books[kind];
    }
    function openBook(kind, rectFn, onOpen) {
      var b = books[kind]; if (!b) return;
      var it = b.it, home = b.home;
      // start where the real book is
      home.updateWorldMatrix(true, false);
      home.getWorldPosition(b.book.position); home.getWorldQuaternion(b.book.quaternion); b.book.quaternion.multiply(b.fix);
      b.book.scale.setScalar(b.scale); b.book.translateX(-BW / 2 * b.scale);
      setOpen(b.book, 0); b.book.userData.openTarget = null; b.book.visible = true; home.visible = false;
      it.home = { parent: scene, pos: b.book.position.clone(), quat: b.book.quaternion.clone(), scale: new V(b.scale, b.scale, b.scale) };
      it.after = function () { b.book.visible = false; home.visible = true; };
      it.onArrive = function () { b.book.userData.openTarget = 1; b.book.userData.openDone = onOpen; };
      pick('book:' + kind, rectFn);
    }
    function closeBook(kind, done) {
      var b = books[kind]; if (!b || !cur || cur.it !== b.it) { if (done) done(); return; }
      b.book.userData.openTarget = 0;
      b.book.userData.openDone = function () { drop(done); };
    }
    /* leaving a section: whatever is out goes home (a book closes first) */
    function putAway() {
      if (!cur) return;
      var key = cur.it.key;
      if (cur.it.book && cur.state === 'out') { cur.it.onArrive = null; closeBook(cur.it.id); }
      else if (cur.state === 'out') drop();
      return key;
    }

    /* load the art, then redraw */
    var jobs = [];
    D.VICTIMS.forEach(function (v) { jobs.push(['v:' + v.id, 'victims-hd/' + v.id + '.webp']); });
    D.DEFENSES.forEach(function (d) { jobs.push(['d:' + d.id, 'defense/' + d.img + '.webp']); });
    D.TACTICS.forEach(function (t) { jobs.push(['chip:' + t.id, 'chips/' + t.chip + '.svg']); });
    Promise.all(jobs.map(function (j) { return H.loadImg(H.asset(j[1])).then(function (im) { imgs[j[0]] = im; }); })).then(function () { H.relabel(); });

    /* where an item is on screen (for the HTML buttons over it) */
    var v3 = new V();
    function rectOf(key) {
      var it = items[key]; if (!it) return null;
      var o = it.obj; o.updateWorldMatrix(true, false);
      var w = it.w / 2, h = it.h / 2, minX = 1e9, minY = 1e9, maxX = -1e9, maxY = -1e9, behind = false;
      [[-w, -h], [w, -h], [w, h], [-w, h]].forEach(function (c) {
        v3.set(c[0], c[1], 0).applyMatrix4(o.matrixWorld).project(camera);
        if (v3.z > 1) behind = true;
        var x = (v3.x + 1) / 2 * innerWidth, y = (1 - v3.y) / 2 * innerHeight;
        minX = Math.min(minX, x); maxX = Math.max(maxX, x); minY = Math.min(minY, y); maxY = Math.max(maxY, y);
      });
      return behind ? null : { x: minX, y: minY, w: maxX - minX, h: maxY - minY };
    }

    return {
      makeBoard: makeBoard, makeShield: makeShield, register: register, items: items, pick: pick, drop: drop, update: update,
      addBook: addBook, openBook: openBook, closeBook: closeBook, rectOf: rectOf, putAway: putAway,
      busy: function () { return !!cur; }, current: function () { return cur && cur.it.key; }
    };
  };
})(window);
