/*
 * Scamboo Club — app controller: the club (enter, explore, invite, sit down)
 * and the game loop (bots, defense prompts, outcomes, trading, pass-and-play).
 */
(function (root) {
  'use strict';
  var SB = root.SB, E = SB.engine, B = SB.bots, S = SB.services, D = SB.data;
  var t = SB.i18n.t, L = SB.i18n.L;

  var SECTIONS = ['about', 'tricks', 'victims', 'defenses', 'regulars', 'why', 'call', 'rules', 'notes', 'play'];
  var NPC_COLORS = { 'yahooze': '#ffb020', 'scamboo': '#ff7a1a', 'sagi-sushi': '#2be38b', 'officer-whang': '#3d8bff', 'confidence-man': '#a25bff', 'perfect-lover-alex': '#ff3b6b' };

  function freshUi() {
    return { mode: 'choose', sel: [], slot: null, ret: {}, viewer: null, handoff: null, botReady: null,
             explained: {}, asked: {}, trade: null, gameOverPending: false, banner: null, dealt: false };
  }

  var state = {
    entered: false, plain: false, clubReady: false, clubFailed: false,
    route: 'club', section: null, settings: S.settings.load(),
    invited: ['officer-whang', 'perfect-lover-alex', 'scamboo'],
    table: { skill: 'easy', friends: [], target: 10, trading: true, youName: '', lastScam: null },
    game: null, ui: freshUi(), log: [], modal: null, toast: null, callStep: 0, callChoice: null, callDeclined: false
  };
  var listeners = [], timer = null, toastTimer = null, bannerTimer = null, logId = 0;

  function emit() { listeners.forEach(function (fn) { fn(state); }); }
  function set(patch) { Object.assign(state, patch); emit(); }
  function settings() { return state.settings; }
  function updateSettings(patch) {
    var langChanged = patch.lang && patch.lang !== state.settings.lang;
    state.settings = Object.assign({}, state.settings, patch);
    S.settings.apply(state.settings); S.settings.save(state.settings);
    if (langChanged && SB.club && SB.club.relabel) SB.club.relabel();
    if (patch.sound != null && SB.sound) SB.sound.setOn(state.settings.sound);
    emit();
  }

  /* ---------------- club ---------------- */
  function enter(withSound) {
    state.entered = true;
    updateSettings({ sound: !!withSound, comfortDone: true });
    if (SB.sound) SB.sound.start(!!withSound);
    if (state.clubFailed || (SB.club && SB.club.failed)) state.plain = true;
    emit();
    var h = (root.location.hash || '').replace('#', '');
    if (SECTIONS.indexOf(h) >= 0) openSection(h);
    else setTimeout(function () { var b = root.document.querySelector('.brand'); if (b) b.focus({ preventScroll: true }); }, 60);
    ringSoon(6000);
  }
  function enterPlain() { state.plain = true; enter(false); }
  function clubReady() { state.clubReady = true; emit(); }
  function clubFailed() { state.clubFailed = true; state.plain = true; emit(); }

  function openSection(id, npc) {
    if (id === 'npc' && !npc) id = 'regulars';
    state.section = { id: id, npc: npc || null };
    if (id === 'call') { state.callStep = 0; state.callChoice = null; state.callDeclined = false; }
    if (SB.club && !state.plain && SB.club.focus) {
      SB.club.panelOpen = true;
      var view = id === 'regulars' ? null : id;
      if (view) SB.club.focus(view, npc);
    }
    if (id === 'call' && SB.club) { SB.club.ring && SB.club.ring(false); if (SB.sound) SB.sound.ring(false); }
    try { if (id !== 'npc' && root.location.hash !== '#' + id) root.history.replaceState(null, '', '#' + id); } catch (e) { /* sandbox */ }
    emit();
    setTimeout(function () { var h = root.document.getElementById('panel-title'); if (h) { h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: true }); } }, 40);
  }
  function closeSection() {
    state.section = null;
    if (SB.club && !state.plain) { SB.club.panelOpen = false; SB.club.home && SB.club.home(); }
    try { if (root.location.hash) root.history.replaceState(null, '', root.location.pathname + root.location.search); } catch (e) { /* sandbox */ }
    S.speech.stop();
    emit();
  }
  function pick(section, npc) { if (section === 'npc') openSection('npc', npc); else openSection(section); }

  function ringSoon(ms) {
    setTimeout(function () {
      if (!state.entered || state.route !== 'club' || (state.section && state.section.id === 'call')) return;
      if (SB.club && SB.club.ring) SB.club.ring(true);
      if (SB.sound) SB.sound.ring(true);
      setTimeout(function () { if (SB.club && SB.club.ring) SB.club.ring(false); if (SB.sound) SB.sound.ring(false); ringSoon(26000); }, 5200);
    }, ms);
  }

  function toggleInvite(id) {
    var i = state.invited.indexOf(id);
    if (i >= 0) state.invited.splice(i, 1);
    else if (state.invited.length >= 4) { toast(t('club.npc.full')); return; }
    else state.invited.push(id);
    emit();
  }

  /* ---------------- names ---------------- */
  function humans() { return state.game ? state.game.players.filter(function (p) { return p.type === 'human'; }).map(function (p) { return p.id; }) : [0]; }
  function soloHuman() { return humans().length === 1; }
  function isSoloYou(pid) { return soloHuman() && humans()[0] === pid; }
  function name(pid) { var p = state.game && state.game.players[pid]; return p ? p.name : ''; }
  function say(key, pid, params) {
    var p = Object.assign({ name: name(pid) }, params || {});
    if (isSoloYou(pid) && SB.i18n.dict.en[key + '.you']) return t(key + '.you', p);
    return t(key, p);
  }
  function npcOf(pid) { var p = state.game && state.game.players[pid]; return p && p.type === 'bot' ? p.npc : null; }
  function colorOf(pid) { var n = npcOf(pid); return n ? NPC_COLORS[n] : '#cbbfe0'; }
  function tacticNames(ids) { return SB.i18n.list(ids.map(function (k) { return L(D.tactic[k].name); })); }
  function chipWords(list) {
    var c = {}; list.forEach(function (k) { c[k] = (c[k] || 0) + 1; });
    return SB.i18n.list(Object.keys(c).map(function (k) { return (c[k] > 1 ? c[k] + ' ' : '') + L(D.tactic[k].name); }));
  }
  function pitchText(attacker, victimId) {
    var v = D.victim[victimId];
    return t('pitch.scam', { victim: L(v.name), tactics: tacticNames(Object.keys(v.needs)), because: L(v.because) });
  }
  function defendText(defenseId) {
    var d = D.defense[defenseId];
    return t('pitch.defend', { card: L(d.name), tactic: L(D.tactic[d.counters].name) });
  }
  function toast(msg) {
    state.toast = msg; emit(); clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { state.toast = null; emit(); }, 4200);
    S.announce(msg, { speak: false });
  }
  function banner(text) {
    if (S.reducedMotion(state.settings)) return;
    state.ui.banner = { text: text, id: Date.now() }; emit(); clearTimeout(bannerTimer);
    bannerTimer = setTimeout(function () { state.ui.banner = null; emit(); }, 1500);
  }

  /* ---------------- sit down ---------------- */
  function sitDown() {
    var tb = state.table;
    var players = [{ name: (tb.youName || '').trim() || t('setup.defaultName'), type: 'human', lastScam: tb.lastScam != null ? tb.lastScam : 4 }];
    tb.friends.forEach(function (f, i) { players.push({ name: (f.name || '').trim() || t('club.play.friendName', { n: i + 1 }), type: 'human', lastScam: Math.floor(Math.random() * 5) }); });
    state.invited.forEach(function (id) { players.push({ name: L(D.scammer[id].name), type: 'bot', level: tb.skill, scammer: id, npc: id, lastScam: Math.floor(Math.random() * 5) }); });
    if (players.length < 2) { toast(t('club.play.min')); return; }
    state.game = E.createGame({ players: players, targetScore: tb.target, trading: tb.trading });
    state.game.players.forEach(function (p, i) { p.npc = players[i].npc || null; });
    state.ui = freshUi(); state.log = []; state.modal = null;
    addLog(null, 'info', say('log.start', state.game.current));
    state.section = null;
    if (SB.club) SB.club.panelOpen = false;
    try { if (root.location.hash) root.history.replaceState(null, '', root.location.pathname + root.location.search); } catch (e) { /* sandbox */ }
    var go = function () { state.route = 'game'; state.ui.viewer = soloHuman() ? 0 : null; state.ui.dealFor = humans().slice(); emit(); if (SB.sound) SB.sound.duck(true); };
    emit();
    if (SB.club && SB.club.sit && !state.plain) SB.club.sit(state.invited.slice(), go); else go();
  }
  function dealNext() {
    var q = state.ui.dealFor;
    q.shift();
    if (!q.length) { state.ui.dealFor = null; state.ui.dealt = true; state.ui.viewer = soloHuman() ? 0 : state.ui.viewer; emit(); schedule(); return; }
    emit();
  }
  function leaveTable() {
    clearTimeout(timer); S.speech.stop();
    state.route = 'club'; state.game = null; state.modal = null; state.ui = freshUi();
    if (SB.club && SB.club.stand && !state.plain) SB.club.stand();
    if (SB.sound) SB.sound.duck(false);
    emit();
    ringSoon(15000);
  }
  function playAgain() { leaveTable(); setTimeout(function () { openSection('play'); }, state.plain ? 0 : 1700); }

  /* ---------------- game loop ---------------- */
  function whoActs(g) {
    if (!g || g.phase === 'over') return null;
    if (g.phase === 'action') return { pid: g.current, kind: 'turn' };
    if (g.phase === 'discard') return { pid: g.current, kind: 'discard' };
    if (g.phase === 'defense') return { pid: E.currentDefender(g), kind: 'defense' };
    if (g.phase === 'trade') return g.trade && g.trade.pending ? { pid: g.trade.pending.to, kind: 'tradeRespond' } : null;
    return null;
  }
  function paceDelay() { var p = state.settings.pace; return p === 'fast' ? 450 : p === 'slow' ? 2300 : 1150; }

  function schedule() {
    clearTimeout(timer);
    var g = state.game;
    if (!g || state.route !== 'game' || state.modal || state.ui.handoff || state.ui.dealFor) return;
    if (g.phase === 'over') { if (!state.ui.gameOverPending) finishGame(); return; }
    var actor = whoActs(g);
    if (!actor) return;
    var p = g.players[actor.pid];
    if (p.type === 'bot') {
      if (state.settings.pace === 'step' && actor.kind !== 'tradeRespond') {
        if (!state.ui.botReady || state.ui.botReady.pid !== actor.pid || state.ui.botReady.kind !== actor.kind) { state.ui.botReady = actor; emit(); }
        return;
      }
      timer = setTimeout(botStep, actor.kind === 'defense' ? Math.round(paceDelay() * 0.6) : paceDelay());
      return;
    }
    if (!soloHuman() && state.ui.viewer !== actor.pid && actor.kind !== 'tradeRespond') { state.ui.handoff = { pid: actor.pid, kind: actor.kind }; emit(); return; }
    if (actor.kind === 'defense') openDefense(actor.pid);
    if (actor.kind === 'tradeRespond') { state.modal = { type: 'tradeOffer' }; emit(); }
  }
  function handoffDone() {
    var h = state.ui.handoff; state.ui.handoff = null;
    if (!h) return;
    state.ui.viewer = h.pid;
    if (h.kind === 'turn') state.ui.mode = 'choose';
    emit(); schedule();
  }
  function botContinue() { state.ui.botReady = null; botStep(); }
  function botStep() {
    var g = state.game, actor = whoActs(g);
    if (!actor || g.players[actor.pid].type !== 'bot') return;
    state.ui.botReady = null;
    var a;
    if (actor.kind === 'defense') a = { type: 'defend', player: actor.pid, block: B.decideBlock(g, actor.pid) };
    else if (actor.kind === 'tradeRespond') { var v = B.evaluateTrade(g, actor.pid, g.trade.pending); a = { type: 'respondTrade', player: actor.pid, accept: v.accept, reason: v.reason }; }
    else a = B.chooseAction(g, actor.pid);
    dispatch(a);
  }
  function dispatch(action) {
    var r;
    try { r = E.apply(state.game, action); }
    catch (e) { if (e.rule) { toast(ruleMessage(e.message)); return false; } throw e; }
    state.game = r.state;
    handleEvents(r.events);
    emit(); schedule();
    return true;
  }
  function ruleMessage(code) { var k = 'trade.err.' + code; return SB.i18n.dict.en[k] ? t(k) : code; }
  function addLog(pid, kind, text) {
    state.log.push({ id: ++logId, pid: pid, kind: kind, text: text });
    if (state.log.length > 90) state.log.shift();
  }

  function handleEvents(events) {
    var g = state.game;
    events.forEach(function (ev) {
      switch (ev.type) {
        case 'collected': { var txt = say('log.collected', ev.player, { list: chipWords(ev.tactics) }); addLog(ev.player, 'info', txt); S.announce(txt); SB.sound && SB.sound.sfx('chip'); break; }
        case 'returned': { var tr = say('log.returned', ev.player, { list: chipWords(ev.tactics) }); addLog(ev.player, 'info', tr); S.announce(tr); break; }
        case 'mustReturn': if (g.players[ev.player].type === 'human') { state.ui.ret = {}; S.announce(t('game.mustReturn', { total: ev.count + 10, n: ev.count }), { assertive: true }); } break;
        case 'attempt': {
          var at = say('log.attempt', ev.player, { victim: L(D.victim[ev.victim].name) });
          var npc = npcOf(ev.player);
          if (npc) addLog(ev.player, 'quote', '“' + L(D.scammer[npc].quote) + '”');
          addLog(ev.player, 'hot', at + ' “' + pitchText(ev.player, ev.victim) + '”');
          if (ev.revealed) addLog(ev.player, 'info', say('log.revealed', ev.player, { scammer: L(D.scammer[g.players[ev.player].scammer].name) }));
          state.ui.asked = {};
          S.announce(at + ' ' + pitchText(ev.player, ev.victim), { assertive: true, interrupt: true });
          SB.sound && SB.sound.sfx('scam');
          break;
        }
        case 'pass': if (g.players[ev.player].type === 'bot' || !soloHuman()) addLog(ev.player, 'info', say('log.pass', ev.player)); break;
        case 'blockMismatch': addLog(ev.player, 'info', say('log.mismatch', ev.player)); break;
        case 'blocked': {
          var bt = isSoloYou(ev.blocker) ? t('out.youBlocked') + ' ' + defendText(ev.defense) : t('log.blocked', { blocker: name(ev.blocker), card: L(D.defense[ev.defense].name), victim: L(D.victim[ev.victim].name) });
          addLog(ev.blocker, 'def', bt); S.announce(bt, { assertive: true }); SB.sound && SB.sound.sfx('block');
          if (ev.newVictim) addLog(null, 'info', t('log.newVictim', { victim: L(D.victim[ev.newVictim].name) }));
          maybeOutcome(ev); break;
        }
        case 'scammed': {
          var st = isSoloYou(ev.attacker) ? t('out.youScored', { victim: L(D.victim[ev.victim].name), pts: SB.i18n.plural('game.points', ev.points) })
                                         : t('log.scammed', { name: name(ev.attacker), victim: L(D.victim[ev.victim].name), pts: ev.points });
          addLog(ev.attacker, 'good', st); S.announce(st, { assertive: true }); SB.sound && SB.sound.sfx('win');
          if (ev.newVictim) addLog(null, 'info', t('log.newVictim', { victim: L(D.victim[ev.newVictim].name) }));
          maybeOutcome(ev); break;
        }
        case 'turnStart': {
          state.ui.mode = 'choose'; state.ui.sel = []; state.ui.slot = null; state.ui.botReady = null;
          var tt = say('log.turn', ev.player);
          if (g.players[ev.player].type === 'human') { S.announce(tt, { assertive: true }); SB.sound && SB.sound.sfx('turn'); banner(isSoloYou(ev.player) ? t('g.banner.you') : t('g.banner.other', { name: name(ev.player) })); }
          else S.announce(tt);
          break;
        }
        case 'roundEnd': addLog(null, 'info', t('log.round', { n: ev.round })); break;
        case 'tradeStart': state.ui.trade = { partner: firstPartner(), give: {}, get: {}, msg: null, botOffered: false, open: false }; S.announce(t('trade.title'), { assertive: true }); setTimeout(maybeBotOffer, 500); break;
        case 'tradeOffer': if (g.players[ev.to].type === 'human') state.modal = { type: 'tradeOffer' }; break;
        case 'traded': { var tx = t('log.trade', { from: name(ev.from), to: name(ev.to) }); addLog(ev.from, 'info', tx); if (state.ui.trade) { state.ui.trade.msg = { ok: true, text: t('trade.accepted', { to: name(ev.to) }) }; state.ui.trade.give = {}; state.ui.trade.get = {}; } S.announce(tx); break; }
        case 'tradeDeclined': {
          var why = ev.reason && g.players[ev.to].type === 'bot' ? t('trade.why.' + ev.reason, { name: name(ev.to) }) : t('trade.declined', { to: name(ev.to) });
          addLog(ev.to, 'info', why); if (state.ui.trade) state.ui.trade.msg = { ok: false, text: why }; S.announce(why); break;
        }
        case 'tradeEnd': state.ui.trade = null; break;
        case 'passed': addLog(ev.player, 'info', say('log.passed', ev.player)); break;
        case 'gameOver': addLog(null, 'good', t('log.over')); break;
      }
    });
  }

  function maybeOutcome(ev) {
    var g = state.game;
    var involved = g.players[ev.attacker].type === 'human' || (ev.blocker != null && g.players[ev.blocker].type === 'human') || Object.keys(state.ui.asked || {}).length > 0;
    var mode = state.settings.realLife;
    var fresh = mode === 'off' ? [] : ev.tactics.filter(function (k) { return mode === 'always' || !state.ui.explained[k]; });
    if (involved || fresh.length) {
      fresh.forEach(function (k) { state.ui.explained[k] = true; });
      state.modal = { type: 'outcome', ev: ev, fresh: fresh.slice(0, 2) };
    }
  }
  function closeModal() {
    var m = state.modal; state.modal = null; emit();
    if (m && m.type === 'outcome' && state.game && state.game.phase === 'over') { finishGame(); return; }
    schedule();
  }
  function finishGame() {
    if (state.ui.gameOverPending) return;
    state.ui.gameOverPending = true; clearTimeout(timer);
    setTimeout(function () { state.route = 'over'; emit(); SB.sound && SB.sound.sfx('fanfare'); }, state.modal ? 0 : 600);
  }

  /* ---------------- your turn ---------------- */
  function setMode(mode) { state.ui.mode = mode; state.ui.sel = []; state.ui.slot = null; emit(); }
  function toggleSel(tactic) {
    var u = state.ui, max = Math.min(3, E.availableTactics(state.game).length);
    if (u.mode === 'collect2') u.sel = [tactic];
    else { var i = u.sel.indexOf(tactic); if (i >= 0) u.sel.splice(i, 1); else if (u.sel.length < max) u.sel.push(tactic); }
    SB.sound && SB.sound.sfx('tick');
    emit();
  }
  function takeChips() {
    var u = state.ui, pid = state.game.current;
    var ok = u.mode === 'collect2' ? dispatch({ type: 'collectSame', player: pid, tactic: u.sel[0] }) : dispatch({ type: 'collectDifferent', player: pid, tactics: u.sel.slice() });
    if (ok) u.sel = [];
  }
  function pickVictim(slot) {
    state.ui.mode = 'plan'; state.ui.slot = slot; emit();
    setTimeout(function () { var el = root.document.getElementById('plan-title'); if (el) { el.setAttribute('tabindex', '-1'); el.focus(); } }, 30);
  }
  function pitch() {
    var g = state.game, pid = g.current, slot = state.ui.slot;
    if (state.settings.autoRead) S.speech.speak(pitchText(pid, g.active[slot]));
    state.ui.mode = 'choose';
    dispatch({ type: 'attempt', player: pid, slot: slot });
  }
  function toggleReturn(tactic, delta) {
    var r = state.ui.ret, p = state.game.players[state.game.current];
    r[tactic] = Math.max(0, Math.min(p.chips[tactic], (r[tactic] || 0) + delta)); emit();
  }
  function confirmReturn() {
    var r = {}; Object.keys(state.ui.ret).forEach(function (k) { if (state.ui.ret[k]) r[k] = state.ui.ret[k]; });
    if (dispatch({ type: 'returnChips', player: state.game.current, chips: r })) state.ui.ret = {};
  }

  /* ---------------- defense ---------------- */
  function openDefense(pid) {
    var can = E.blockableTactic(state.game, pid);
    if (state.settings.defensePrompt === 'canBlock' && !can) { timer = setTimeout(function () { dispatch({ type: 'defend', player: pid, block: false }); }, 300); return; }
    state.ui.asked[pid] = true;
    state.modal = { type: 'defense', pid: pid, step: 'ask' }; emit();
  }
  function defenseChoice(block) {
    var m = state.modal, g = state.game, pid = m.pid, can = E.blockableTactic(g, pid);
    if (block && can) { m.step = 'say'; emit(); if (state.settings.autoRead) S.speech.speak(defendText(g.players[pid].defense)); return; }
    if (block && !can) { m.step = 'mismatch'; emit(); return; }
    if (!block && can && state.settings.coach) { m.step = 'missed'; emit(); return; }
    state.modal = null; dispatch({ type: 'defend', player: pid, block: false });
  }
  function defenseConfirm() {
    var m = state.modal; state.modal = null;
    dispatch({ type: 'defend', player: m.pid, block: m.step === 'say' || m.step === 'mismatch' });
  }

  /* ---------------- trading ---------------- */
  function tradeMe() { var hs = humans(); return state.ui.viewer != null && hs.indexOf(state.ui.viewer) >= 0 ? state.ui.viewer : hs[0]; }
  function firstPartner() { var me = tradeMe(); var o = state.game.players.filter(function (p) { return p.id !== me; }); return o.length ? o[0].id : null; }
  function maybeBotOffer() {
    var g = state.game;
    if (!g || g.phase !== 'trade' || g.trade.pending || !state.ui.trade || state.ui.trade.botOffered) return;
    state.ui.trade.botOffered = true;
    if (Math.random() > 0.4) return;
    var me = tradeMe(), bots = g.players.filter(function (p) { return p.type === 'bot'; });
    for (var i = 0; i < bots.length; i++) { var offer = B.proposeTrade(g, bots[i].id, me); if (offer) { dispatch(offer); return; } }
  }
  function tradeSet(patch) { Object.assign(state.ui.trade, patch); state.ui.trade.msg = null; emit(); }
  function tradeAdjust(side, tactic, delta) {
    var tr = state.ui.trade, g = state.game;
    var owner = side === 'give' ? g.players[tradeMe()] : g.players[tr.partner];
    tr[side][tactic] = Math.max(0, Math.min(owner.chips[tactic], (tr[side][tactic] || 0) + delta)); tr.msg = null; emit();
  }
  function tradePropose() { var tr = state.ui.trade; dispatch({ type: 'proposeTrade', player: tradeMe(), to: tr.partner, give: tr.give, get: tr.get }); }
  function tradeRespond(accept) { var o = state.game.trade.pending; state.modal = null; dispatch({ type: 'respondTrade', player: o.to, accept: accept }); }
  function tradeFinish() { dispatch({ type: 'endTrade', player: tradeMe() }); }
  function endGameNow() { state.modal = null; dispatch({ type: 'endGame', player: 0 }); }

  /* ---------------- boot ---------------- */
  function subscribe(fn) { listeners.push(fn); }
  function boot() {
    S.settings.captureHost();
    S.settings.apply(state.settings);
    if (SB.club) { SB.club.onPick = pick; if (SB.club.failed) clubFailed(); if (SB.club.ready) clubReady(); }
    root.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !state.modal && state.section && state.route === 'club') { e.preventDefault(); closeSection(); }
    });
    root.addEventListener('hashchange', function () { var h = (root.location.hash || '').replace('#', ''); if (state.entered && SECTIONS.indexOf(h) >= 0 && (!state.section || state.section.id !== h)) openSection(h); });
    SB.ui.mount();
  }
  /* the 3D module loads after this file; hook it up when it appears */
  var hook = setInterval(function () {
    if (SB.club && !SB.club._hooked) { SB.club._hooked = true; SB.club.onPick = pick; if (SB.club.failed) clubFailed(); else if (SB.club.ready) clubReady(); clearInterval(hook); }
  }, 100);
  setTimeout(function () { clearInterval(hook); if (!SB.club) clubFailed(); }, 20000);

  SB.app = {
    get state() { return state; }, settings: settings, updateSettings: updateSettings, subscribe: subscribe, set: set, emit: emit,
    SECTIONS: SECTIONS, NPC_COLORS: NPC_COLORS, enter: enter, enterPlain: enterPlain, clubReady: clubReady, clubFailed: clubFailed,
    openSection: openSection, closeSection: closeSection, toggleInvite: toggleInvite, sitDown: sitDown, dealNext: dealNext, leaveTable: leaveTable, playAgain: playAgain,
    name: name, say: say, soloHuman: soloHuman, humans: humans, isSoloYou: isSoloYou, npcOf: npcOf, colorOf: colorOf,
    pitchText: pitchText, defendText: defendText, tacticNames: tacticNames, chipWords: chipWords, toast: toast,
    dispatch: dispatch, whoActs: whoActs, handoffDone: handoffDone, botContinue: botContinue, schedule: schedule,
    setMode: setMode, toggleSel: toggleSel, takeChips: takeChips, pickVictim: pickVictim, pitch: pitch, toggleReturn: toggleReturn, confirmReturn: confirmReturn,
    defenseChoice: defenseChoice, defenseConfirm: defenseConfirm, closeModal: closeModal, endGameNow: endGameNow,
    tradeSet: tradeSet, tradeAdjust: tradeAdjust, tradePropose: tradePropose, tradeRespond: tradeRespond, tradeFinish: tradeFinish, tradeMe: tradeMe,
    boot: boot
  };
})(window);
