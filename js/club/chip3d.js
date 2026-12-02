/*
 * Scamboo Club — the 3D-printed tactic chips, built from their own outlines (js/club/chipdata.js,
 * made by tools/chips.py from the chips' SVGs). Each chip is the coloured body with its notched edge
 * (the notches tell the chips apart by touch), and, raised on top, the ring, the icon, the braille and
 * the name, in black or white as printed.
 *
 * SB.club3d.makeChip(THREE, tacticId, radius) → a Group lying flat, centred, bottom at y = 0.
 * SB.club3d.CHIP_H(radius) → its height.
 */
(function (root) {
  'use strict';
  var SB = root.SB = root.SB || {};
  SB.club3d = SB.club3d || {};

  var BODY = 3.0, RAISE = 0.65;            // in chip units (the chip is 40 units across)
  var cache = {};

  function shapeFrom(flat, THREE) {       // [x0, y0, x1, y1, …] in SVG units (y down) → shape in x, -y
    var pts = [];
    for (var i = 0; i < flat.length; i += 2) pts.push(new THREE.Vector2(flat[i], -flat[i + 1]));
    return pts;
  }

  function build(THREE, id) {
    var c = SB.club3d.CHIPS[id];
    var body = new THREE.Shape(shapeFrom(c.outline, THREE));
    var bodyGeo = new THREE.ExtrudeGeometry(body, { depth: BODY, bevelEnabled: false, curveSegments: 1 });
    var shapes = c.details.map(function (s) {
      var sh = new THREE.Shape(shapeFrom(s.o, THREE));
      s.h.forEach(function (h) { sh.holes.push(new THREE.Path(shapeFrom(h, THREE))); });
      return sh;
    });
    var detGeo = new THREE.ExtrudeGeometry(shapes, { depth: RAISE, bevelEnabled: false, curveSegments: 1 });
    detGeo.translate(0, 0, BODY - 0.02);
    // lie flat: shape plane XY → XZ, extrusion up
    [bodyGeo, detGeo].forEach(function (g) { g.rotateX(-Math.PI / 2); g.computeVertexNormals(); });
    var bc = new THREE.Color(c.body), dc = new THREE.Color(c.detail);
    var pale = function (col) { return 0.2126 * col.r + 0.7152 * col.g + 0.0722 * col.b > 0.6; };
    function plastic(col) {   // matte PLA; pale prints are toned down so they never bloom under the lamp
      return new THREE.MeshStandardMaterial({ color: pale(col) ? col.clone().multiplyScalar(0.82) : col, roughness: 0.58, metalness: 0,
        envMapIntensity: 0.45, emissive: col, emissiveIntensity: pale(col) ? 0 : 0.07 });
    }
    return { bodyGeo: bodyGeo, detGeo: detGeo, bodyMat: plastic(bc), detMat: plastic(dc) };
  }

  SB.club3d.CHIP_UNITS = 40;
  SB.club3d.CHIP_H = function (radius) { return (BODY + RAISE) * radius / 20; };
  SB.club3d.makeChip = function (THREE, id, radius) {
    var b = cache[id] || (cache[id] = build(THREE, id));
    var g = new THREE.Group(), k = radius / 20;
    var m1 = new THREE.Mesh(b.bodyGeo, b.bodyMat), m2 = new THREE.Mesh(b.detGeo, b.detMat);
    m1.castShadow = m1.receiveShadow = true; m2.castShadow = false; m2.receiveShadow = true;
    m1.scale.setScalar(k); m2.scale.setScalar(k);
    g.add(m1, m2); g.userData.parts = [m1, m2];
    return g;
  };
})(window);
