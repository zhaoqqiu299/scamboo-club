/*
 * Scamboo Club — the game table (redesigned: neon-noir card game).
 */
(function (root) {
  'use strict';
  var SB = root.SB, U = SB.ui, html = U.html, t = SB.i18n.t, L = SB.i18n.L, D = SB.data, E = SB.engine;
  var useState = U.useState, useEffect = U.useEffect;
  function A() { return SB.app; }
  function plural(k, n) { return SB.i18n.plural(k, n); }
  function chipSrc(id) { return U.asset('chips/' + D.tactic[id].chip + '.webp'); }
  function tier(score) { return score >= 4 ? 3 : score >= 2 ? 2 : 1; }

  function rich(key, params) {
    var s = t(key, {}), out = [], re = /\{(\w+)\}/g, last = 0, m;
    while ((m = re.exec(s))) { if (m.index > last) out.push(s.slice(last, m.index)); out.push(html`<span class="slot">${params[m[1]]}</span>`); last = re.lastIndex; }
    if (last < s.length) out.push(s.slice(last));
    return out;
  }
  function pitchParams(vid) { var v = D.victim[vid]; return { victim: L(v.name), tactics: A().tacticNames(Object.keys(v.needs)), because: L(v.because) }; }
  function defendParams(did) { var d = D.defense[did]; return { card: L(d.name), tactic: L(D.tactic[d.counters].name) }; }

  function Avatar(props) {
    var p = props.player, npc = p && p.npc;
    var style = '--c:' + (npc ? A().NPC_COLORS[npc] : '#cbbfe0');
    if (npc) return html`<img class=${props.cls || 'seat__av'} style=${style} src=${U.asset('scammers/' + D.scammer[npc].img + '.webp')} alt="" width="262" height="262" />`;
    return html`<span class=${props.cls || 'seat__av'} style=${style}><${U.Icon} name="user" /></span>`;
  }

  /* ---------------- victim card ---------------- */
  function VictimCard(props) {
    var v = D.victim[props.id], c = props.cost;
    var ready = c && c.affordable;
    var cls = 'vc' + (ready && props.showReady ? ' vc--ready' : '') + (props.pickable ? ' vc--pickable' : '') + (props.target ? ' vc--target' : '');
    var hid = 'vc-' + props.slot;
    return html`<article class=${cls} data-tier=${tier(v.score)} aria-labelledby=${hid}>
      <img class="vc__art" src=${U.asset('victims/' + props.id + '.webp')} alt="" width="150" height="150" loading="lazy" />
      <span class="coin vc__pts" aria-hidden="true">${v.score}</span>
      ${ready && props.showReady ? html`<span class="vc__ready">${t('g.ready')}</span>` : null}
      <div class="vc__body">
        <h3 class="vc__name" id=${hid}>${L(v.name)}<span class="vh">, ${plural('card.worth', v.score)}</span></h3>
        <p class="vc__trait">${L(v.trait)}</p>
        <ul class="vc__needs" aria-label=${t('card.fallsFor')}>
          ${Object.keys(v.needs).map(function (k) {
            var have = c && !c.missing[k];
            return html`<li class=${have && props.showReady ? 'have' : ''}><img src=${chipSrc(k)} alt="" width="200" height="200" />×${v.needs[k]}<span class="vh"> ${L(D.tactic[k].name)}${have && props.showReady ? ', ' + t('card.have') : ''}</span></li>`;
          })}
        </ul>
        <div class="vc__foot">
          ${props.pickable ? html`<button type="button" class="btn btn--pink vc__scam" onClick=${function () { A().pickVictim(props.slot); }}>${t('game.scamThis', { name: L(v.name) })}</button>` : null}
          <button type="button" class="vc__info" aria-label=${t('g.inspect') + ': ' + L(v.name)} onClick=${function () { A().set({ modal: { type: 'inspect', kind: 'victim', id: props.id } }); }}><${U.Icon} name="info" /></button>
        </div>
      </div>
    </article>`;
  }

  /* ---------------- chip token ---------------- */
  function Token(props) {
    var tac = D.tactic[props.id], ui = A().state.ui, g = props.game;
    var left = g.supply[props.id];
    var collecting = props.selectable;
    var ok = ui.mode === 'collect2' ? left >= 2 : left > 0;
    var on = ui.sel.indexOf(props.id) >= 0;
    var inner = html`
      <img class="tok__img" src=${chipSrc(props.id)} alt="" width="200" height="200" />
      <span class="tok__name">${L(tac.name)}</span>
      <span class="tok__n" aria-hidden="true">${left}</span>
      ${on ? html`<span class="tok__tick" aria-hidden="true"><${U.Icon} name="check" w="3" /></span>` : null}`;
    if (!collecting) return html`<li><div class="tok" role="img" aria-label=${L(tac.name) + ': ' + t('game.supplyLeft', { n: left })}>${inner}</div></li>`;
    return html`<li><button type="button" class="tok" aria-pressed=${on ? 'true' : 'false'} disabled=${!ok}
      aria-label=${L(tac.name) + ', ' + t('game.supplyLeft', { n: left })} onClick=${function () { A().toggleSel(props.id); }}>${inner}</button></li>`;
  }

  /* ---------------- seats ---------------- */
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
        ${props.turn ? html`<span class="seat__state">${p.type === 'bot' ? t('g.thinking') : t('card.nowPlaying')}</span>` : null}
      </div>
      <span class="defback" title=${t('game.hiddenDefense')} aria-hidden="true"></span>
      <span class="coin" aria-hidden="true">${p.score}</span>
    </article>`;
  }

  /* ---------------- action panel ---------------- */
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
  function scrollToFelt(id) { setTimeout(function () { var el = root.document.getElementById(id); if (el && el.getBoundingClientRect().top > root.innerHeight * 0.7) el.scrollIntoView({ behavior: 'smooth', block: 'center' }); }, 60); }

  function TurnPanel(props) {
    var g = props.game, pid = props.pid, ui = A().state.ui, a = A();
    var avail = E.availableTactics(g), max = Math.min(3, avail.length), ready = E.affordableSlots(g, pid);
    var title = a.soloHuman() ? t('game.yourTurnSolo') : t('game.yourTurn', { name: a.name(pid) });
    if (ui.mode === 'collect3' || ui.mode === 'collect2') {
      var same = ui.mode === 'collect2', can = same ? ui.sel.length === 1 : ui.sel.length === max;
      return html`<div class="act">
        <h2 class="act__title" id="act-h">${same ? t('game.collect2') : t('game.collect3')}</h2>
        <p aria-live="polite">${same ? t('g.pickTwo') : t('g.pickChips')} · <b class="tnum">${ui.sel.length}/${same ? 1 : max}</b></p>
        ${ui.sel.length ? html`<div class="row">${ui.sel.map(function (k) { return html`<${U.Chip} id=${k} size="lg" count=${same ? 2 : null} />`; })}</div>` : null}
        <div class="row">
          <button type="button" class="btn btn--gold" disabled=${!can} onClick=${a.takeChips}><${U.Icon} name="check" />${t('game.take')}</button>
          <button type="button" class="btn btn--ghost" onClick=${function () { a.setMode('choose'); }}><${U.Icon} name="back" />${t('game.cancel')}</button>
        </div>
      </div>`;
    }
    if (ui.mode === 'attempt') {
      return html`<div class="act">
        <h2 class="act__title" id="act-h">${t('game.attempt')}</h2>
        <p>${t('g.pickVictim')}</p>
        <div class="stack-sm">${ready.map(function (slot) {
          var v = D.victim[g.active[slot]];
          return html`<button type="button" class="choice" onClick=${function () { a.pickVictim(slot); }}>
            <img src=${U.asset('victims/' + g.active[slot] + '.webp')} alt="" width="150" height="150" style="grid-row:span 2;width:3rem;height:3rem;border-radius:10px;background:#fbf7ea" />
            <span class="choice__t">${L(v.name)}</span><span class="choice__h">${plural('game.points', v.score)} · ${a.tacticNames(Object.keys(v.needs))}</span>
          </button>`;
        })}</div>
        <button type="button" class="btn btn--ghost" onClick=${function () { a.setMode('choose'); }}><${U.Icon} name="back" />${t('game.cancel')}</button>
      </div>`;
    }
    if (ui.mode === 'plan' && ui.slot != null && g.active[ui.slot]) {
      var vid = g.active[ui.slot], v = D.victim[vid], c = E.costFor(g, pid, vid), pp = pitchParams(vid);
      return html`<div class="act">
        <h2 class="act__title" id="plan-title">${t('game.plan')}</h2>
        <div class="row" style="flex-wrap:nowrap"><img src=${U.asset('victims/' + vid + '.webp')} alt="" width="150" height="150" style="width:3.6rem;height:3.6rem;border-radius:12px;background:#fbf7ea;flex:none" />
          <div><strong>${L(v.name)}</strong><br /><span class="muted">${plural('game.points', v.score)} · ${L(v.trait)}</span></div></div>
        <ul class="plan">${Object.keys(v.needs).map(function (k) {
          var free = c.fromCard[k] || 0, pay = c.pay[k] || 0;
          return html`<li><${U.Chip} id=${k} count=${v.needs[k] > 1 ? v.needs[k] : null} />
            <span class="row" style="gap:.3rem">${free ? html`<span class="tag tag--good">${t('game.planCard')}</span>` : null}${pay ? html`<span class="tag">${pay} ${t('game.planChip')}</span>` : null}</span></li>`;
        })}</ul>
        <p><strong>${t('game.pitchIntro')}</strong></p>
        <p class="pitch">${rich('pitch.scam', pp)}</p>
        <div><${U.ReadAloud} text=${t('pitch.scam', pp)} /></div>
        <div class="row">
          <button type="button" class="btn btn--pink btn--lg" onClick=${a.pitch}><${U.Icon} name="alarm" />${t('game.pitch')}</button>
          <button type="button" class="btn btn--ghost" onClick=${function () { a.setMode('attempt'); }}><${U.Icon} name="back" />${t('game.cancel')}</button>
        </div>
      </div>`;
    }
    var anySame = D.TACTIC_IDS.some(function (k) { return g.supply[k] >= 2; });
    return html`<div class="act">
      <h2 class="act__title" id="act-h">${title}</h2>
      <p>${t('game.chooseOne')}</p>
      <div class="act__choices">
        <button type="button" class="choice" aria-disabled=${avail.length ? null : 'true'} onClick=${function () { if (avail.length) { a.setMode('collect3'); scrollToFelt('g-supply'); } }}>
          <span class="choice__n" aria-hidden="true">3</span><span class="choice__t">${t('game.collect3')}</span><span class="choice__h">${t('game.collect3Help')}</span></button>
        <button type="button" class="choice" aria-disabled=${anySame ? null : 'true'} onClick=${function () { if (anySame) { a.setMode('collect2'); scrollToFelt('g-supply'); } }}>
          <span class="choice__n" aria-hidden="true">2</span><span class="choice__t">${t('game.collect2')}</span><span class="choice__h">${t('game.collect2Help')}</span></button>
        <button type="button" class="choice choice--scam" aria-disabled=${ready.length ? null : 'true'} onClick=${function () { if (ready.length) a.setMode('attempt'); else a.toast(t('game.attemptNone')); }}>
          <span class="choice__n" aria-hidden="true">!</span><span class="choice__t">${t('game.attempt')}</span>
          <span class="choice__h">${ready.length ? plural('game.attemptReady', ready.length) : t('game.attemptNone')}</span></button>
      </div>
      <${Tip} text=${hintFor(g, pid)} />
    </div>`;
  }

  function ReturnPanel(props) {
    var g = props.game, p = g.players[props.pid], a = A(), ui = a.state.ui;
    var total = E.chipTotal(p.chips), need = total - E.CHIP_LIMIT;
    var picked = Object.keys(ui.ret).reduce(function (n, k) { return n + (ui.ret[k] || 0); }, 0);
    return html`<div class="act">
      <h2 class="act__title" id="act-h">${t('game.chips')}</h2>
      <p>${t('game.mustReturn', { total: total, n: need })}</p>
      <ul class="plan">${D.TACTIC_IDS.filter(function (k) { return p.chips[k] > 0; }).map(function (k) {
        var r = ui.ret[k] || 0;
        return html`<li><${U.Chip} id=${k} count=${p.chips[k]} /><span class="stepper">
          <button type="button" class="icon-btn" aria-label=${t('trade.less', { t: L(D.tactic[k].name) })} disabled=${r <= 0} onClick=${function () { a.toggleReturn(k, -1); }}><${U.Icon} name="minus" /></button>
          <span class="tnum" style="min-width:1.4rem;text-align:center">${r}</span>
          <button type="button" class="icon-btn" aria-label=${t('trade.more', { t: L(D.tactic[k].name) })} disabled=${r >= p.chips[k] || picked >= need} onClick=${function () { a.toggleReturn(k, 1); }}><${U.Icon} name="plus" /></button></span></li>`;
      })}</ul>
      <p aria-live="polite"><strong>${t('game.returnSel', { n: picked, max: need })}</strong></p>
      <button type="button" class="btn btn--gold" disabled=${picked !== need} onClick=${a.confirmReturn}>${t('game.returnBtn')}</button>
    </div>`;
  }

  function BotPanel(props) {
    var a = A(), ui = a.state.ui, isDef = props.actor.kind === 'defense';
    var p = props.game.players[props.actor.pid];
    return html`<div class="act">
      <div class="row" style="flex-wrap:nowrap"><${Avatar} player=${p} />
        <div><h2 class="act__title" id="act-h">${isDef ? t('def.title') : t('game.turnOf', { name: a.name(p.id) })}</h2>
        <p class="muted">${isDef ? t('def.checking') : t('game.waiting', { name: a.name(p.id) })}</p></div></div>
      ${ui.botReady ? html`<button type="button" class="btn btn--gold btn--lg" data-autofocus onClick=${a.botContinue}><${U.Icon} name="next" />${t('game.botStep')}</button>` : null}
    </div>`;
  }

  function TradePanel(props) {
    var g = props.game, a = A(), tr = a.state.ui.trade || {}, me = a.tradeMe(), mine = g.players[me];
    var partner = tr.partner != null ? g.players[tr.partner] : null;
    var giveN = E.chipTotal(tr.give || {}), getN = E.chipTotal(tr.get || {});
    function stepper(side, owner) {
      var ids = D.TACTIC_IDS.filter(function (k) { return owner.chips[k] > 0; });
      if (!ids.length) return html`<p class="muted">${t('game.noChips')}</p>`;
      return html`<ul class="plan">${ids.map(function (k) {
        var n = (tr[side] && tr[side][k]) || 0;
        return html`<li><${U.Chip} id=${k} count=${owner.chips[k]} /><span class="stepper">
          <button type="button" class="icon-btn" aria-label=${t('trade.less', { t: L(D.tactic[k].name) })} disabled=${n <= 0} onClick=${function () { a.tradeAdjust(side, k, -1); }}><${U.Icon} name="minus" /></button>
          <span class="tnum" style="min-width:1.4rem;text-align:center">${n}</span>
          <button type="button" class="icon-btn" aria-label=${t('trade.more', { t: L(D.tactic[k].name) })} disabled=${n >= owner.chips[k]} onClick=${function () { a.tradeAdjust(side, k, 1); }}><${U.Icon} name="plus" /></button></span></li>`;
      })}</ul>`;
    }
    return html`<div class="act">
      <h2 class="act__title" id="act-h">${t('trade.title')}</h2>
      <p class="muted">${t('trade.lead', { n: g.round - 1 })}</p>
      <div class="row">
        <button type="button" class="btn btn--gold" onClick=${a.tradeFinish}><${U.Icon} name="next" />${t('trade.done')}</button>
        ${tr.open ? null : html`<button type="button" class="btn" onClick=${function () { a.tradeSet({ open: true }); }}><${U.Icon} name="swap" />${t('trade.make')}</button>`}
      </div>
      ${tr.msg ? html`<p class=${'callout ' + (tr.msg.ok ? 'callout--good' : 'callout--bad')} role="status">${tr.msg.text}</p>` : null}
      ${tr.open ? html`<div class="stack">
        <${U.Seg} name="trade-partner" legend=${t('trade.with')} value=${tr.partner} options=${g.players.filter(function (p) { return p.id !== me; }).map(function (p) { return { value: p.id, label: a.name(p.id) }; })} onChange=${function (v) { a.tradeSet({ partner: v, give: {}, get: {} }); }} />
        <div><h3 style="font-size:var(--t-md)">${t('trade.give')}</h3>${stepper('give', mine)}</div>
        ${partner ? html`<div><h3 style="font-size:var(--t-md)">${t('trade.get')} · ${a.name(partner.id)}</h3>${stepper('get', partner)}</div>` : null}
        <button type="button" class="btn btn--cyan" disabled=${!giveN && !getN} onClick=${a.tradePropose}><${U.Icon} name="swap" />${t('trade.propose')}</button>
      </div>` : null}
    </div>`;
  }

  function ActionPanel(props) {
    var g = props.game, a = A();
    if (g.phase === 'trade') return html`<${TradePanel} game=${g} />`;
    var actor = a.whoActs(g);
    if (!actor) return html`<div class="act"><h2 class="act__title" id="act-h">${t('over.title')}</h2></div>`;
    var p = g.players[actor.pid];
    if (p.type === 'bot') return html`<${BotPanel} game=${g} actor=${actor} />`;
    if (actor.kind === 'defense') return html`<div class="act"><h2 class="act__title" id="act-h">${t('def.title')}</h2><p>${t('def.q')}</p></div>`;
    if (actor.kind === 'discard') return html`<${ReturnPanel} game=${g} pid=${actor.pid} />`;
    return html`<${TurnPanel} game=${g} pid=${actor.pid} />`;
  }

  function TableTalk() {
    var a = A(), log = a.state.log, g = a.state.game;
    return html`<section class="talk" aria-labelledby="talk-h">
      <h2 id="talk-h">${t('g.talk')}</h2>
      <ul class="talk__list">${log.slice().reverse().slice(0, 40).map(function (e) {
        var p = e.pid != null ? g.players[e.pid] : null;
        return html`<li key=${e.id}>${p ? html`<${Avatar} player=${p} cls="av" />` : html`<span class="av"><${U.Icon} name="info" /></span>`}
          <span class=${'msg' + (e.kind !== 'info' ? ' msg--' + (e.kind === 'quote' ? 'hot' : e.kind) : '')}>${p && e.kind === 'quote' ? html`<b>${a.name(p.id)}: </b>` : null}${e.text}</span></li>`;
      })}</ul>
    </section>`;
  }

  /* ---------------- the table ---------------- */
  function Table() {
    var a = A(), s = a.state, g = s.game, viewer = s.ui.viewer, actor = a.whoActs(g);
    var myTurn = actor && actor.pid === viewer && actor.kind === 'turn';
    var collecting = myTurn && (s.ui.mode === 'collect3' || s.ui.mode === 'collect2');
    var attempting = myTurn && (s.ui.mode === 'attempt' || s.ui.mode === 'plan');
    var me = viewer != null ? g.players[viewer] : null;
    var others = g.players.filter(function (p) { return p.id !== viewer; });
    var turnText = g.phase === 'trade' ? t('trade.title') : actor ? (a.isSoloYou(actor.pid) ? t('game.yourTurnSolo') : t('game.turnOf', { name: a.name(actor.pid) })) : '';
    return html`<div class="g-wrap">
      <header class="g-top">
        <h1 class="g-top__title"><${U.Logo} cls="" /><span>${t('club.name')}</span><span class="vh"> · ${turnText}</span></h1>
        <span class="tag">${t('game.round', { n: g.round })}</span><span class="tag tag--gold">${t('g.goal', { n: g.targetScore })}</span>
        <button type="button" class="btn btn--ghost" aria-label=${t('g.howto')} onClick=${function () { a.set({ modal: { type: 'howto' } }); }}><${U.Icon} name="info" /><span class="btn__lbl">${t('g.howto')}</span></button>
        <button type="button" class="btn btn--ghost" onClick=${function () { a.set({ modal: { type: 'settings' } }); }} aria-label=${t('nav.comfort')}><${U.Icon} name="aa" /></button>
        <button type="button" class="btn btn--ghost" aria-label=${t('game.endNow')} onClick=${function () { a.set({ modal: { type: 'endConfirm' } }); }}><${U.Icon} name="flag" /><span class="btn__lbl">${t('game.endNow')}</span></button>
        <button type="button" class="btn" aria-label=${t('g.leave')} onClick=${function () { a.set({ modal: { type: 'leave' } }); }}><${U.Icon} name="back" /><span class="btn__lbl">${t('g.leave')}</span></button>
      </header>
      <section class="g-seats" aria-label=${t('game.players')}>
        ${others.map(function (p) { return html`<${Seat} player=${p} turn=${actor && actor.pid === p.id && g.phase !== 'trade'} />`; })}
      </section>
      <section class="g-felt" aria-label=${t('game.victims')}>
        <div class="g-row-head"><h2 id="vic-h">${t('game.victims')}</h2></div>
        <div class="g-victims">
          ${g.active.map(function (vid, slot) {
            if (!vid) return html`<div class="pile"><span>${t('game.none')}</span></div>`;
            var cost = viewer != null ? E.costFor(g, viewer, vid) : null;
            return html`<${VictimCard} key=${vid} id=${vid} slot=${slot} cost=${cost} showReady=${viewer != null}
              pickable=${attempting && cost && cost.affordable} target=${s.ui.mode === 'plan' && s.ui.slot === slot} />`;
          })}
          <div class="pile" role="img" aria-label=${t('g.pile') + ': ' + (g.victimDeck.length ? plural('card.pileLeft', g.victimDeck.length) : t('card.pileEmpty'))}>
            <div><b aria-hidden="true">?</b><div>${t('g.pile')}</div><div class="tnum">${g.victimDeck.length ? plural('card.pileLeft', g.victimDeck.length) : t('card.pileEmpty')}</div></div>
          </div>
        </div>
        <div class="g-row-head"><h2 id="sup-h">${t('g.supply')}</h2>${collecting ? html`<span class="tag tag--gold">${s.ui.mode === 'collect2' ? t('g.pickTwo') : t('g.pickChips')}</span>` : null}</div>
        <ul class="g-supply" id="g-supply" aria-labelledby="sup-h">${D.TACTIC_IDS.map(function (k) { return html`<${Token} id=${k} game=${g} selectable=${collecting} />`; })}</ul>
      </section>
      ${me ? html`<section class="g-me" aria-label=${t('game.mat')}>
        <div class="dock">
          <div class="dock__row"><span class="coin coin--lg" aria-hidden="true">${me.score}</span>
            <div><h2>${a.soloHuman() ? t('g.you') : a.name(me.id)}</h2><span class="muted">${plural('game.points', me.score)} · ${t('g.goal', { n: g.targetScore })}</span></div></div>
          <div class="meter" role="img" aria-label=${t('game.chipCount', { n: E.chipTotal(me.chips) })}><span style=${'width:' + Math.min(100, E.chipTotal(me.chips) * 10) + '%'}></span></div>
          <h3 style="font-size:var(--t-sm)" class="muted">${t('g.myChips')} · ${t('g.chipsN', { n: E.chipTotal(me.chips) })}</h3>
          ${E.chipTotal(me.chips) ? html`<ul class="tray">${D.TACTIC_IDS.filter(function (k) { return me.chips[k] > 0; }).map(function (k) {
            return html`<li title=${L(D.tactic[k].name)}><img src=${chipSrc(k)} alt="" width="200" height="200" /><span class="tok__n" aria-hidden="true">${me.chips[k]}</span><span class="vh">${L(D.tactic[k].name)} ×${me.chips[k]}</span></li>`;
          })}</ul>` : html`<p class="muted">${t('game.noChips')}</p>`}
          ${me.victims.length ? html`<div class="row" style="gap:.3rem" aria-label=${t('game.victimsWon')}>${me.victims.map(function (v) { return html`<img src=${U.asset('victims/' + v + '.webp')} alt=${L(D.victim[v].name)} width="150" height="150" style="width:2.4rem;height:2.4rem;border-radius:8px;background:#fbf7ea;border:2px solid var(--gold)" />`; })}</div>` : null}
        </div>
        <button type="button" class="dock mini" style=${'--c:' + '#ff3ea5' + ';cursor:pointer;text-align:left;color:inherit'} onClick=${function () { a.set({ modal: { type: 'inspect', kind: 'scammer', id: me.scammer } }); }}>
          <img src=${U.asset('scammers/' + D.scammer[me.scammer].img + '.webp')} alt="" width="262" height="262" />
          <span><span class="eyebrow">${t('deal.scammer')} · ${t('g.secretCard')}</span><br /><span class="mini__name">${L(D.scammer[me.scammer].name)}</span><br />
            <span class="row" style="gap:.3rem;margin-top:.3rem">${D.scammer[me.scammer].tactics.map(function (k) { return html`<${U.Chip} id=${k} size="sm" />`; })}</span></span>
        </button>
        <button type="button" class="dock mini mini--def" style="cursor:pointer;text-align:left;color:inherit" onClick=${function () { a.set({ modal: { type: 'inspect', kind: 'defense', id: me.defense } }); }}>
          <img src=${U.asset('defense/' + D.defense[me.defense].img + '.webp')} alt="" width="250" height="220" />
          <span><span class="eyebrow" style="color:var(--cyan-ink)">${t('deal.defense')} · ${t('g.secretCard')}</span><br /><span class="mini__name">${L(D.defense[me.defense].name)}</span><br />
            <span class="mini__sub">${t('def.protects')}:</span> <${U.Chip} id=${D.defense[me.defense].counters} size="sm" /></span>
        </button>
      </section>` : null}
      <aside class="g-side" aria-label=${t('game.sideLabel')}>
        <section aria-labelledby="act-h"><${ActionPanel} game=${g} /></section>
        <${TableTalk} />
      </aside>
    </div>`;
  }

  /* ---------------- deal (your secret cards) ---------------- */
  function Deal() {
    var a = A(), s = a.state, pid = s.ui.dealFor[0], g = s.game, p = g.players[pid];
    if (!a.soloHuman() && s.ui.viewer !== pid) {
      return html`<div class="handoff" role="dialog" aria-modal="true" aria-labelledby="hand-title"><div class="handoff__box">
        <${U.Icon} name="device" /><h2 id="hand-title">${t('hand.title', { name: a.name(pid) })}</h2><p>${t('hand.body', { name: a.name(pid) })}</p>
        <button type="button" class="btn btn--gold btn--lg" data-autofocus onClick=${function () { s.ui.viewer = pid; a.emit(); }}>${t('hand.ready', { name: a.name(pid) })}</button></div></div>`;
    }
    var sc = D.scammer[p.scammer], d = D.defense[p.defense];
    return html`<div class="g-wrap" style="grid-template-areas:none;grid-template-columns:1fr;max-width:54rem">
      <div class="stack" style="text-align:center;align-items:center">
        <p class="eyebrow">${t('club.play.eyebrow')}</p>
        <h1 style="font-size:var(--t-2xl)">${t('deal.title')}</h1>
        <p class="lead">${a.soloHuman() ? t('deal.forYou') : t('deal.for', { name: a.name(pid) })} ${t('deal.keep')}</p>
      </div>
      <div class="card-grid" style="grid-template-columns:repeat(auto-fit,minmax(min(100%,18rem),1fr))">
        <div class="item" style="--c:#ff3ea5">
          <span class="eyebrow">${t('deal.scammer')}</span>
          <div class="npc-head" style="--c:#ff3ea5"><img src=${U.asset('scammers/' + sc.img + '.webp')} alt="" width="262" height="262" />
            <div class="stack-sm"><h3 style="font-size:var(--t-lg)">${L(sc.name)}</h3><p class="quote">“${L(sc.quote)}”</p></div></div>
          <p>${t('deal.scammerHelp')}</p><div class="row">${sc.tactics.map(function (k) { return html`<${U.Chip} id=${k} size="lg" />`; })}</div>
        </div>
        <div class="item">
          <span class="eyebrow" style="color:var(--cyan-ink)">${t('deal.defense')}</span>
          <div class="npc-head" style="--c:#6fa8ff"><img src=${U.asset('defense/' + d.img + '.webp')} alt="" width="250" height="220" style="background:#ddebff" />
            <div class="stack-sm"><h3 style="font-size:var(--t-lg)">${L(d.name)}</h3><p>${L(d.tip)}</p></div></div>
          <p>${t('deal.defenseHelp', { tactic: L(D.tactic[d.counters].name) })}</p><div class="row"><${U.Chip} id=${d.counters} size="lg" /></div>
        </div>
      </div>
      <div class="row" style="justify-content:center"><button type="button" class="btn btn--gold btn--lg" data-autofocus onClick=${a.dealNext}><${U.Icon} name="check" />${t('deal.ok')}</button></div>
    </div>`;
  }

  /* ---------------- game over ---------------- */
  function Over() {
    var a = A(), g = a.state.game;
    if (!g) return null;
    var ws = g.winners, you = a.soloHuman() ? 0 : null;
    var head = ws.length > 1 ? t('over.tie', { names: SB.i18n.list(ws.map(a.name)) }) : (you != null && ws[0] === you ? t('over.youWinSolo') : t('over.wins', { name: a.name(ws[0]) }));
    var ranked = g.players.slice().sort(function (x, y) { return y.score - x.score; });
    var met = D.TACTIC_IDS.filter(function (k) { return g.players.some(function (p) { return p.stats.tacticsUsed[k]; }); });
    return html`<div class="g-wrap" style="grid-template-areas:none;grid-template-columns:1fr;max-width:60rem">
      <div class="over">
        <div class="stack" style="text-align:center;align-items:center">
          <${U.Icon} name="trophy" cls="enter__logo" />
          <h1 style="font-size:var(--t-2xl)" class="neon-title">${head}</h1>
          ${g.endReason !== 'target' ? html`<p class="muted">${t('over.reason.' + g.endReason)}</p>` : null}
        </div>
        <section aria-labelledby="sc-h" class="stack-sm"><h2 id="sc-h" style="font-size:var(--t-lg)">${t('over.scores')}</h2>
          <div class="podium">${ranked.map(function (p) { return html`<div class="seat${ws.indexOf(p.id) >= 0 ? ' seat--turn' : ''}"><${Avatar} player=${p} /><div class="seat__name">${a.name(p.id)}</div><span class="coin">${p.score}</span></div>`; })}</div></section>
        ${a.humans().map(function (pid) {
          var st = g.players[pid].stats;
          return html`<section class="stack-sm" aria-labelledby=${'ys-' + pid}><h2 id=${'ys-' + pid} style="font-size:var(--t-lg)">${a.soloHuman() ? t('over.yourGame') : a.name(pid)}</h2>
            <div class="kpis"><div class="kpi"><b>${st.attempts}</b><span>${t('over.attempts')}</span></div><div class="kpi"><b>${st.successes}</b><span>${t('over.successes')}</span></div>
              <div class="kpi"><b>${st.blocksMade}</b><span>${t('over.blocks')}</span></div><div class="kpi"><b>${st.pointsSaved}</b><span>${t('over.saved')}</span></div></div></section>`;
        })}
        <section class="stack-sm" aria-labelledby="met-h"><h2 id="met-h" style="font-size:var(--t-lg)">${t('g.tricksMet')}</h2><p class="muted">${t('over.lessonBody')}</p><${U.ChipList} ids=${met} size="lg" /></section>
        <div class="row">
          <button type="button" class="btn btn--gold btn--lg" onClick=${a.playAgain}><${U.Icon} name="play" />${t('g.over.again')}</button>
          <button type="button" class="btn btn--lg" onClick=${a.leaveTable}><${U.Icon} name="back" />${t('g.over.back')}</button>
        </div>
      </div>
    </div>`;
  }

  function GameRoot() {
    var a = A(), s = a.state;
    if (s.route !== 'game' && s.route !== 'over') return null;
    if (!s.game) return null;
    var body = s.route === 'over' ? html`<${Over} />` : s.ui.dealFor ? html`<${Deal} />` : html`<${Table} />`;
    return html`<div class="g-root" id="game">${body}${s.ui.banner ? html`<div class="banner" key=${s.ui.banner.id} aria-hidden="true">${s.ui.banner.text}</div>` : null}</div>`;
  }

  /* ---------------- dialogs ---------------- */
  function DefenseModal() {
    var a = A(), m = a.state.modal, g = a.state.game, pend = g.pending;
    if (!pend) return null;
    var me = g.players[m.pid], d = D.defense[me.defense], can = E.blockableTactic(g, m.pid), v = D.victim[pend.victim], pp = pitchParams(pend.victim);
    var att = g.players[pend.attacker];
    return html`<${U.Modal} title=${t('def.trying', { name: a.name(pend.attacker), victim: L(v.name) })} kicker=${t('def.title')} alert=${true} id="def-title">
      ${a.soloHuman() ? null : html`<p class="eyebrow">${t('check.forPlayer', { name: a.name(m.pid) })}</p>`}
      <div class="row" style="flex-wrap:nowrap;align-items:flex-start">
        <${Avatar} player=${att} />
        <div class="stack-sm" style="min-width:0">${att.npc ? html`<p class="quote">“${L(D.scammer[att.npc].quote)}”</p>` : null}<p class="pitch">${rich('pitch.scam', pp)}</p></div>
      </div>
      <div class="row"><${U.ChipList} ids=${pend.tactics} counts=${v.needs} size="lg" /><${U.ReadAloud} text=${t('pitch.scam', pp)} /></div>
      <div class="item mini mini--def"><img src=${U.asset('defense/' + d.img + '.webp')} alt="" width="250" height="220" />
        <div><span class="eyebrow" style="color:var(--cyan-ink)">${t('def.yourCard')}</span><br /><span class="mini__name">${L(d.name)}</span><br /><span class="mini__sub">${t('def.protects')}:</span> <${U.Chip} id=${d.counters} /></div></div>
      ${m.step === 'ask' ? html`<p><strong>${t('def.q')}</strong></p><div class="row">
          <button type="button" class="btn btn--cyan btn--lg" data-autofocus onClick=${function () { a.defenseChoice(true); }}><${U.Icon} name="shield" />${t('def.block', { card: L(d.name) })}</button>
          <button type="button" class="btn btn--lg" onClick=${function () { a.defenseChoice(false); }}>${t('def.let')}</button></div>` : null}
      ${m.step === 'say' ? html`<p><strong>${t('def.say')}</strong></p><p class="pitch pitch--def">${rich('pitch.defend', defendParams(me.defense))}</p>
          <div class="row"><${U.ReadAloud} text=${a.defendText(me.defense)} /><button type="button" class="btn btn--gold btn--lg" data-autofocus onClick=${a.defenseConfirm}><${U.Icon} name="check" />${t('nav.continue')}</button></div>` : null}
      ${m.step === 'mismatch' ? html`<p class="callout callout--bad" role="alert">${t('def.mismatch', { tactic: L(D.tactic[d.counters].name) })}</p><div><button type="button" class="btn btn--gold btn--lg" data-autofocus onClick=${a.defenseConfirm}>${t('nav.continue')}</button></div>` : null}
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
      ${blocked ? html`<p class="pitch pitch--def">${rich('pitch.defend', defendParams(ev.defense))}</p>` : null}
      <${RealLife} victim=${ev.victim} tactics=${m.fresh} />
      <div class="row"><button type="button" class="btn btn--gold btn--lg" data-autofocus onClick=${a.closeModal}>${t('nav.continue')}</button><${U.ReadAloud} text=${title + '. ' + line + ' ' + t('out.realScam', { scam: L(v.real) })} /></div>
    <//>`;
  }
  function TradeOfferModal() {
    var a = A(), g = a.state.game, o = g.trade && g.trade.pending;
    if (!o) return null;
    function list(mp) { var ids = Object.keys(mp); return ids.length ? html`<${U.ChipList} ids=${ids} counts=${mp} size="lg" />` : html`<p class="muted">${t('game.none')}</p>`; }
    return html`<${U.Modal} title=${t('trade.offerTo', { from: a.name(o.from), to: a.isSoloYou(o.to) ? t('game.you') : a.name(o.to) })} kicker=${t('trade.title')} kickerIcon="swap" id="offer-title">
      <div><h3 style="font-size:var(--t-md)">${t('trade.gives', { name: a.name(o.from) })}</h3>${list(o.give)}</div>
      <div><h3 style="font-size:var(--t-md)">${t('trade.gives', { name: a.isSoloYou(o.to) ? t('game.youCap') : a.name(o.to) })}</h3>${list(o.get)}</div>
      <div class="row"><button type="button" class="btn btn--gold btn--lg" data-autofocus onClick=${function () { a.tradeRespond(true); }}>${t('trade.accept')}</button>
        <button type="button" class="btn btn--lg" onClick=${function () { a.tradeRespond(false); }}>${t('trade.decline')}</button></div>
    <//>`;
  }
  function ConfirmModal(props) {
    var a = A();
    return html`<${U.Modal} title=${props.title} id="confirm-title" onClose=${a.closeModal}>
      <div class="row"><button type="button" class="btn btn--pink" onClick=${props.onYes}>${props.yes}</button><button type="button" class="btn" data-autofocus onClick=${a.closeModal}>${props.no}</button></div>
    <//>`;
  }
  function InspectModal() {
    var a = A(), m = a.state.modal;
    if (m.kind === 'victim') {
      var v = D.victim[m.id];
      return html`<${U.Modal} title=${L(v.name)} kicker=${t('card.victim')} kickerIcon="info" id="insp-title" onClose=${a.closeModal}>
        <div class="detail"><img src=${U.asset('victims/' + m.id + '.webp')} alt="" width="150" height="150" />
          <div class="stack-sm"><p class="quote">“${L(v.quote)}”</p><p><strong>${t('card.weak')}: ${L(v.trait)}.</strong> ${L(v.desc)}</p>
            <p><strong>${t('card.fallsFor')}:</strong></p><${U.ChipList} ids=${Object.keys(v.needs)} counts=${v.needs} showOne=${true} />
            <p><span class="coin" style="display:inline-grid;vertical-align:middle">${v.score}</span> ${plural('card.worth', v.score)}</p>
            <p class="callout"><strong>${t('g.realLife')}:</strong> ${L(v.real)}</p><div><${U.ReadAloud} text=${SB.cards.victimSpeech(m.id)} /></div></div></div>
      <//>`;
    }
    if (m.kind === 'scammer') {
      var s = D.scammer[m.id];
      return html`<${U.Modal} title=${L(s.name)} kicker=${t('card.scammer')} kickerIcon="mask" id="insp-title" onClose=${a.closeModal}>
        <div class="detail"><img src=${U.asset('scammers/' + s.img + '.webp')} alt="" width="262" height="262" style="border-color:var(--pink)" />
          <div class="stack-sm"><p class="quote">“${L(s.quote)}”</p><p class="eyebrow">${L(s.style)}</p><p>${t('deal.scammerHelp')}</p>
            <${U.ChipList} ids=${s.tactics} size="lg" /><p class="callout"><strong>${t('g.realLife')}:</strong> ${L(s.real)}</p></div></div>
      <//>`;
    }
    var d = D.defense[m.id];
    return html`<${U.Modal} title=${L(d.name)} kicker=${t('card.defense')} kickerIcon="shield" id="insp-title" onClose=${a.closeModal}>
      <div class="detail"><img src=${U.asset('defense/' + d.img + '.webp')} alt="" width="250" height="220" style="border-color:#6fa8ff;background:#ddebff" />
        <div class="stack-sm"><p><strong>${L(d.tip)}</strong> ${L(d.desc)}</p><p>${t('def.protects')}:</p><${U.Chip} id=${d.counters} size="lg" /></div></div>
    <//>`;
  }
  function HowToModal() {
    var a = A();
    return html`<${U.Modal} title=${t('rules.title')} id="howto-title" wide=${true} onClose=${a.closeModal}>${SB.clubUi.RulesBody()}<//>`;
  }
  function Handoff() {
    var a = A(), h = a.state.ui.handoff;
    if (!h) return null;
    var nm = a.name(h.pid);
    return html`<div class="handoff" role="dialog" aria-modal="true" aria-labelledby="hand-title"><div class="handoff__box">
      <${U.Icon} name="device" /><h2 id="hand-title">${t('hand.title', { name: nm })}</h2><p>${t('hand.body', { name: nm })}</p>
      <button type="button" class="btn btn--gold btn--lg" data-autofocus onClick=${a.handoffDone}>${t('hand.ready', { name: nm })}</button></div></div>`;
  }

  SB.gameUi = { GameRoot: GameRoot, DefenseModal: DefenseModal, OutcomeModal: OutcomeModal, TradeOfferModal: TradeOfferModal, ConfirmModal: ConfirmModal,
                InspectModal: InspectModal, HowToModal: HowToModal, Handoff: Handoff, Avatar: Avatar, rich: rich };
})(window);
