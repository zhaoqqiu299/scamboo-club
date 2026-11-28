// Capture real screenshots of the Scamboo Club for the onboarding video.
// Usage: LANG2=en|zh node capture.js
const { chromium } = require('playwright');
const fs = require('fs');
const LANG = process.env.LANG2 || 'en';
const OUT = __dirname + '/shots/' + LANG + '/';
fs.mkdirSync(OUT, { recursive: true });
const W = 1920, H = 1080;

(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  const rects = {};
  async function rect(sel) {
    return p.evaluate((s) => { const el = document.querySelector(s); if (!el) return null; const r = el.getBoundingClientRect(); return r.width ? { x: r.x, y: r.y, w: r.width, h: r.height } : null; }, sel);
  }
  async function shot(id, sels, wait) {
    await p.waitForTimeout(wait || 2500);
    await p.mouse.move(W - 4, H - 4);
    await p.evaluate(() => { const l = document.getElementById('hover-label'); if (l) l.hidden = true; });
    await p.screenshot({ path: OUT + id + '.png' });
    rects[id] = {};
    for (const [k, s] of Object.entries(sels || {})) rects[id][k] = await rect(s);
    console.log(id, JSON.stringify(rects[id]));
  }

  await p.goto('http://127.0.0.1:8766/', { timeout: 60000 });
  await p.waitForFunction(() => window.__clubReady === true, null, { timeout: 90000 });
  await p.evaluate((l) => SB.app.updateSettings({ lang: l, pace: 'step', tableView: '3d', textScale: 1, contrast: 'normal', coach: true }), LANG);
  await shot('enter', { go: '.enter__actions .btn--gold', quiet: '.enter__actions .btn:not(.btn--gold)', plain: '.enter__box > .btn--ghost' }, 3500);

  await p.evaluate(() => SB.app.enter(false));
  await shot('room', { menu: '#club-menu', play: '.play-cta', print: '.print-cta-btn', aa: '.topright .icon-btn' }, 6000);

  await p.evaluate(() => SB.app.openSection('victims'));
  await shot('board', { photo: '[data-room-anchor="victim:lonely-lizard"]', head: '.iw-head' }, 4500);
  await p.evaluate(() => document.querySelector('[data-room-anchor="victim:lonely-lizard"]').click());
  await shot('boardClose', { card: '.iw-card', photo: '.iw-photo', chips: '.iw-card .chip-list' }, 3500);
  await p.evaluate(() => { const b = [...document.querySelectorAll('.iw-card__nav button')].pop(); b && b.click(); });
  await p.waitForTimeout(1500);

  await p.evaluate(() => SB.app.openSection('defenses'));
  await p.waitForTimeout(3500);
  await p.evaluate(() => document.querySelector('[data-room-anchor="defense:slow-down"]').click());
  await shot('shieldClose', { card: '.iw-card', photo: '.iw-photo' }, 3500);
  await p.evaluate(() => { const b = [...document.querySelectorAll('.iw-card__nav button')].pop(); b && b.click(); });
  await p.waitForTimeout(1500);

  await p.evaluate(() => { SB.app.state.callIdx = 0; SB.app.openSection('call'); });
  await p.waitForTimeout(2500);
  for (let i = 0; i < 3; i++) { await p.evaluate(() => { const b = [...document.querySelectorAll('.panel button')].find(x => x.classList.contains('btn--cyan')); b && b.click(); }); await p.waitForTimeout(500); }
  await shot('call', { screen: '.call__screen', next: '.panel .btn--cyan' }, 1500);

  await p.evaluate(() => { SB.app.closeSection(); SB.app.set({ modal: { type: 'settings' } }); });
  await shot('settings', { modal: '.modal', size: '.modal fieldset', voice: '#s-voice-pick' }, 2500);
  await p.evaluate(() => SB.app.closeModal());

  await p.evaluate(() => { SB.app.state.invited = ['officer-whang', 'perfect-lover-alex', 'scamboo']; SB.app.openSection('play'); });
  await shot('seat', { regs: '.panel .reg-list', sit: '.panel .btn--block' }, 3500);

  await p.evaluate(() => SB.app.sitDown());
  await p.waitForFunction(() => SB.app.state.route === 'game', null, { timeout: 60000 });
  await shot('intro', { box: '.intro__box', steps: '.intro__steps', go: '[data-intro-go]' }, 4500);

  // your turn: pick three chips
  await p.evaluate(() => { const g = SB.app.state.game; g.current = 0; g.phase = 'action'; SB.app.startPlay(); });
  await p.waitForTimeout(2500);
  const picks = await p.evaluate(() => { const g = SB.app.state.game; const av = SB.engine.availableTactics(g).slice(0, 3); av.forEach(k => SB.app.toggleSel(k)); return av; });
  await shot('turn', { chip0: '[data-anchor="chip:' + picks[0] + '"]', chip1: '[data-anchor="chip:' + picks[1] + '"]', chip2: '[data-anchor="chip:' + picks[2] + '"]', coach: '.coach', take: '.coach .btn--gold', mat: '[data-anchor="myChips"]' }, 3500);
  await p.evaluate(() => SB.app.takeChips());
  await p.waitForTimeout(3500);
  await shot('taken', { mat: '[data-anchor="myChips"]', coach: '.coach' }, 1200);

  // a scam: you can afford the first victim
  await p.evaluate(() => {
    const g = SB.app.state.game; g.current = 0; g.phase = 'action';
    const v = SB.data.victim[g.active[0]]; Object.keys(v.needs).forEach(k => { const need = v.needs[k] - (g.players[0].chips[k] || 0); if (need > 0) { g.players[0].chips[k] = v.needs[k]; g.supply[k] = Math.max(0, g.supply[k] - need); } });
    SB.app.setMode('choose'); SB.app.emit();
  });
  await p.waitForTimeout(2500);
  await shot('ready', { victim: '[data-anchor="victim:0"]', coach: '.coach' }, 1500);
  await p.evaluate(() => SB.app.pickVictim(0));
  await shot('plan', { plan: '.act--plan', pitch: '.act--plan .btn--pink', victim: '[data-anchor="victim:0"]', say: '.act--plan .pitch' }, 2500);
  await p.evaluate(() => SB.app.setMode('choose'));

  // someone else tries a scam your Defense Card can stop
  await p.evaluate(() => {
    const g = SB.app.state.game, D = SB.data, me = g.players[0], counter = D.defense[me.defense].counters;
    let slot = g.active.findIndex(v => v && D.victim[v].needs[counter]);
    if (slot < 0) { const vid = D.VICTIMS.map(v => v.id).find(id => D.victim[id].needs[counter] && g.active.indexOf(id) < 0); g.victimDeck = g.victimDeck.filter(x => x !== vid); g.victimDeck.push(g.active[1]); g.active[1] = vid; slot = 1; }
    const bot = g.players[1], v = D.victim[g.active[slot]];
    Object.keys(v.needs).forEach(k => { bot.chips[k] = (bot.chips[k] || 0) + v.needs[k]; });
    g.current = 1; g.phase = 'action'; SB.app.state.ui.botThought = null; SB.app.state.ui.botReady = null;
    SB.app.dispatch({ type: 'attempt', player: 1, slot: slot });
  });
  await p.waitForFunction(() => SB.app.state.modal && SB.app.state.modal.type === 'defense', null, { timeout: 20000 }).catch(() => errs.push('no defense modal'));
  await shot('defense', { modal: '.modal', block: '.modal .btn--cyan', card: '.modal .mini--def' }, 2500);
  await p.evaluate(() => { SB.app.defenseChoice(true); });
  await p.waitForTimeout(800);
  await p.evaluate(() => { if (SB.app.state.modal && SB.app.state.modal.type === 'defense') SB.app.defenseConfirm(); });
  await p.waitForFunction(() => SB.app.state.modal && SB.app.state.modal.type === 'outcome', null, { timeout: 20000 }).catch(() => errs.push('no outcome'));
  await shot('outcome', { modal: '.modal', real: '.modal #rl-h', stamp: '.modal .stamp' }, 2500);
  await p.evaluate(() => SB.app.closeModal());

  // the end of a game, with the Print & Play kit
  await p.evaluate(() => { const g = SB.app.state.game; g.players[0].score = 6; g.players[0].victims = g.players[0].victims.length ? g.players[0].victims : [g.victimDeck[0]]; SB.app.endGameNow(); });
  await p.waitForTimeout(1200);
  await p.evaluate(() => { if (SB.app.state.modal) SB.app.closeModal(); });
  await p.waitForFunction(() => SB.app.state.route === 'over', null, { timeout: 20000 }).catch(() => errs.push('no over'));
  await p.waitForTimeout(2000);
  await p.evaluate(() => { const el = document.querySelector('.print-cta'); if (el) el.scrollIntoView({ block: 'center' }); });
  await shot('over', { print: '.print-cta', download: '.print-cta .btn--gold', again: '.over .btn--gold.btn--lg' }, 1500);

  fs.writeFileSync(OUT + 'rects.json', JSON.stringify(rects, null, 1));
  console.log(errs.join('\n') || 'no errors');
  await b.close();
})();
