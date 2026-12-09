// The Print & Play chip sheets: 50 paper chips (5 of each of the 10 tactics) with the 3D-printed chips' artwork.
//   FONTSRC=<folder with inter/package/files/*.woff2> OUT=<folder> node tools/kit-chips.js   → Scamboo_Print_Chips.pdf
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const SITE = process.env.SITE || path.join(__dirname, '..'), FONT = process.env.FONTSRC, OUT = process.env.OUT || '.';
const PER = 5;   // chips of each tactic in the box
const b64 = f => 'data:' + (f.endsWith('.woff2') ? 'font/woff2' : 'image/svg+xml') + ';base64,' + fs.readFileSync(f).toString('base64');
const css = `
@font-face { font-family: Bricolage; font-weight: 800; src: url(${b64(SITE + '/assets/fonts/bricolage-grotesque-latin-800-normal.woff2')}); }
@font-face { font-family: Inter; font-weight: 400; src: url(${b64(FONT + 'inter/package/files/inter-latin-400-normal.woff2')}); }
@font-face { font-family: Inter; font-weight: 700; src: url(${b64(FONT + 'inter/package/files/inter-latin-700-normal.woff2')}); }
@page { size: Letter; margin: 0; }
* { box-sizing: border-box; margin: 0; padding: 0; }
body { font-family: Inter, sans-serif; color: #1d2230; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
.page { width: 8.5in; height: 11in; padding: .5in .55in; position: relative; overflow: hidden; break-after: page; background: #fff; }
.head { background: #263248; color: #f5efe6; border-radius: 14px; padding: 12px 20px; }
.head h1 { font-family: Bricolage; font-weight: 800; font-size: 28px; line-height: 1; }
.head p { font-size: 13px; opacity: .85; margin-top: 4px; }
.foot { position: absolute; left: .55in; right: .55in; bottom: .32in; font-size: 9px; color: #8a8272; display: flex; justify-content: space-between; }
h3 { font-size: 11px; font-weight: 700; letter-spacing: .14em; text-transform: uppercase; color: #6d6352; margin: 7mm 0 2mm; display: flex; align-items: center; gap: 6px; }
h3 i { width: 10px; height: 10px; border-radius: 50%; display: inline-block; box-shadow: 0 0 0 1px #9a9080; }
.row { display: flex; gap: 1.6mm; }
.chip { width: 26mm; height: 26mm; border-radius: 50%; position: relative; }
.chip img { width: 108%; height: 108%; margin: -4%; display: block; }
.chip::after { content: ""; position: absolute; inset: -.5mm; border-radius: 50%; border: .2mm dashed #9a9080; }
`;
const TAC = [['authority', 'Authority', '#0072B2'], ['false-identity', 'False Identity', '#8E8E93'], ['fear', 'Fear', '#C12E1F'], ['flattery', 'Flattery', '#F7E6DE'], ['money-reward', 'Money Reward', '#F0E442'],
  ['reciprocity', 'Reciprocity', '#009E73'], ['scarcity', 'Scarcity', '#F2F2EE'], ['secrecy', 'Secrecy', '#2E2E34'], ['social-proof', 'Social Proof', '#0072B2'], ['urgency', 'Urgency', '#E69F00']];
function sheet(part) {
  return `<section class="page"><div class="head"><h1>Scamboo!</h1><p>Tactic chips · sheet ${part + 1} of 2 · ${PER} of each tactic · the 3D-printed chips' artwork · print at 100%, cut along the dashed circles</p></div>
  ${TAC.slice(part * 5, part * 5 + 5).map(([id, nm, c]) => `<h3><i style="background:${c}"></i>${nm}</h3><div class="row">${Array(PER).fill(`<div class="chip"><img src="${b64(SITE + '/assets/img/chips/' + id + '.svg')}" alt=""></div>`).join('')}</div>`).join('')}
  <div class="foot"><span>SCAMBOO! · Tactic chips (26 mm) · sheet ${part + 1} of 2</span><span>scamboo.rachelzhao.com</span></div></section>`;
}
(async () => {
  const b = await chromium.launch(); const p = await b.newPage();
  await p.setContent(`<!doctype html><html><head><meta charset="utf-8"><style>${css}</style></head><body>${sheet(0) + sheet(1)}</body></html>`, { waitUntil: 'load' });
  await p.evaluate(() => document.fonts.ready);
  await p.pdf({ path: path.join(OUT, 'Scamboo_Print_Chips.pdf'), format: 'Letter', printBackground: true, preferCSSPageSize: true });
  await b.close(); console.log('ok');
})();
