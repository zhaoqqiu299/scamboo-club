// The 3D-printed chips' own drawings (assets/img/chips/*.svg) → transparent PNGs, for the card faces (tools/cards.py).
//   node tools/chip-png.js assets/img/chips <out>
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const [src, out] = process.argv.slice(2);
const ID = { 'authority': 'authority', 'false-identity': 'falseIdentity', 'fear': 'fear', 'flattery': 'flattery', 'money-reward': 'moneyReward',
  'reciprocity': 'reciprocity', 'scarcity': 'scarcity', 'secrecy': 'secrecy', 'social-proof': 'socialProof', 'urgency': 'urgency' };
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 640, height: 640 } });
  for (const [f, id] of Object.entries(ID)) {
    const svg = fs.readFileSync(path.join(src, f + '.svg'), 'utf8').replace(/width="\d+" height="\d+"/, 'width="640" height="640"');
    await p.setContent('<html><body style="margin:0;background:transparent">' + svg + '</body></html>');
    await p.screenshot({ path: path.join(out, id + '.png'), omitBackground: true, clip: { x: 0, y: 0, width: 640, height: 640 } });
  }
  await b.close(); console.log('ok');
})();
