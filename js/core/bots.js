/*
 * Scamboo! Digital — bot opponents.
 * Bots only ever *choose* actions; the engine applies them with the same rules as humans.
 * Levels: easy (forgiving, sometimes misses defenses), normal (greedy planner),
 * clever (weighs the chance of being blocked).
 */
(function (root) {
  'use strict';
  var SB = (root.SB = root.SB || {});
  var D = SB.data, E = SB.engine;

  function rngFor(state, salt) {
    return E.makeRng((state.rng ^ Math.imul(state.turn + 17 * (salt || 1), 2654435761)) >>> 0);
  }

  /** Rough chance that nobody blocks: each opponent holds 1 of 10 defense cards. */
  function pSuccess(state, pid, victimId) {
    var k = E.tacticsOf(victimId).length;
    var opp = state.players.length - 1;
    var p = 1;
    for (var i = 0; i < opp; i++) p *= Math.max(0, (10 - k - i) / (10 - i));
    return p;
  }

  function missingWith(state, pid, chips, victimId) {
    var v = D.victim[victimId], perm = E.permanentTactics(state, pid), miss = {}, total = 0;
    Object.keys(v.needs).forEach(function (t) {
      var m = Math.max(0, v.needs[t] - (perm[t] || 0) - (chips[t] || 0));
      if (m) { miss[t] = m; total += m; }
    });
    return { miss: miss, total: total };
  }

  /** Rank active victims as targets for this bot. */
  function targets(state, pid, chips, level) {
    var list = [];
    state.active.forEach(function (vid, slot) {
      if (!vid) return;
      var m = missingWith(state, pid, chips, vid);
      var v = D.victim[vid];
      var value = level === 'clever' ? v.score * (0.35 + pSuccess(state, pid, vid)) : v.score;
      list.push({ slot: slot, vid: vid, miss: m.miss, missTotal: m.total, rank: value / (m.total + 1) });
    });
    list.sort(function (a, b) { return b.rank - a.rank || a.missTotal - b.missTotal; });
    return list;
  }

  /** Utility of a chip set: how well it sets the bot up for its best targets. */
  function utility(state, pid, chips) {
    var t = targets(state, pid, chips, 'normal');
    if (!t.length) return 0;
    return t[0].rank + (t[1] ? 0.4 * t[1].rank : 0) + (t[2] ? 0.15 * t[2].rank : 0);
  }

  function chooseAttempt(state, pid, level, rnd) {
    var slots = E.affordableSlots(state, pid);
    if (!slots.length) return null;
    if (level === 'easy') {
      if (rnd() < 0.15) return null; // sometimes keeps collecting instead
      return { type: 'attempt', player: pid, slot: slots[Math.floor(rnd() * slots.length)] };
    }
    var best = null, bestVal = -1;
    slots.forEach(function (slot) {
      var vid = state.active[slot], v = D.victim[vid];
      var val = level === 'clever' ? v.score * pSuccess(state, pid, vid) + 0.01 * v.score
                                   : v.score - 0.05 * E.tacticsOf(vid).length;
      if (val > bestVal) { bestVal = val; best = slot; }
    });
    return { type: 'attempt', player: pid, slot: best };
  }

  function chooseCollect(state, pid, level, rnd) {
    var p = state.players[pid];
    var avail = E.availableTactics(state);
    if (!avail.length) {
      var sameOnly = D.TACTIC_IDS.filter(function (t) { return E.canCollectSame(state, t); });
      return sameOnly.length ? { type: 'collectSame', player: pid, tactic: sameOnly[0] } : null;
    }
    if (level === 'easy' && rnd() < 0.3) {
      // relaxed play: grab a few random tactics
      var pool = avail.slice(), pick = [];
      while (pick.length < Math.min(3, avail.length)) pick.push(pool.splice(Math.floor(rnd() * pool.length), 1)[0]);
      return { type: 'collectDifferent', player: pid, tactics: pick };
    }
    var tg = targets(state, pid, p.chips, level);
    var first = tg[0];
    // Take two of a kind when the main target needs two of the same and little else.
    if (first) {
      var doubles = Object.keys(first.miss).filter(function (t) { return first.miss[t] >= 2 && E.canCollectSame(state, t); });
      if (doubles.length && first.missTotal <= 3) return { type: 'collectSame', player: pid, tactic: doubles[0] };
    }
    var want = [];
    function addFrom(miss) {
      Object.keys(miss).sort(function (a, b) { return miss[b] - miss[a]; }).forEach(function (t) {
        if (want.length < 3 && want.indexOf(t) < 0 && state.supply[t] > 0) want.push(t);
      });
    }
    tg.slice(0, 3).forEach(function (x) { addFrom(x.miss); });
    if (want.length < Math.min(3, avail.length)) {
      // fill with the tactics most wanted across the table
      var demand = {};
      state.active.forEach(function (vid) {
        if (!vid) return;
        Object.keys(D.victim[vid].needs).forEach(function (t) { demand[t] = (demand[t] || 0) + D.victim[vid].needs[t]; });
      });
      avail.slice().sort(function (a, b) { return (demand[b] || 0) - (demand[a] || 0) || rnd() - 0.5; })
        .forEach(function (t) { if (want.length < Math.min(3, avail.length) && want.indexOf(t) < 0) want.push(t); });
    }
    if (want.length === 1 && E.canCollectSame(state, want[0]) && avail.length < 3) {
      return { type: 'collectSame', player: pid, tactic: want[0] };
    }
    return { type: 'collectDifferent', player: pid, tactics: want.slice(0, Math.min(3, avail.length)) };
  }

  function chooseAction(state, pid) {
    var p = state.players[pid];
    var rnd = rngFor(state, pid + 1);
    if (state.phase === 'discard') return { type: 'returnChips', player: pid, chips: chooseReturn(state, pid) };
    var att = chooseAttempt(state, pid, p.level, rnd);
    if (att) return att;
    var col = chooseCollect(state, pid, p.level, rnd);
    if (col) return col;
    return { type: 'pass', player: pid };
  }

  /** Return the least useful chips until back at the limit. */
  function chooseReturn(state, pid) {
    var p = state.players[pid];
    var chips = E.clone(p.chips);
    var excess = E.chipTotal(chips) - E.CHIP_LIMIT;
    var ret = {};
    for (var n = 0; n < excess; n++) {
      var bestT = null, bestU = -Infinity;
      D.TACTIC_IDS.forEach(function (t) {
        if (!chips[t]) return;
        chips[t] -= 1;
        var u = utility(state, pid, chips);
        chips[t] += 1;
        if (u > bestU) { bestU = u; bestT = t; }
      });
      chips[bestT] -= 1;
      ret[bestT] = (ret[bestT] || 0) + 1;
    }
    return ret;
  }

  function decideBlock(state, pid) {
    var can = E.blockableTactic(state, pid);
    if (!can) return false;
    var p = state.players[pid];
    if (p.level === 'easy') return rngFor(state, 31 + pid)() < 0.6;
    return true;
  }

  SB.bots = {
    chooseAction: chooseAction, chooseReturn: chooseReturn, decideBlock: decideBlock,
    pSuccess: pSuccess, utility: utility
  };
})(typeof window !== 'undefined' ? window : globalThis);
