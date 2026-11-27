/*
 * Scamboo Club — what the regulars think out loud before they act.
 * think(game, pid, action) explains the move a bot has already chosen, in
 * plain words: who they are after, which tricks that victim falls for, and
 * what they still need. Each regular adds a catchphrase of their own.
 */
(function (root) {
  'use strict';
  var SB = root.SB, D = SB.data, E = SB.engine;
  function t(k, p) { return SB.i18n.t(k, p); }
  function L(o) { return SB.i18n.L(o); }
  function names(ids) { return SB.i18n.list(ids.map(function (k) { return L(D.tactic[k].name); })); }
  function counted(map) {
    return SB.i18n.list(Object.keys(map).map(function (k) { return (map[k] > 1 ? map[k] + ' ' : '') + L(D.tactic[k].name); }));
  }
  var flip = 0;
  function flavor(npc) { flip++; var k = 'fl.' + npc + '.' + (1 + (flip % 2)); return SB.i18n.dict.en[k] ? t(k) + ' ' : ''; }

  /* the victim these chips help most */
  function target(g, pid, got) {
    var best = null;
    g.active.forEach(function (vid) {
      if (!vid) return;
      var c = E.costFor(g, pid, vid), overlap = 0;
      Object.keys(got).forEach(function (k) { if (c.missing[k]) overlap += Math.min(c.missing[k], got[k]); });
      if (!overlap) return;
      var r = overlap * 3 + D.victim[vid].score - c.missingTotal;
      if (!best || r > best.r) best = { vid: vid, c: c, r: r };
    });
    return best;
  }

  function think(g, pid, a) {
    var p = g.players[pid], npc = p.npc;
    if (!a) return null;
    if (a.type === 'defend') {
      if (!E.blockableTactic(g, pid)) return { text: t('th.defNo'), quick: true, speak: false };
      return a.block ? { text: t('th.defYes'), quick: true, speak: true } : { text: t('th.defMiss'), quick: true, speak: true };
    }
    if (a.type === 'attempt') {
      var vid = g.active[a.slot];
      return { text: flavor(npc) + t('th.attempt', { victim: L(D.victim[vid].name) }), speak: true };
    }
    if (a.type === 'returnChips') return { text: t('th.return', { list: counted(a.chips) }), speak: true };
    if (a.type === 'pass') return { text: t('th.pass'), speak: true };
    var got = {};
    if (a.type === 'collectSame') got[a.tactic] = 2;
    else (a.tactics || []).forEach(function (k) { got[k] = (got[k] || 0) + 1; });
    var tg = target(g, pid, got);
    if (!tg) return { text: flavor(npc) + t('th.collectAny', { list: names(Object.keys(got)) }), speak: true };
    var v = D.victim[tg.vid], left = {};
    Object.keys(tg.c.missing).forEach(function (k) { var m = tg.c.missing[k] - (got[k] || 0); if (m > 0) left[k] = m; });
    var txt = flavor(npc) + t('th.collect', { victim: L(v.name), needs: names(Object.keys(v.needs)) }) + ' ';
    txt += Object.keys(left).length ? t('th.still', { missing: counted(left) }) : t('th.next', { victim: L(v.name) });
    return { text: txt, speak: true };
  }

  /* what they say as they do it */
  function line(g, ev) {
    if (ev.type === 'collected') return t('say.take', { list: counted(ev.tactics.reduce(function (m, k) { m[k] = (m[k] || 0) + 1; return m; }, {})) });
    return null;
  }

  SB.thoughts = { think: think, line: line };
})(window);
