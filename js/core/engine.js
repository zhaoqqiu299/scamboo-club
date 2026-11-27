/*
 * Scamboo! Digital — rules engine.
 *
 * A pure, serializable state machine. The UI never changes game state directly:
 * it calls SB.engine.apply(state, action) and gets back { state, events }.
 * This keeps the rules testable in Node, makes bots and humans use exactly the
 * same rules, and would let a future online mode sync actions over a network.
 *
 * Phases: 'action' → ('discard') → next turn
 *         'action' → attempt → 'defense' → outcome → next turn / 'over'
 *         end of round → 'trade' (optional) → 'action'
 */
(function (root) {
  'use strict';
  var SB = (root.SB = root.SB || {});
  var D = SB.data;

  var CHIP_LIMIT = 10;          // rules: max 10 collected chips at end of turn
  var SUPPLY_PER_TACTIC = 7;    // digital adaptation: rules do not state a count
  var ACTIVE_VICTIMS = 5;       // rules: 5 victims face up
  var MAX_ROUNDS = 40;          // safety valve so a game always ends

  /* ---------------- seeded RNG (mulberry32) ---------------- */
  function nextRandom(state) {
    var t = (state.rng = (state.rng + 0x6d2b79f5) >>> 0);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  function makeRng(seed) {
    var s = { rng: seed >>> 0 };
    return function () { return nextRandom(s); };
  }
  function shuffle(state, arr) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(nextRandom(state) * (i + 1));
      var tmp = a[i]; a[i] = a[j]; a[j] = tmp;
    }
    return a;
  }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }

  /* ---------------- chip helpers ---------------- */
  function emptyChips() {
    var c = {};
    D.TACTIC_IDS.forEach(function (t) { c[t] = 0; });
    return c;
  }
  function chipTotal(chips) {
    var n = 0;
    for (var k in chips) n += chips[k] || 0;
    return n;
  }
  function chipList(chips) { // {a:2,b:1} -> ['a','a','b'] in tactic order
    var out = [];
    D.TACTIC_IDS.forEach(function (t) { for (var i = 0; i < (chips[t] || 0); i++) out.push(t); });
    return out;
  }

  /* ---------------- setup ---------------- */
  /**
   * opts.players: [{ name, type:'human'|'bot', level:'easy'|'normal'|'clever', lastScam:0-4 }]
   *   lastScam: 0 today … 4 can't remember — rules: "the player who most recently
   *   received a scam message goes first".
   * opts.targetScore (default 10), opts.trading (default true), opts.seed
   */
  function createGame(opts) {
    var seed = (opts.seed != null ? opts.seed : Math.floor(Math.random() * 4294967295)) >>> 0;
    var state = {
      v: 1, seed: seed, rng: seed,
      targetScore: opts.targetScore || 10,
      trading: opts.trading !== false,
      humansDefendFirst: opts.humansDefendFirst !== false,
      players: [], supply: {}, victimDeck: [], active: [],
      defenseDeck: [], defenseDiscard: [],
      phase: 'action', current: 0, startPlayer: 0, round: 1, turn: 1,
      pending: null, trade: null, winners: [], endReason: null,
      log: []
    };
    D.TACTIC_IDS.forEach(function (t) { state.supply[t] = SUPPLY_PER_TACTIC; });

    // A player may bring their own Scammer Card (the club's regulars play as themselves);
    // everyone else is dealt one at random from the rest, as in the printed rules.
    var fixed = opts.players.map(function (p) { return p.scammer || null; }).filter(Boolean);
    var pool = shuffle(state, D.SCAMMERS.map(function (s) { return s.id; }).filter(function (id) { return fixed.indexOf(id) < 0; }));
    var scammers = opts.players.map(function (p) { return p.scammer || pool.shift(); });
    var defenses = shuffle(state, D.DEFENSES.map(function (d) { return d.id; }));
    var victims = shuffle(state, D.VICTIMS.map(function (v) { return v.id; }));

    opts.players.forEach(function (p, i) {
      state.players.push({
        id: i, name: p.name, type: p.type === 'human' ? 'human' : 'bot',
        level: p.level || 'normal', avatar: p.avatar || null,
        scammer: scammers[i], scammerRevealed: !!p.scammer,
        defense: defenses.shift(),
        chips: emptyChips(), victims: [], score: 0,
        lastScam: p.lastScam != null ? p.lastScam : 4,
        stats: { collects: 0, attempts: 0, successes: 0, blockedAgainst: 0, blocksMade: 0,
                 blockChances: 0, missedBlocks: 0, mismatchBlocks: 0, pointsSaved: 0,
                 tacticsUsed: {}, tacticsBlocked: {} }
      });
    });
    state.defenseDeck = defenses;
    state.active = victims.slice(0, ACTIVE_VICTIMS);
    state.victimDeck = victims.slice(ACTIVE_VICTIMS);

    // Who goes first: most recent scam message; ties broken at random.
    var best = Math.min.apply(null, state.players.map(function (p) { return p.lastScam; }));
    var tied = state.players.filter(function (p) { return p.lastScam === best; });
    var first = tied[Math.floor(nextRandom(state) * tied.length)].id;
    state.current = first; state.startPlayer = first;
    state.log.push({ type: 'start', first: first, turn: 1, round: 1 });
    return state;
  }

  /* ---------------- queries ---------------- */
  function player(state, pid) { return state.players[pid]; }

  function permanentTactics(state, pid) {
    var s = D.scammer[player(state, pid).scammer];
    var m = {};
    s.tactics.forEach(function (t) { m[t] = (m[t] || 0) + 1; });
    return m;
  }

  /** How a player would pay for a victim: chips needed, card tactics used, what is missing. */
  function costFor(state, pid, victimId) {
    var v = D.victim[victimId];
    var perm = permanentTactics(state, pid);
    var chips = player(state, pid).chips;
    var pay = {}, fromCard = {}, missing = {}, missingTotal = 0, payTotal = 0;
    Object.keys(v.needs).forEach(function (t) {
      var need = v.needs[t];
      var card = Math.min(perm[t] || 0, need);
      var rest = need - card;
      var have = Math.min(chips[t] || 0, rest);
      if (card) fromCard[t] = card;
      if (have) { pay[t] = have; payTotal += have; }
      if (rest - have > 0) { missing[t] = rest - have; missingTotal += rest - have; }
    });
    return { pay: pay, payTotal: payTotal, fromCard: fromCard, missing: missing,
             missingTotal: missingTotal, affordable: missingTotal === 0 };
  }

  function tacticsOf(victimId) { return Object.keys(D.victim[victimId].needs); }

  function availableTactics(state) {
    return D.TACTIC_IDS.filter(function (t) { return state.supply[t] > 0; });
  }
  function canCollectSame(state, t) { return state.supply[t] >= 2; }

  function affordableSlots(state, pid) {
    var out = [];
    state.active.forEach(function (vid, slot) {
      if (vid && costFor(state, pid, vid).affordable) out.push(slot);
    });
    return out;
  }

  /** Which tactic (if any) this player's defense card can block in the pending attempt. */
  function blockableTactic(state, pid) {
    if (!state.pending) return null;
    var d = D.defense[player(state, pid).defense];
    return state.pending.tactics.indexOf(d.counters) >= 0 ? d.counters : null;
  }

  function currentDefender(state) {
    if (state.phase !== 'defense' || !state.pending) return null;
    return state.pending.order[state.pending.idx];
  }

  function legal(state, pid) {
    var out = { collectDifferent: false, collectSame: [], attempt: [], pass: false };
    if (state.phase !== 'action' || state.current !== pid) return out;
    out.collectDifferent = availableTactics(state).length > 0;
    out.collectSame = D.TACTIC_IDS.filter(function (t) { return canCollectSame(state, t); });
    out.attempt = affordableSlots(state, pid);
    out.pass = !out.collectDifferent && !out.collectSame.length && !out.attempt.length;
    return out;
  }

  function leader(state) {
    var max = -1, who = [];
    state.players.forEach(function (p) {
      if (p.score > max) { max = p.score; who = [p.id]; } else if (p.score === max) who.push(p.id);
    });
    return who;
  }

  /* ---------------- internal transitions ---------------- */
  function err(msg) { var e = new Error(msg); e.rule = true; throw e; }

  function anyHuman(state) {
    return state.players.some(function (p) { return p.type === 'human'; });
  }

  function endTurn(state, events) {
    if (state.phase === 'over') return;
    var n = state.players.length;
    state.current = (state.current + 1) % n;
    state.turn += 1;
    if (state.current === state.startPlayer) {
      state.round += 1;
      events.push({ type: 'roundEnd', round: state.round - 1 });
      if (state.round > MAX_ROUNDS) return finish(state, events, 'maxRounds');
      if (state.trading && anyHuman(state)) {
        state.phase = 'trade';
        state.trade = { pending: null, history: [] };
        events.push({ type: 'tradeStart', round: state.round - 1 });
        return;
      }
    }
    state.phase = 'action';
    events.push({ type: 'turnStart', player: state.current, turn: state.turn, round: state.round });
  }

  function finish(state, events, reason) {
    state.phase = 'over';
    state.endReason = reason;
    state.winners = reason === 'target' ? [state.current] : leader(state);
    state.pending = null;
    events.push({ type: 'gameOver', winners: state.winners.slice(), reason: reason });
  }

  function refillSlot(state, slot) {
    state.active[slot] = state.victimDeck.length ? state.victimDeck.shift() : null;
  }

  function drawDefense(state, pid) {
    if (!state.defenseDeck.length) {
      state.defenseDeck = shuffle(state, state.defenseDiscard);
      state.defenseDiscard = [];
    }
    player(state, pid).defense = state.defenseDeck.shift();
  }

  function noVictimsLeft(state) {
    return state.active.every(function (v) { return !v; }) && !state.victimDeck.length;
  }

  function resolveAttempt(state, events, blockerId) {
    var p = state.pending;
    var att = player(state, p.attacker);
    // Chips used are returned to the supply in both outcomes.
    Object.keys(p.paid).forEach(function (t) { state.supply[t] += p.paid[t]; });

    if (blockerId != null) {
      var def = player(state, blockerId);
      var defCard = def.defense;
      var tactic = D.defense[defCard].counters;
      def.stats.blocksMade += 1;
      def.stats.pointsSaved += D.victim[p.victim].score;
      def.stats.tacticsBlocked[tactic] = (def.stats.tacticsBlocked[tactic] || 0) + 1;
      att.stats.blockedAgainst += 1;
      state.victimDeck.push(p.victim);           // bottom of the victim pile
      refillSlot(state, p.slot);                  // draw a replacement
      state.defenseDiscard.push(defCard);         // defender discards …
      drawDefense(state, blockerId);              // … and draws a new card
      events.push({ type: 'blocked', attacker: p.attacker, blocker: blockerId, victim: p.victim,
                    defense: defCard, tactic: tactic, tactics: p.tactics.slice(), slot: p.slot,
                    newVictim: state.active[p.slot] });
      state.log.push({ type: 'blocked', turn: state.turn, attacker: p.attacker, blocker: blockerId,
                       victim: p.victim, defense: defCard, tactic: tactic });
      state.pending = null;
      return endTurn(state, events);
    }

    att.victims.push(p.victim);
    att.score += D.victim[p.victim].score;
    att.stats.successes += 1;
    refillSlot(state, p.slot);
    events.push({ type: 'scammed', attacker: p.attacker, victim: p.victim, points: D.victim[p.victim].score,
                  score: att.score, tactics: p.tactics.slice(), slot: p.slot, newVictim: state.active[p.slot] });
    state.log.push({ type: 'scammed', turn: state.turn, attacker: p.attacker, victim: p.victim });
    state.pending = null;
    if (att.score >= state.targetScore) return finish(state, events, 'target');
    if (noVictimsLeft(state)) return finish(state, events, 'noVictims');
    return endTurn(state, events);
  }

  function advanceDefense(state, events) {
    var p = state.pending;
    p.idx += 1;
    if (p.idx >= p.order.length) return resolveAttempt(state, events, null);
    events.push({ type: 'defenseTurn', defender: p.order[p.idx] });
  }

  function defenseOrder(state, attacker) {
    var n = state.players.length, ring = [];
    for (var i = 1; i < n; i++) ring.push((attacker + i) % n); // clockwise from attacker's left
    if (!state.humansDefendFirst) return ring;
    // Digital adaptation: humans are asked first so a bot never "steals" a learning moment.
    var humans = ring.filter(function (id) { return state.players[id].type === 'human'; });
    var bots = ring.filter(function (id) { return state.players[id].type !== 'human'; });
    return humans.concat(bots);
  }

  /* ---------------- actions ---------------- */
  var handlers = {
    collectDifferent: function (state, a, events) {
      var avail = availableTactics(state);
      var want = Math.min(3, avail.length);
      var ts = a.tactics || [];
      if (!want) err('supply-empty');
      if (ts.length !== want) err('pick-' + want);
      var seen = {};
      ts.forEach(function (t) {
        if (seen[t]) err('not-different');
        if (!(state.supply[t] > 0)) err('none-left');
        seen[t] = true;
      });
      var p = player(state, a.player);
      ts.forEach(function (t) { state.supply[t] -= 1; p.chips[t] += 1; });
      p.stats.collects += 1;
      events.push({ type: 'collected', player: a.player, tactics: ts.slice(), mode: 'different' });
      afterCollect(state, events);
    },
    collectSame: function (state, a, events) {
      var t = a.tactic;
      if (!canCollectSame(state, t)) err('need-two');
      var p = player(state, a.player);
      state.supply[t] -= 2; p.chips[t] += 2;
      p.stats.collects += 1;
      events.push({ type: 'collected', player: a.player, tactics: [t, t], mode: 'same' });
      afterCollect(state, events);
    },
    returnChips: function (state, a, events) {
      if (state.phase !== 'discard') err('not-discarding');
      var p = player(state, a.player);
      var excess = chipTotal(p.chips) - CHIP_LIMIT;
      var ret = a.chips || {};
      if (chipTotal(ret) !== excess) err('return-' + excess);
      Object.keys(ret).forEach(function (t) { if ((p.chips[t] || 0) < ret[t]) err('not-owned'); });
      Object.keys(ret).forEach(function (t) { p.chips[t] -= ret[t]; state.supply[t] += ret[t]; });
      events.push({ type: 'returned', player: a.player, tactics: chipList(ret) });
      endTurn(state, events);
    },
    attempt: function (state, a, events) {
      var vid = state.active[a.slot];
      if (!vid) err('no-victim');
      var c = costFor(state, a.player, vid);
      if (!c.affordable) err('cannot-afford');
      var p = player(state, a.player);
      Object.keys(c.pay).forEach(function (t) { p.chips[t] -= c.pay[t]; });
      var tactics = tacticsOf(vid);
      tactics.forEach(function (t) { p.stats.tacticsUsed[t] = (p.stats.tacticsUsed[t] || 0) + 1; });
      p.stats.attempts += 1;
      var revealed = false;
      if (Object.keys(c.fromCard).length && !p.scammerRevealed) { p.scammerRevealed = true; revealed = true; }
      state.pending = { attacker: a.player, slot: a.slot, victim: vid, tactics: tactics,
                        paid: c.pay, fromCard: c.fromCard, order: defenseOrder(state, a.player), idx: 0 };
      state.phase = 'defense';
      events.push({ type: 'attempt', player: a.player, victim: vid, slot: a.slot, tactics: tactics,
                    paid: c.pay, fromCard: c.fromCard, revealed: revealed });
      if (!state.pending.order.length) return resolveAttempt(state, events, null);
      events.push({ type: 'defenseTurn', defender: state.pending.order[0] });
    },
    defend: function (state, a, events) {
      if (state.phase !== 'defense') err('no-attempt');
      var who = currentDefender(state);
      if (a.player !== who) err('not-your-defense');
      var d = player(state, who);
      var can = blockableTactic(state, who);
      if (can) d.stats.blockChances += 1;
      if (a.block) {
        if (can) return resolveAttempt(state, events, who);
        d.stats.mismatchBlocks += 1;
        events.push({ type: 'blockMismatch', player: who, defense: d.defense });
      } else {
        if (can) d.stats.missedBlocks += 1;
        events.push({ type: 'pass', player: who, couldBlock: !!can });
      }
      advanceDefense(state, events);
    },
    proposeTrade: function (state, a, events) {
      if (state.phase !== 'trade') err('not-trading');
      if (state.trade.pending) err('trade-pending');
      var check = validateTrade(state, a.player, a.to, a.give || {}, a.get || {});
      if (check) err(check);
      state.trade.pending = { from: a.player, to: a.to, give: clean(a.give), get: clean(a.get) };
      events.push({ type: 'tradeOffer', from: a.player, to: a.to, give: clean(a.give), get: clean(a.get) });
    },
    respondTrade: function (state, a, events) {
      if (state.phase !== 'trade' || !state.trade.pending) err('no-offer');
      var o = state.trade.pending;
      if (a.player !== o.to) err('not-your-offer');
      state.trade.pending = null;
      if (!a.accept) {
        state.trade.history.push({ from: o.from, to: o.to, give: o.give, get: o.get, accepted: false });
        events.push({ type: 'tradeDeclined', from: o.from, to: o.to, give: o.give, get: o.get, reason: a.reason || null });
        return;
      }
      var check = validateTrade(state, o.from, o.to, o.give, o.get);
      if (check) err(check);
      var A = player(state, o.from), B = player(state, o.to);
      Object.keys(o.give).forEach(function (t) { A.chips[t] -= o.give[t]; B.chips[t] += o.give[t]; });
      Object.keys(o.get).forEach(function (t) { B.chips[t] -= o.get[t]; A.chips[t] += o.get[t]; });
      state.trade.history.push({ from: o.from, to: o.to, give: o.give, get: o.get, accepted: true });
      events.push({ type: 'traded', from: o.from, to: o.to, give: o.give, get: o.get });
    },
    endTrade: function (state, a, events) {
      if (state.phase !== 'trade') err('not-trading');
      state.trade = null;
      state.phase = 'action';
      events.push({ type: 'tradeEnd' });
      events.push({ type: 'turnStart', player: state.current, turn: state.turn, round: state.round });
    },
    pass: function (state, a, events) {
      if (!legal(state, a.player).pass) err('must-act');
      events.push({ type: 'passed', player: a.player });
      endTurn(state, events);
    },
    // Facilitator control: stop now (e.g. class time is up); the leader wins.
    endGame: function (state, a, events) {
      if (state.phase === 'over') err('already-over');
      finish(state, events, 'ended');
    }
  };

  function clean(m) {
    var o = {};
    Object.keys(m || {}).forEach(function (t) { if (m[t] > 0) o[t] = m[t]; });
    return o;
  }

  function validateTrade(state, from, to, give, get) {
    if (from === to) return 'same-player';
    if (!state.players[to]) return 'no-player';
    if (!chipTotal(clean(give)) && !chipTotal(clean(get))) return 'empty-trade';
    var A = player(state, from), B = player(state, to);
    var k;
    for (k in give) if ((A.chips[k] || 0) < give[k]) return 'not-owned';
    for (k in get) if ((B.chips[k] || 0) < get[k]) return 'they-lack';
    var aAfter = chipTotal(A.chips) - chipTotal(give) + chipTotal(get);
    var bAfter = chipTotal(B.chips) - chipTotal(get) + chipTotal(give);
    if (aAfter > CHIP_LIMIT || bAfter > CHIP_LIMIT) return 'over-limit';
    return null;
  }

  function afterCollect(state, events) {
    var p = player(state, state.current);
    var total = chipTotal(p.chips);
    if (total > CHIP_LIMIT) {
      state.phase = 'discard';
      events.push({ type: 'mustReturn', player: p.id, count: total - CHIP_LIMIT });
      return;
    }
    endTurn(state, events);
  }

  /**
   * Apply an action. Returns { state, events } with a NEW state object.
   * Throws an Error with .rule = true when the action breaks the rules.
   */
  function apply(state, action) {
    var s = clone(state);
    var events = [];
    var h = handlers[action.type];
    if (!h) err('unknown-action');
    var needsTurn = ['collectDifferent', 'collectSame', 'attempt', 'pass', 'returnChips'];
    if (needsTurn.indexOf(action.type) >= 0) {
      if (s.current !== action.player) err('not-your-turn');
      if (action.type !== 'returnChips' && s.phase !== 'action') err('wrong-phase');
    }
    h(s, action, events);
    return { state: s, events: events };
  }

  SB.engine = {
    CHIP_LIMIT: CHIP_LIMIT, SUPPLY_PER_TACTIC: SUPPLY_PER_TACTIC, ACTIVE_VICTIMS: ACTIVE_VICTIMS,
    createGame: createGame, apply: apply,
    costFor: costFor, permanentTactics: permanentTactics, tacticsOf: tacticsOf,
    availableTactics: availableTactics, canCollectSame: canCollectSame,
    affordableSlots: affordableSlots, blockableTactic: blockableTactic,
    currentDefender: currentDefender, legal: legal, leader: leader,
    validateTrade: validateTrade, chipTotal: chipTotal, chipList: chipList,
    emptyChips: emptyChips, makeRng: makeRng, clone: clone
  };
})(typeof window !== 'undefined' ? window : globalThis);
