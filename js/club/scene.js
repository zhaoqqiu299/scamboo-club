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
function tx(en, zh, es) { return SB.i18n.pick(en, zh, es); }   // the same words in English, Chinese and Spanish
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
const DISPLAY = '"Bricolage Grotesque", "Arial Black", "PingFang SC", "Microsoft YaHei", sans-serif';
const BODY = '"Atkinson Hyperlegible Next", "PingFang SC", "Microsoft YaHei", sans-serif';

/* The Scamboo! mark as Path2D (same drawing as the SVG logo, 120×120 box) */
function drawLogo(g, x, y, s, neon) {
  // the Scamboo! mask on a navy disc (same as the HTML mark)
  g.save(); g.translate(x, y); g.scale(s / 120, s / 120);
  if (neon) { g.shadowColor = '#f5efe6'; g.shadowBlur = 16; }
  g.fillStyle = '#263248'; g.beginPath(); g.arc(60, 60, 54, 0, Math.PI * 2); g.fill(); g.shadowBlur = 0;
  g.strokeStyle = '#f5efe6'; g.lineWidth = 3; g.setLineDash([7, 6]); g.beginPath(); g.arc(60, 60, 48, 0, Math.PI * 2); g.stroke(); g.setLineDash([]);
  g.translate(0, -6); g.fillStyle = '#f5efe6'; g.fill(new Path2D(SB.ui.LOGO_MASK)); g.fillStyle = '#263248'; g.fill(new Path2D(SB.ui.LOGO_EYES));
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
  const tag = tx('THINK LIKE A SCAMMER · LEARN TO DEFEND', '像骗子一样思考 · 学会保护自己', 'PIENSA COMO UN ESTAFADOR · APRENDE A DEFENDERTE');
  fitText(g, tag, 2 * (w - (w / 2 + 120)) - 60, 78, '{s}px ' + DISPLAY);   // the longer Spanish line shrinks to stay on the sign
  g.shadowColor = '#34e7ff'; g.shadowBlur = 24; g.fillStyle = '#c9fbff';
  g.fillText(tag, w / 2 + 120, h * 0.84);
  drawLogo(g, 30, 120, 330, true);
}, { text: true });

let tickerX = 0;
const tvTex = canvasTex(1024, 736, function (g, w, h) {
  if (SB.tvPlayer && SB.tvPlayer.active && SB.explainer) { SB.explainer.draw(g, w, h); return; }
  g.save(); g.scale(w / 640, h / 460); drawTV(g, 640, 460); g.restore();
});
tickers.push({ tex: tvTex, every: 70 });
function drawTV(g, w, h) {
  const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#0c1a3a'); gr.addColorStop(1, '#06122a');
  g.fillStyle = gr; g.fillRect(0, 0, w, h);
  g.fillStyle = '#e0101c'; g.fillRect(0, 22, w, 64);
  g.fillStyle = '#fff'; g.font = '46px ' + DISPLAY; g.textBaseline = 'middle'; g.textAlign = 'left';
  g.fillText(tx('SCAM NEWS · LIVE', '诈骗新闻 · 直播', 'NOTICIAS DE ESTAFAS · EN VIVO'), 24, 55);
  g.textAlign = 'center'; g.fillStyle = '#ffe135'; g.font = '150px ' + DISPLAY; g.fillText('$7.7B', w / 2, 200);
  g.fillStyle = '#dce8ff'; g.font = 'bold 30px ' + BODY;
  g.fillText(tx('lost by Americans 60+ in 2025', '2025年美国60岁以上人群被骗损失', 'perdidos por estadounidenses de 60+ en 2025'), w / 2, 290);
  g.fillStyle = 'rgba(220,232,255,.7)'; g.font = '24px ' + BODY; g.fillText(tx('Source: FBI Internet Crime Report', '来源：FBI 互联网犯罪报告', 'Fuente: Informe de Delitos en Internet del FBI'), w / 2, 330);
  g.fillStyle = '#ffe135'; g.fillRect(0, h - 72, w, 72);
  g.fillStyle = '#17141c'; g.font = '34px ' + DISPLAY; g.textAlign = 'left';
  const msg = tx('BREAKING: “Officer Whang” demands gift cards · Never share a one-time code · Hang up and call back on a number you trust · Anyone can be fooled · ',
                 '突发：“黄警官”要求用购物卡交罚款 · 绝不透露验证码 · 先挂断，再用官方号码回拨 · 谁都可能上当 · ',
                 'ÚLTIMA HORA: el “Agente Whang” exige tarjetas regalo · Nunca compartas un código de un solo uso · Cuelga y vuelve a llamar a un número de confianza · A cualquiera lo pueden engañar · ');
  const mw = g.measureText(msg).width;
  const x = -(tickerX % mw);
  g.fillText(msg, x, h - 36); g.fillText(msg, x + mw, h - 36);
  // scanlines
  g.fillStyle = 'rgba(0,0,0,.18)'; for (let y = 0; y < h; y += 4) g.fillRect(0, y, w, 1);
}

const rulebookTex = canvasTex(512, 128, function (g, w, h) {
  g.fillStyle = '#ffe135'; g.fillRect(0, 0, w, h);
  g.fillStyle = '#17141c'; g.fillRect(0, 10, w, 6); g.fillRect(0, h - 16, w, 6);
  g.textAlign = 'center'; g.textBaseline = 'middle'; fitText(g, tx('RULES OF PLAY', '游戏规则', 'REGLAS DEL JUEGO'), w - 40, 64, '{s}px ' + DISPLAY);
  g.fillText(tx('RULES OF PLAY', '游戏规则', 'REGLAS DEL JUEGO'), w / 2, h / 2 + 2);
}, { text: true });

const notebookTex = canvasTex(512, 380, function (g, w, h) {
  g.fillStyle = '#c9a46a'; g.fillRect(0, 0, w, h); noise(g, w, h, 0.12, 6000);
  g.fillStyle = '#8b6a3a'; g.fillRect(0, 0, 38, h);
  g.fillStyle = '#2a1a0a'; g.textAlign = 'center'; g.textBaseline = 'middle';
  fitText(g, tx("DESIGNER'S NOTES", '设计笔记', 'NOTAS DE DISEÑO'), w - 90, 54, '{s}px ' + DISPLAY);
  g.fillText(tx("DESIGNER'S NOTES", '设计笔记', 'NOTAS DE DISEÑO'), w / 2 + 18, h / 2 - 20);
  g.font = '26px ' + BODY; g.fillText(tx('learning design · access · theory', '学习设计 · 无障碍 · 理论', 'diseño del aprendizaje · accesibilidad · teoría'), w / 2 + 18, h / 2 + 40);
}, { text: true });

const plateTex = canvasTex(1024, 160, function (g, w, h) {
  g.fillStyle = '#120a1e'; roundRect(g, 0, 0, w, h, 30); g.fill();
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.shadowColor = '#34e7ff'; g.shadowBlur = 22; g.fillStyle = '#d9fdff';
  fitText(g, tx('THE 10 TRICKS', '10种骗术', 'LOS 10 TRUCOS'), w - 60, 96, '{s}px ' + DISPLAY);
  g.fillText(tx('THE 10 TRICKS', '10种骗术', 'LOS 10 TRUCOS'), w / 2, h / 2 + 4);
}, { text: true });

const shieldTex = canvasTex(256, 256, function (g, w, h) {
  g.translate(w / 2, h / 2); g.shadowColor = '#34e7ff'; g.shadowBlur = 24;
  g.strokeStyle = '#7ff6ff'; g.lineWidth = 12;
  const s = new Path2D('M0 -90 L76 -60 L76 0 C76 52 40 86 0 100 C-40 86 -76 52 -76 0 L-76 -60 Z'); g.stroke(s);
  g.lineWidth = 14; g.beginPath(); g.moveTo(-34, 2); g.lineTo(-6, 30); g.lineTo(40, -24); g.stroke();
});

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
const lampLight = new THREE.SpotLight(0xffc47a, 13, 9, 0.78, 0.6, 1.6);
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

/* the defense shield → defenses (built in showcase.js once the helpers exist) */
const shieldSpot = new THREE.Group(); at(shieldSpot, 3.2, 1.55, -ROOM + 0.12); scene.add(hot(shieldSpot, 'defenses', 'club.obj.defenses'));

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
const boardFaceSpot = new THREE.Group(); boardFaceSpot.rotation.y = Math.PI / 2; boardFaceSpot.position.x = 0.04; board.add(boardFaceSpot);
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
const vitrineFocus = new THREE.Object3D(); vitrineFocus.position.set(0, 1.16, 0.42); vitrine.add(vitrineFocus);
vitrine.add(at(box(1.35, 0.92, 0.8, mat(0x1a0d26, { roughness: 0.4 }), 0.03), 0, 0.46, 0));
vitrine.add(at(new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.025, 0.81), glowMat('#34e7ff', 1.3)), 0, 0.93, 0));
const caseLight = new THREE.PointLight(0xbff6ff, 0.45, 1.6, 2); caseLight.position.set(0, 1.5, 0.25); vitrine.add(caseLight);
const glass = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.62, 0.75), new THREE.MeshStandardMaterial({ color: 0xbfeaff, transparent: true, opacity: 0.07, roughness: 0.05, metalness: 0.1, envMapIntensity: 0.6, depthWrite: false }));
glass.position.y = 1.25; vitrine.add(glass);
// the ten 3D-printed chips (chip3d.js), standing on their edge in the case
function chipMesh(tid, r) {
  // its own copy of the materials: lifting a chip out of the case must not light up the chips on the table
  const c = SB.club3d.makeChip(THREE, tid, r);
  c.userData.parts.forEach(function (m) { m.material = m.material.clone(); m.material.color.multiplyScalar(0.78); m.material.emissiveIntensity *= 0.6; });
  return c;
}
const caseChips = [];
D.TACTICS.forEach(function (tac, i) {
  const c = chipMesh(tac.id, 0.1);
  const col = i % 5, row = Math.floor(i / 5);
  c.rotation.x = Math.PI / 2; c.position.z = -SB.club3d.CHIP_H(0.1) / 2;
  const holder = new THREE.Group(); holder.add(c);      // front of the chip faces +z
  holder.position.set(-0.48 + col * 0.24, 1.38 - row * 0.26, row ? 0.08 : -0.08);
  vitrine.add(holder); caseChips.push([tac.id, holder]);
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

/* the game table → play. An oval card table; the game itself is laid out on it (board3d.js). */
const TBL = SB.club3d.TABLE;
const table = new THREE.Group();
table.position.set(0, 0, 0.2);
const felt = new THREE.MeshStandardMaterial({ map: feltTex, roughness: 0.95, envMapIntensity: 0.3 });
feltTex.repeat.set(1 / (2 * TBL.A), 1 / (2 * TBL.B)); feltTex.offset.set(0.5, 0.5);
const ovalShape = new THREE.Shape(); ovalShape.absellipse(0, 0, TBL.A, TBL.B, 0, Math.PI * 2, false, 0);
const topGeo = new THREE.ExtrudeGeometry(ovalShape, { depth: 0.08, bevelEnabled: false, curveSegments: 96 });
const tableTop = new THREE.Mesh(topGeo, [felt, mat(0x2a160e, { roughness: 0.4 })]);
tableTop.rotation.x = -Math.PI / 2; tableTop.position.y = TBL.TOP - 0.08; tableTop.receiveShadow = true; tableTop.castShadow = true; table.add(tableTop);
function ovalCurve(a, b, y) {
  const pts = []; for (let i = 0; i < 160; i++) { const t = i / 160 * Math.PI * 2; pts.push(new THREE.Vector3(Math.cos(t) * a, y, Math.sin(t) * b)); }
  return new THREE.CatmullRomCurve3(pts, true);
}
table.add(new THREE.Mesh(new THREE.TubeGeometry(ovalCurve(TBL.A + 0.02, TBL.B + 0.02, TBL.TOP - 0.01), 200, 0.06, 12, true), mat(0x5a2e16, { roughness: 0.35, metalness: 0.2 })));
table.add(new THREE.Mesh(new THREE.TubeGeometry(ovalCurve(TBL.A + 0.08, TBL.B + 0.08, TBL.TOP - 0.05), 200, 0.012, 8, true), glowMat('#ff3ea5', 2.4)));
for (const x of [-1.05, 1.05]) table.add(at(cyl(0.11, 0.15, 0.72, mat(0x2a160e)), x, 0.36, 0), at(cyl(0.45, 0.5, 0.05, mat(0x2a160e)), x, 0.025, 0));
// chairs at the six seats (S is yours)
const velvet = mat(0x6b0f2a, { roughness: 0.9 });
const chairs = {};
Object.keys(TBL.SEATS).forEach(function (key) {
  const S = TBL.SEATS[key], ch = new THREE.Group();
  ch.add(at(box(0.5, 0.08, 0.5, velvet, 0.03), 0, 0.48, 0));
  ch.add(at(box(0.5, 0.62, 0.08, velvet, 0.03), 0, 0.82, -0.22));
  for (const x of [-0.2, 0.2]) for (const z of [-0.2, 0.2]) ch.add(at(box(0.04, 0.46, 0.04, mat(0x2a160e)), x, 0.23, z));
  ch.position.set(S.pos[0], 0, S.pos[1]);
  ch.rotation.y = Math.atan2(-S.pos[0], -S.pos[1]);
  table.add(ch); chairs[key] = ch;
});
// pendant lamp
const lamp = new THREE.Group();
lamp.add(at(cyl(0.008, 0.008, 1.6, mat(0x111111), 6), 0, 3.9, 0));
const lshade = new THREE.Mesh(new THREE.ConeGeometry(0.45, 0.32, 40, 1, true), mat(0x1c4a3c, { side: THREE.DoubleSide, metalness: 0.5, roughness: 0.35 }));
lshade.position.y = 3.05; lamp.add(lshade);
lamp.add(at(new THREE.Mesh(new THREE.SphereGeometry(0.08, 16, 16), glowMat('#ffd9a0', 3)), 0, 2.95, 0));
table.add(lamp);
scene.add(hot(table, 'play', 'club.obj.play'));
// the board: center mat, decks, chips, and (once you sit down) a mat for every player
const gameBoard = SB.club3d.makeBoard(THREE, {
  L: L, tt: tt, lang: lang, asset: asset, loadImg: loadImg, canvasTex: canvasTex, roundRect: roundRect, fitText: fitText, drawLogo: drawLogo,
  DISPLAY: DISPLAY, BODY: BODY, relabel: function () { textTextures.forEach(redraw); }
});
table.add(gameBoard.group);

/* things you can take down and look at closely (showcase.js) */
const showcase = SB.club3d.makeShowcase(THREE, {
  L: L, tt: tt, lang: lang, asset: asset, loadImg: loadImg, canvasTex: canvasTex, roundRect: roundRect, fitText: fitText, drawLogo: drawLogo,
  DISPLAY: DISPLAY, BODY: BODY, glowMat: glowMat, camera: camera, scene: scene, relabel: function () { textTextures.forEach(redraw); },
  onDim: function (k) { if (mode === 'room') bloom.strength = 0.55 - 0.4 * k; }
});
boardFaceSpot.add(showcase.makeBoard());
shieldSpot.add(showcase.makeShield());
caseChips.forEach(function (c) { showcase.register('trick', c[0], c[1], 0.2, 0.2); });
showcase.addBook('rules', rulebook, new THREE.Quaternion().setFromEuler(new THREE.Euler(0, Math.PI / 2, 0)), 0.68);
showcase.addBook('notes', nb, new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0)), 0.72);

/* Print & Play stand by the left wall → print */
const printStand = new THREE.Group();
printStand.add(at(box(0.62, 0.9, 0.62, mat(0x1a0d26, { roughness: 0.45 }), 0.03), 0, 0.45, 0));
printStand.add(at(new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.02, 0.64), glowMat('#ffcf3a', 1.5)), 0, 0.91, 0));
const boxTex = canvasTex(512, 512, function (g, w, h) {
  // the box lid, in the print edition's navy and cream
  g.fillStyle = '#263248'; g.fillRect(0, 0, w, h);
  g.strokeStyle = 'rgba(245,239,230,.35)'; g.lineWidth = 4; g.setLineDash([14, 10]); g.strokeRect(26, 26, w - 52, h - 52); g.setLineDash([]);
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#f5efe6'; fitText(g, 'Scamboo!', w - 80, 110, '800 {s}px ' + DISPLAY); g.fillText('Scamboo!', w / 2, 200);
  g.fillStyle = 'rgba(245,239,230,.8)'; fitText(g, tx('Think like a scammer. Learn to defend.', '像骗子一样思考，学会保护自己', 'Piensa como un estafador. Aprende a defenderte.'), w - 90, 28, '{s}px ' + BODY);
  g.fillText(tx('Think like a scammer. Learn to defend.', '像骗子一样思考，学会保护自己', 'Piensa como un estafador. Aprende a defenderte.'), w / 2, 268);
  ['#D9722E', '#3F6FB0', '#8C5A3A', '#C0392B', '#2E8B85', '#D9779A', '#4E9A55', '#6E4BA0', '#8E2F45', '#E0B341'].forEach(function (c, i) {
    const x = 76 + (i % 5) * 90, y = 340 + Math.floor(i / 5) * 62; g.fillStyle = c; g.beginPath(); g.arc(x, y, 24, 0, 7); g.fill();
    g.strokeStyle = 'rgba(245,239,230,.9)'; g.lineWidth = 5; g.setLineDash([6, 7]); g.beginPath(); g.arc(x, y, 20, 0, 7); g.stroke(); g.setLineDash([]);
  });
  g.fillStyle = '#e0b341'; roundRect(g, 106, 440, w - 212, 44, 22); g.fill();
  g.fillStyle = '#263248'; fitText(g, tx('BOARD GAME · PRINT & PLAY', '桌游 · 在家打印', 'JUEGO DE MESA · IMPRIME Y JUEGA'), w - 240, 24, 'bold {s}px ' + BODY);
  g.fillText(tx('BOARD GAME · PRINT & PLAY', '桌游 · 在家打印', 'JUEGO DE MESA · IMPRIME Y JUEGA'), w / 2, 463);
}, { text: true });
const boxSide = mat(0x263248, { roughness: 0.5 });
const gameBox = box(0.44, 0.1, 0.44, [boxSide, boxSide, new THREE.MeshStandardMaterial({ map: boxTex, roughness: 0.55, emissive: 0xffffff, emissiveMap: boxTex, emissiveIntensity: 0.18 }), boxSide, boxSide, boxSide], 0.01);
gameBox.position.set(0, 0.98, 0); gameBox.rotation.y = 0.35; printStand.add(gameBox);
// a few printed sheets fanned out next to the box
const sheetTex = {};
['rules', 'board-mat', 'victims'].forEach(function (k, i) {
  const tx = new THREE.TextureLoader().load(asset('print/' + k + '.webp')); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = maxAniso; sheetTex[k] = tx;
});
const printSign = canvasTex(1024, 220, function (g, w, h) {
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '120px ' + DISPLAY; g.shadowColor = '#ffcf3a'; g.shadowBlur = 30; g.lineWidth = 8; g.strokeStyle = '#ffcf3a';
  const s = tx('PRINT & PLAY', '打印 · 回家玩', 'IMPRIME Y JUEGA'); fitText(g, s, w - 60, 120, '{s}px ' + DISPLAY); g.strokeText(s, w / 2, h / 2); g.shadowBlur = 10; g.fillStyle = '#fff5cc'; g.fillText(s, w / 2, h / 2);
}, { text: true });
const pSign = new THREE.Mesh(new THREE.PlaneGeometry(1.25, 0.27), new THREE.MeshBasicMaterial({ map: printSign, transparent: true, toneMapped: false, color: new THREE.Color(1.4, 1.4, 1.4) }));
pSign.position.set(-0.36, 2.15, 0); pSign.rotation.y = Math.PI / 2; printStand.add(pSign);
[['rules', 0.21, 0.272, -0.42, 0.08], ['board-mat', 0.34, 0.168, -0.04, -0.12], ['victims', 0.2, 0.27, 0.36, 0.15]].forEach(function (s) {
  const sh = new THREE.Mesh(new THREE.PlaneGeometry(s[1], s[2]), new THREE.MeshStandardMaterial({ map: sheetTex[s[0]], roughness: 0.85, emissive: 0xffffff, emissiveMap: sheetTex[s[0]], emissiveIntensity: 0.06 }));
  sh.position.set(-0.35, 1.55, s[3]); sh.rotation.y = Math.PI / 2; sh.rotation.z = s[4]; printStand.add(sh);
});
at(printStand, -ROOM + 0.42, 0, -0.05); scene.add(hot(printStand, 'print', 'club.obj.print'));
const printLight = new THREE.PointLight(0xffcf3a, 1.2, 2.6, 2); printLight.position.set(-ROOM + 1.1, 1.8, -0.05); scene.add(printLight);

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
/* the regulars: six 3D characters who wander the club (characters.js) */
/* ------------------------------------------------------------------ */
const NPC_COLORS = { 'yahooze': '#f2c14e', 'scamboo': '#f0874f', 'sagi-sushi': '#4cc3b8', 'officer-whang': '#7aa7ec', 'confidence-man': '#e07a6a', 'perfect-lover-alex': '#ef8fb0' };
const WAYPOINTS = [[-1.9, -3.2], [-3.4, -2.2], [-3.3, 1.0], [-3.3, 2.4], [2.9, -2.4], [3.6, -0.6], [3.7, 1.4], [3.1, 2.9], [0.5, 3.4], [-1.3, 3.3], [-2.4, 2.7], [-0.4, -2.75], [3.5, 0.6], [1.3, -2.75]];
const TABLE_C = new THREE.Vector2(0, 0.2);
function insideTable(x, z) { const dx = (x - TABLE_C.x) / (TBL.A + 0.95), dz = (z - TABLE_C.y) / (TBL.B + 0.95); return dx * dx + dz * dz < 1; }
function clearOfTable(a, b) {
  // the straight walk from a to b must stay outside the ring of chairs
  for (let i = 1; i < 12; i++) { const k = i / 12; if (insideTable(a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k)) return false; }
  return true;
}
function makeNpc(s, idx) {
  const ch = SB.club3d.makeCharacter(THREE, s.id);
  const grp = ch.root;
  const start = WAYPOINTS[(idx * 2 + 1) % WAYPOINTS.length];
  grp.position.set(start[0], 0, start[1]);
  scene.add(hot(grp, 'npc', 'club.obj.npc', { npc: s.id }));
  const npc = { id: s.id, s: s, grp: grp, ch: ch, wp: (idx * 2 + 1) % WAYPOINTS.length, target: null, speed: 0.55 + (idx % 3) * 0.12,
                idleUntil: performance.now() + 1500 + idx * 900, seat: null, seatKey: null, bubble: null, sayUntil: 0, yaw: 0 };
  npcs.push(npc);
  return npc;
}
D.SCAMMERS.forEach(makeNpc);

/* speech bubbles (HTML, projected above each character) */
const bubbleLayer = document.getElementById('bubbles');
npcs.forEach(function (n) {
  const b = document.createElement('div');
  b.className = 'bubble'; b.setAttribute('aria-hidden', 'true'); b.style.setProperty('--c', NPC_COLORS[n.id]);
  bubbleLayer.appendChild(b); n.bubble = b;
});
function say(n, text, ms) { n.bubble.textContent = text; n.sayUntil = performance.now() + (ms || 4800); n.ch.talk(Math.min(ms || 4800, 2400)); }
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
/* in-world sections: no side panel, the camera frames the object itself */
const inworld = { kind: null };
const INWORLD = ['victims', 'defenses', 'tricks', 'why', 'rules', 'notes'];
function fitObjView(obj, w, h, fillW, fillH, shiftX, shiftY, back) {
  obj.updateWorldMatrix(true, false);
  const c = new THREE.Vector3().setFromMatrixPosition(obj.matrixWorld);
  const n = new THREE.Vector3(0, 0, 1).transformDirection(obj.matrixWorld);
  const tn = Math.tan(THREE.MathUtils.degToRad(40) / 2), asp = innerWidth / innerHeight;
  const d = Math.max((h / 2) / (tn * fillH), (w / 2) / (tn * asp * fillW)) + (back || 0);
  const pos = c.clone().addScaledVector(n, d), tgt = c.clone();
  const right = new THREE.Vector3().crossVectors(n.clone().negate(), new THREE.Vector3(0, 1, 0)).normalize();
  const px = (2 * d * tn * asp) / innerWidth;
  pos.addScaledVector(right, -(shiftX || 0) * px); tgt.addScaledVector(right, -(shiftX || 0) * px);
  pos.y += (shiftY || 0) * px; tgt.y += (shiftY || 0) * px;
  return { pos: pos, tgt: tgt };
}
/* keep the regulars out of the camera's line of sight while you look at something */
function inSight(x, z) {
  const sl = inworld.sight; if (!sl) return false;
  const rx = x - sl.cx, rz = z - sl.cz, along = rx * sl.dx + rz * sl.dz, side = Math.abs(rx * sl.dz - rz * sl.dx);
  return along > -0.4 && along < sl.len + 0.5 && side < 0.95;
}
function clearSightline(v) {
  const dx = v.tgt.x - v.pos.x, dz = v.tgt.z - v.pos.z, len = Math.hypot(dx, dz) || 1;
  inworld.sight = { cx: v.pos.x, cz: v.pos.z, dx: dx / len, dz: dz / len, len: len };
  npcs.forEach(function (o) {
    if (o.seatKey || !inSight(o.grp.position.x, o.grp.position.z)) return;
    let far = null, best = -1;
    WAYPOINTS.forEach(function (w, i) { if (inSight(w[0], w[1])) return; const d = Math.hypot(w[0] - v.pos.x, w[1] - v.pos.z); if (d > best && clearOfTable([o.grp.position.x, o.grp.position.z], w)) { best = d; far = i; } });
    if (far != null) { o.wp = far; o.path = [WAYPOINTS[far].slice()]; o.speed = Math.max(o.speed, 1.5); o.idleUntil = performance.now() + 6000; }
  });
}
function menuShift() { return innerWidth >= 1100 && innerHeight >= 680 ? 115 : 0; }
function inworldView(kind) {
  const narrow = innerWidth < 700;
  switch (kind) {
    case 'victims': return fitObjView(boardFaceSpot, 2.36, 1.42, narrow ? 0.96 : 0.8, 0.66, menuShift(), -20);
    case 'defenses': return fitObjView(shieldSpot, 2.1, 2.45, narrow ? 0.94 : 0.7, 0.74, menuShift(), -18);
    case 'tricks': return fitObjView(vitrineFocus, 1.3, 0.62, narrow ? 0.96 : 0.66, 0.5, menuShift(), -10);
    case 'why': return fitObjView(screen, 0.78, 0.56, narrow ? 0.96 : 0.6, narrow ? 0.34 : 0.52, menuShift(), narrow ? -150 : -95);
    default: return null;
  }
}
const roomV = new THREE.Vector3();
function placeRoomHtml() {
  const els = document.querySelectorAll('[data-room-anchor]');
  for (let i = 0; i < els.length; i++) {
    const el = els[i], key = el.getAttribute('data-room-anchor');
    const r = key === 'tv' ? rectOfMesh(screen, 0.78, 0.56) : showcase.rectOf(key);
    if (!r || (showcase.current() === key)) { el.style.display = 'none'; continue; }
    el.style.display = '';
    if (el.getAttribute('data-place') === 'below') { const w = Math.min(innerWidth - 16, Math.max(r.w, Math.min(600, innerWidth - 24))); el.style.left = Math.max(8, Math.min(innerWidth - w - 8, r.x + r.w / 2 - w / 2)) + 'px'; el.style.top = (r.y + r.h + 10) + 'px'; el.style.width = w + 'px'; }
    else { el.style.left = (r.x - 3) + 'px'; el.style.top = (r.y - 3) + 'px'; el.style.width = (r.w + 6) + 'px'; el.style.height = (r.h + 6) + 'px'; }
  }
}
function rectOfMesh(o, w, h) {
  o.updateWorldMatrix(true, false);
  let minX = 1e9, minY = 1e9, maxX = -1e9, maxY = -1e9;
  [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]].forEach(function (c) {
    roomV.set(c[0], c[1], 0).applyMatrix4(o.matrixWorld).project(camera);
    const x = (roomV.x + 1) / 2 * innerWidth, y = (1 - roomV.y) / 2 * innerHeight;
    minX = Math.min(minX, x); maxX = Math.max(maxX, x); minY = Math.min(minY, y); maxY = Math.max(maxY, y);
  });
  return { x: minX, y: minY, w: maxX - minX, h: maxY - minY };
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
    case 'print': return view(-ROOM + 0.45, 1.35, -0.05, 1, 0.12, 3.3, 0.35, 0.24);
    case 'play': return view(0, 0.8, 0.2, 0.55, 1, 6.6, 3.4, 0.2);
    default: return null;
  }
}
function npcView(n) {
  const p = n.grp.position;
  const toCam = new THREE.Vector3(HOME.pos.x - p.x, 0, HOME.pos.z - p.z);
  return view(p.x, 1.0, p.z, toCam.x, toCam.z, 2.5, 0.3, 0.17);
}
const ease = function (k) { return k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2; };
function tweenCam(v, dur, done) {
  controls.enabled = false;
  tween = { p0: camera.position.clone(), t0: controls.target.clone(), p1: v.pos.clone(), t1: v.tgt.clone(), start: performance.now(),
            dur: reduceMotion() ? 10 : (dur || 1500), done: done };
}
function roomControls() {
  camera.fov = 40; camera.clearViewOffset(); camera.updateProjectionMatrix();
  controls.minPolarAngle = 0.55; controls.maxPolarAngle = 1.32; controls.minAzimuthAngle = 0.12; controls.maxAzimuthAngle = 1.42;
  controls.enableZoom = false; controls.minDistance = 0; controls.maxDistance = Infinity;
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
canvas.addEventListener('pointerleave', function () { label.hidden = true; hovered = null; if (mode === 'room') outline.selectedObjects = []; });
canvas.addEventListener('pointerup', function (e) {
  if (!downAt || mode !== 'room') return;
  const moved = Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]); downAt = null;
  if (moved > 6) return;
  const o = pick(e.clientX, e.clientY);
  if (o && SB.club.onPick) SB.club.onPick(o.userData.section, o.userData.npc || null);
});
canvas.addEventListener('wheel', function (e) {
  if (mode !== 'room' || tween || inworld.kind) return;
  e.preventDefault();
  const k = e.ctrlKey ? e.deltaY * 0.01 : e.deltaY * 0.0018;
  const dir = camera.position.clone().sub(controls.target);
  const dist = Math.min(15, Math.max(5.5, dir.length() * (1 + k)));
  camera.position.copy(controls.target).addScaledVector(dir.normalize(), dist);
}, { passive: false });

/* ------------------------------------------------------------------ */
/* seats: walking round the table, sitting down, the seated camera     */
/* ------------------------------------------------------------------ */
let seatedKeys = [];
function seatFacing(key) { const p = TBL.SEATS[key].pos; return Math.atan2(-p[0], -p[1]); }
function sitSpot(key) { const p = TBL.SEATS[key].pos, len = Math.hypot(p[0], p[1]); return [p[0] - p[0] / len * 0.05, 0.2 + p[1] - p[1] / len * 0.05]; }
const RING = { a: TBL.A + 1.3, b: TBL.B + 1.3 };
function ringAt(a) { return [Math.cos(a) * RING.a, 0.2 + Math.sin(a) * RING.b]; }
function ringPath(from, key) {
  const a0 = Math.atan2((from[1] - 0.2) / RING.b, from[0] / RING.a), a1 = TBL.SEATS[key].th;
  let d = a1 - a0; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2;
  const steps = Math.max(1, Math.ceil(Math.abs(d) / 0.35)), path = [];
  for (let i = 0; i <= steps; i++) path.push(ringAt(a0 + d * i / steps));
  path.push(sitSpot(key));
  return path;
}
const SEAT_FIT = { pitchWide: 0.92, pitchTall: 1.2, chestY: 0.95, fov: 42 };
function hudInsets() { return { top: 72, bottom: Math.round(Math.min(205, Math.max(150, innerHeight * 0.21))) }; }
function fitSeatView() {
  const ins = hudInsets(), W = innerWidth, Hh = innerHeight;
  camera.fov = SEAT_FIT.fov;
  camera.setViewOffset(W, Hh, 0, (ins.bottom - ins.top) / 2, W, Hh); camera.updateProjectionMatrix();
  const T = new THREE.Vector3(0, TBL.TOP, 0.2 + 0.1);
  const pitch = W / Hh < 1 ? SEAT_FIT.pitchTall : SEAT_FIT.pitchWide;
  const dir = new THREE.Vector3(0, Math.sin(pitch), Math.cos(pitch));
  table.updateMatrixWorld(true);
  const pts = gameBoard.fitPoints().map(function (p) { return table.localToWorld(p.clone()); });
  // keep the regulars across the table in view (at least their upper bodies)
  seatedKeys.slice(1).forEach(function (k) { if (k === 'W' || k === 'E') return; const p = sitSpot(k); pts.push(new THREE.Vector3(p[0], SEAT_FIT.chestY, p[1])); });
  const v = new THREE.Vector3();
  let lo = 1.2, hi = 16;
  for (let it = 0; it < 24; it++) {
    const mid = (lo + hi) / 2;
    camera.position.copy(T).addScaledVector(dir, mid); camera.lookAt(T); camera.updateMatrixWorld();
    const ok = pts.every(function (p) {
      v.copy(p).project(camera);
      const x = (v.x + 1) / 2 * W, y = (1 - v.y) / 2 * Hh;
      return v.z < 1 && x > 10 && x < W - 10 && y > ins.top + 4 && y < Hh - ins.bottom - 4;
    });
    if (ok) hi = mid; else lo = mid;
  }
  return { pos: T.clone().addScaledVector(dir, hi), tgt: T };
}
function seatedControls(v) {
  controls.target.copy(v.tgt);
  const sph = new THREE.Spherical().setFromVector3(v.pos.clone().sub(v.tgt));
  controls.minAzimuthAngle = sph.theta - 0.5; controls.maxAzimuthAngle = sph.theta + 0.5;
  controls.minPolarAngle = Math.max(0.12, sph.phi - 0.4); controls.maxPolarAngle = Math.min(1.2, sph.phi + 0.3);
  controls.enableZoom = true; controls.minDistance = sph.radius * 0.55; controls.maxDistance = sph.radius * 1.12;
  controls.enabled = true; controls.update();
}

/* ------------------------------------------------------------------ */
/* HTML that follows the 3D table: hit buttons and seat tags           */
/* ------------------------------------------------------------------ */
const tagV = new THREE.Vector3();
function placeHtml() {
  const W = innerWidth, Hh = innerHeight;
  const els = document.querySelectorAll('[data-anchor]');
  for (let i = 0; i < els.length; i++) {
    const el = els[i], r = gameBoard.rectOf(el.getAttribute('data-anchor'), camera, W, Hh);
    if (!r) { el.style.display = 'none'; continue; }
    el.style.display = ''; el.style.left = (r.x - 4) + 'px'; el.style.top = (r.y - 4) + 'px'; el.style.width = (r.w + 8) + 'px'; el.style.height = (r.h + 8) + 'px';
  }
  const tags = document.querySelectorAll('[data-seat-tag]');
  for (let j = 0; j < tags.length; j++) {
    const el = tags[j], n = npcs.find(function (x) { return x.seatPid === +el.getAttribute('data-seat-tag'); });
    if (!n || !n.seatKey) { el.style.display = 'none'; continue; }
    // a name plate on the table edge in front of each regular
    const sp = TBL.SEATS[n.seatKey].pos, len = Math.hypot(sp[0], sp[1]), k = (len - 0.4) / len;
    tagV.set(sp[0] * k, TBL.TOP, 0.2 + sp[1] * k).project(camera);
    const ty = Math.max(96, Math.min(Hh - 60, (1 - tagV.y) / 2 * Hh)), tx = Math.max(80, Math.min(W - 80, (tagV.x + 1) / 2 * W));
    el.style.display = ''; el.style.transform = 'translate(' + tx + 'px,' + ty + 'px) translate(-50%,-50%)';
  }
}

/* ------------------------------------------------------------------ */
/* frame loop                                                          */
/* ------------------------------------------------------------------ */
function turnTo(n, yaw, dt) {
  let d = yaw - n.grp.rotation.y; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2;
  n.grp.rotation.y += d * Math.min(1, dt * 6);
}
let last = performance.now(), ready = false, tvAcc = 0;
function step(now) {
  requestAnimationFrame(step);
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (paused || document.hidden) return;

  if (tween) {
    const k = Math.min(1, (now - tween.start) / tween.dur), e = ease(k);
    camera.position.lerpVectors(tween.p0, tween.p1, e);
    controls.target.lerpVectors(tween.t0, tween.t1, e);
    if (k >= 1) { const d = tween.done; tween = null; if (mode === 'room' && !inworld.kind) controls.enabled = true; if (d) d(); }
  }
  if (!tween && controls.enabled) controls.update(); else camera.lookAt(controls.target);

  // the regulars
  const rm = reduceMotion();
  npcs.forEach(function (n) {
    const p = n.grp.position;
    if (n.path && n.path.length) {
      const tg = n.path[0], dx = tg[0] - p.x, dz = tg[1] - p.z, dist = Math.hypot(dx, dz);
      const v = n.speed * dt * (rm ? 80 : 1);
      if (dist <= v) {
        p.x = tg[0]; p.z = tg[1]; n.path.shift();
        if (!n.path.length) { n.idleUntil = now + 2500 + Math.random() * 5000; n.ch.setPose(n.seatKey ? 'sit' : 'idle'); n.speed = n.baseSpeed || n.speed; if (n.after) { const f = n.after; n.after = null; f(); } }
      } else { p.x += dx / dist * v; p.z += dz / dist * v; n.ch.setPose('walk'); turnTo(n, Math.atan2(dx, dz), dt); }
    } else if (n.seatKey) {
      turnTo(n, seatFacing(n.seatKey), dt);
    } else {
      if ((mode === 'room' || mode === 'seated') && now > n.idleUntil && n !== focusNpc) {
        const opts = WAYPOINTS.map(function (w, i) { return i; }).filter(function (i) {
          if (mode === 'seated' && WAYPOINTS[i][1] > 2.5 && Math.abs(WAYPOINTS[i][0]) < 2.6) return false;
          if (inworld.sight && inSight(WAYPOINTS[i][0], WAYPOINTS[i][1])) return false;
          return i !== n.wp && clearOfTable([p.x, p.z], WAYPOINTS[i]) && !npcs.some(function (o) { return o !== n && o.wp === i; });
        });
        if (opts.length) { n.wp = opts[Math.floor(Math.random() * opts.length)]; n.path = [WAYPOINTS[n.wp].slice()]; }
        else n.idleUntil = now + 2000;
      }
      if (mode === 'room' || n === focusNpc) turnTo(n, Math.atan2(camera.position.x - p.x, camera.position.z - p.z), dt * 0.5);
    }
    n.ch.update(dt, now);
    // bubble
    const b = n.bubble;
    const showB = now < n.sayUntil && ((mode === 'room' && !SB.club.panelOpen) || (mode === 'seated' && n.seatKey));
    if (showB) {
      const v3 = new THREE.Vector3(p.x, n.seatKey ? 1.72 : 1.85, p.z).project(camera);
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

  gameBoard.update(dt, now);
  if (mode === 'seated' || mode === 'seating') placeHtml();

  // phone ringing
  if (ringing && !rm) { const w = Math.sin(now / 38) * (Math.sin(now / 600) > 0 ? 1 : 0); tel.rotation.z = w * 0.06; handset.position.y = 0.16 + Math.max(0, w) * 0.02; }
  else { tel.rotation.z = 0; handset.position.y = 0.16; }
  // tv ticker
  const tvOn = SB.tvPlayer && SB.tvPlayer.active;
  tvAcc += dt * 1000; if (tvAcc > (tvOn ? 33 : 70)) { tvAcc = 0; if (!tvOn) tickerX += rm ? 0 : 6; redraw(tvTex); }
  showcase.update(now);
  if (inworld.kind && mode === 'room') placeRoomHtml();
  // dust drift
  if (!rm) { const a = dust.geometry.attributes.position; for (let i = 0; i < dustN; i++) { let y = a.getY(i) + dt * 0.05; if (y > 3) y = 0.9; a.setY(i, y); } a.needsUpdate = true; }

  composer.render();
  if (!ready) { ready = true; window.__clubReady = true; SB.club.ready = true; if (SB.app && SB.app.clubReady) SB.app.clubReady(); }
}

addEventListener('resize', function () {
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight); composer.setSize(innerWidth, innerHeight);
  bloom.setSize(innerWidth, innerHeight); outline.setSize(innerWidth, innerHeight);
  if (mode === 'seated' && !tween) { const v = fitSeatView(); camera.position.copy(v.pos); seatedControls(v); }
  if (mode === 'room' && inworld.kind && !tween) { const v = inworldView(inworld.kind); if (v) { camera.position.copy(v.pos); controls.target.copy(v.tgt); } }
});

/* ------------------------------------------------------------------ */
/* public API                                                          */
/* ------------------------------------------------------------------ */
function npcById(id) { return npcs.find(function (x) { return x.id === id; }); }
let lastSync = null;
SB.club = {
  ready: false, failed: false, panelOpen: false, onPick: null,
  sections: ['about', 'tricks', 'victims', 'defenses', 'why', 'call', 'rules', 'notes', 'print', 'play'],
  focus: function (id, npcId) {
    paused = false;
    if (id === 'npc') {
      const n = npcById(npcId);
      if (!n) return;
      focusNpc = n; n.path = null; n.idleUntil = Infinity; n.ch.setPose('idle');
      const v = npcView(n);
      // regulars standing between the camera and the one you chose step aside
      const b2 = new THREE.Vector2(n.grp.position.x, n.grp.position.z), c2 = new THREE.Vector2(v.pos.x, v.pos.z);
      const toN = b2.clone().sub(c2), dN = toN.length(); toN.normalize();
      npcs.forEach(function (o) {
        if (o === n || o.seatKey) return;
        const p2 = new THREE.Vector2(o.grp.position.x, o.grp.position.z), toO = p2.clone().sub(c2), dO = toO.length();
        if (dO < dN + 0.6 && toO.normalize().dot(toN) > 0.82) {
          let far = null, best = -1;
          WAYPOINTS.forEach(function (w, i) { const d = new THREE.Vector2(w[0], w[1]).distanceTo(b2); if (d > best && clearOfTable([o.grp.position.x, o.grp.position.z], w)) { best = d; far = i; } });
          if (far != null) { o.wp = far; o.path = [WAYPOINTS[far].slice()]; o.speed = Math.max(o.speed, 1.1); }
        }
      });
      tweenCam(v, 1300);
      say(n, L(n.s.quote), 6000);
      return;
    }
    focusNpc = null;
    if (INWORLD.indexOf(id) >= 0) { SB.club.inworld.enter(id); return; }
    if (inworld.kind) SB.club.inworld.leave();
    const v = sectionView(id); if (v) tweenCam(v, 1500);
  },
  home: function () {
    paused = false;
    if (focusNpc) { focusNpc.idleUntil = performance.now() + 1500; focusNpc = null; }
    if (inworld.kind) SB.club.inworld.leave();
    tweenCam(HOME, 1300);
  },
  /* in-world sections: look closely at things in the room instead of a side panel */
  inworld: {
    kinds: ['victims', 'defenses', 'tricks', 'why', 'rules', 'notes'],
    enter: function (kind) {
      paused = false; outline.selectedObjects = []; label.hidden = true;
      if (inworld.kind && inworld.kind !== kind) SB.club.inworld.leave(true);
      inworld.kind = kind;
      const v = inworldView(kind); if (v) { clearSightline(v); tweenCam(v, 1400); }
      if (kind === 'why' && SB.tvPlayer) SB.tvPlayer.start();
    },
    leave: function (quiet) {
      if (inworld.kind === 'why' && SB.tvPlayer) { SB.tvPlayer.stop(); redraw(tvTex); }
      showcase.putAway(); inworld.kind = null; inworld.sight = null; outline.selectedObjects = [];
    },
    refit: function () { const v = inworld.kind && inworldView(inworld.kind); if (v) tweenCam(v, 500); },
    pick: function (key, rectFn, opts) { outline.selectedObjects = []; showcase.pick(key, rectFn, opts); },
    drop: function (done) { showcase.drop(done); },
    openBook: function (kind, rectFn, onOpen) { showcase.openBook(kind, rectFn, onOpen); },
    closeBook: function (kind, done) { showcase.closeBook(kind, done); },
    hover: function (key) { const it = key && showcase.items[key]; outline.selectedObjects = it && !showcase.busy() ? [it.obj] : []; }
  },
  /* sit down at the table: game.players[0] is you, the others are regulars (p.npc) */
  sit: function (game, done) {
    paused = false; mode = 'seating'; outline.selectedObjects = []; label.hidden = true; controls.enabled = false; focusNpc = null;
    npcs.forEach(function (n) { n.bubble.classList.remove('bubble--on'); });
    const bots = game.players.slice(1);
    const keys = TBL.LAYOUTS[bots.length] || [];
    seatedKeys = ['S'].concat(keys);
    gameBoard.layout(game.players, keys);
    gameBoard.resetSnap(); gameBoard.sync(game, null); lastSync = game;
    chairs.S.visible = false; lamp.visible = false; lampLight.intensity = 10; bloom.strength = 0.3;
    bots.forEach(function (p, i) {
      const n = npcById(p.npc); if (!n) return;
      n.seatKey = keys[i]; n.seatPid = p.id; n.baseSpeed = n.baseSpeed || n.speed; n.speed = 2.6; n.after = null;
      if (reduceMotion()) { const s = sitSpot(keys[i]); n.grp.position.set(s[0], 0, s[1]); n.path = null; n.ch.setPose('sit'); n.grp.rotation.y = seatFacing(keys[i]); return; }
      n.path = ringPath([n.grp.position.x, n.grp.position.z], keys[i]);
    });
    // regulars who are not playing step away from the chairs
    npcs.forEach(function (n) { if (!n.seatKey && insideTable(n.grp.position.x, n.grp.position.z)) { n.path = [ringAt(Math.atan2(n.grp.position.z - 0.2, n.grp.position.x))]; } });
    const v = fitSeatView();
    camera.clearViewOffset(); camera.updateProjectionMatrix();
    tweenCam(v, 2200, function () {
      fitSeatView(); mode = 'seated'; seatedControls(v);
      if (done) done();
    });
    camera.setViewOffset(innerWidth, innerHeight, 0, (hudInsets().bottom - hudInsets().top) / 2, innerWidth, innerHeight); camera.updateProjectionMatrix();
    setTimeout(function () {
      npcs.forEach(function (n) { if (n.seatKey && n.path && n.path.length) { const s = sitSpot(n.seatKey); n.path = null; n.grp.position.set(s[0], 0, s[1]); n.ch.setPose('sit'); n.speed = n.baseSpeed; } });
    }, reduceMotion() ? 10 : 5200);
  },
  stand: function () {
    paused = false; mode = 'room'; outline.selectedObjects = [];
    chairs.S.visible = true; lamp.visible = true; lampLight.intensity = 13; bloom.strength = 0.55;
    npcs.forEach(function (n) {
      if (n.seatKey) { const out = ringAt(TBL.SEATS[n.seatKey].th); n.path = [out]; n.ch.setPose('walk'); }
      n.seatKey = null; n.seatPid = null; n.idleUntil = performance.now() + 500 + Math.random() * 2500;
    });
    seatedKeys = [];
    gameBoard.layout([], []); gameBoard.idle(); lastSync = null;
    roomControls();
    tweenCam(HOME, 1600);
  },
  /* the game changed: move chips and cards */
  sync: function (game, ui) { if (mode === 'seated' || mode === 'seating') { gameBoard.sync(game, ui); lastSync = game; } },
  say: function (npcId, text, ms) { const n = npcById(npcId); if (n) say(n, text, ms || 4200); },
  react: function (npcId, kind, ms) { const n = npcById(npcId); if (n) n.ch.react(kind, ms); },
  hover: function (anchorId) {
    if (mode !== 'seated') return;
    const o = gameBoard.hoverObject(anchorId);
    outline.selectedObjects = !o ? [] : Array.isArray(o) ? o.filter(Boolean) : [o];
  },
  refit: function () { if (mode === 'seated') { const v = fitSeatView(); tweenCam(v, 600, function () { seatedControls(v); }); } },
  pause: function (b) { paused = !!b; },
  ring: function (b) { ringing = !!b; },
  relabel: function () { textTextures.forEach(redraw); },
  board: gameBoard,
  sayAll: function (text) { npcs.forEach(function (n) { say(n, text, 3000); }); },
  regulars: function () { return npcs.map(function (n) { return n.id; }); }
};
gameBoard.idle();
if (SB.app && SB.app.subscribe) SB.app.subscribe(function (s) { if (s.game && (mode === 'seated' || mode === 'seating') && s.route === 'game') { gameBoard.sync(s.game, s.ui); lastSync = s.game; } });

if (document.fonts && document.fonts.load) {
  Promise.all([document.fonts.load('800 64px "Bricolage Grotesque"'), document.fonts.load('bold 30px "Atkinson Hyperlegible Next"')]).then(function () { SB.club.relabel(); redraw(signTex); redraw(tvTex); });
}
requestAnimationFrame(step);
