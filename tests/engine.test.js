/* Run: node --test tests/ */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('path');

require(path.join(__dirname, '../js/core/data.js'));
require(path.join(__dirname, '../js/core/engine.js'));
require(path.join(__dirname, '../js/core/bots.js'));
const { data: D, engine: E, bots: B } = globalThis.SB;

function newGame(n = 4, extra = {}) {
  const players = [];
  for (let i = 0; i < n; i++) players.push({ name: 'P' + i, type: i === 0 ? 'human' : 'bot', level: 'normal', lastScam: i === 0 ? 0 : 3 });
  return E.createGame(Object.assign({ players, seed: 12345 }, extra));
}
function step(s, a) { return E.apply(s, a).state; }

function checkInvariants(s) {
  // chips are conserved
  D.TACTIC_IDS.forEach((t) => {
    let total = s.supply[t];
    s.players.forEach((p) => (total += p.chips[t]));
    if (s.pending && s.pending.paid[t]) total += s.pending.paid[t];
    assert.equal(total, E.SUPPLY_PER_TACTIC, 'chips conserved for ' + t);
  });
  // victims are conserved
  const all = s.active.filter(Boolean).concat(s.victimDeck);
  s.players.forEach((p) => all.push(...p.victims));
  assert.equal(new Set(all).size, 18, 'victims conserved');
  assert.equal(all.length, 18, 'no duplicated victims');
  // defense cards are conserved
  const defs = s.players.map((p) => p.defense).concat(s.defenseDeck, s.defenseDiscard);
  assert.equal(new Set(defs).size, 10, 'defense cards conserved');
  assert.equal(defs.length, 10);
}

test('content: 10 tactics, 18 victims, 10 defenses, 6 scammers, all bilingual', () => {
  assert.equal(D.TACTICS.length, 10);
  assert.equal(D.VICTIMS.length, 18);
  assert.equal(D.DEFENSES.length, 10);
  assert.equal(D.SCAMMERS.length, 6);
  const total = D.VICTIMS.reduce((n, v) => n + v.score, 0);
  assert.equal(total, 46);
  // every tactic is countered by exactly one defense card
  D.TACTIC_IDS.forEach((t) => {
    assert.equal(D.DEFENSES.filter((d) => d.counters === t).length, 1, t);
    assert.equal(D.defenseFor(t).id, D.tactic[t].defense, 'tactic.defense matches card for ' + t);
  });
  const textFields = (o, keys) => keys.forEach((k) => { assert.ok(o[k].en, o.id + '.' + k + '.en'); assert.ok(o[k].zh, o.id + '.' + k + '.zh'); });
  D.VICTIMS.forEach((v) => { textFields(v, ['name', 'quote', 'trait', 'desc', 'because', 'real']); Object.keys(v.needs).forEach((t) => assert.ok(D.tactic[t], t)); });
  D.TACTICS.forEach((t) => textFields(t, ['name', 'short', 'example', 'todo']));
  D.DEFENSES.forEach((d) => textFields(d, ['name', 'tip', 'desc']));
  D.SCAMMERS.forEach((s) => { textFields(s, ['name', 'quote', 'style', 'real']); assert.equal(s.tactics.length, 2); });
});

test('setup follows the rules', () => {
  const s = newGame(4);
  assert.equal(s.active.length, 5);
  assert.equal(s.victimDeck.length, 13);
  assert.equal(s.defenseDeck.length, 6);
  assert.equal(s.current, 0, 'most recent scam message goes first');
  s.players.forEach((p) => { assert.ok(D.scammer[p.scammer]); assert.ok(D.defense[p.defense]); assert.equal(E.chipTotal(p.chips), 0); });
  assert.equal(new Set(s.players.map((p) => p.scammer)).size, 4, 'scammer cards are unique');
  checkInvariants(s);
});

test('collect 3 different / 2 matching', () => {
  let s = newGame(3);
  assert.throws(() => E.apply(s, { type: 'collectDifferent', player: 0, tactics: ['fear', 'fear', 'urgency'] }), /not-different/);
  assert.throws(() => E.apply(s, { type: 'collectDifferent', player: 0, tactics: ['fear', 'urgency'] }), /pick-3/);
  assert.throws(() => E.apply(s, { type: 'collectDifferent', player: 1, tactics: ['fear', 'urgency', 'secrecy'] }), /not-your-turn/);
  s = step(s, { type: 'collectDifferent', player: 0, tactics: ['fear', 'urgency', 'secrecy'] });
  assert.equal(s.players[0].chips.fear, 1);
  assert.equal(s.supply.fear, E.SUPPLY_PER_TACTIC - 1);
  assert.equal(s.current, 1);
  s = step(s, { type: 'collectSame', player: 1, tactic: 'flattery' });
  assert.equal(s.players[1].chips.flattery, 2);
  // "only if at least 2 of that chip are available"
  s.supply.authority = 1;
  assert.throws(() => E.apply(s, { type: 'collectSame', player: 2, tactic: 'authority' }), /need-two/);
  checkInvariants(Object.assign({}, s, { supply: Object.assign({}, s.supply, { authority: s.supply.authority + 6 }) }));
});

test('10-chip limit forces returning extras', () => {
  let s = newGame(2);
  s.players[0].chips = Object.assign(E.emptyChips(), { fear: 4, urgency: 3, secrecy: 3 });
  D.TACTIC_IDS.forEach((t) => (s.supply[t] = E.SUPPLY_PER_TACTIC - s.players[0].chips[t]));
  const r = E.apply(s, { type: 'collectDifferent', player: 0, tactics: ['flattery', 'authority', 'scarcity'] });
  s = r.state;
  assert.equal(s.phase, 'discard');
  assert.ok(r.events.some((e) => e.type === 'mustReturn' && e.count === 3));
  assert.throws(() => E.apply(s, { type: 'returnChips', player: 0, chips: { fear: 2 } }), /return-3/);
  s = step(s, { type: 'returnChips', player: 0, chips: { fear: 2, scarcity: 1 } });
  assert.equal(E.chipTotal(s.players[0].chips), 10);
  assert.equal(s.phase, 'action');
  assert.equal(s.current, 1);
  checkInvariants(s);
});

function rig(s, pid, scammer, defenseByPlayer, slot0) {
  // put a known victim in slot 0 and give known cards
  const vid = slot0;
  const at = s.active.indexOf(vid);
  if (at >= 0) s.active[at] = s.active[0];
  else { const di = s.victimDeck.indexOf(vid); s.victimDeck[di] = s.active[0]; }
  s.active[0] = vid;
  // scammer cards
  const curOwner = s.players.find((p) => p.scammer === scammer);
  if (curOwner) curOwner.scammer = s.players[pid].scammer;
  s.players[pid].scammer = scammer;
  // defense cards: swap into hands from wherever they are
  Object.keys(defenseByPlayer).forEach((k) => {
    const want = defenseByPlayer[k];
    const holder = s.players.find((p) => p.defense === want);
    if (holder) { holder.defense = s.players[k].defense; }
    else { const i = s.defenseDeck.indexOf(want); s.defenseDeck[i] = s.players[k].defense; }
    s.players[k].defense = want;
  });
  return s;
}

test('scammer card tactics are permanent and free (rules example: Ana vs Lonely Lizard)', () => {
  let s = newGame(2);
  s = rig(s, 0, 'perfect-lover-alex', { 1: 'fact-check' }, 'lonely-lizard');
  // Alex has False Identity + Flattery → Lonely Lizard costs nothing
  const c = E.costFor(s, 0, 'lonely-lizard');
  assert.equal(c.affordable, true);
  assert.equal(c.payTotal, 0);
  s = rig(s, 0, 'sagi-sushi', { 1: 'fact-check' }, 'lonely-lizard');
  // Sagi-Sushi has False Identity → needs 1 Flattery chip
  const c2 = E.costFor(s, 0, 'lonely-lizard');
  assert.deepEqual(c2.missing, { flattery: 1 });
  s.players[0].chips.flattery = 1; s.supply.flattery -= 1;
  assert.equal(E.costFor(s, 0, 'lonely-lizard').affordable, true);
  checkInvariants(s);
});

test('blocked scam: victim to bottom, refill, chips returned, defender draws new card', () => {
  let s = newGame(2);
  s = rig(s, 0, 'sagi-sushi', { 1: 'verify-identity' }, 'lonely-lizard');
  s.players[0].chips.flattery = 1; s.supply.flattery -= 1;
  const deckBefore = s.victimDeck.slice();
  let r = E.apply(s, { type: 'attempt', player: 0, slot: 0 });
  s = r.state;
  assert.equal(s.phase, 'defense');
  assert.deepEqual(s.pending.tactics.sort(), ['falseIdentity', 'flattery']);
  assert.equal(E.currentDefender(s), 1);
  assert.equal(E.blockableTactic(s, 1), 'falseIdentity');
  r = E.apply(s, { type: 'defend', player: 1, block: true });
  s = r.state;
  const ev = r.events.find((e) => e.type === 'blocked');
  assert.ok(ev);
  assert.equal(ev.tactic, 'falseIdentity');
  assert.equal(s.victimDeck[s.victimDeck.length - 1], 'lonely-lizard', 'victim at the bottom of the pile');
  assert.equal(s.active[0], deckBefore[0], 'slot refilled from the top');
  assert.equal(s.players[0].chips.flattery, 0, 'attacker loses the chips used');
  assert.equal(s.supply.flattery, E.SUPPLY_PER_TACTIC, 'chips returned to supply');
  assert.notEqual(s.players[1].defense, 'verify-identity', 'defender drew a new card');
  assert.ok(s.defenseDiscard.includes('verify-identity'));
  assert.equal(s.players[0].score, 0);
  assert.equal(s.current, 1, 'attacker turn is over');
  assert.equal(s.players[0].scammerRevealed, true, 'scammer card revealed once its tactic is used');
  checkInvariants(s);
});

test('successful scam scores the victim; wrong defense card cannot block', () => {
  let s = newGame(3);
  s = rig(s, 0, 'officer-whang', { 1: 'fact-check', 2: 'report-block' }, 'paranoid-pigeon');
  let r = E.apply(s, { type: 'attempt', player: 0, slot: 0 });
  s = r.state;
  // player 1 tries to block with a card that does not match → mismatch counts as a pass
  r = E.apply(s, { type: 'defend', player: 1, block: true });
  s = r.state;
  assert.ok(r.events.some((e) => e.type === 'blockMismatch'));
  assert.equal(s.players[1].stats.mismatchBlocks, 1);
  r = E.apply(s, { type: 'defend', player: 2, block: false });
  s = r.state;
  const ev = r.events.find((e) => e.type === 'scammed');
  assert.ok(ev);
  assert.equal(s.players[0].score, 1);
  assert.deepEqual(s.players[0].victims, ['paranoid-pigeon']);
  assert.equal(s.active.length, 5);
  assert.ok(s.active.every(Boolean));
  checkInvariants(s);
});

test('club regulars keep their own Scammer Card; others are dealt from the rest', () => {
  const players = [{ name: 'You', type: 'human', lastScam: 0 }, { name: 'Officer Whang', type: 'bot', scammer: 'officer-whang' }, { name: 'Alex', type: 'bot', scammer: 'perfect-lover-alex' }];
  for (let seed = 1; seed < 30; seed++) {
    const s = E.createGame({ players, seed });
    assert.equal(s.players[1].scammer, 'officer-whang');
    assert.equal(s.players[2].scammer, 'perfect-lover-alex');
    assert.ok(!['officer-whang', 'perfect-lover-alex'].includes(s.players[0].scammer));
    assert.equal(s.players[1].scammerRevealed, true);
    assert.equal(s.players[0].scammerRevealed, false);
  }
});

test('humans are asked to defend before bots', () => {
  const players = [
    { name: 'Bot A', type: 'bot', lastScam: 0 }, { name: 'Bot B', type: 'bot', lastScam: 4 },
    { name: 'Human', type: 'human', lastScam: 4 }, { name: 'Bot C', type: 'bot', lastScam: 4 }];
  let s = E.createGame({ players, seed: 7 });
  s = rig(s, 0, 'officer-whang', {}, 'paranoid-pigeon');
  s = step(s, { type: 'attempt', player: 0, slot: 0 });
  assert.deepEqual(s.pending.order, [2, 1, 3]);
  const s2 = E.createGame({ players, seed: 7, humansDefendFirst: false });
  const s3 = step(rig(s2, 0, 'officer-whang', {}, 'paranoid-pigeon'), { type: 'attempt', player: 0, slot: 0 });
  assert.deepEqual(s3.pending.order, [1, 2, 3], 'clockwise order when disabled');
});

test('reaching the target score wins immediately', () => {
  let s = newGame(2, { targetScore: 3 });
  s = rig(s, 0, 'officer-whang', { 1: 'fact-check' }, 'paranoid-pigeon');
  s.players[0].score = 2;
  s = step(s, { type: 'attempt', player: 0, slot: 0 });
  s = step(s, { type: 'defend', player: 1, block: false });
  assert.equal(s.phase, 'over');
  assert.deepEqual(s.winners, [0]);
});

test('end-of-round trading: validation and limits', () => {
  let s = newGame(2);
  s = step(s, { type: 'collectDifferent', player: 0, tactics: ['fear', 'urgency', 'secrecy'] });
  s = step(s, { type: 'collectDifferent', player: 1, tactics: ['flattery', 'authority', 'scarcity'] });
  assert.equal(s.phase, 'trade');
  assert.throws(() => E.apply(s, { type: 'proposeTrade', player: 0, to: 1, give: { flattery: 1 }, get: {} }), /not-owned/);
  s = step(s, { type: 'proposeTrade', player: 0, to: 1, give: { fear: 1 }, get: { flattery: 1 } });
  assert.throws(() => E.apply(s, { type: 'respondTrade', player: 0, accept: true }), /not-your-offer/);
  s = step(s, { type: 'respondTrade', player: 1, accept: true });
  assert.equal(s.players[0].chips.flattery, 1);
  assert.equal(s.players[1].chips.fear, 1);
  // over-limit trades are refused
  s.players[0].chips = Object.assign(E.emptyChips(), { fear: 10 });
  D.TACTIC_IDS.forEach((t) => (s.supply[t] = E.SUPPLY_PER_TACTIC - s.players[0].chips[t] - s.players[1].chips[t]));
  s.supply.fear = 0; s.players[1].chips.fear = 0;
  assert.equal(E.validateTrade(s, 1, 0, { authority: 1 }, {}), 'over-limit');
  s = step(s, { type: 'endTrade', player: 0 });
  assert.equal(s.phase, 'action');
});

test('bots: evaluateTrade refuses to hand a rival the win', () => {
  let s = newGame(2, { targetScore: 3 });
  s = rig(s, 0, 'sagi-sushi', {}, 'lonely-lizard');
  s.players[0].score = 2;
  s.players[1].chips.flattery = 2; s.supply.flattery -= 2;
  s.players[0].chips.fear = 1; s.supply.fear -= 1;
  const verdict = B.evaluateTrade(s, 1, { from: 0, to: 1, give: { fear: 1 }, get: { flattery: 1 } });
  assert.equal(verdict.accept, false);
  assert.equal(verdict.reason, 'winning');
});

function playOut(seed, n, level, target) {
  const players = [];
  for (let i = 0; i < n; i++) players.push({ name: 'B' + i, type: 'bot', level, lastScam: i % 5 });
  let s = E.createGame({ players, seed, targetScore: target });
  let guard = 0;
  while (s.phase !== 'over' && guard++ < 5000) {
    let a;
    if (s.phase === 'defense') { const d = E.currentDefender(s); a = { type: 'defend', player: d, block: B.decideBlock(s, d) }; }
    else if (s.phase === 'trade') a = { type: 'endTrade', player: 0 };
    else a = B.chooseAction(s, s.current);
    s = E.apply(s, a).state;
    checkInvariants(s);
  }
  return { s, guard };
}

test('hundreds of simulated bot games always finish and conserve every piece', () => {
  const summary = {};
  let games = 0;
  for (const level of ['easy', 'normal', 'clever']) {
    for (let n = 2; n <= 5; n++) {
      let rounds = 0, ends = {};
      for (let k = 0; k < 25; k++) {
        const { s } = playOut(1000 + k * 97 + n * 13, n, level, 10);
        assert.equal(s.phase, 'over', `game ended (${level}, ${n}p)`);
        rounds += s.round; ends[s.endReason] = (ends[s.endReason] || 0) + 1; games++;
      }
      summary[`${level}-${n}p`] = { avgRounds: +(rounds / 25).toFixed(1), ends };
    }
  }
  console.log('simulated', games, 'games', JSON.stringify(summary));
});
