/*
 * Scamboo Club — the game UI.
 *
 * In the 3D club you play right on the table: the 3D scene draws the mats,
 * chips and cards (js/club/board3d.js) and this file adds a light HUD over it:
 * real buttons that sit on top of the chips and cards (data-anchor), name tags
 * above the regulars, a coach bar with the next step, and the table talk.
 * The list view shows the same table as plain, accessible HTML (screen
 * readers, phones, no 3D).
 */
(function (root) {
  'use strict';
  var SB = root.SB, U = SB.ui, html = U.html, t = SB.i18n.t, L = SB.i18n.L, D = SB.data, E = SB.engine;
  var useState = U.useState, useEffect = U.useEffect;
  function A() { return SB.app; }
  function plural(k, n) { return SB.i18n.plural(k, n); }
  function chipSrc(id) { return U.asset('chips/' + D.tactic[id].chip + '.svg'); }
  function tier(score) { return score >= 4 ? 3 : score >= 2 ? 2 : 1; }
  function pts(n) { return n === 1 ? t('g3.pts1') : t('g3.pts', { n: n }); }

  function rich(key, params) {
    var s = t(key, {}), out = [], re = /\{(\w+)\}/g, last = 0, m;
    while ((m = re.exec(s))) { if (m.index > last) out.push(s.slice(last, m.index)); out.push(html`<span class="slot">${params[m[1]]}</span>`); last = re.lastIndex; }
    if (last < s.length) out.push(s.slice(last));
    return out;
  }
  function pitchParams(vid) { var v = D.victim[vid]; return { victim: L(v.name), tactics: A().tacticNames(Object.keys(v.needs)), because: L(v.because) }; }
  function defendParams(did, tac) {   // tac: the tactic blocked (defaults to the card's first match in the pending scam)
    var d = D.defense[did], g = A().state.game;
    if (!tac && g && g.pending) tac = D.blockOf(did, g.pending.tactics);
    return { card: L(d.name), tactic: L(D.tactic[tac || d.blocks[0]].name) };
  }

  function Avatar(props) {
    var p = props.player, npc = p && p.npc;
    var style = '--c:' + (npc ? A().NPC_COLORS[npc] : '#ffcf3a');
    if (npc) return html`<img class=${props.cls || 'seat__av'} style=${style} src=${U.asset('scammers/' + D.scammer[npc].img + '.webp')} alt="" width="262" height="262" />`;
    return html`<span class=${props.cls || 'seat__av'} style=${style}><${U.Icon} name="user" /></span>`;
  }

  /* what a victim card needs, for the chips you have */
  function needText(g, vid) {
    var c = E.costFor(g, 0, vid);
    if (c.affordable) return t('g3.ready');
    return t('g3.need', { list: SB.i18n.list(Object.keys(c.missing).map(function (k) { return (c.missing[k] > 1 ? c.missing[k] + ' ' : '') + L(D.tactic[k].name); })) });
  }
  function hintFor(g, pid) {
    var ready = E.affordableSlots(g, pid);
    if (ready.length) {
      var best = ready.slice().sort(function (a, b) { return D.victim[g.active[b]].score - D.victim[g.active[a]].score; })[0];
      return t('game.hintReady', { name: L(D.victim[g.active[best]].name) });
    }
    var bestSlot = null, bestRank = -1;
    g.active.forEach(function (vid, slot) { if (!vid) return; var c = E.costFor(g, pid, vid); var r = D.victim[vid].score / (c.missingTotal + 1); if (r > bestRank) { bestRank = r; bestSlot = slot; } });
    if (bestSlot == null) return null;
    var vid2 = g.active[bestSlot], c2 = E.costFor(g, pid, vid2);
    var miss = Object.keys(c2.missing).map(function (k) { return c2.missing[k] + ' ' + L(D.tactic[k].name); });
    var txt = t('game.hintNeed', { name: L(D.victim[vid2].name), pts: plural('game.points', D.victim[vid2].score), list: SB.i18n.list(miss) });
    var free = Object.keys(c2.fromCard);
    if (free.length) txt += ' ' + t('game.hintCard', { list: A().tacticNames(free) });
    return txt;
  }
  function Tip(props) {
    if (!A().settings().coach || !props.text) return null;
    return html`<div class="tip" role="note"><${U.Icon} name="bulb" /><div>${props.text}</div></div>`;
  }

  /* ---------------- the coach: what to do now (3D and list view) ---------------- */
  function Picked() {
    var a = A(), g = a.state.game, sel = a.state.ui.sel, pair = sel.length === 2 && sel[0] === sel[1];
    var max = pair ? 2 : Math.min(3, E.availableTactics(g).length), slots = [];
    for (var i = 0; i < max; i++) slots.push(sel[i] || null);
    return html`<div class="picked" aria-live="polite"><span class="picked__lbl">${t('g3.picked')}</span>
      ${slots.map(function (k) { return k ? html`<img class="picked__chip" src=${chipSrc(k)} alt=${L(D.tactic[k].name)} width="200" height="200" />` : html`<span class="picked__empty" aria-hidden="true"></span>`; })}
      ${sel.length ? null : html`<span class="vh">${t('g3.none')}</span>`}</div>`;
  }
  function TurnPanel(props) {
    var a = A(), g = props.game, me = g.players[0], ui = a.state.ui;
    if (props.compact) return html`<div class="act act--turn act--compact">
      <div class="act__head"><h2 class="act__title" id="act-h">${t('g3.yourTurn')}</h2><p class="act__help">${t('g3.turnHelp')}</p>
        <span class="act__me">${pts(me.score)} · ${t('g3.chipsN', { n: E.chipTotal(me.chips) })}</span></div>
      ${props.narrow ? html`<ul class="chip-picker" aria-label=${t('g3.supply')}>${D.TACTIC_IDS.map(function (k) {
        var n = ui.sel.filter(function (x) { return x === k; }).length;
        return html`<li><button type="button" class="cp" aria-pressed=${n ? 'true' : 'false'} disabled=${!g.supply[k]} aria-label=${anchorLabel(g, 'chip:' + k)} onClick=${function () { a.toggleSel(k); }}>
          <img src=${chipSrc(k)} alt="" width="200" height="200" />${n > 1 ? html`<span class="cp__n" aria-hidden="true">×2</span>` : null}</button></li>`;
      })}</ul>` : null}
      <div class="act__row">
        <${Picked} />
        <div class="row act__btns">
          <button type="button" class="btn btn--gold" disabled=${!a.selValid()} onClick=${a.takeChips}><${U.Icon} name="check" />${t('g3.take')}</button>
          ${ui.sel.length ? html`<button type="button" class="btn btn--ghost" onClick=${a.clearSel}>${t('g3.clear')}</button>` : null}
        </div>
      </div>
    </div>`;
    return html`<div class="act act--turn">
      <div class="act__head"><h2 class="act__title" id="act-h">${t('g3.yourTurn')}</h2>
        <span class="act__me">${pts(me.score)} · ${t('g3.chipsN', { n: E.chipTotal(me.chips) })}</span></div>
      <p class="act__help">${t('g3.turnHelp')}</p>
      <div class="act__row">
        <${Picked} />
        <div class="row act__btns">
          <button type="button" class="btn btn--gold" disabled=${!a.selValid()} onClick=${a.takeChips}><${U.Icon} name="check" />${t('g3.take')}</button>
          ${ui.sel.length ? html`<button type="button" class="btn btn--ghost" onClick=${a.clearSel}>${t('g3.clear')}</button>` : null}
        </div>
      </div>
      ${props.compact ? null : html`<${Tip} text=${hintFor(g, 0)} />`}
    </div>`;
  }
  function PlanPanel(props) {
    var a = A(), g = props.game, slot = a.state.ui.slot, vid = g.active[slot];
    if (!vid) return null;
    var v = D.victim[vid], c = E.costFor(g, 0, vid), pp = pitchParams(vid);
    return html`<div class="act act--plan">
      <div class="act__head"><h2 class="act__title" id="plan-title">${t('g3.planTitle', { name: L(v.name) })}</h2><span class="act__me">${pts(v.score)}</span></div>
      <div class="plan-row">
        <img class="plan-row__art" src=${U.asset('victims/' + vid + '.webp')} alt="" width="122" height="122" />
        <ul class="plan plan--inline">${Object.keys(v.needs).map(function (k) {
          var free = c.fromCard[k] || 0, pay = c.pay[k] || 0;
          return html`<li><${U.Chip} id=${k} count=${v.needs[k] > 1 ? v.needs[k] : null} />
            <span class="row" style="gap:.3rem">${free ? html`<span class="tag tag--good">${t('game.planCard')}</span>` : null}${pay ? html`<span class="tag">${pay} ${t('game.planChip')}</span>` : null}</span></li>`;
        })}</ul>
      </div>
      <p><strong>${t('g3.say')}</strong></p>
      <div class="say-row"><p class="pitch">${rich('pitch.scam', pp)}</p><${U.ReadAloud} text=${t('pitch.scam', pp)} compact=${true} /></div>
      <div class="row">
        <button type="button" class="btn btn--pink btn--lg" onClick=${a.pitch}><${U.Icon} name="alarm" />${t('g3.pitch')}</button>
        <button type="button" class="btn btn--ghost" onClick=${function () { a.setMode('choose'); }}><${U.Icon} name="back" />${t('g3.back')}</button>
      </div>
    </div>`;
  }
  function ReturnPanel(props) {
    var g = props.game, p = g.players[props.pid], a = A(), ui = a.state.ui;
    var total = E.chipTotal(p.chips), need = total - E.CHIP_LIMIT;
    var picked = Object.keys(ui.ret).reduce(function (n, k) { return n + (ui.ret[k] || 0); }, 0);
    return html`<div class="act">
      <h2 class="act__title" id="act-h">${t('game.chips')}</h2>
      <p>${t('game.mustReturn', { total: total, n: need })}</p>
      <ul class="plan plan--grid">${D.TACTIC_IDS.filter(function (k) { return p.chips[k] > 0; }).map(function (k) {
        var r = ui.ret[k] || 0;
        return html`<li><${U.Chip} id=${k} count=${p.chips[k]} /><span class="stepper">
          <button type="button" class="icon-btn" aria-label=${t('ret.less', { t: L(D.tactic[k].name) })} disabled=${r <= 0} onClick=${function () { a.toggleReturn(k, -1); }}><${U.Icon} name="minus" /></button>
          <span class="tnum" style="min-width:1.4rem;text-align:center">${r}</span>
          <button type="button" class="icon-btn" aria-label=${t('ret.more', { t: L(D.tactic[k].name) })} disabled=${r >= p.chips[k] || picked >= need} onClick=${function () { a.toggleReturn(k, 1); }}><${U.Icon} name="plus" /></button></span></li>`;
      })}</ul>
      <div class="row"><strong aria-live="polite">${t('game.returnSel', { n: picked, max: need })}</strong>
        <button type="button" class="btn btn--gold" disabled=${picked !== need} onClick=${a.confirmReturn}>${t('game.returnBtn')}</button></div>
    </div>`;
  }
  function BotPanel(props) {
    var a = A(), ui = a.state.ui, isDef = props.actor.kind === 'defense';
    var p = props.game.players[props.actor.pid];
    return html`<div class="act act--bot" style=${'--c:' + a.colorOf(p.id)}>
      <div class="act__row">
        <div class="row" style="flex-wrap:nowrap;min-width:0"><${Avatar} player=${p} />
          <div style="min-width:0"><h2 class="act__title" id="act-h">${isDef ? t('def.title') : t('g3.botTurn', { name: a.name(p.id) })}</h2>
          ${ui.botThought && ui.botThought.pid === p.id && ui.botThought.text
            ? html`<p class="act__thought" aria-live="polite"><span class="vh">${a.name(p.id)}: </span>“${ui.botThought.text}”</p>`
            : html`<p class="muted">${isDef ? t('g3.waitingDef') : t('g3.thinking')}</p>`}</div></div>
        ${ui.botReady ? html`<button type="button" class="btn btn--gold btn--lg" data-autofocus onClick=${a.botContinue}><${U.Icon} name="next" />${t('game.botStep')}</button>` : null}
      </div>
    </div>`;
  }
  function Coach(props) {
    var a = A(), g = props.game, actor = a.whoActs(g);
    if (!actor) return html`<div class="act"><h2 class="act__title" id="act-h">${t('over.title')}</h2></div>`;
    var p = g.players[actor.pid];
    if (p.type === 'bot') return html`<${BotPanel} game=${g} actor=${actor} />`;
    if (actor.kind === 'defense') return html`<div class="act"><h2 class="act__title" id="act-h">${t('def.title')}</h2><p>${t('def.q')}</p></div>`;
    if (actor.kind === 'discard') return html`<${ReturnPanel} game=${g} pid=${actor.pid} />`;
    if (a.state.ui.mode === 'plan') return html`<${PlanPanel} game=${g} />`;
    return html`<${TurnPanel} game=${g} compact=${props.compact} narrow=${props.narrow} />`;
  }

  /* ---------------- intro: three steps ---------------- */
  function Intro() {
    var a = A(), g = a.state.game, me = g.players[0], sc = D.scammer[me.scammer], d = D.defense[me.defense];
    var steps = [['1', 'g3.s1t', 'g3.s1b', chipSrc('urgency')], ['2', 'g3.s2t', 'g3.s2b', U.asset('victims/lonely-lizard.webp')], ['3', 'g3.s3t', 'g3.s3b', U.asset('defense/' + d.img + '.webp')]];
    return html`<div class="intro" role="dialog" aria-modal="true" aria-labelledby="intro-title">
      <div class="intro__box">
        <p class="eyebrow">${t('g3.introKicker')}</p>
        <h2 id="intro-title" class="intro__title">${t('g3.introTitle')}</h2>
        <ol class="intro__steps">${steps.map(function (s) {
          return html`<li><span class="intro__n" aria-hidden="true">${s[0]}</span><img src=${s[3]} alt="" width="120" height="120" />
            <div><h3>${t(s[1])}</h3><p>${t(s[2])}</p></div></li>`;
        })}</ol>
        <div class="intro__cards">
          <div class="mini" style="--c:#ff3ea5"><img src=${U.asset('scammers/' + sc.img + '.webp')} alt="" width="262" height="262" />
            <span><span class="eyebrow">${t('deal.scammer')}</span><br /><span class="mini__name">${L(sc.name)}</span><br /><span class="mini__sub">${t('g3.free', { list: a.tacticNames(sc.tactics) })}</span></span></div>
          <div class="mini mini--def"><img src=${U.asset('defense/' + d.img + '.webp')} alt="" width="250" height="220" />
            <span><span class="eyebrow" style="color:var(--cyan-ink)">${t('deal.defense')}</span><br /><span class="mini__name">${L(d.name)}</span><br /><span class="mini__sub">${t('g3.blocks', { name: U.blockNames(d.id) })}</span></span></div>
        </div>
        <p class="intro__goal"><${U.Icon} name="trophy" />${t('g3.goal', { n: g.targetScore })}</p>
        <div class="row" style="justify-content:center">
          <button type="button" class="btn btn--gold btn--lg" data-intro-go onClick=${a.startPlay}><${U.Icon} name="play" />${t('g3.go')}</button>
          <button type="button" class="btn btn--ghost" onClick=${function () { a.set({ modal: { type: 'howto' } }); }}><${U.Icon} name="book" />${t('g3.rules')}</button>
        </div>
      </div>
    </div>`;
  }

  /* ---------------- 3D table HUD ---------------- */
  function anchorLabel(g, id) {
    var a = A(), my = a.myTurn();
    if (id.indexOf('chip:') === 0) {
      var k = id.slice(5), n = a.state.ui.sel.filter(function (x) { return x === k; }).length;
      return L(D.tactic[k].name) + ', ' + t('g3.left', { n: g.supply[k] }) + (n ? ', ' + t('g3.picked') + ' ' + n : '');
    }
    if (id.indexOf('victim:') === 0) {
      var vid = g.active[+id.slice(7)]; if (!vid) return t('game.none');
      var v = D.victim[vid];
      return L(v.name) + ', ' + pts(v.score) + '. ' + t('card.fallsFor') + ': ' + SB.i18n.list(Object.keys(v.needs).map(function (x) { return (v.needs[x] > 1 ? v.needs[x] + ' ' : '') + L(D.tactic[x].name); })) + '. ' + needText(g, vid) + (my && E.costFor(g, 0, vid).affordable ? ' ' + t('g3.tapScam', { name: L(v.name) }) : '');
    }
    if (id === 'myScammer') { var s = D.scammer[g.players[0].scammer]; return t('deal.scammer') + ': ' + L(s.name) + '. ' + t('g3.free', { list: a.tacticNames(s.tactics) }); }
    if (id === 'myDefense') { var d = D.defense[g.players[0].defense]; return t('deal.defense') + ': ' + L(d.name) + '. ' + t('g3.blocks', { name: U.blockNames(d.id) }); }
    if (id === 'deck') return t('g3.deck', { n: g.victimDeck.length });
    return id;
  }
  function TipCard(props) {
    var a = A(), g = a.state.game, id = props.id;
    if (!id || !g) return null;
    var el = root.document.querySelector('[data-anchor="' + id + '"]');
    if (!el) return null;
    var r = el.getBoundingClientRect(), W = root.innerWidth;
    var below = r.top < 230, left = Math.max(8, Math.min(W - 328, r.left + r.width / 2 - 160));
    var style = 'left:' + left + 'px;' + (below ? 'top:' + (r.bottom + 10) + 'px' : 'top:' + (r.top - 10) + 'px;transform:translateY(-100%)');
    var body;
    if (id.indexOf('victim:') === 0) {
      var vid = g.active[+id.slice(7)]; if (!vid) return null;
      var v = D.victim[vid], c = E.costFor(g, 0, vid);
      body = html`<p class="tip3d__t">${L(v.name)} <span class="coin coin--sm">${v.score}</span></p><p class="muted">${L(v.trait)}</p>
        <ul class="tip3d__needs">${Object.keys(v.needs).map(function (k) { var miss = c.missing[k] || 0; return html`<li class=${miss ? 'miss' : 'have'}><img src=${chipSrc(k)} alt="" width="200" height="200" />${L(D.tactic[k].name)}${v.needs[k] > 1 ? ' ×' + v.needs[k] : ''}</li>`; })}</ul>
        <p class=${c.affordable ? 'tip3d__ok' : ''}>${needText(g, vid)}</p>`;
    } else if (id.indexOf('chip:') === 0) {
      var tac = D.tactic[id.slice(5)];
      body = html`<p class="tip3d__t"><img class="tip3d__chip" src=${chipSrc(tac.id)} alt="" width="200" height="200" />${L(tac.name)}</p><p>${L(tac.short)}</p><p class="muted">${t('g3.left', { n: g.supply[tac.id] })} · ${t('g3.chipTip')}</p>`;
    } else body = html`<p>${anchorLabel(g, id)}</p>`;
    return html`<div class="tip3d" style=${style} aria-hidden="true">${body}</div>`;
  }
  function Hit(props) {
    var a = A(), g = a.state.game, id = props.id;
    var on = function () { props.setHover(id); if (SB.club && SB.club.hover) SB.club.hover(id); };
    var off = function () { props.setHover(null); if (SB.club && SB.club.hover) SB.club.hover(null); };
    return html`<button type="button" class=${'hit ' + (props.cls || '')} data-anchor=${id} aria-label=${anchorLabel(g, id)} aria-pressed=${props.pressed == null ? null : props.pressed ? 'true' : 'false'}
      onClick=${props.onClick} onPointerEnter=${on} onPointerLeave=${off} onFocus=${on} onBlur=${off}>${props.count ? html`<span class="hit__n" aria-hidden="true">×${props.count}</span>` : null}</button>`;
  }
  function SeatTags(props) {
    var a = A(), g = props.game, actor = a.whoActs(g);
    return html`<div class="seat-tags" aria-hidden="true">${g.players.slice(1).map(function (p) {
      var turn = actor && actor.pid === p.id;
      return html`<div class=${'seat-tag' + (turn ? ' seat-tag--turn' : '')} data-seat-tag=${p.id} style=${'--c:' + a.colorOf(p.id)}>
        <span class="seat-tag__name">${a.name(p.id)}</span><span class="coin coin--sm">${p.score}</span>
        <span class="seat-tag__meta">${E.chipTotal(p.chips)}/10</span></div>`;
    })}</div>`;
  }
  function Talk3d(props) {
    var a = A(), log = a.state.log, g = a.state.game;
    if (!props.open) return null;
    var items = log.slice().reverse().slice(0, 40);
    return html`<aside class="talk3d talk3d--open" id="talk3d" aria-labelledby="talk3d-h">
      <div class="talk3d__head"><h2 id="talk3d-h">${t('g3.talk')}</h2>
        <button type="button" class="icon-btn" aria-label=${t('g3.hide')} onClick=${props.onClose}><${U.Icon} name="close" /></button></div>
      <ul class="talk__list" tabindex="0" aria-labelledby="talk3d-h">${items.map(function (e) {
        var p = e.pid != null ? g.players[e.pid] : null;
        return html`<li key=${e.id}>${p ? html`<${Avatar} player=${p} cls="av" />` : html`<span class="av"><${U.Icon} name="info" /></span>`}
          <span class=${'msg' + (e.kind !== 'info' ? ' msg--' + (e.kind === 'quote' ? 'hot' : e.kind) : '')}>${p && (e.kind === 'quote' || e.kind === 'think') ? html`<b>${a.name(p.id)}: </b>` : null}${e.kind === 'think' ? '“' + e.text + '”' : e.text}</span></li>`;
      })}</ul>
    </aside>`;
  }
  function LastEvent() {
    var a = A(), log = a.state.log, e = null;
    for (var i = log.length - 1; i >= 0 && !e; i--) if (log[i].kind !== 'think') e = log[i];
    if (!e) return null;
    return html`<p class="act__last"><${U.Icon} name="info" />${e.text}</p>`;
  }
  function HudTop(props) {
    var a = A(), g = props.game, three = props.three;
    return html`<header class="hud-top">
      <h1 class="hud-top__title"><${U.Logo} cls="" /><span>SCAMBOO!</span><span class="vh"> · ${t('club.name')}</span></h1>
      <span class="tag">${t('g3.round', { n: g.round })}</span><span class="tag tag--gold">${t('g.goal', { n: g.targetScore })}</span>
      <div class="hud-top__actions">
        ${props.onTalk ? html`<button type="button" class="btn btn--ghost btn--sm" aria-expanded=${props.talkOpen ? 'true' : 'false'} aria-controls="talk3d" onClick=${props.onTalk}><${U.Icon} name="sms" /><span class="btn__lbl">${t('g3.talk')}</span></button>` : null}
        <button type="button" class="btn btn--ghost btn--sm" onClick=${function () { a.set({ modal: { type: 'howto' } }); }}><${U.Icon} name="book" /><span class="btn__lbl">${t('g.howto')}</span></button>
        ${props.canSwitch ? html`<button type="button" class="btn btn--ghost btn--sm" onClick=${function () { a.setTableView(three ? 'list' : '3d'); }}><${U.Icon} name=${three ? 'letter' : 'target'} /><span class="btn__lbl">${three ? t('g3.listView') : t('g3.tableView')}</span></button>` : null}
        <button type="button" class="btn btn--ghost btn--sm" aria-label=${t('nav.comfort')} onClick=${function () { a.set({ modal: { type: 'settings' } }); }}><${U.Icon} name="aa" /></button>
        <button type="button" class="btn btn--ghost btn--sm" aria-label=${t('game.endNow')} onClick=${function () { a.set({ modal: { type: 'endConfirm' } }); }}><${U.Icon} name="flag" /></button>
        <button type="button" class="btn btn--sm" onClick=${function () { a.set({ modal: { type: 'leave' } }); }}><${U.Icon} name="back" /><span class="btn__lbl">${t('g3.leave')}</span></button>
      </div>
    </header>`;
  }
  function Hud3D() {
    var a = A(), s = a.state, g = s.game, ui = s.ui, my = a.myTurn();
    var hv = useState(null), hover = hv[0], setHover = hv[1];
    var tk = useState(false), talkOpen = tk[0], setTalk = tk[1];
    var blocked = ui.intro ? true : undefined, narrow = root.innerWidth < 700;
    return html`<div class="hud" id="game">
      <${HudTop} game=${g} three=${true} canSwitch=${true} talkOpen=${talkOpen} onTalk=${function () { setTalk(!talkOpen); }} />
      <section class="hits" aria-labelledby="hits-h" inert=${blocked}>
        <h2 id="hits-h" class="vh">${t('g3.table')}</h2>
        <div role="group" aria-label=${t('g3.victims')}>
          ${g.active.map(function (vid, slot) {
            if (!vid) return null;
            var ready = my && E.costFor(g, 0, vid).affordable;
            return html`<${Hit} key=${'v' + slot} id=${'victim:' + slot} cls=${ready ? 'hit--ready' : (ui.mode === 'plan' && ui.slot === slot ? 'hit--target' : '')} setHover=${setHover} onClick=${function () { a.pickVictim(slot); }} />`;
          })}
          <${Hit} id="deck" setHover=${setHover} onClick=${function () { a.toast(t('g3.deck', { n: g.victimDeck.length })); }} />
        </div>
        <div role="group" aria-label=${t('g3.supply')} inert=${narrow ? true : undefined}>
          ${D.TACTIC_IDS.map(function (k) {
            var n = ui.sel.filter(function (x) { return x === k; }).length;
            return html`<${Hit} key=${k} id=${'chip:' + k} cls="hit--chip" pressed=${my ? n > 0 : null} count=${n > 1 ? n : 0} setHover=${setHover} onClick=${function () { a.toggleSel(k); }} />`;
          })}
        </div>
        <div role="group" aria-label=${t('g3.yourCards')}>
          <${Hit} id="myScammer" setHover=${setHover} onClick=${function () { a.set({ modal: { type: 'inspect', kind: 'scammer', id: g.players[0].scammer } }); }} />
          <${Hit} id="myDefense" setHover=${setHover} onClick=${function () { a.set({ modal: { type: 'inspect', kind: 'defense', id: g.players[0].defense } }); }} />
        </div>
      </section>
      <${SeatTags} game=${g} />
      <section class="vh" aria-label=${t('g3.scores')}><ul>${g.players.map(function (p) { return html`<li>${a.name(p.id)}: ${pts(p.score)}, ${t('g3.chipsN', { n: E.chipTotal(p.chips) })}</li>`; })}</ul></section>
      <${Talk3d} open=${talkOpen} onClose=${function () { setTalk(false); }} />
      <section class="coach" tabindex="0" aria-labelledby=${ui.mode === 'plan' ? 'plan-title' : 'act-h'} inert=${blocked}><${Coach} game=${g} compact=${true} narrow=${narrow} /><${LastEvent} /></section>
      <${TipCard} id=${hover} />
      ${ui.intro ? html`<${Intro} />` : null}
    </div>`;
  }

  /* ---------------- list view (accessible HTML table) ---------------- */
  function VictimCard(props) {
    var a = A(), v = D.victim[props.id], c = props.cost, g = a.state.game;
    var ready = c && c.affordable, my = a.myTurn();
    var cls = 'vc' + (ready ? ' vc--ready' : '') + (props.target ? ' vc--target' : '');
    var hid = 'vc-' + props.slot;
    return html`<article class=${cls} data-tier=${tier(v.score)} aria-labelledby=${hid}>
      <img class="vc__art" src=${U.asset('victims/' + props.id + '.webp')} alt="" width="150" height="150" loading="lazy" />
      <span class="coin vc__pts" aria-hidden="true">${v.score}</span>
      ${ready ? html`<span class="vc__ready">${t('g.ready')}</span>` : null}
      <div class="vc__body">
        <h3 class="vc__name" id=${hid}>${L(v.name)}<span class="vh">, ${plural('card.worth', v.score)}</span></h3>
        <p class="vc__trait">${L(v.trait)}</p>
        <ul class="vc__needs" aria-label=${t('card.fallsFor')}>
          ${Object.keys(v.needs).map(function (k) {
            var have = c && !c.missing[k];
            return html`<li class=${have ? 'have' : ''}><img src=${chipSrc(k)} alt="" width="200" height="200" />${v.needs[k] > 1 ? '×' + v.needs[k] : ''}<span class="vh"> ${L(D.tactic[k].name)}${have ? ', ' + t('card.have') : ''}</span></li>`;
          })}
        </ul>
        <div class="vc__foot">
          ${my && ready ? html`<button type="button" class="btn btn--pink vc__scam" onClick=${function () { a.pickVictim(props.slot); }}>${t('game.scamThis', { name: L(v.name) })}</button>` : null}
          <button type="button" class="vc__info" aria-label=${t('g.inspect') + ': ' + L(v.name)} onClick=${function () { a.set({ modal: { type: 'inspect', kind: 'victim', id: props.id } }); }}><${U.Icon} name="info" /></button>
        </div>
      </div>
    </article>`;
  }
  function Token(props) {
    var a = A(), tac = D.tactic[props.id], ui = a.state.ui, g = props.game, my = a.myTurn();
    var left = g.supply[props.id], n = ui.sel.filter(function (x) { return x === props.id; }).length;
    var inner = html`
      <img class="tok__img" src=${chipSrc(props.id)} alt="" width="200" height="200" />
      <span class="tok__name">${L(tac.name)}</span>
      <span class="tok__n" aria-hidden="true">${left}</span>
      ${n ? html`<span class="tok__tick" aria-hidden="true">${n > 1 ? '×2' : html`<${U.Icon} name="check" w="3" />`}</span>` : null}`;
    if (!my) return html`<li><div class="tok" role="img" aria-label=${L(tac.name) + ': ' + t('game.supplyLeft', { n: left })}>${inner}</div></li>`;
    return html`<li><button type="button" class="tok" aria-pressed=${n ? 'true' : 'false'} disabled=${!left}
      aria-label=${anchorLabel(g, 'chip:' + props.id)} onClick=${function () { a.toggleSel(props.id); }}>${inner}</button></li>`;
  }
  function Seat(props) {
    var p = props.player, a = A();
    var chips = E.chipTotal(p.chips);
    var ids = D.TACTIC_IDS.filter(function (k) { return p.chips[k] > 0; });
    return html`<article class=${'seat' + (props.turn ? ' seat--turn' : '')} aria-label=${a.name(p.id) + ', ' + plural('game.points', p.score)}>
      <${Avatar} player=${p} />
      <div class="seat__main">
        <div class="seat__name">${a.name(p.id)}</div>
        <div class="seat__meta"><span>${t('g.chipsN', { n: chips })}</span><span>${plural('card.victimsCount', p.victims.length)}</span></div>
        ${ids.length ? html`<div class="row" style="gap:.15rem">${ids.map(function (k) { return html`<span class="chip chip--sm" title=${L(D.tactic[k].name)}><img class="chip__img" src=${chipSrc(k)} alt="" /><span class="vh">${L(D.tactic[k].name)}</span><span class="tnum" style="font-size:.8rem">${p.chips[k] > 1 ? '×' + p.chips[k] : ''}</span></span>`; })}</div>` : null}
        ${props.turn ? html`<span class="seat__state">${t('g.thinking')}</span>` : null}
      </div>
      <span class="defback" title=${t('game.hiddenDefense')} aria-hidden="true"></span>
      <span class="coin" aria-hidden="true">${p.score}</span>
    </article>`;
  }
  function TableTalk() {
    var a = A(), log = a.state.log, g = a.state.game;
    return html`<section class="talk" aria-labelledby="talk-h">
      <h2 id="talk-h">${t('g.talk')}</h2>
      <ul class="talk__list" tabindex="0" aria-labelledby="talk-h">${log.slice().reverse().slice(0, 40).map(function (e) {
        var p = e.pid != null ? g.players[e.pid] : null;
        return html`<li key=${e.id}>${p ? html`<${Avatar} player=${p} cls="av" />` : html`<span class="av"><${U.Icon} name="info" /></span>`}
          <span class=${'msg' + (e.kind !== 'info' ? ' msg--' + (e.kind === 'quote' ? 'hot' : e.kind) : '')}>${p && (e.kind === 'quote' || e.kind === 'think') ? html`<b>${a.name(p.id)}: </b>` : null}${e.kind === 'think' ? '“' + e.text + '”' : e.text}</span></li>`;
      })}</ul>
    </section>`;
  }
  function Table() {
    var a = A(), s = a.state, g = s.game, actor = a.whoActs(g), me = g.players[0];
    var canSwitch = !!(SB.club && SB.club.sit) && !s.plain && !s.clubFailed;
    return html`<div class="g-wrap">
      <${HudTop} game=${g} three=${false} canSwitch=${canSwitch} />
      <section class="g-seats" aria-label=${t('game.players')}>
        ${g.players.slice(1).map(function (p) { return html`<${Seat} player=${p} turn=${actor && actor.pid === p.id} />`; })}
      </section>
      <section class="g-felt" aria-label=${t('game.victims')}>
        <div class="g-row-head"><h2 id="vic-h">${t('game.victims')}</h2></div>
        <div class="g-victims">
          ${g.active.map(function (vid, slot) {
            if (!vid) return html`<div class="pile"><span>${t('game.none')}</span></div>`;
            return html`<${VictimCard} key=${vid} id=${vid} slot=${slot} cost=${E.costFor(g, 0, vid)} target=${s.ui.mode === 'plan' && s.ui.slot === slot} />`;
          })}
          <div class="pile" role="img" aria-label=${t('g.pile') + ': ' + (g.victimDeck.length ? plural('card.pileLeft', g.victimDeck.length) : t('card.pileEmpty'))}>
            <div><b aria-hidden="true">?</b><div>${t('g.pile')}</div><div class="tnum">${g.victimDeck.length ? plural('card.pileLeft', g.victimDeck.length) : t('card.pileEmpty')}</div></div>
          </div>
        </div>
        <div class="g-row-head"><h2 id="sup-h">${t('g.supply')}</h2>${a.myTurn() ? html`<span class="tag tag--gold">${t('g3.chipTip')}</span>` : null}</div>
        <ul class="g-supply" id="g-supply" aria-labelledby="sup-h">${D.TACTIC_IDS.map(function (k) { return html`<${Token} id=${k} game=${g} />`; })}</ul>
      </section>
      <section class="g-me" aria-label=${t('game.mat')}>
        <div class="dock">
          <div class="dock__row"><span class="coin coin--lg" aria-hidden="true">${me.score}</span>
            <div><h2>${t('g.you')}</h2><span class="muted">${plural('game.points', me.score)} · ${t('g.goal', { n: g.targetScore })}</span></div></div>
          <div class="meter" role="img" aria-label=${t('game.chipCount', { n: E.chipTotal(me.chips) })}><span style=${'width:' + Math.min(100, E.chipTotal(me.chips) * 10) + '%'}></span></div>
          <h3 style="font-size:var(--t-sm)" class="muted">${t('g.myChips')} · ${t('g.chipsN', { n: E.chipTotal(me.chips) })}</h3>
          ${E.chipTotal(me.chips) ? html`<ul class="tray">${D.TACTIC_IDS.filter(function (k) { return me.chips[k] > 0; }).map(function (k) {
            return html`<li title=${L(D.tactic[k].name)}><img src=${chipSrc(k)} alt="" width="200" height="200" /><span class="tok__n" aria-hidden="true">${me.chips[k]}</span><span class="vh">${L(D.tactic[k].name)} ×${me.chips[k]}</span></li>`;
          })}</ul>` : html`<p class="muted">${t('game.noChips')}</p>`}
          ${me.victims.length ? html`<div class="row" style="gap:.3rem" aria-label=${t('game.victimsWon')}>${me.victims.map(function (v) { return html`<img src=${U.asset('victims/' + v + '.webp')} alt=${L(D.victim[v].name)} width="150" height="150" style="width:2.4rem;height:2.4rem;border-radius:8px;background:#fbf7ea;border:2px solid var(--gold)" />`; })}</div>` : null}
        </div>
        <button type="button" class="dock mini" style="--c:#ff3ea5;cursor:pointer;text-align:left;color:inherit" onClick=${function () { a.set({ modal: { type: 'inspect', kind: 'scammer', id: me.scammer } }); }}>
          <img src=${U.asset('scammers/' + D.scammer[me.scammer].img + '.webp')} alt="" width="262" height="262" />
          <span><span class="eyebrow">${t('deal.scammer')} · ${t('g.secretCard')}</span><br /><span class="mini__name">${L(D.scammer[me.scammer].name)}</span><br />
            <span class="row" style="gap:.3rem;margin-top:.3rem">${D.scammer[me.scammer].tactics.map(function (k) { return html`<${U.Chip} id=${k} size="sm" />`; })}</span></span>
        </button>
        <button type="button" class="dock mini mini--def" style="cursor:pointer;text-align:left;color:inherit" onClick=${function () { a.set({ modal: { type: 'inspect', kind: 'defense', id: me.defense } }); }}>
          <img src=${U.asset('defense/' + D.defense[me.defense].img + '.webp')} alt="" width="250" height="220" />
          <span><span class="eyebrow" style="color:var(--cyan-ink)">${t('deal.defense')} · ${t('g.secretCard')}</span><br /><span class="mini__name">${L(D.defense[me.defense].name)}</span><br />
            <span class="mini__sub">${t('def.protects')}:</span> <${U.ChipList} ids=${D.defense[me.defense].blocks} size="sm" /></span>
        </button>
      </section>
      <aside class="g-side" aria-label=${t('game.sideLabel')}>
        <section aria-labelledby="act-h"><${Coach} game=${g} /></section>
        <${TableTalk} />
      </aside>
      ${s.ui.intro ? html`<${Intro} />` : null}
    </div>`;
  }

  /* ---------------- print & play call to action ---------------- */
  function PrintCta(props) {
    var a = A();
    return html`<section class="print-cta" aria-labelledby=${props.id || 'pcta-h'}>
      <img class="print-cta__img" src=${U.asset('print/kit.webp')} alt="" width="420" height="500" />
      <div class="stack-sm">
        <p class="eyebrow">${t('club.print.eyebrow')}</p>
        <h2 id=${props.id || 'pcta-h'}>${t('club.print.cta')}</h2>
        <p>${t('club.print.lead')}</p>
        <div class="row">
          <a class="btn btn--gold btn--lg" href=${a.kitUrl()} download="Scamboo-Print-and-Play.pdf"><${U.Icon} name="download" />${t('club.print.download')}</a>
          ${props.more ? html`<button type="button" class="btn btn--ghost" onClick=${props.more}><${U.Icon} name="print" />${t('club.print.inside')}</button>` : null}
        </div>
        <p class="muted" style="font-size:var(--t-sm)">${t('club.print.meta')}</p>
      </div>
    </section>`;
  }

  /* ---------------- game over ---------------- */
  function Over() {
    var a = A(), g = a.state.game;
    if (!g) return null;
    var ws = g.winners;
    var head = ws.length > 1 ? t('over.tie', { names: SB.i18n.list(ws.map(a.name)) }) : (ws[0] === 0 ? t('over.youWinSolo') : t('over.wins', { name: a.name(ws[0]) }));
    var ranked = g.players.slice().sort(function (x, y) { return y.score - x.score; });
    var met = D.TACTIC_IDS.filter(function (k) { return g.players.some(function (p) { return p.stats.tacticsUsed[k]; }); });
    var st = g.players[0].stats;
    return html`<div class="g-wrap g-wrap--over">
      <div class="over">
        <div class="stack" style="text-align:center;align-items:center">
          <${U.Icon} name="trophy" cls="enter__logo" />
          <h1 style="font-size:var(--t-2xl)" class="neon-title">${head}</h1>
          ${g.endReason !== 'target' ? html`<p class="muted">${t('over.reason.' + g.endReason)}</p>` : null}
        </div>
        <section aria-labelledby="sc-h" class="stack-sm"><h2 id="sc-h" style="font-size:var(--t-lg)">${t('over.scores')}</h2>
          <div class="podium">${ranked.map(function (p) { return html`<div class="seat${ws.indexOf(p.id) >= 0 ? ' seat--turn' : ''}"><${Avatar} player=${p} /><div class="seat__name">${a.name(p.id)}</div><span class="coin">${p.score}</span></div>`; })}</div></section>
        <section class="stack-sm" aria-labelledby="ys-h"><h2 id="ys-h" style="font-size:var(--t-lg)">${t('over.yourGame')}</h2>
          <div class="kpis"><div class="kpi"><b>${st.attempts}</b><span>${t('over.attempts')}</span></div><div class="kpi"><b>${st.successes}</b><span>${t('over.successes')}</span></div>
            <div class="kpi"><b>${st.blocksMade}</b><span>${t('over.blocks')}</span></div><div class="kpi"><b>${st.pointsSaved}</b><span>${t('over.saved')}</span></div></div></section>
        <section class="stack-sm" aria-labelledby="met-h"><h2 id="met-h" style="font-size:var(--t-lg)">${t('g.tricksMet')}</h2><p class="muted">${t('over.lessonBody')}</p><${U.ChipList} ids=${met} size="lg" /></section>
        <${PrintCta} id="over-print" more=${function () { a.leaveTable(); setTimeout(function () { a.openSection('print'); }, a.state.plain ? 0 : 1700); }} />
        <div class="row">
          <button type="button" class="btn btn--gold btn--lg" onClick=${a.playAgain}><${U.Icon} name="play" />${t('g.over.again')}</button>
          <button type="button" class="btn btn--lg" onClick=${a.leaveTable}><${U.Icon} name="back" />${t('g.over.back')}</button>
        </div>
      </div>
    </div>`;
  }

  function GameRoot() {
    var a = A(), s = a.state;
    var view = a.tableView();
    useEffect(function () { if (SB.club && SB.club.pause) SB.club.pause(s.route === 'game' && view === 'list'); });
    if (s.route !== 'game' && s.route !== 'over') return null;
    if (!s.game) return null;
    var ban = s.ui.banner ? html`<div class="banner" key=${s.ui.banner.id} aria-hidden="true">${s.ui.banner.text}</div>` : null;
    if (s.route === 'over') return html`<div class=${'g-root' + (view === '3d' ? ' g-root--over3d' : '')} id="game"><${Over} /></div>`;
    if (view === '3d') return html`<${U.Fragment}><${Hud3D} />${ban}<//>`;
    return html`<div class="g-root" id="game"><${Table} />${ban}</div>`;
  }

  /* ---------------- dialogs ---------------- */
  function DefenseModal() {
    var a = A(), m = a.state.modal, g = a.state.game, pend = g.pending;
    if (!pend) return null;
    var me = g.players[m.pid], d = D.defense[me.defense], can = E.blockableTactic(g, m.pid), v = D.victim[pend.victim], pp = pitchParams(pend.victim);
    var att = g.players[pend.attacker];
    return html`<${U.Modal} title=${t('def.trying', { name: a.name(pend.attacker), victim: L(v.name) })} kicker=${t('def.title')} alert=${true} id="def-title">
      <div class="row" style="flex-wrap:nowrap;align-items:flex-start">
        <${Avatar} player=${att} />
        <div class="say-row" style="flex:1"><div class="stack-sm" style="min-width:0">${att.npc ? html`<p class="quote">“${L(D.scammer[att.npc].quote)}”</p>` : null}<p class="pitch">${rich('pitch.scam', pp)}</p></div>
          <${U.ReadAloud} text=${(att.npc ? L(D.scammer[att.npc].quote) + ' ' : '') + t('pitch.scam', pp)} who=${att.npc || null} compact=${true} /></div>
      </div>
      <div class="row"><${U.ChipList} ids=${pend.tactics} counts=${v.needs} size="lg" /></div>
      <div class="item mini mini--def"><img src=${U.asset('defense/' + d.img + '.webp')} alt="" width="250" height="220" />
        <div><span class="eyebrow" style="color:var(--cyan-ink)">${t('def.yourCard')}</span><br /><span class="mini__name">${L(d.name)}</span><br /><span class="mini__sub">${t('def.protects')}:</span> <${U.ChipList} ids=${d.blocks} size="sm" /></div></div>
      ${m.step === 'ask' ? html`<p><strong>${t('def.q')}</strong></p><div class="row">
          <button type="button" class="btn btn--cyan btn--lg" data-autofocus onClick=${function () { a.defenseChoice(true); }}><${U.Icon} name="shield" />${t('def.block', { card: L(d.name) })}</button>
          <button type="button" class="btn btn--lg" onClick=${function () { a.defenseChoice(false); }}>${t('def.let')}</button></div>` : null}
      ${m.step === 'say' ? html`<p><strong>${t('def.say')}</strong></p><div class="say-row"><p class="pitch pitch--def">${rich('pitch.defend', defendParams(me.defense))}</p><${U.ReadAloud} text=${a.defendText(me.defense)} compact=${true} /></div>
          <div class="row"><button type="button" class="btn btn--gold btn--lg" data-autofocus onClick=${a.defenseConfirm}><${U.Icon} name="check" />${t('nav.continue')}</button></div>` : null}
      ${m.step === 'mismatch' ? html`<p class="callout callout--bad" role="alert">${t('def.mismatch', { tactic: U.blockNames(d.id) })}</p><div><button type="button" class="btn btn--gold btn--lg" data-autofocus onClick=${a.defenseConfirm}>${t('nav.continue')}</button></div>` : null}
      ${m.step === 'missed' ? html`<p class="callout" role="alert">${t('def.missed', { card: L(d.name), tactic: L(D.tactic[can].name) })}</p><div class="row">
          <button type="button" class="btn btn--cyan btn--lg" data-autofocus onClick=${function () { a.state.modal.step = 'ask'; a.defenseChoice(true); }}><${U.Icon} name="shield" />${t('def.block', { card: L(d.name) })}</button>
          <button type="button" class="btn btn--lg" onClick=${a.defenseConfirm}>${t('def.let')}</button></div>` : null}
    <//>`;
  }

  function RealLife(props) {
    var v = D.victim[props.victim];
    return html`<section class="stack-sm" aria-labelledby="rl-h">
      <h3 id="rl-h" style="font-size:var(--t-md);color:var(--gold)">${t('out.realLife')}</h3>
      <p>${t('out.realScam', { scam: L(v.real) })}</p>
      ${props.tactics.map(function (k) {
        var tac = D.tactic[k], def = D.defense[tac.defense];
        return html`<div class="item"><div class="item__top"><img class="item__chip" src=${chipSrc(k)} alt="" width="200" height="200" /><h3>${L(tac.name)}</h3></div>
          <p>${L(tac.short)}</p><p class="item__ex">${L(tac.example)}</p><p><strong>${t('out.tacticTip')}</strong> ${L(tac.todo)} <span class="muted">(${L(def.name)})</span></p></div>`;
      })}
    </section>`;
  }
  function OutcomeModal() {
    var a = A(), m = a.state.modal, ev = m.ev, v = D.victim[ev.victim], blocked = ev.type === 'blocked';
    var title = blocked ? (a.isSoloYou(ev.blocker) ? t('out.youBlocked') : t('out.blocked')) : t('out.scammed');
    var line = blocked ? t('out.blockedBy', { blocker: a.name(ev.blocker), card: L(D.defense[ev.defense].name), tactic: L(D.tactic[ev.tactic].name) })
                       : (a.isSoloYou(ev.attacker) ? t('out.youScored', { victim: L(v.name), pts: plural('game.points', ev.points) }) : t('out.scored', { name: a.name(ev.attacker), victim: L(v.name), pts: plural('game.points', ev.points) }));
    return html`<${U.Modal} title=${title} kicker=${blocked ? t('card.defense') : t('card.victim')} kickerIcon=${blocked ? 'shield' : 'alarm'} id="out-title" onClose=${a.closeModal}>
      <div class="out-hero"><img src=${U.asset('victims/' + ev.victim + '.webp')} alt="" width="150" height="150" />
        <div class="stack-sm" style="min-width:0;flex:1"><span class=${'stamp ' + (blocked ? 'stamp--blocked' : 'stamp--scammed')} aria-hidden="true">${blocked ? t('g.blockedStamp') : t('g.scammedStamp')}</span>
          <p><strong>${line}</strong></p><p class="muted">${blocked ? t('out.safe', { victim: L(v.name) }) : t('out.nobody')} ${t('out.chipsBack')}</p></div></div>
      ${blocked ? html`<p class="pitch pitch--def">${rich('pitch.defend', defendParams(ev.defense, ev.tactic))}</p>` : null}
      <${RealLife} victim=${ev.victim} tactics=${m.fresh} />
      <div class="row"><button type="button" class="btn btn--gold btn--lg" data-autofocus onClick=${a.closeModal}>${t('nav.continue')}</button><${U.ReadAloud} text=${title + '. ' + line + ' ' + t('out.realScam', { scam: L(v.real) })} /></div>
    <//>`;
  }
  function ConfirmModal(props) {
    var a = A();
    return html`<${U.Modal} title=${props.title} id="confirm-title" onClose=${a.closeModal}>
      <div class="row"><button type="button" class="btn btn--pink" onClick=${props.onYes}>${props.yes}</button><button type="button" class="btn" data-autofocus onClick=${a.closeModal}>${props.no}</button></div>
    <//>`;
  }
  function InspectModal() {
    var a = A(), m = a.state.modal, g = a.state.game;
    if (m.kind === 'victim') {
      var v = D.victim[m.id], inPlay = g && g.active.indexOf(m.id) >= 0;
      return html`<${U.Modal} title=${L(v.name)} kicker=${t('card.victim')} kickerIcon="info" id="insp-title" onClose=${a.closeModal}>
        <div class="detail"><img src=${U.asset('victims/' + m.id + '.webp')} alt="" width="150" height="150" />
          <div class="stack-sm"><p class="quote">“${L(v.quote)}”</p><p><strong>${t('card.weak')}: ${L(v.trait)}.</strong> ${L(v.desc)}</p>
            <p><strong>${t('card.fallsFor')}:</strong></p><${U.ChipList} ids=${Object.keys(v.needs)} counts=${v.needs} />
            ${inPlay ? html`<p class=${'callout' + (E.costFor(g, 0, m.id).affordable ? ' callout--good' : '')}>${needText(g, m.id)}</p>` : null}
            <p><span class="coin" style="display:inline-grid;vertical-align:middle">${v.score}</span> ${plural('card.worth', v.score)}</p>
            <p class="callout"><strong>${t('g.realLife')}:</strong> ${L(v.real)}</p><div><${U.ReadAloud} text=${SB.cards.victimSpeech(m.id)} /></div></div></div>
      <//>`;
    }
    if (m.kind === 'scammer') {
      var s = D.scammer[m.id];
      return html`<${U.Modal} title=${L(s.name)} kicker=${t('card.scammer')} kickerIcon="mask" id="insp-title" onClose=${a.closeModal}>
        <div class="detail"><img src=${U.asset('scammers/' + s.img + '.webp')} alt="" width="262" height="262" style="border-color:var(--pink)" />
          <div class="stack-sm"><div class="say-row"><p class="quote">“${L(s.quote)}”</p><${U.ReadAloud} text=${L(s.quote)} who=${m.id} what=${L(s.name)} compact=${true} /></div><p class="eyebrow">${L(s.style)}</p><p>${t('deal.scammerHelp')}</p>
            <${U.ChipList} ids=${s.tactics} size="lg" /><p class="callout"><strong>${t('g.realLife')}:</strong> ${L(s.real)}</p></div></div>
      <//>`;
    }
    var d = D.defense[m.id];
    return html`<${U.Modal} title=${L(d.name)} kicker=${t('card.defense')} kickerIcon="shield" id="insp-title" onClose=${a.closeModal}>
      <div class="detail"><img src=${U.asset('defense/' + d.img + '.webp')} alt="" width="250" height="220" style="border-color:#8fb3a0" />
        <div class="stack-sm"><p><strong>${L(d.tip)}</strong> ${L(d.desc)}</p><p>${t('def.protects')}:</p><${U.ChipList} ids=${d.blocks} /></div></div>
    <//>`;
  }
  function HowToModal() {
    var a = A();
    return html`<${U.Modal} title=${t('rules.title')} id="howto-title" wide=${true} onClose=${a.closeModal}>${SB.clubUi.RulesBody()}<//>`;
  }

  SB.gameUi = { GameRoot: GameRoot, DefenseModal: DefenseModal, OutcomeModal: OutcomeModal, ConfirmModal: ConfirmModal,
                InspectModal: InspectModal, HowToModal: HowToModal, Avatar: Avatar, PrintCta: PrintCta, rich: rich };
})(window);
