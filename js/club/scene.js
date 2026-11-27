/*
 * Scamboo Club — the 3D room (Three.js r160). Every object is modelled in code;
 * every texture is drawn on a canvas. The app (classic scripts) talks to the
 * scene through window.SB.club.
 */
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutlinePass } from 'three/addons/postprocessing/OutlinePass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const SB = window.SB;
const D = SB.data;

/* ------------------------------------------------------------------ */
/* helpers (function declarations: hoisted, so order never bites)      */
/* ------------------------------------------------------------------ */
function L(o) { return SB.i18n.L(o); }
function tt(k, p) { return SB.i18n.t(k, p); }
function lang() { return SB.i18n.lang(); }
function asset(p) { return (SB.ui && SB.ui.asset) ? SB.ui.asset(p) : 'assets/img/' + p; }
function reduceMotion() { return SB.services && SB.services.reducedMotion(SB.app && SB.app.settings()); }
function loadImg(src) {
  return new Promise(function (res) { const i = new Image(); i.onload = function () { res(i); }; i.onerror = function () { res(null); }; i.src = src; });
}
function mat(color, o) {
  return new THREE.MeshStandardMaterial(Object.assign({ color: color, roughness: 0.75, metalness: 0.05, envMapIntensity: 0.45 }, o || {}));
}
function glowMat(color, k) {
  const m = new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k || 2.2), toneMapped: false });
  return m;
}
function box(w, h, d, m, r) {
  const g = r ? new RoundedBoxGeometry(w, h, d, 3, r) : new THREE.BoxGeometry(w, h, d);
  const mesh = new THREE.Mesh(g, m);
  mesh.castShadow = true; mesh.receiveShadow = true;
  return mesh;
}
function cyl(rt, rb, h, m, seg) {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg || 32), m);
  mesh.castShadow = true; mesh.receiveShadow = true;
  return mesh;
}
function at(o, x, y, z) { o.position.set(x, y, z); return o; }
function roundRect(g, x, y, w, h, r) {
  g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
}
function fitText(g, text, maxW, size, font) {
  let s = size;
  do { g.font = font.replace('{s}', s); s -= 2; } while (g.measureText(text).width > maxW && s > 10);
}
function noise(g, w, h, alpha, n) {
  for (let i = 0; i < (n || 4000); i++) {
    g.fillStyle = 'rgba(255,255,255,' + (Math.random() * alpha) + ')';
    g.fillRect(Math.random() * w, Math.random() * h, 1.5, 1.5);
  }
}
const DISPLAY = '"Lilita One", "Arial Black", "PingFang SC", "Microsoft YaHei", sans-serif';
const BODY = '"Atkinson Hyperlegible Next", "PingFang SC", "Microsoft YaHei", sans-serif';

/* Devil-cat logo as Path2D (same drawing as the SVG logo, 120×120 box) */
function drawLogo(g, x, y, s, neon) {
  g.save(); g.translate(x, y); g.scale(s / 120, s / 120);
  if (neon) { g.shadowColor = '#ff3ea5'; g.shadowBlur = 18; }
  g.lineWidth = 7; g.strokeStyle = '#ff3ea5';
  g.beginPath(); g.arc(60, 64, 44, 0, Math.PI * 2); g.stroke();
  g.fillStyle = '#221d29'; g.lineWidth = 3.4;
  const head = new Path2D('M33 47 28 22l18 12c4-1.6 9-2.4 14-2.4s10 .8 14 2.4l18-12-5 25c4 5.4 6 11.4 6 17.6C93 82 78 93 60 93S27 82 27 64.6c0-6.2 2-12.2 6-17.6z');
  g.fill(head); g.stroke(head);
  g.shadowColor = '#ffe135';
  g.fillStyle = '#ffe135'; g.fill(new Path2D('M38 56l17 6-3 6c-6 .6-11-3-14-12zM82 56l-17 6 3 6c6 .6 11-3 14-12z'));
  g.fill(new Path2D('M44 17l7 8 9-12 9 12 7-8-2 14H46l-2-14z'));
  g.strokeStyle = '#ff3ea5'; g.lineWidth = 3; g.beginPath(); g.moveTo(46, 76); g.quadraticCurveTo(60, 84, 74, 76); g.stroke();
  g.restore();
}

/* ------------------------------------------------------------------ */
/* state                                                               */
/* ------------------------------------------------------------------ */
const canvas = document.getElementById('club');
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, powerPreference: 'high-performance' });
} catch (e) {
  SB.club = { failed: true };
  if (SB.app && SB.app.clubFailed) SB.app.clubFailed();
  throw e;
}
const phone = Math.min(innerWidth, innerHeight) < 600;
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, phone ? 1.5 : 2));
renderer.setSize(innerWidth, innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.18;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const maxAniso = renderer.capabilities.getMaxAnisotropy();

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0b0714);
scene.fog = new THREE.Fog(0x0b0714, 16, 34);
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(renderer), 0.04).texture;

const camera = new THREE.PerspectiveCamera(40, innerWidth / innerHeight, 0.1, 80);
const HOME = { pos: new THREE.Vector3(8.2, 5.4, 9.0), tgt: new THREE.Vector3(-0.5, 0.95, -0.7) };
camera.position.copy(HOME.pos);

const controls = new OrbitControls(camera, canvas);
controls.target.copy(HOME.tgt);
controls.enableDamping = true; controls.dampingFactor = 0.08;
controls.enablePan = false; controls.enableZoom = false; controls.rotateSpeed = 0.45;
controls.minPolarAngle = 0.55; controls.maxPolarAngle = 1.32;
controls.minAzimuthAngle = 0.12; controls.maxAzimuthAngle = 1.42;
controls.update();

const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), 0.55, 0.5, 0.9);
composer.addPass(bloom);
const outline = new OutlinePass(new THREE.Vector2(innerWidth, innerHeight), scene, camera);
outline.edgeStrength = 5; outline.edgeGlow = 0.7; outline.edgeThickness = 1.6; outline.pulsePeriod = 0;
outline.visibleEdgeColor.set('#ff5fbf'); outline.hiddenEdgeColor.set('#5a1d4a');
composer.addPass(outline);
composer.addPass(new OutputPass());

const hotspots = [];
const textTextures = [];   // redrawn when the language changes
const tickers = [];        // animated canvas textures
const npcs = [];
let hovered = null, mode = 'room', paused = false, tween = null, ringing = false, focusNpc = null;

function hot(obj, section, labelKey, extra) {
  obj.userData.section = section; obj.userData.labelKey = labelKey; Object.assign(obj.userData, extra || {});
  hotspots.push(obj); return obj;
}
function canvasTex(w, h, draw, opts) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const tx = new THREE.CanvasTexture(c);
  tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = maxAniso;
  if (opts && opts.repeat) { tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.repeat.set(opts.repeat[0], opts.repeat[1]); }
  tx.userData.canvas = c; tx.userData.draw = draw;
  redraw(tx);
  if (opts && opts.text) textTextures.push(tx);
  return tx;
}
function redraw(tx) {
  const c = tx.userData.canvas, g = c.getContext('2d');
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height);
  tx.userData.draw(g, c.width, c.height);
  tx.needsUpdate = true;
}

/* ------------------------------------------------------------------ */
/* textures                                                            */
/* ------------------------------------------------------------------ */
const floorTex = canvasTex(1024, 1024, function (g, w, h) {
  g.fillStyle = '#2a1c26'; g.fillRect(0, 0, w, h);
  const rows = 8, rh = h / rows, pw = w / 3;
  for (let r = 0; r < rows; r++) {
    const off = (r % 3) * (pw / 3);
    for (let x = -pw; x < w + pw; x += pw) {
      const v = Math.floor(Math.random() * 16);
      g.fillStyle = 'rgb(' + (46 + v) + ',' + (30 + v / 2) + ',' + (40 + v / 2) + ')';
      g.fillRect(x + off, r * rh, pw - 4, rh - 4);
      g.fillStyle = 'rgba(255,255,255,.025)';
      for (let k = 0; k < 6; k++) g.fillRect(x + off, r * rh + 6 + k * (rh / 7), pw - 4, 2);
    }
  }
}, { repeat: [3, 3] });

const wallTex = canvasTex(512, 512, function (g, w, h) {
  g.fillStyle = '#2a1233'; g.fillRect(0, 0, w, h);
  g.strokeStyle = 'rgba(255,95,191,.10)'; g.lineWidth = 3;
  for (let i = -w; i < w * 2; i += 64) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + h, h); g.stroke(); g.beginPath(); g.moveTo(i + h, 0); g.lineTo(i, h); g.stroke(); }
  g.fillStyle = 'rgba(255,225,53,.08)';
  for (let x = 0; x < w; x += 64) for (let y = 0; y < h; y += 64) { g.beginPath(); g.arc(x + 32, y, 5, 0, Math.PI * 2); g.fill(); }
  noise(g, w, h, 0.04, 3000);
}, { repeat: [5, 2] });

const feltTex = canvasTex(1024, 1024, function (g, w, h) {
  const gr = g.createRadialGradient(w / 2, h / 2, 40, w / 2, h / 2, w / 2);
  gr.addColorStop(0, '#3a1f63'); gr.addColorStop(0.7, '#241145'); gr.addColorStop(1, '#16092b');
  g.fillStyle = gr; g.fillRect(0, 0, w, h);
  noise(g, w, h, 0.05, 20000);
  g.strokeStyle = 'rgba(52,231,255,.55)'; g.lineWidth = 6; g.beginPath(); g.arc(w / 2, h / 2, w * 0.44, 0, Math.PI * 2); g.stroke();
  g.strokeStyle = 'rgba(255,62,165,.45)'; g.lineWidth = 3; g.beginPath(); g.arc(w / 2, h / 2, w * 0.415, 0, Math.PI * 2); g.stroke();
  g.globalAlpha = 0.18; drawLogo(g, w / 2 - 170, h / 2 - 170, 340, false); g.globalAlpha = 1;
});

const rugTex = canvasTex(1024, 1024, function (g, w, h) {
  g.fillStyle = '#12091f'; g.beginPath(); g.arc(w / 2, h / 2, w / 2, 0, Math.PI * 2); g.fill();
  const cols = ['#5b1a4a', '#1f2f66', '#5b1a4a', '#2d1050'];
  for (let i = 0; i < 4; i++) { g.strokeStyle = cols[i]; g.lineWidth = 28; g.beginPath(); g.arc(w / 2, h / 2, w / 2 - 30 - i * 60, 0, Math.PI * 2); g.stroke(); }
  g.fillStyle = 'rgba(255,225,53,.25)';
  for (let a = 0; a < 48; a++) { const ang = a / 48 * Math.PI * 2; g.beginPath(); g.arc(w / 2 + Math.cos(ang) * (w / 2 - 52), h / 2 + Math.sin(ang) * (w / 2 - 52), 6, 0, Math.PI * 2); g.fill(); }
  noise(g, w, h, 0.05, 12000);
});

const signTex = canvasTex(2048, 640, function (g, w, h) {
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = '300px ' + DISPLAY;
  g.shadowColor = '#ff3ea5'; g.shadowBlur = 40; g.lineWidth = 16; g.strokeStyle = '#ff3ea5';
  g.strokeText('SCAMBOO!', w / 2 + 120, h * 0.42);
  g.shadowBlur = 12; g.fillStyle = '#ffd6ee'; g.fillText('SCAMBOO!', w / 2 + 120, h * 0.42);
  g.font = '78px ' + DISPLAY; g.shadowColor = '#34e7ff'; g.shadowBlur = 24; g.fillStyle = '#c9fbff';
  g.fillText(lang() === 'zh' ? '像骗子一样思考 · 学会保护自己' : 'THINK LIKE A SCAMMER · LEARN TO DEFEND', w / 2 + 120, h * 0.84);
  drawLogo(g, 30, 120, 330, true);
}, { text: true });

let tickerX = 0;
const tvTex = canvasTex(640, 460, drawTV);
tickers.push({ tex: tvTex, every: 70 });
function drawTV(g, w, h) {
  const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#0c1a3a'); gr.addColorStop(1, '#06122a');
  g.fillStyle = gr; g.fillRect(0, 0, w, h);
  g.fillStyle = '#e0101c'; g.fillRect(0, 22, w, 64);
  g.fillStyle = '#fff'; g.font = '46px ' + DISPLAY; g.textBaseline = 'middle'; g.textAlign = 'left';
  g.fillText(lang() === 'zh' ? '诈骗新闻 · 直播' : 'SCAM NEWS · LIVE', 24, 55);
  g.textAlign = 'center'; g.fillStyle = '#ffe135'; g.font = '150px ' + DISPLAY; g.fillText('$7.7B', w / 2, 200);
  g.fillStyle = '#dce8ff'; g.font = 'bold 30px ' + BODY;
  g.fillText(lang() === 'zh' ? '2025年美国60岁以上人群被骗损失' : 'lost by Americans 60+ in 2025', w / 2, 290);
  g.fillStyle = 'rgba(220,232,255,.7)'; g.font = '24px ' + BODY; g.fillText(lang() === 'zh' ? '来源：FBI 互联网犯罪报告' : 'Source: FBI Internet Crime Report', w / 2, 330);
  g.fillStyle = '#ffe135'; g.fillRect(0, h - 72, w, 72);
  g.fillStyle = '#17141c'; g.font = '34px ' + DISPLAY; g.textAlign = 'left';
  const msg = lang() === 'zh' ? '突发：“黄警官”要求用购物卡交罚款 · 绝不透露验证码 · 先挂断，再用官方号码回拨 · 谁都可能上当 · '
                              : 'BREAKING: “Officer Whang” demands gift cards · Never share a one-time code · Hang up and call back on a number you trust · Anyone can be fooled · ';
  const mw = g.measureText(msg).width;
  const x = -(tickerX % mw);
  g.fillText(msg, x, h - 36); g.fillText(msg, x + mw, h - 36);
  // scanlines
  g.fillStyle = 'rgba(0,0,0,.18)'; for (let y = 0; y < h; y += 4) g.fillRect(0, y, w, 1);
}

const rulebookTex = canvasTex(512, 128, function (g, w, h) {
  g.fillStyle = '#ffe135'; g.fillRect(0, 0, w, h);
  g.fillStyle = '#17141c'; g.fillRect(0, 10, w, 6); g.fillRect(0, h - 16, w, 6);
  g.textAlign = 'center'; g.textBaseline = 'middle'; fitText(g, lang() === 'zh' ? '游戏规则' : 'RULES OF PLAY', w - 40, 64, '{s}px ' + DISPLAY);
  g.fillText(lang() === 'zh' ? '游戏规则' : 'RULES OF PLAY', w / 2, h / 2 + 2);
}, { text: true });

const notebookTex = canvasTex(512, 380, function (g, w, h) {
  g.fillStyle = '#c9a46a'; g.fillRect(0, 0, w, h); noise(g, w, h, 0.12, 6000);
  g.fillStyle = '#8b6a3a'; g.fillRect(0, 0, 38, h);
  g.fillStyle = '#2a1a0a'; g.textAlign = 'center'; g.textBaseline = 'middle';
  fitText(g, lang() === 'zh' ? '设计笔记' : "DESIGNER'S NOTES", w - 90, 54, '{s}px ' + DISPLAY);
  g.fillText(lang() === 'zh' ? '设计笔记' : "DESIGNER'S NOTES", w / 2 + 18, h / 2 - 20);
  g.font = '26px ' + BODY; g.fillText(lang() === 'zh' ? '学习设计 · 无障碍 · 理论' : 'learning design · access · theory', w / 2 + 18, h / 2 + 40);
}, { text: true });

const plateTex = canvasTex(1024, 160, function (g, w, h) {
  g.fillStyle = '#120a1e'; roundRect(g, 0, 0, w, h, 30); g.fill();
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.shadowColor = '#34e7ff'; g.shadowBlur = 22; g.fillStyle = '#d9fdff';
  fitText(g, lang() === 'zh' ? '10种骗术' : 'THE 10 TRICKS', w - 60, 96, '{s}px ' + DISPLAY);
  g.fillText(lang() === 'zh' ? '10种骗术' : 'THE 10 TRICKS', w / 2, h / 2 + 4);
}, { text: true });

const shieldTex = canvasTex(256, 256, function (g, w, h) {
  g.translate(w / 2, h / 2); g.shadowColor = '#34e7ff'; g.shadowBlur = 24;
  g.strokeStyle = '#7ff6ff'; g.lineWidth = 12;
  const s = new Path2D('M0 -90 L76 -60 L76 0 C76 52 40 86 0 100 C-40 86 -76 52 -76 0 L-76 -60 Z'); g.stroke(s);
  g.lineWidth = 14; g.beginPath(); g.moveTo(-34, 2); g.lineTo(-6, 30); g.lineTo(40, -24); g.stroke();
});

let boardTex = null;
function makeBoard(imgs) {
  boardTex = canvasTex(2048, 1280, function (g, w, h) {
    g.fillStyle = '#9a6a3c'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 26000; i++) { g.fillStyle = Math.random() < 0.5 ? 'rgba(60,30,10,.25)' : 'rgba(255,220,170,.18)'; g.fillRect(Math.random() * w, Math.random() * h, 2.5, 2.5); }
    g.fillStyle = '#fff5d6'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.save(); g.translate(w / 2, 92); g.rotate(-0.015); g.fillStyle = '#f7f0dc'; roundRect(g, -620, -58, 1240, 116, 10); g.fill();
    g.fillStyle = '#b3261e'; fitText(g, lang() === 'zh' ? '谁会被什么骗？' : 'WHO FALLS FOR WHAT?', 1180, 86, '{s}px ' + DISPLAY);
    g.fillText(lang() === 'zh' ? '谁会被什么骗？' : 'WHO FALLS FOR WHAT?', 0, 4); g.restore();
    const ids = ['lonely-lizard', 'generous-giraffe', 'brainless-buffalo', 'curious-capybara', 'obnoxious-owl', 'slow-snail', 'paranoid-pigeon', 'snoopy-shark', 'reckless-rhino', 'friendly-frog'];
    const pts = [];
    ids.forEach(function (id, i) {
      const col = i % 5, row = Math.floor(i / 5);
      const x = 190 + col * 400 + (row ? 40 : 0), y = 330 + row * 470;
      const rot = ((i * 37) % 9 - 4) * 0.012;
      g.save(); g.translate(x, y); g.rotate(rot);
      g.shadowColor = 'rgba(0,0,0,.45)'; g.shadowBlur = 18; g.shadowOffsetY = 8;
      g.fillStyle = '#fbf7ee'; g.fillRect(-140, -150, 280, 330); g.shadowColor = 'transparent';
      const im = imgs[id]; if (im) g.drawImage(im, -120, -130, 240, 240);
      g.fillStyle = '#2a1a0a'; fitText(g, L(D.victim[id].name), 250, 40, '{s}px ' + DISPLAY); g.fillText(L(D.victim[id].name), 0, 148);
      g.restore();
      pts.push([x, y - 150]);
    });
    // red string between the photos (the classic evidence-board look)
    g.strokeStyle = '#d4142a'; g.lineWidth = 5; g.shadowColor = 'rgba(0,0,0,.4)'; g.shadowBlur = 4;
    [[0, 1], [1, 6], [2, 3], [3, 8], [4, 9], [5, 6], [7, 8], [0, 5], [2, 7], [4, 3]].forEach(function (p) {
      g.beginPath(); g.moveTo(pts[p[0]][0], pts[p[0]][1]); g.quadraticCurveTo((pts[p[0]][0] + pts[p[1]][0]) / 2, (pts[p[0]][1] + pts[p[1]][1]) / 2 + 60, pts[p[1]][0], pts[p[1]][1]); g.stroke();
    });
    g.shadowColor = 'transparent';
    pts.forEach(function (p) { g.fillStyle = '#e0101c'; g.beginPath(); g.arc(p[0], p[1], 16, 0, Math.PI * 2); g.fill(); g.fillStyle = 'rgba(255,255,255,.6)'; g.beginPath(); g.arc(p[0] - 5, p[1] - 5, 5, 0, Math.PI * 2); g.fill(); });
  }, { text: true });
  return boardTex;
}

/* ------------------------------------------------------------------ */
/* the room                                                            */
/* ------------------------------------------------------------------ */
const ROOM = 5;
const floor = at(box(ROOM * 2, 0.2, ROOM * 2, mat(0xffffff, { map: floorTex, roughness: 0.55 })), 0, -0.1, 0);
scene.add(floor);
const wallM = mat(0xffffff, { map: wallTex, roughness: 0.9 });
const backWall = at(box(ROOM * 2, 3.4, 0.2, wallM), 0, 1.7, -ROOM - 0.1); scene.add(backWall);
const leftWall = at(box(0.2, 3.4, ROOM * 2, wallM), -ROOM - 0.1, 1.7, 0); scene.add(leftWall);
const panelM = mat(0x1a0a22, { roughness: 0.6 });
scene.add(at(box(ROOM * 2, 1.0, 0.06, panelM), 0, 0.5, -ROOM + 0.03));
scene.add(at(box(0.06, 1.0, ROOM * 2, panelM), -ROOM + 0.03, 0.5, 0));
const railM = mat(0x6b4a2a, { roughness: 0.4, metalness: 0.3 });
scene.add(at(box(ROOM * 2, 0.06, 0.1, railM), 0, 1.02, -ROOM + 0.05));
scene.add(at(box(0.1, 0.06, ROOM * 2, railM), -ROOM + 0.05, 1.02, 0));
// neon trim along the top of both walls
scene.add(at(new THREE.Mesh(new THREE.BoxGeometry(ROOM * 2, 0.04, 0.04), glowMat('#ff3ea5', 2.4)), 0, 3.32, -ROOM + 0.04));
scene.add(at(new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.04, ROOM * 2), glowMat('#ff3ea5', 2.4)), -ROOM + 0.04, 3.32, 0));
const rug = new THREE.Mesh(new THREE.CircleGeometry(2.55, 64), mat(0xffffff, { map: rugTex, roughness: 1 }));
rug.rotation.x = -Math.PI / 2; rug.position.set(0, 0.004, 0.2); rug.receiveShadow = true; scene.add(rug);

/* lights */
scene.add(new THREE.AmbientLight(0x6a4a9a, 0.75));
const hemi = new THREE.HemisphereLight(0x8a6acf, 0x1a0a22, 0.55); scene.add(hemi);
const moon = new THREE.DirectionalLight(0x9fb8ff, 0.9); moon.position.set(6, 9, 7); scene.add(moon);
const lampLight = new THREE.SpotLight(0xffc47a, 26, 9, 0.78, 0.6, 1.6);
lampLight.position.set(0, 3.0, 0.2); lampLight.target.position.set(0, 0, 0.2);
lampLight.castShadow = true; lampLight.shadow.mapSize.set(1024, 1024); lampLight.shadow.bias = -0.0005;
scene.add(lampLight, lampLight.target);
const pinkLight = new THREE.PointLight(0xff3ea5, 9, 7, 1.8); pinkLight.position.set(0.3, 2.4, -3.8); scene.add(pinkLight);
const cyanLight = new THREE.PointLight(0x34e7ff, 2.2, 5, 1.8); cyanLight.position.set(3.4, 1.6, -3.9); scene.add(cyanLight);

/* neon sign → about */
const sign = new THREE.Group();
sign.add(at(box(3.7, 1.25, 0.06, mat(0x120a1a, { roughness: 0.5 }), 0.03), 0, 0, 0));
const signFace = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 1.125), new THREE.MeshBasicMaterial({ map: signTex, transparent: true, toneMapped: false, color: new THREE.Color(1.55, 1.55, 1.55) }));
signFace.position.z = 0.04; sign.add(signFace);
at(sign, 0.25, 2.3, -ROOM + 0.05); scene.add(hot(sign, 'about', 'club.obj.about'));

/* vault → defenses */
const vault = new THREE.Group();
const steel = mat(0x7d8696, { metalness: 0.85, roughness: 0.38, envMapIntensity: 0.45 });
const door = cyl(0.95, 0.95, 0.18, steel, 64); door.rotation.x = Math.PI / 2; vault.add(door);
const ring = new THREE.Mesh(new THREE.TorusGeometry(1.02, 0.08, 16, 64), mat(0x4a505c, { metalness: 0.9, roughness: 0.35 })); ring.position.z = 0.02; vault.add(ring);
const seam = new THREE.Mesh(new THREE.TorusGeometry(0.96, 0.012, 8, 64), glowMat('#34e7ff', 1.5)); seam.position.z = 0.1; vault.add(seam);
for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; const b = cyl(0.045, 0.045, 0.06, steel, 16); b.rotation.x = Math.PI / 2; b.position.set(Math.cos(a) * 0.8, Math.sin(a) * 0.8, 0.1); vault.add(b); }
const wheel = new THREE.Group();
wheel.add(new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.035, 12, 40), mat(0xc9a227, { metalness: 0.9, roughness: 0.25 })));
for (let i = 0; i < 3; i++) { const s = box(0.64, 0.04, 0.04, mat(0xc9a227, { metalness: 0.9, roughness: 0.25 })); s.rotation.z = i * Math.PI / 3; wheel.add(s); }
wheel.position.set(0, -0.25, 0.16); vault.add(wheel);
const shield = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.42), new THREE.MeshBasicMaterial({ map: shieldTex, transparent: true, toneMapped: false, color: new THREE.Color(1.15, 1.15, 1.15) }));
shield.position.set(0, 0.38, 0.11); vault.add(shield);
at(vault, 3.35, 1.3, -ROOM + 0.12); scene.add(hot(vault, 'defenses', 'club.obj.defenses'));

/* TV on a credenza → why */
const tv = new THREE.Group();
const wood = mat(0x4a2a1c, { roughness: 0.55 });
tv.add(at(box(1.7, 0.62, 0.55, wood, 0.03), 0, 0.42, 0));
for (const x of [-0.75, 0.75]) for (const z of [-0.2, 0.2]) tv.add(at(cyl(0.03, 0.02, 0.12, wood, 8), x, 0.06, z));
tv.add(at(box(1.7, 0.02, 0.02, glowMat('#ffe135', 1.4)), 0, 0.74, 0.28));
const tvBody = at(box(0.98, 0.76, 0.62, mat(0x2b2b35, { roughness: 0.4, metalness: 0.2 }), 0.08), 0, 1.12, 0); tv.add(tvBody);
const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.78, 0.56), new THREE.MeshBasicMaterial({ map: tvTex, toneMapped: false, color: new THREE.Color(1.25, 1.25, 1.25) }));
screen.position.set(-0.05, 1.13, 0.315); tv.add(screen);
for (const a of [-0.35, 0.35]) { const ant = cyl(0.008, 0.008, 0.55, mat(0x999999, { metalness: 0.8 }), 6); ant.position.set(a * 0.4, 1.72, 0); ant.rotation.z = a; tv.add(ant); }
tv.add(at(cyl(0.035, 0.035, 0.03, mat(0xc9a227, { metalness: 0.8 })), 0.41, 1.25, 0.32).rotateX(Math.PI / 2));
at(tv, -3.15, 0, -ROOM + 0.38); scene.add(hot(tv, 'why', 'club.obj.why'));

/* evidence board → victims */
const board = new THREE.Group();
board.add(at(box(0.06, 1.55, 2.5, mat(0x3a2414, { roughness: 0.6 })), 0, 0, 0));
const boardFace = new THREE.Mesh(new THREE.PlaneGeometry(2.36, 1.42), mat(0xffffff, { roughness: 0.95 }));
boardFace.rotation.y = Math.PI / 2; boardFace.position.x = 0.04; board.add(boardFace);
at(board, -ROOM + 0.06, 1.75, -2.3); scene.add(hot(board, 'victims', 'club.obj.victims'));

/* bookshelf with the rulebook → rules */
const shelf = new THREE.Group();
const shelfM = mat(0x3a1f14, { roughness: 0.6 });
shelf.add(at(box(0.42, 2.3, 0.05, shelfM), 0, 1.15, -0.95), at(box(0.42, 2.3, 0.05, shelfM), 0, 1.15, 0.95), at(box(0.05, 2.3, 1.95, shelfM), -0.19, 1.15, 0));
for (let i = 0; i < 5; i++) shelf.add(at(box(0.42, 0.04, 1.9, shelfM), 0, 0.05 + i * 0.55, 0));
const bookCols = [0x5b1a4a, 0x1f3a66, 0x2e5a3a, 0x6b4a1a, 0x3a1a5b, 0x7a2030, 0x204a5a];
let seed = 7; function rnd() { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; }
for (let s = 0; s < 4; s++) {
  let z = -0.88;
  while (z < 0.86) {
    const wdt = 0.04 + rnd() * 0.05, hgt = 0.3 + rnd() * 0.16;
    if (s === 2 && z > -0.2 && z < 0.2) { z += 0.06; continue; }
    const b = box(0.28, hgt, wdt, mat(bookCols[Math.floor(rnd() * bookCols.length)], { roughness: 0.7 }));
    b.position.set(0, 0.07 + s * 0.55 + hgt / 2, z + wdt / 2); shelf.add(b); z += wdt + 0.006;
  }
}
const rulebook = new THREE.Group();
const rb = box(0.36, 0.44, 0.11, [mat(0xffe135), mat(0xffe135), mat(0xffe135), mat(0xffe135), new THREE.MeshBasicMaterial({ map: rulebookTex, toneMapped: false, color: new THREE.Color(1.3, 1.3, 1.3) }), mat(0xffe135)]);
rb.rotation.y = Math.PI / 2; rulebook.add(rb);
rulebook.position.set(0.04, 0.07 + 2 * 0.55 + 0.22, 0); shelf.add(rulebook);
shelf.add(at(new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.02, 1.9), glowMat('#ffe135', 1.6)), 0.2, 0.07 + 2 * 0.55 - 0.02, 0));
at(shelf, -ROOM + 0.24, 0, 1.9); scene.add(hot(shelf, 'rules', 'club.obj.rules'));

/* glass case with the 10 chips → tricks */
const vitrine = new THREE.Group();
vitrine.add(at(box(1.35, 0.92, 0.8, mat(0x1a0d26, { roughness: 0.4 }), 0.03), 0, 0.46, 0));
vitrine.add(at(new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.025, 0.81), glowMat('#34e7ff', 1.3)), 0, 0.93, 0));
const caseLight = new THREE.PointLight(0xbff6ff, 1.2, 1.6, 2); caseLight.position.set(0, 1.5, 0.25); vitrine.add(caseLight);
const glass = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.62, 0.75), new THREE.MeshStandardMaterial({ color: 0xbfeaff, transparent: true, opacity: 0.07, roughness: 0.05, metalness: 0.1, envMapIntensity: 0.6, depthWrite: false }));
glass.position.y = 1.25; vitrine.add(glass);
const chipLoader = new THREE.TextureLoader();
const chipTex = {};
D.TACTICS.forEach(function (tac) { const tx = chipLoader.load(asset('chips/' + tac.chip + '.webp')); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = maxAniso; chipTex[tac.id] = tx; });
function chipMesh(tid, r) {
  const side = mat(new THREE.Color(D.tactic[tid].color), { roughness: 0.35 });
  const face = new THREE.MeshStandardMaterial({ map: chipTex[tid], roughness: 0.55, envMapIntensity: 0.35, transparent: true, color: 0xd8d0d8 });
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, r * 0.22, 40), [side, face, face]);
  m.castShadow = true; return m;
}
D.TACTICS.forEach(function (tac, i) {
  const c = chipMesh(tac.id, 0.1);
  const col = i % 5, row = Math.floor(i / 5);
  c.rotation.x = Math.PI / 2; c.rotation.z = 0;
  c.position.set(-0.48 + col * 0.24, 1.38 - row * 0.26, row ? 0.08 : -0.08);
  c.rotation.y = 0; vitrine.add(c);
});
const plate = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.16), new THREE.MeshBasicMaterial({ map: plateTex, transparent: true, toneMapped: false, color: new THREE.Color(1.15, 1.15, 1.15) }));
plate.position.set(0, 0.74, 0.405); vitrine.add(plate);
at(vitrine, 1.15, 0, -3.95); vitrine.rotation.y = 0; scene.add(hot(vitrine, 'tricks', 'club.obj.tricks'));

/* desk with the designer's notebook → notes */
const desk = new THREE.Group();
desk.add(at(box(1.5, 0.06, 0.78, wood, 0.02), 0, 0.76, 0));
for (const x of [-0.68, 0.68]) for (const z of [-0.33, 0.33]) desk.add(at(box(0.05, 0.74, 0.05, wood), x, 0.37, z));
const nb = box(0.46, 0.035, 0.34, [mat(0xc9a46a), mat(0xc9a46a), new THREE.MeshStandardMaterial({ map: notebookTex, roughness: 0.8 }), mat(0xc9a46a), mat(0xc9a46a), mat(0xc9a46a)]);
nb.position.set(-0.15, 0.81, 0.02); nb.rotation.y = 0.25; desk.add(nb);
const pen = cyl(0.008, 0.008, 0.16, mat(0xff3ea5), 8); pen.rotation.z = Math.PI / 2; pen.rotation.y = 0.6; pen.position.set(0.16, 0.8, 0.12); desk.add(pen);
const dl = new THREE.Group();
dl.add(at(cyl(0.08, 0.1, 0.03, mat(0x222222, { metalness: 0.6 })), 0, 0.81, 0));
const arm = cyl(0.012, 0.012, 0.42, mat(0x222222, { metalness: 0.6 }), 8); arm.position.set(0, 1.02, 0); arm.rotation.z = 0.25; dl.add(arm);
const shade = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.14, 24, 1, true), mat(0x2b8a6e, { side: THREE.DoubleSide, metalness: 0.4, roughness: 0.4 })); shade.position.set(-0.06, 1.23, 0); shade.rotation.z = 0.5; dl.add(shade);
dl.add(at(new THREE.Mesh(new THREE.SphereGeometry(0.035, 12, 12), glowMat('#ffd08a', 2.5)), -0.08, 1.19, 0));
dl.position.set(0.5, 0, -0.2); desk.add(dl);
const deskLight = new THREE.PointLight(0xffc47a, 3, 3, 2); deskLight.position.set(0.42, 1.15, -0.2); desk.add(deskLight);
at(desk, -3.35, 0, 3.6); desk.rotation.y = 0.35; scene.add(hot(desk, 'notes', 'club.obj.notes'));

/* side table with a ringing rotary phone → call */
const phoneT = new THREE.Group();
phoneT.add(at(cyl(0.4, 0.4, 0.04, wood, 40), 0, 0.72, 0), at(cyl(0.04, 0.05, 0.7, wood, 12), 0, 0.36, 0), at(cyl(0.22, 0.25, 0.04, wood, 32), 0, 0.02, 0));
const tel = new THREE.Group();
const red = mat(0xd8122b, { roughness: 0.3, metalness: 0.1 });
tel.add(at(box(0.3, 0.12, 0.24, red, 0.04), 0, 0.06, 0));
const dial = cyl(0.075, 0.075, 0.015, mat(0xf4efe4, { roughness: 0.4 }), 32); dial.rotation.x = Math.PI / 2 - 0.5; dial.position.set(0, 0.11, 0.08); tel.add(dial);
const handset = new THREE.Group();
handset.add(at(box(0.32, 0.04, 0.06, red, 0.02), 0, 0, 0), at(box(0.07, 0.05, 0.08, red, 0.02), -0.14, -0.02, 0), at(box(0.07, 0.05, 0.08, red, 0.02), 0.14, -0.02, 0));
handset.position.set(0, 0.16, -0.02); tel.add(handset);
tel.position.set(0, 0.74, 0); phoneT.add(tel);
at(phoneT, 2.25, 0, 3.55); scene.add(hot(phoneT, 'call', 'club.obj.call'));

/* the game table → play */
const table = new THREE.Group();
const felt = new THREE.MeshStandardMaterial({ map: feltTex, roughness: 0.95, envMapIntensity: 0.3 });
const tableTop = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 1.25, 0.08, 72), [mat(0x2a160e, { roughness: 0.4 }), felt, mat(0x2a160e)]);
tableTop.position.y = 0.76; tableTop.receiveShadow = true; tableTop.castShadow = true; table.add(tableTop);
const rim = new THREE.Mesh(new THREE.TorusGeometry(1.27, 0.06, 16, 80), mat(0x5a2e16, { roughness: 0.35, metalness: 0.2 })); rim.rotation.x = Math.PI / 2; rim.position.y = 0.8; table.add(rim);
table.add(at(new THREE.Mesh(new THREE.TorusGeometry(1.33, 0.012, 8, 100), glowMat('#ff3ea5', 2.4)), 0, 0.77, 0).rotateX(Math.PI / 2));
table.add(at(cyl(0.12, 0.16, 0.72, mat(0x2a160e)), 0, 0.36, 0), at(cyl(0.55, 0.6, 0.06, mat(0x2a160e)), 0, 0.03, 0));
// props on the felt: chip stacks and a few face-down victim cards
const propChips = ['urgency', 'flattery', 'fear', 'falseIdentity', 'moneyReward'];
propChips.forEach(function (tid, i) {
  const a = i / propChips.length * Math.PI * 2 + 0.4;
  for (let k = 0; k < 2 + (i % 3); k++) { const c = chipMesh(tid, 0.07); c.position.set(Math.cos(a) * 0.55, 0.81 + k * 0.016, Math.sin(a) * 0.55); table.add(c); }
});
const cardBack = canvasTex(256, 340, function (g, w, h) {
  g.fillStyle = '#2f6f6b'; roundRect(g, 0, 0, w, h, 18); g.fill();
  g.strokeStyle = '#d9fdff'; g.lineWidth = 6; roundRect(g, 14, 14, w - 28, h - 28, 12); g.stroke();
  g.fillStyle = '#d9fdff'; g.font = '120px ' + DISPLAY; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('?', w / 2, h / 2);
});
for (let i = 0; i < 5; i++) {
  const c = box(0.2, 0.006, 0.27, [mat(0x2f6f6b), mat(0x2f6f6b), new THREE.MeshStandardMaterial({ map: cardBack, roughness: 0.6 }), mat(0x2f6f6b), mat(0x2f6f6b), mat(0x2f6f6b)]);
  c.position.set(-0.5 + i * 0.25, 0.805, -0.05); c.rotation.y = (i - 2) * 0.06; table.add(c);
}
// chairs
const SEAT_ANGLES = [0.95, 0.95 + 1.2566, 0.95 + 2.513, 0.95 + 3.77, 0.95 + 5.027];
const velvet = mat(0x6b0f2a, { roughness: 0.9 });
const chairs = SEAT_ANGLES.map(function (a) {
  const ch = new THREE.Group();
  ch.add(at(box(0.5, 0.08, 0.5, velvet, 0.03), 0, 0.48, 0));
  ch.add(at(box(0.5, 0.62, 0.08, velvet, 0.03), 0, 0.82, -0.22));
  for (const x of [-0.2, 0.2]) for (const z of [-0.2, 0.2]) ch.add(at(box(0.04, 0.46, 0.04, mat(0x2a160e)), x, 0.23, z));
  ch.position.set(Math.cos(a) * 1.72, 0, 0.2 + Math.sin(a) * 1.72);
  ch.lookAt(0, 0, 0.2);
  table.add(ch); return ch;
});
// pendant lamp
const lamp = new THREE.Group();
lamp.add(at(cyl(0.008, 0.008, 1.6, mat(0x111111), 6), 0, 3.9, 0));
const lshade = new THREE.Mesh(new THREE.ConeGeometry(0.45, 0.32, 40, 1, true), mat(0x1c4a3c, { side: THREE.DoubleSide, metalness: 0.5, roughness: 0.35 }));
lshade.position.y = 3.05; lamp.add(lshade);
lamp.add(at(new THREE.Mesh(new THREE.SphereGeometry(0.08, 16, 16), glowMat('#ffd9a0', 3)), 0, 2.95, 0));
table.add(lamp);
table.position.set(0, 0, 0.2);
chairs.forEach(function (c) { c.position.z -= 0.2; });
scene.add(hot(table, 'play', 'club.obj.play'));

/* plant in the corner (decoration: never glows) */
const plant = new THREE.Group();
plant.add(at(cyl(0.26, 0.2, 0.45, mat(0x1d1d28, { metalness: 0.3 })), 0, 0.22, 0));
const leafM = mat(0x1f6a3a, { roughness: 0.8 });
for (let i = 0; i < 9; i++) { const lf = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.9, 6), leafM); const a = i / 9 * Math.PI * 2; lf.position.set(Math.cos(a) * 0.12, 0.8, Math.sin(a) * 0.12); lf.rotation.z = Math.cos(a) * 0.45; lf.rotation.x = Math.sin(a) * 0.45; lf.castShadow = true; plant.add(lf); }
at(plant, 4.4, 0, -4.4); scene.add(plant);

/* dust in the lamp light */
const dustG = new THREE.BufferGeometry();
const dustN = 260, dustP = new Float32Array(dustN * 3);
for (let i = 0; i < dustN; i++) { dustP[i * 3] = (Math.random() - 0.5) * 2.6; dustP[i * 3 + 1] = 0.9 + Math.random() * 2.1; dustP[i * 3 + 2] = 0.2 + (Math.random() - 0.5) * 2.6; }
dustG.setAttribute('position', new THREE.BufferAttribute(dustP, 3));
const dust = new THREE.Points(dustG, new THREE.PointsMaterial({ color: 0xffd9a0, size: 0.018, transparent: true, opacity: 0.55, depthWrite: false }));
dust.raycast = function () {}; scene.add(dust);

/* ------------------------------------------------------------------ */
/* the regulars: six scammer standees that wander the club             */
/* ------------------------------------------------------------------ */
const NPC_COLORS = { 'yahooze': '#ffb020', 'scamboo': '#ff7a1a', 'sagi-sushi': '#2be38b', 'officer-whang': '#3d8bff', 'confidence-man': '#a25bff', 'perfect-lover-alex': '#ff3b6b' };
const WAYPOINTS = [[-1.9, -3.2], [-3.4, -2.2], [-3.3, 0.2], [-3.3, 1.9], [2.7, -2.3], [3.4, -0.4], [3.6, 1.6], [3.1, 2.9], [0.5, 3.4], [-1.3, 3.3], [-2.4, 2.4], [-0.4, -2.6], [2.4, 0.7], [1.2, -2.6]];
const TABLE_C = new THREE.Vector2(0, 0.2);
function clearOfTable(a, b) {
  // distance from table centre to segment a-b must exceed the chair ring
  const ab = new THREE.Vector2(b[0] - a[0], b[1] - a[1]), ap = new THREE.Vector2(TABLE_C.x - a[0], TABLE_C.y - a[1]);
  const k = Math.max(0, Math.min(1, ap.dot(ab) / ab.lengthSq()));
  const p = new THREE.Vector2(a[0] + ab.x * k, a[1] + ab.y * k);
  return p.distanceTo(TABLE_C) > 2.15;
}
function standeeTexture(s, img) {
  return canvasTex(512, 720, function (g, w, h) {
    const col = NPC_COLORS[s.id];
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, col); gr.addColorStop(1, '#1a0b22');
    g.fillStyle = gr; roundRect(g, 0, 0, w, h, 46); g.fill();
    g.fillStyle = '#120a18'; roundRect(g, 18, 18, w - 36, h - 36, 34); g.fill();
    g.save(); roundRect(g, 34, 34, w - 68, w - 68, 26); g.clip(); if (img) g.drawImage(img, 34, 34, w - 68, w - 68); g.restore();
    g.strokeStyle = col; g.lineWidth = 6; roundRect(g, 34, 34, w - 68, w - 68, 26); g.stroke();
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff';
    fitText(g, L(s.name), w - 70, 62, '{s}px ' + DISPLAY); g.fillText(L(s.name), w / 2, 540);
    g.fillStyle = col; fitText(g, L(s.style), w - 80, 34, 'bold {s}px ' + BODY); g.fillText(L(s.style), w / 2, 604);
    g.fillStyle = 'rgba(255,255,255,.7)'; g.font = 'bold 24px ' + BODY; g.fillText(lang() === 'zh' ? '点我聊天' : 'TAP TO TALK', w / 2, 664);
  }, { text: true });
}
const standeeBack = canvasTex(512, 720, function (g, w, h) {
  g.fillStyle = '#1a0b22'; roundRect(g, 0, 0, w, h, 46); g.fill();
  g.strokeStyle = '#ff3ea5'; g.lineWidth = 8; roundRect(g, 20, 20, w - 40, h - 40, 34); g.stroke();
  drawLogo(g, w / 2 - 150, 160, 300, true);
  g.fillStyle = '#ffd6ee'; g.font = '72px ' + DISPLAY; g.textAlign = 'center'; g.fillText('SCAMBOO!', w / 2, 560);
});
function makeNpc(s, idx) {
  const grp = new THREE.Group();
  const col = new THREE.Color(NPC_COLORS[s.id]);
  grp.add(at(cyl(0.3, 0.34, 0.06, mat(0x111018, { metalness: 0.5, roughness: 0.4 })), 0, 0.03, 0));
  const ringN = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.018, 8, 40), glowMat(NPC_COLORS[s.id], 2.2)); ringN.rotation.x = Math.PI / 2; ringN.position.y = 0.065; grp.add(ringN);
  grp.add(at(box(0.05, 0.26, 0.03, mat(0x111018)), 0, 0.18, 0));
  const body = new THREE.Group();
  const front = new THREE.Mesh(new THREE.PlaneGeometry(0.98, 1.38), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6, emissive: 0xffffff, emissiveIntensity: 0.32, transparent: true, alphaTest: 0.5 }));
  const back = new THREE.Mesh(new THREE.PlaneGeometry(0.98, 1.38), new THREE.MeshStandardMaterial({ map: standeeBack, roughness: 0.6, transparent: true, alphaTest: 0.5 }));
  back.rotation.y = Math.PI; back.position.z = -0.004;
  front.castShadow = true; body.add(front, back);
  body.position.y = 0.3 + 0.69; grp.add(body);
  grp.scale.setScalar(0.86);
  const start = WAYPOINTS[(idx * 2 + 1) % WAYPOINTS.length];
  grp.position.set(start[0], 0, start[1]);
  scene.add(hot(grp, 'npc', 'club.obj.npc', { npc: s.id }));
  const npc = { id: s.id, s: s, grp: grp, body: body, front: front, wp: (idx * 2 + 1) % WAYPOINTS.length, target: null, speed: 0.55 + (idx % 3) * 0.12,
                idleUntil: performance.now() + 1500 + idx * 900, phase: idx * 1.3, seat: null, bubble: null, sayUntil: 0 };
  loadImg(asset('scammers/' + s.img + '.webp')).then(function (img) {
    front.material.map = standeeTexture(s, img); front.material.emissiveMap = front.material.map; front.material.needsUpdate = true;
  });
  npcs.push(npc);
  return npc;
}
D.SCAMMERS.forEach(makeNpc);

/* speech bubbles (HTML, projected above each standee) */
const bubbleLayer = document.getElementById('bubbles');
npcs.forEach(function (n) {
  const b = document.createElement('div');
  b.className = 'bubble'; b.setAttribute('aria-hidden', 'true'); b.style.setProperty('--c', NPC_COLORS[n.id]);
  bubbleLayer.appendChild(b); n.bubble = b;
});
function say(n, text, ms) { n.bubble.textContent = text; n.sayUntil = performance.now() + (ms || 4800); }
let nextChatter = performance.now() + 2500;

/* ------------------------------------------------------------------ */
/* camera views                                                        */
/* ------------------------------------------------------------------ */
function sideOffset() { return innerWidth > 820 ? 1 : 0; }
function view(px, py, pz, vx, vz, d, h, shift) {
  const P = new THREE.Vector3(px, py, pz);
  const V = new THREE.Vector3(vx, 0, vz).normalize();
  const pos = P.clone().addScaledVector(V, d); pos.y += h;
  const fwd = P.clone().sub(pos).normalize();
  const right = new THREE.Vector3().crossVectors(fwd, new THREE.Vector3(0, 1, 0)).normalize();
  const tgt = P.clone();
  if (sideOffset()) tgt.addScaledVector(right, d * (shift == null ? 0.17 : Math.min(shift, 0.18)));
  else tgt.y -= d * 0.18;
  return { pos: pos, tgt: tgt };
}
function sectionView(id) {
  switch (id) {
    case 'about': return view(0.25, 2.0, -ROOM, 0.12, 1, 6.2, 0.2, 0.22);
    case 'defenses': return view(3.35, 1.3, -ROOM, -0.12, 1, 4.2, 0.3, 0.24);
    case 'why': return view(-3.15, 1.0, -ROOM + 0.4, 0.15, 1, 3.4, 0.4, 0.25);
    case 'victims': return view(-ROOM, 1.75, -2.3, 1, 0.12, 4.2, 0.15, 0.22);
    case 'rules': return view(-ROOM + 0.3, 1.25, 1.9, 1, -0.08, 3.9, 0.35, 0.24);
    case 'tricks': return view(1.15, 1.05, -3.95, 0.12, 1, 2.9, 0.45, 0.25);
    case 'notes': return view(-3.35, 0.85, 3.6, 0.85, 0.5, 2.6, 1.0, 0.25);
    case 'call': return view(2.25, 0.85, 3.55, 0.3, 1, 1.9, 0.6, 0.25);
    case 'play': return view(0, 0.8, 0.2, 0.75, 1, 5.4, 2.4, 0.2);
    default: return null;
  }
}
function npcView(n) {
  const p = n.grp.position;
  const toCam = new THREE.Vector3(HOME.pos.x - p.x, 0, HOME.pos.z - p.z);
  return view(p.x, 1.1, p.z, toCam.x, toCam.z, 2.5, 0.3, 0.17);
}
const ease = function (k) { return k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2; };
function tweenCam(v, dur, done) {
  controls.enabled = false;
  tween = { p0: camera.position.clone(), t0: controls.target.clone(), p1: v.pos.clone(), t1: v.tgt.clone(), start: performance.now(),
            dur: reduceMotion() ? 10 : (dur || 1500), done: done };
}

/* ------------------------------------------------------------------ */
/* picking, hover glow and labels                                      */
/* ------------------------------------------------------------------ */
const ray = new THREE.Raycaster(), mouse = new THREE.Vector2();
const label = document.getElementById('hover-label');
function pick(x, y) {
  mouse.set(x / innerWidth * 2 - 1, -(y / innerHeight) * 2 + 1);
  ray.setFromCamera(mouse, camera);
  const hits = ray.intersectObjects(hotspots, true);
  for (let i = 0; i < hits.length; i++) {
    let o = hits[i].object; while (o && !o.userData.section) o = o.parent;
    if (o) return o;
  }
  return null;
}
function labelFor(o) {
  if (o.userData.section === 'npc') return L(D.scammer[o.userData.npc].name) + ' · ' + tt('club.talk');
  return tt(o.userData.labelKey);
}
let downAt = null;
canvas.addEventListener('pointerdown', function (e) { downAt = [e.clientX, e.clientY]; });
canvas.addEventListener('pointermove', function (e) {
  if (mode !== 'room' || paused) return;
  const o = pick(e.clientX, e.clientY);
  if (o !== hovered) {
    hovered = o; outline.selectedObjects = o ? [o] : [];
    canvas.style.cursor = o ? 'pointer' : 'grab';
    if (o && o.userData.section === 'npc') { const n = npcs.find(function (x) { return x.id === o.userData.npc; }); if (n && performance.now() > n.sayUntil) say(n, SB.clubContent.line(n.id), 2600); }
  }
  if (o) { label.textContent = labelFor(o); label.hidden = false; label.style.transform = 'translate(' + (e.clientX + 16) + 'px,' + (e.clientY + 14) + 'px)'; }
  else label.hidden = true;
});
canvas.addEventListener('pointerleave', function () { label.hidden = true; hovered = null; outline.selectedObjects = []; });
canvas.addEventListener('pointerup', function (e) {
  if (!downAt || mode !== 'room') return;
  const moved = Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]); downAt = null;
  if (moved > 6) return;
  const o = pick(e.clientX, e.clientY);
  if (o && SB.club.onPick) SB.club.onPick(o.userData.section, o.userData.npc || null);
});
canvas.addEventListener('wheel', function (e) {
  if (mode !== 'room' || tween) return;
  e.preventDefault();
  const k = e.ctrlKey ? e.deltaY * 0.01 : e.deltaY * 0.0018;
  const dir = camera.position.clone().sub(controls.target);
  const dist = Math.min(15, Math.max(5.5, dir.length() * (1 + k)));
  camera.position.copy(controls.target).addScaledVector(dir.normalize(), dist);
}, { passive: false });

/* ------------------------------------------------------------------ */
/* seats                                                               */
/* ------------------------------------------------------------------ */
function seatPos(i) { const a = SEAT_ANGLES[i]; return [Math.cos(a) * 2.15, 0.2 + Math.sin(a) * 2.15]; }
function seatView() {
  const a = SEAT_ANGLES[0];
  const pos = new THREE.Vector3(Math.cos(a) * 2.25, 1.55, 0.2 + Math.sin(a) * 2.25);
  return { pos: pos, tgt: new THREE.Vector3(-Math.cos(a) * 0.5, 0.95, 0.2 - Math.sin(a) * 0.5) };
}

/* ------------------------------------------------------------------ */
/* frame loop                                                          */
/* ------------------------------------------------------------------ */
let last = performance.now(), ready = false, tvAcc = 0;
function step(now) {
  requestAnimationFrame(step);
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (paused || document.hidden) return;

  if (tween) {
    const k = Math.min(1, (now - tween.start) / tween.dur), e = ease(k);
    camera.position.lerpVectors(tween.p0, tween.p1, e);
    controls.target.lerpVectors(tween.t0, tween.t1, e);
    if (k >= 1) { const d = tween.done; tween = null; if (mode === 'room') controls.enabled = true; if (d) d(); }
  }
  if (!tween && controls.enabled) controls.update(); else camera.lookAt(controls.target);

  // regulars
  const rm = reduceMotion();
  npcs.forEach(function (n) {
    const p = n.grp.position;
    if (n.target) {
      const dx = n.target[0] - p.x, dz = n.target[1] - p.z, dist = Math.hypot(dx, dz);
      const v = n.speed * dt * (rm ? 50 : 1);
      if (dist <= v) { p.x = n.target[0]; p.z = n.target[1]; n.target = null; n.idleUntil = now + 2500 + Math.random() * 5000; if (n.after) { const f = n.after; n.after = null; f(); } }
      else { p.x += dx / dist * v; p.z += dz / dist * v; }
      n.body.position.y = 0.99 + (rm ? 0 : Math.abs(Math.sin(now / 160 + n.phase)) * 0.06);
    } else {
      n.body.position.y = 0.99 + (rm ? 0 : Math.sin(now / 700 + n.phase) * 0.015);
      if (mode === 'room' && !n.seat && now > n.idleUntil && n !== focusNpc) {
        const opts = WAYPOINTS.map(function (w, i) { return i; }).filter(function (i) {
          return i !== n.wp && clearOfTable([p.x, p.z], WAYPOINTS[i]) && !npcs.some(function (o) { return o !== n && o.wp === i; });
        });
        if (opts.length) { n.wp = opts[Math.floor(Math.random() * opts.length)]; n.target = WAYPOINTS[n.wp].slice(); }
        else n.idleUntil = now + 2000;
      }
    }
    // face the camera (cardboard standees always show their art)
    n.grp.rotation.y = Math.atan2(camera.position.x - p.x, camera.position.z - p.z);
    // bubble
    const b = n.bubble;
    if (now < n.sayUntil && mode === 'room' && !SB.club.panelOpen) {
      const v3 = new THREE.Vector3(p.x, 1.85, p.z).project(camera);
      if (v3.z < 1 && Math.abs(v3.x) < 1.1 && Math.abs(v3.y) < 1.1) {
        b.style.transform = 'translate(' + ((v3.x + 1) / 2 * innerWidth) + 'px,' + ((1 - v3.y) / 2 * innerHeight) + 'px) translate(-50%,-100%)';
        b.classList.add('bubble--on');
      } else b.classList.remove('bubble--on');
    } else b.classList.remove('bubble--on');
  });
  if (mode === 'room' && now > nextChatter && !SB.club.panelOpen) {
    const free = npcs.filter(function (n) { return now > n.sayUntil; });
    if (free.length) { const n = free[Math.floor(Math.random() * free.length)]; say(n, SB.clubContent.line(n.id)); }
    nextChatter = now + 5200 + Math.random() * 3500;
  }

  // phone ringing
  if (ringing && !rm) { const w = Math.sin(now / 38) * (Math.sin(now / 600) > 0 ? 1 : 0); tel.rotation.z = w * 0.06; handset.position.y = 0.16 + Math.max(0, w) * 0.02; }
  else { tel.rotation.z = 0; handset.position.y = 0.16; }
  // tv ticker
  tvAcc += dt * 1000; if (tvAcc > 70) { tvAcc = 0; tickerX += rm ? 0 : 6; redraw(tvTex); }
  // dust drift
  if (!rm) { const a = dust.geometry.attributes.position; for (let i = 0; i < dustN; i++) { let y = a.getY(i) + dt * 0.05; if (y > 3) y = 0.9; a.setY(i, y); } a.needsUpdate = true; }

  composer.render();
  if (!ready) { ready = true; window.__clubReady = true; SB.club.ready = true; if (SB.app && SB.app.clubReady) SB.app.clubReady(); }
}

addEventListener('resize', function () {
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight); composer.setSize(innerWidth, innerHeight);
  bloom.setSize(innerWidth, innerHeight); outline.setSize(innerWidth, innerHeight);
});

/* ------------------------------------------------------------------ */
/* public API                                                          */
/* ------------------------------------------------------------------ */
SB.club = {
  ready: false, failed: false, panelOpen: false, onPick: null,
  sections: ['about', 'tricks', 'victims', 'defenses', 'why', 'call', 'rules', 'notes', 'play'],
  focus: function (id, npcId) {
    paused = false;
    if (id === 'npc') {
      const n = npcs.find(function (x) { return x.id === npcId; });
      if (!n) return;
      focusNpc = n; n.target = null; n.idleUntil = Infinity;
      const v = npcView(n);
      // regulars standing between the camera and the one you chose step aside
      const b2 = new THREE.Vector2(n.grp.position.x, n.grp.position.z), c2 = new THREE.Vector2(v.pos.x, v.pos.z);
      const toN = b2.clone().sub(c2), dN = toN.length(); toN.normalize();
      npcs.forEach(function (o) {
        if (o === n || o.seat) return;
        const p2 = new THREE.Vector2(o.grp.position.x, o.grp.position.z), toO = p2.clone().sub(c2), dO = toO.length();
        if (dO < dN + 0.6 && toO.normalize().dot(toN) > 0.82) {
          let far = null, best = -1;
          WAYPOINTS.forEach(function (w, i) { const d = new THREE.Vector2(w[0], w[1]).distanceTo(b2); if (d > best && clearOfTable([o.grp.position.x, o.grp.position.z], w)) { best = d; far = i; } });
          if (far != null) { o.wp = far; o.target = WAYPOINTS[far].slice(); o.speed = Math.max(o.speed, 1.1); }
        }
      });
      tweenCam(v, 1300);
      say(n, L(n.s.quote), 6000);
      return;
    }
    focusNpc = null;
    const v = sectionView(id); if (v) tweenCam(v, 1500);
  },
  home: function () {
    paused = false;
    if (focusNpc) { focusNpc.idleUntil = performance.now() + 1500; focusNpc = null; }
    tweenCam(HOME, 1300);
  },
  sit: function (ids, done) {
    paused = false; mode = 'seating'; outline.selectedObjects = []; label.hidden = true; controls.enabled = false;
    npcs.forEach(function (n) { n.bubble.classList.remove('bubble--on'); });
    const chosen = ids.map(function (id) { return npcs.find(function (n) { return n.id === id; }); }).filter(Boolean);
    chosen.forEach(function (n, i) {
      const s = seatPos(i + 1);
      n.seat = i + 1;
      const outer = [Math.cos(SEAT_ANGLES[i + 1]) * 3.0, 0.2 + Math.sin(SEAT_ANGLES[i + 1]) * 3.0];
      if (reduceMotion()) { n.grp.position.set(s[0], 0, s[1]); return; }
      n.target = outer; n.after = function () { n.target = s; };
    });
    let finished = 0;
    const end = function () { if (++finished === 2) { mode = 'seated'; setTimeout(function () { paused = true; }, 400); if (done) done(); } };
    tweenCam(seatView(), 2200, end);
    setTimeout(end, reduceMotion() ? 20 : 2400);
    setTimeout(function () { chosen.forEach(function (n, i) { const s = seatPos(i + 1); n.target = null; n.after = null; n.grp.position.set(s[0], 0, s[1]); }); }, reduceMotion() ? 10 : 4200);
  },
  stand: function () {
    paused = false; mode = 'room';
    npcs.forEach(function (n) { n.seat = null; n.idleUntil = performance.now() + 500 + Math.random() * 2500; });
    tweenCam(HOME, 1600);
  },
  pause: function (b) { paused = !!b; },
  ring: function (b) { ringing = !!b; },
  relabel: function () { textTextures.forEach(redraw); },
  sayAll: function (text) { npcs.forEach(function (n) { say(n, text, 3000); }); },
  regulars: function () { return npcs.map(function (n) { return n.id; }); }
};

/* build the evidence board once the victim photos have loaded, then start */
Promise.all(['lonely-lizard', 'generous-giraffe', 'brainless-buffalo', 'curious-capybara', 'obnoxious-owl', 'slow-snail', 'paranoid-pigeon', 'snoopy-shark', 'reckless-rhino', 'friendly-frog']
  .map(function (id) { return loadImg(asset('victims/' + id + '.webp')).then(function (im) { return [id, im]; }); }))
  .then(function (list) {
    const imgs = {}; list.forEach(function (x) { imgs[x[0]] = x[1]; });
    boardFace.material.map = makeBoard(imgs); boardFace.material.needsUpdate = true;
  });
if (document.fonts && document.fonts.load) {
  Promise.all([document.fonts.load('64px "Lilita One"'), document.fonts.load('bold 30px "Atkinson Hyperlegible Next"')]).then(function () { SB.club.relabel(); redraw(signTex); redraw(tvTex); });
}
requestAnimationFrame(step);
