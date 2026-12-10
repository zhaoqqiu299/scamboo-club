/*
 * Scamboo Club — app controller: the club (enter, explore, invite, sit down)
 * and the game loop (you against the regulars: bots, defense prompts,
 * outcomes). The game is played on the 3D table; a list view of the same
 * table is there for screen readers, small screens and devices without 3D.
 */
(function (root) {
  'use strict';
  var SB = root.SB, E = SB.engine, B = SB.bots, S = SB.services, D = SB.data;
  var t = SB.i18n.t, L = SB.i18n.L;

  var SECTIONS = ['tricks', 'victims', 'defenses', 'regulars', 'why', 'call', 'rules', 'notes', 'print', 'play'];
  var NPC_COLORS = { 'yahooze': '#f2c14e', 'scamboo': '#f0874f', 'sagi-sushi': '#4cc3b8', 'officer-whang': '#7aa7ec', 'confidence-man': '#e07a6a', 'perfect-lover-alex': '#ef8fb0' };
  var YOU = 0;

  function freshUi() {
    return { mode: 'choose', sel: [], slot: null, ret: {}, botReady: null, botThought: null, intro: false,
             explained: {}, asked: {}, gameOverPending: false, banner: null };
  }

  var state = {
    entered: false, plain: false, clubReady: false, clubFailed: false,
    route: 'club', section: null, settings: S.settings.load(),
    invited: ['officer-whang', 'perfect-lover-alex', 'scamboo'],
    table: { skill: 'easy', target: 6 },
    game: null, ui: freshUi(), log: [], modal: null, toast: null, callStep: 0, callChoice: null, callDeclined: false,
    callIdx: Math.floor(Math.random() * 6)
  };
  var listeners = [], timer = null, toastTimer = null, bannerTimer = null, logId = 0, thinkToken = 0;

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
  function phoneSize() { return Math.min(root.innerWidth, root.innerHeight) < 560; }
  /** '3d' = play on the 3D table, 'list' = the same table as an accessible list */
  function tableView() {
    if (state.plain || !SB.club || !SB.club.sit || state.clubFailed) return 'list';
    return state.settings.tableView || (phoneSize() ? 'list' : '3d');
  }
  function setTableView(v) {
    updateSettings({ tableView: v });
    if (SB.club && SB.club.sync && state.game) SB.club.sync(state.game, state.ui);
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
      state.callIdx++;   // a different regular rings each time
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
  function humans() { return [YOU]; }
  function soloHuman() { return true; }
  function isSoloYou(pid) { return pid === YOU; }
  function name(pid) { var p = state.game && state.game.players[pid]; return p ? p.name : ''; }
  function say(key, pid, params) {
    var p = Object.assign({ name: name(pid) }, params || {});
    if (pid === YOU && SB.i18n.dict.en[key + '.you']) return t(key + '.you', p);
    return t(key, p);
  }
  function npcOf(pid) { var p = state.game && state.game.players[pid]; return p && p.type === 'bot' ? p.npc : null; }
  function colorOf(pid) { var n = npcOf(pid); return n ? NPC_COLORS[n] : '#ffcf3a'; }
  function tacticNames(ids) { return SB.i18n.list(ids.map(function (k) { return L(D.tactic[k].name); })); }
  function chipWords(list) {
    var c = {}; list.forEach(function (k) { c[k] = (c[k] || 0) + 1; });
    return SB.i18n.list(Object.keys(c).map(function (k) { return (c[k] > 1 ? c[k] + ' ' : '') + L(D.tactic[k].name); }));
  }
  function pitchText(attacker, victimId) {
    var v = D.victim[victimId];
    return t('pitch.scam', { victim: L(v.name), tactics: tacticNames(Object.keys(v.needs)), because: L(v.because) });
  }
  function defendText(defenseId, tactic) {   // tactic: the one blocked (defaults to the card's first match in the pending scam)
    var d = D.defense[defenseId], g = state.game;
    if (!tactic && g && g.pending) tactic = D.blockOf(defenseId, g.pending.tactics);
    return t('pitch.defend', { card: L(d.name), tactic: L(D.tactic[tactic || d.blocks[0]].name) });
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
  function club3d() { return tableView() === '3d' && SB.club && SB.club.say ? SB.club : null; }
  /* the regulars (and the scam caller) talk out loud: on with sound or read-aloud, unless switched off */
  function voicesOn() { var s = state.settings; return s.talk === true || (s.talk !== false && (!!s.sound || !!s.autoRead)); }
  /* at the table they say what they have recorded in their own voices (the rest stays in their speech bubble);
     with read-aloud on, the browser reads the rest too */
  function voice(pid, text) { var npc = npcOf(pid); if (npc && text && voicesOn() && state.route === 'game') { S.speech.speakAs(npc, text, { interrupt: false, clipsOnly: !state.settings.autoRead }); return true; } return false; }

  /* ---------------- sit down ---------------- */
  function sitDown() {
    var tb = state.table;
    if (!state.invited.length) { toast(t('club.play.min')); return; }
    var players = [{ name: t('g3.you'), type: 'human', lastScam: 4 }];
    state.invited.forEach(function (id) { players.push({ name: L(D.scammer[id].name), type: 'bot', level: tb.skill, scammer: id, npc: id, lastScam: Math.floor(Math.random() * 5) }); });
    state.game = E.createGame({ players: players, targetScore: tb.target });
    state.game.players.forEach(function (p, i) { p.npc = players[i].npc || null; });
    state.ui = freshUi(); state.log = []; state.modal = null;
    addLog(null, 'info', say('log.start', state.game.current));
    state.section = null;
    if (SB.club) SB.club.panelOpen = false;
    try { if (root.location.hash) root.history.replaceState(null, '', root.location.pathname + root.location.search); } catch (e) { /* sandbox */ }
    var go = function () {
      state.route = 'game'; state.ui.intro = true; emit(); if (SB.sound) SB.sound.duck(true);
      setTimeout(function () { var b = root.document.querySelector('[data-intro-go]'); if (b) b.focus(); }, 60);
    };
    emit();
    // always lay the game out on the 3D table when there is one (the list view can be switched to at any time)
    if (SB.club && SB.club.sit && !state.plain && !state.clubFailed) SB.club.sit(state.game, go); else go();
  }
  function startPlay() { state.ui.intro = false; emit(); schedule(); }
  function leaveTable() {
    clearTimeout(timer); S.speech.stop();
    state.route = 'club'; state.game = null; state.modal = null; state.ui = freshUi();
    if (SB.club && SB.club.stand && !state.plain && !state.clubFailed) SB.club.stand();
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
    return null;
  }
  function paceDelay() { var p = state.settings.pace; return p === 'fast' ? 500 : p === 'slow' ? 2400 : 1300; }

  function schedule() {
    clearTimeout(timer);
    var g = state.game;
    if (!g || state.route !== 'game' || state.modal || state.ui.intro) return;
    if (g.phase === 'over') { if (!state.ui.gameOverPending) finishGame(); return; }
    var actor = whoActs(g);
    if (!actor) return;
    var p = g.players[actor.pid];
    if (p.type === 'bot') {
      var step = state.settings.pace === 'step', bt = state.ui.botThought;
      if (bt && bt.pid === actor.pid && bt.kind === actor.kind) { if (!step) timer = setTimeout(botAct, 1400); return; }
      timer = setTimeout(function () { botThink(actor, !step); }, step ? 60 : actor.kind === 'defense' ? 250 : 550);
      return;
    }
    if (actor.kind === 'defense') openDefense(actor.pid);
  }
  function thinkDelay(quick) { var p = state.settings.pace; return quick ? (p === 'fast' ? 350 : p === 'slow' ? 1400 : 850) : (p === 'fast' ? 900 : p === 'slow' ? 3600 : 2300); }
  /* A regular decides, says what they are thinking (bubble, coach bar, voice), waits, then acts. */
  function botThink(actor, auto) {
    var g = state.game, now = whoActs(g);
    if (!g || !now || now.pid !== actor.pid || now.kind !== actor.kind || g.players[actor.pid].type !== 'bot') return;
    var pid = actor.pid, npc = npcOf(pid);
    var a = actor.kind === 'defense' ? { type: 'defend', player: pid, block: B.decideBlock(g, pid) } : B.chooseAction(g, pid);
    var th = SB.thoughts ? SB.thoughts.think(g, pid, a) : null, token = ++thinkToken;
    state.ui.botThought = { pid: pid, kind: actor.kind, text: th && th.text, action: a, token: token };
    if (npc && a && a.type === 'attempt' && voicesOn()) S.speech.prefetch(pitchText(pid, g.active[a.slot]), npc);   // their pitch comes next
    var c3 = club3d();
    if (th && th.text) {
      if (!th.quick) addLog(pid, 'think', th.text);
      S.announce(name(pid) + ': ' + th.text, { speak: false });
      if (c3 && npc) { c3.say(npc, th.text, th.quick ? 1800 : 4200); c3.react(npc, 'think', th.quick ? 900 : 2600); }
    }
    if (!auto) { state.ui.botReady = actor; emit(); return; }
    emit();
    var talking = !!(th && th.text && th.speak && voicesOn() && npc), spoke = false, timeUp = false;
    var go = function () { if (token === thinkToken) botAct(); };
    if (talking) S.speech.speakAs(npc, th.text, { interrupt: false, clipsOnly: !state.settings.autoRead, onDone: function () { spoke = true; if (timeUp) setTimeout(go, 250); } });
    timer = setTimeout(function () { timeUp = true; if (!talking || spoke) go(); else timer = setTimeout(go, 6500); }, thinkDelay(th && th.quick));
  }
  function botAct() {
    var bt = state.ui.botThought, g = state.game;
    if (!bt || !g) return;
    var now = whoActs(g);
    state.ui.botThought = null; state.ui.botReady = null;
    if (!now || now.pid !== bt.pid || now.kind !== bt.kind) { emit(); schedule(); return; }
    dispatch(bt.action);
  }
  function botContinue() {
    if (state.ui.botThought) { botAct(); return; }
    var actor = whoActs(state.game); if (actor) botThink(actor, false);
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
  function ruleMessage(code) { var k = 'err.' + code; return SB.i18n.dict.en[k] ? t(k) : code; }
  function addLog(pid, kind, text) {
    state.log.push({ id: ++logId, pid: pid, kind: kind, text: text });
    if (state.log.length > 90) state.log.shift();
  }

  function handleEvents(events) {
    var g = state.game, c3 = club3d();
    events.forEach(function (ev) {
      switch (ev.type) {
        case 'collected': {
          var txt = say('log.collected', ev.player, { list: chipWords(ev.tactics) }); addLog(ev.player, 'info', txt); S.announce(txt); SB.sound && SB.sound.sfx('chip');
          var cn = npcOf(ev.player), cl = cn && SB.thoughts ? SB.thoughts.line(g, ev) : null;
          if (cl) { if (c3) c3.say(cn, cl, 2600); voice(ev.player, cl); }
          break;
        }
        case 'returned': { var tr = say('log.returned', ev.player, { list: chipWords(ev.tactics) }); addLog(ev.player, 'info', tr); S.announce(tr); break; }
        case 'mustReturn': if (ev.player === YOU) { state.ui.ret = {}; S.announce(t('game.mustReturn', { total: ev.count + 10, n: ev.count }), { assertive: true }); } break;
        case 'attempt': {
          var at = say('log.attempt', ev.player, { victim: L(D.victim[ev.victim].name) });
          var npc = npcOf(ev.player);
          if (npc) addLog(ev.player, 'quote', '“' + L(D.scammer[npc].quote) + '”');
          addLog(ev.player, 'hot', at + ' “' + pitchText(ev.player, ev.victim) + '”');
          if (ev.revealed) addLog(ev.player, 'info', say('log.revealed', ev.player, { scammer: L(D.scammer[g.players[ev.player].scammer].name) }));
          if (npc && c3) c3.say(npc, pitchText(ev.player, ev.victim), 5200);
          state.ui.asked = {};
          var saidIt = npc ? voice(ev.player, pitchText(ev.player, ev.victim)) : false;
          S.announce(at + ' ' + pitchText(ev.player, ev.victim), { assertive: true, interrupt: true, speak: !saidIt });
          SB.sound && SB.sound.sfx('scam');
          break;
        }
        case 'pass': if (g.players[ev.player].type === 'bot') addLog(ev.player, 'info', say('log.pass', ev.player)); break;
        case 'blockMismatch': addLog(ev.player, 'info', say('log.mismatch', ev.player)); break;
        case 'blocked': {
          var bt = isSoloYou(ev.blocker) ? t('out.youBlocked') + ' ' + defendText(ev.defense, ev.tactic) : t('log.blocked', { blocker: name(ev.blocker), card: L(D.defense[ev.defense].name), victim: L(D.victim[ev.victim].name) });
          var saidB = npcOf(ev.blocker) ? voice(ev.blocker, defendText(ev.defense, ev.tactic)) : false;
          addLog(ev.blocker, 'def', bt); S.announce(bt, { assertive: true, speak: !saidB }); SB.sound && SB.sound.sfx('block');
          if (ev.newVictim) addLog(null, 'info', t('log.newVictim', { victim: L(D.victim[ev.newVictim].name) }));
          if (c3) { var bn = npcOf(ev.blocker), an = npcOf(ev.attacker); if (bn) { c3.say(bn, defendText(ev.defense, ev.tactic), 4200); c3.react(bn, 'nod'); } if (an) c3.react(an, 'shake'); }
          maybeOutcome(ev); break;
        }
        case 'scammed': {
          var st = isSoloYou(ev.attacker) ? t('out.youScored', { victim: L(D.victim[ev.victim].name), pts: SB.i18n.plural('game.points', ev.points) })
                                         : t('log.scammed', { name: name(ev.attacker), victim: L(D.victim[ev.victim].name), pts: ev.points });
          addLog(ev.attacker, 'good', st); S.announce(st, { assertive: true }); SB.sound && SB.sound.sfx('win');
          if (ev.newVictim) addLog(null, 'info', t('log.newVictim', { victim: L(D.victim[ev.newVictim].name) }));
          if (c3) { var wn = npcOf(ev.attacker); if (wn) c3.react(wn, 'cheer'); else g.players.forEach(function (p) { if (p.npc) c3.react(p.npc, 'shake'); }); }
          maybeOutcome(ev); break;
        }
        case 'turnStart': {
          state.ui.mode = 'choose'; state.ui.sel = []; state.ui.slot = null; state.ui.botReady = null;
          var tt = say('log.turn', ev.player);
          if (ev.player === YOU) { S.announce(tt, { assertive: true }); SB.sound && SB.sound.sfx('turn'); banner(t('g.banner.you')); }
          else { S.announce(tt, { speak: !voicesOn() }); var tn = npcOf(ev.player); if (tn && c3) c3.react(tn, 'nod'); }
          break;
        }
        case 'roundEnd': addLog(null, 'info', t('log.round', { n: ev.round })); break;
        case 'passed': addLog(ev.player, 'info', say('log.passed', ev.player)); break;
        case 'gameOver': {
          addLog(null, 'good', t('log.over'));
          if (c3) g.winners.forEach(function (w) { var n = npcOf(w); if (n) c3.react(n, 'cheer'); });
          break;
        }
      }
    });
  }

  function maybeOutcome(ev) {
    var g = state.game;
    var involved = ev.attacker === YOU || ev.blocker === YOU || Object.keys(state.ui.asked || {}).length > 0;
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
    setTimeout(function () { state.route = 'over'; emit(); SB.sound && SB.sound.sfx('fanfare'); }, state.modal ? 0 : 900);
  }

  /* ---------------- your turn ---------------- */
  function myTurn() { var g = state.game; return g && g.phase === 'action' && g.current === YOU && state.route === 'game' && !state.ui.intro; }
  function setMode(mode) { state.ui.mode = mode; state.ui.sel = []; state.ui.slot = null; emit(); }
  /* Tap a chip: add it; tap it again to take two of the same; a third tap puts it back. */
  function toggleSel(tactic) {
    var g = state.game, u = state.ui;
    if (!myTurn()) { toast(t('g3.waitTurn')); return; }
    if (u.mode === 'plan') { u.mode = 'choose'; u.slot = null; }
    var max = Math.min(3, E.availableTactics(g).length), sel = u.sel;
    var isPair = sel.length === 2 && sel[0] === sel[1];
    if (isPair && sel[0] === tactic) u.sel = [];
    else if (isPair) u.sel = [tactic];
    else if (sel.indexOf(tactic) >= 0) {
      if (sel.length === 1) { if (g.supply[tactic] >= 2) u.sel = [tactic, tactic]; else { u.sel = []; toast(t('g3.notTwo', { name: L(D.tactic[tactic].name) })); } }
      else u.sel = sel.filter(function (x) { return x !== tactic; });
    } else if (g.supply[tactic] > 0) {
      if (sel.length < max) u.sel = sel.concat([tactic]); else toast(t('g3.maxThree'));
    }
    SB.sound && SB.sound.sfx('tick');
    var selNow = u.sel.length ? chipWords(u.sel) : t('g3.none');
    S.announce(t('g3.picked') + ' ' + selNow);
    emit();
  }
  function selValid() {
    var g = state.game, sel = state.ui.sel;
    if (!g || !sel.length) return false;
    if (sel.length === 2 && sel[0] === sel[1]) return E.canCollectSame ? E.canCollectSame(g, sel[0]) : g.supply[sel[0]] >= 2;
    return sel.length === Math.min(3, E.availableTactics(g).length);
  }
  function takeChips() {
    var u = state.ui, sel = u.sel;
    if (!selValid()) return;
    var ok = sel.length === 2 && sel[0] === sel[1] ? dispatch({ type: 'collectSame', player: YOU, tactic: sel[0] }) : dispatch({ type: 'collectDifferent', player: YOU, tactics: sel.slice() });
    if (ok) u.sel = [];
  }
  function clearSel() { state.ui.sel = []; emit(); }
  /* Tap a victim: plan the scam when you can, otherwise show the card. */
  function pickVictim(slot) {
    var g = state.game, vid = g.active[slot];
    if (!vid) return;
    if (myTurn() && E.costFor(g, YOU, vid).affordable) {
      state.ui.mode = 'plan'; state.ui.slot = slot; state.ui.sel = []; emit();
      setTimeout(function () { var el = root.document.getElementById('plan-title'); if (el) { el.setAttribute('tabindex', '-1'); el.focus(); } }, 30);
      return;
    }
    set({ modal: { type: 'inspect', kind: 'victim', id: vid } });
  }
  function pitch() {
    var g = state.game, slot = state.ui.slot;
    if (state.settings.autoRead) S.speech.speak(pitchText(YOU, g.active[slot]));
    state.ui.mode = 'choose';
    dispatch({ type: 'attempt', player: YOU, slot: slot });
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
  function endGameNow() { state.modal = null; dispatch({ type: 'endGame', player: 0 }); }

  /* ---------------- print & play ---------------- */
  var KIT = 'assets/print/scamboo-print-and-play.pdf';
  // the whole kit, or one sheet of it (rules, reference-cards, board-mat, player-mats, victim-cards, defense-cards, scammer-cards, chips)
  function kitUrl(part) { return (SB.ui && SB.ui.assetBase ? SB.ui.assetBase : '') + (part ? 'assets/print/scamboo-' + part + '.pdf' : KIT); }

  /* ---------------- boot ---------------- */
  function subscribe(fn) { listeners.push(fn); }
  function boot() {
    S.settings.captureHost();
    S.settings.apply(state.settings);
    if (SB.club) { SB.club.onPick = pick; if (SB.club.failed) clubFailed(); if (SB.club.ready) clubReady(); }
    root.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !state.modal && state.section && state.route === 'club') { e.preventDefault(); closeSection(); }
      if (e.key === 'Escape' && !state.modal && state.route === 'game' && state.ui.mode === 'plan') { e.preventDefault(); setMode('choose'); }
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
    SECTIONS: SECTIONS, NPC_COLORS: NPC_COLORS, YOU: YOU, enter: enter, enterPlain: enterPlain, clubReady: clubReady, clubFailed: clubFailed,
    nextCall: function () { S.speech.stop(); state.callIdx++; state.callStep = 0; state.callChoice = null; state.callDeclined = false; emit(); },
    openSection: openSection, closeSection: closeSection, toggleInvite: toggleInvite, sitDown: sitDown, startPlay: startPlay, leaveTable: leaveTable, playAgain: playAgain,
    tableView: tableView, setTableView: setTableView, kitUrl: kitUrl, voicesOn: voicesOn,
    name: name, say: say, soloHuman: soloHuman, humans: humans, isSoloYou: isSoloYou, npcOf: npcOf, colorOf: colorOf,
    pitchText: pitchText, defendText: defendText, tacticNames: tacticNames, chipWords: chipWords, toast: toast,
    dispatch: dispatch, whoActs: whoActs, botContinue: botContinue, schedule: schedule, myTurn: myTurn,
    setMode: setMode, toggleSel: toggleSel, selValid: selValid, takeChips: takeChips, clearSel: clearSel, pickVictim: pickVictim, pitch: pitch,
    toggleReturn: toggleReturn, confirmReturn: confirmReturn,
    defenseChoice: defenseChoice, defenseConfirm: defenseConfirm, closeModal: closeModal, endGameNow: endGameNow,
    boot: boot
  };
})(window);
