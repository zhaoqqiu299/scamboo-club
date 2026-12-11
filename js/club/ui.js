/*
 * Scamboo Club — the overlay UI: enter screen, menu, section panels, settings,
 * simple (no-3D) version, and the host for the game table and dialogs.
 */
(function (root) {
  'use strict';
  var SB = root.SB, U = SB.ui, html = U.html, t = SB.i18n.t, L = SB.i18n.L, D = SB.data, C = SB.clubContent;
  var useState = U.useState, useEffect = U.useEffect;
  function A() { return SB.app; }
  function chipSrc(id) { return U.asset('chips/' + D.tactic[id].chip + '.svg'); }
  function sc(id) { return U.asset('scammers/' + D.scammer[id].img + '.webp'); }

  SB.cards = SB.cards || {};
  SB.cards.victimSpeech = function (id) {
    var v = D.victim[id];
    var needs = Object.keys(v.needs).map(function (k) { return L(D.tactic[k].name) + (v.needs[k] > 1 ? ' ×' + v.needs[k] : ''); });
    return [L(v.name) + '.', '“' + L(v.quote) + '”', t('card.weak') + ': ' + L(v.trait) + '.', L(v.desc), t('card.fallsFor') + ': ' + SB.i18n.list(needs) + '.', SB.i18n.plural('card.worth', v.score) + '.'].join(' ');
  };

  var NAV = [
    ['why', 'info'], ['tricks', 'target'], ['victims', 'user'], ['defenses', 'shield'], ['regulars', 'mask'],
    ['call', 'call'], ['rules', 'book'], ['video', 'play'], ['print', 'print'], ['notes', 'letter']
  ];   // 'video' opens the video guide over the room (the only way back to it once you are inside)

  /* ---------------- section bodies ---------------- */
  function Tricks() {
    return html`<${U.Fragment}>
      <p class="lead">${t('club.tricks.lead')}</p>
      <div class="stack-sm">${D.TACTICS.map(function (tac) {
        var defs = D.defensesFor(tac.id);
        return html`<article class="item" aria-labelledby=${'tr-' + tac.id}>
          <div class="item__top"><img class="item__chip" src=${chipSrc(tac.id)} alt="" width="200" height="200" /><div><h3 id=${'tr-' + tac.id}>${L(tac.name)}</h3><p class="muted" style="font-size:var(--t-sm)">${L(tac.short)}</p></div></div>
          <p class="item__ex">${L(tac.example)}</p>
          <ul class="words" aria-label=${t('guide.sounds')}>${L(tac.phrases).map(function (w) { return html`<li>${w}</li>`; })}</ul>
          <p><strong>${t('guide.do')}:</strong> ${L(tac.todo)}</p>
          <p class="muted" style="font-size:var(--t-sm)"><${U.Icon} name="shield" cls="inline-ico" /> ${t('guide.defense')}: ${defs.map(function (d) { return L(d.name); }).join(' · ')}</p>
          <div><${U.ReadAloud} text=${L(tac.name) + '. ' + L(tac.short) + ' ' + L(tac.example) + ' ' + L(tac.todo)} what=${L(tac.name)} compact=${true} /></div>
        </article>`;
      })}</div>
    <//>`;
  }
  function Victims() {
    return html`<${U.Fragment}>
      <p class="lead">${t('club.victims.lead')}</p>
      <div class="card-grid">${D.VICTIMS.map(function (v) {
        return html`<article class="item" aria-labelledby=${'vi-' + v.id}>
          <div class="item__top"><img class="item__img" src=${U.asset('victims/' + v.id + '.webp')} alt="" width="150" height="150" loading="lazy" />
            <div style="min-width:0"><h3 id=${'vi-' + v.id}>${L(v.name)}</h3><span class="tag tag--gold">${SB.i18n.plural('card.worth', v.score)}</span></div></div>
          <p style="font-size:var(--t-sm)"><strong>${L(v.trait)}.</strong> ${L(v.desc)}</p>
          <${U.ChipList} ids=${Object.keys(v.needs)} counts=${v.needs} size="sm" />
          <p class="muted" style="font-size:var(--t-sm)">${t('guide.realWorld')}: ${L(v.real)}</p>
        </article>`;
      })}</div>
    <//>`;
  }
  function Defenses() {
    return html`<${U.Fragment}>
      <p class="lead">${t('club.defenses.lead')}</p>
      <div class="card-grid">${D.DEFENSES.map(function (d) {
        return html`<article class="item" aria-labelledby=${'de-' + d.id}>
          <img src=${U.asset('defense/' + d.img + '.webp')} alt="" width="250" height="220" loading="lazy" style="border-radius:12px;aspect-ratio:25/22;object-fit:cover" />
          <h3 id=${'de-' + d.id}>${L(d.name)}</h3><p style="font-size:var(--t-sm)"><strong>${L(d.tip)}</strong> ${L(d.desc)}</p>
          <p class="muted" style="font-size:var(--t-sm)">${t('def.protects')}:</p><${U.ChipList} ids=${d.blocks} size="sm" />
        </article>`;
      })}</div>
    <//>`;
  }
  function Regulars() {
    var a = A();
    return html`<${U.Fragment}>
      <p class="lead">${t('club.regulars.lead')}</p>
      <div class="reg-list">${D.SCAMMERS.map(function (s) {
        var inv = a.state.invited.indexOf(s.id) >= 0;
        return html`<button type="button" class="reg" style=${'--c:' + a.NPC_COLORS[s.id]} onClick=${function () { a.openSection('npc', s.id); }}>
          <img src=${sc(s.id)} alt="" width="262" height="262" /><span class="reg__txt"><span class="reg__name">${L(s.name)}</span><span class="reg__style">${L(s.style)}</span></span>
          ${inv ? html`<span class="tag tag--gold"><${U.Icon} name="check" cls="inline-ico" /><span class="vh"> ${t('club.npc.invited')}</span></span>` : null}</button>`;
      })}</div>
    <//>`;
  }
  function Npc(props) {
    var a = A(), s = D.scammer[props.id], line = L(s.quote);
    var inv = a.state.invited.indexOf(s.id) >= 0;
    return html`<${U.Fragment}>
      <div class="npc-head" style=${'--c:' + a.NPC_COLORS[s.id]}><img src=${sc(s.id)} alt="" width="262" height="262" />
        <div class="stack-sm"><div class="say-row"><p class="quote">“${line}”</p><${U.ReadAloud} text=${line} who=${s.id} what=${L(s.name)} compact=${true} /></div><span class="eyebrow">${L(s.style)}</span></div></div>
      <p><strong>${t('club.npc.signature')}</strong></p>
      <div class="row">${s.tactics.map(function (k) { return html`<${U.Chip} id=${k} size="lg" />`; })}</div>
      <p class="callout"><strong>${t('club.npc.real')}:</strong> ${L(s.real)}</p>
      <div class="row">
        <button type="button" class=${'btn ' + (inv ? '' : 'btn--gold')} aria-pressed=${inv ? 'true' : 'false'} onClick=${function () { a.toggleInvite(s.id); }}><${U.Icon} name=${inv ? 'check' : 'plus'} />${inv ? t('club.npc.invited') : t('club.npc.invite')}</button>
      </div>
      <div class="row"><button type="button" class="btn btn--ghost" onClick=${function () { a.openSection('regulars'); }}><${U.Icon} name="back" />${t('club.npc.all')}</button></div>
    <//>`;
  }
  function Why() {
    return html`<${U.Fragment}>
      <div class="stat"><b class="tnum">$7.7B</b><span>${t('club.why.stat1')}</span></div>
      <div class="stat"><b class="tnum">$3B+</b><span>${t('club.why.stat2')}</span></div>
      <p>${t('club.why.p1')}</p><p>${t('club.why.p2')}</p>
      <p class="muted" style="font-size:var(--t-sm)">${t('club.why.src')}</p>
      <div><${U.ReadAloud} text=${t('club.why.p1') + ' ' + t('club.why.p2')} /></div>
    <//>`;
  }
  function Call() {
    var a = A(), s = a.state, call = C.CALLS[s.callIdx % C.CALLS.length], who = call.who;
    var lang = SB.i18n.lang();
    var sp = SB.services.speech, talk = a.voicesOn();
    function sayLine(ln) { if (ln) sp.speakAs(who, L(ln.text)); }
    // every new line of the call is spoken by the caller as it appears
    function next() { var n = s.callStep + 1; a.set({ callStep: n }); if (a.voicesOn()) sayLine(call.lines[n - 1]); if (SB.sound) SB.sound.sfx('tick'); }
    function toggleVoice() { var on = !a.voicesOn(); a.updateSettings({ talk: on }); if (on) sayLine(call.lines[s.callStep - 1]); else sp.stop(); }
    function choose(i, c) { a.set({ callChoice: i }); SB.sound && SB.sound.sfx(c.good ? 'block' : 'scam'); if (a.voicesOn()) sp.speak(L(c.reply)); }
    if (s.callDeclined) return html`<${U.Fragment}><p class="callout callout--good">${t('club.call.declined')}</p>
      <div class="row"><button type="button" class="btn" onClick=${function () { a.set({ callDeclined: false, callStep: 0 }); }}>${t('club.call.again')}</button>
        <button type="button" class="btn btn--cyan" onClick=${a.nextCall}><${U.Icon} name="call" />${t('club.call.another')}</button></div><//>`;
    if (!s.callStep) return html`<${U.Fragment}>
      <p class="lead">${t('club.call.lead')}</p>
      <div class="call__screen" style="align-items:center;text-align:center">
        <img src=${sc(who)} alt="" width="262" height="262" class="call__ring" style=${'width:6rem;height:6rem;border-radius:50%;border:4px solid ' + a.NPC_COLORS[who]} />
        <strong>${L(call.caller)}</strong>
        <div class="row" style="justify-content:center">
          <button type="button" class="btn btn--cyan btn--lg" onClick=${next}><${U.Icon} name="call" />${t('club.call.answer')}</button>
          <button type="button" class="btn btn--pink btn--lg" onClick=${function () { sp.stop(); a.set({ callDeclined: true }); }}><${U.Icon} name="x" />${t('club.call.decline')}</button>
        </div>
      </div>
    <//>`;
    var shown = call.lines.slice(0, s.callStep);
    var done = s.callStep >= call.lines.length;
    var used = {}; shown.forEach(function (ln) { ln.tactics.forEach(function (k) { used[k] = true; }); });
    return html`<${U.Fragment}>
      <div class="call__screen">
        <div class="call__who"><img src=${sc(who)} alt="" width="262" height="262" style=${'border-color:' + a.NPC_COLORS[who]} /><strong>${L(call.caller)}</strong>
          <button type="button" class="icon-btn call__voice" aria-pressed=${talk ? 'true' : 'false'} aria-label=${t('club.call.voice')} title=${t('club.call.voice')} onClick=${toggleVoice}><${U.Icon} name=${talk ? 'speaker' : 'mute'} /></button></div>
        <div class="stack-sm" aria-live="polite">${shown.map(function (ln) {
          return html`<div class="call__line"><div class="call__say"><p>${L(ln.text)}</p>
            <button type="button" class="icon-btn icon-btn--sm" aria-label=${t('club.call.replay') + ': ' + L(ln.text)} onClick=${function () { sayLine(ln); }}><${U.Icon} name="speaker" /></button></div>
            <div class="call__tags">${ln.tactics.map(function (k) { return html`<${U.Chip} id=${k} size="sm" />`; })}</div></div>`;
        })}</div>
      </div>
      ${!done ? html`<button type="button" class="btn btn--cyan" onClick=${next}><${U.Icon} name="next" />${t('club.call.next')}</button>` : null}
      ${done ? html`<div class="stack-sm">
        <p><strong>${L(call.question)}</strong></p>
        ${s.callChoice == null ? call.choices.map(function (c, i) { return html`<button type="button" class="opt" onClick=${function () { choose(i, c); }}>${L(c.label)}</button>`; })
          : html`<p class=${'callout ' + (call.choices[s.callChoice].good ? 'callout--good' : 'callout--bad')} role="status">${L(call.choices[s.callChoice].reply)}</p>
                 <p class="muted">${L(call.defense)}</p>
                 <div class="row"><button type="button" class="btn" onClick=${function () { sp.stop(); a.set({ callStep: 0, callChoice: null }); }}>${t('club.call.again')}</button>
                   <button type="button" class="btn btn--cyan" onClick=${a.nextCall}><${U.Icon} name="call" />${t('club.call.another')}</button></div>`}
      </div>` : null}
      <p class="muted" style="font-size:var(--t-sm)">${t('club.call.tricks')}:</p><${U.ChipList} ids=${D.TACTIC_IDS.filter(function (k) { return used[k]; })} size="sm" />
    <//>`;
  }
  function RulesBody() {   // the printed rulebook, as a book
    return html`<div class="stack">
      <${SB.inworld.RulesViewer} />
      <div class="row"><${WatchGuide} /><a class="btn btn--ghost" href=${A().kitUrl('rules')} download="Scamboo-rules.pdf"><${U.Icon} name="download" />${t('rules.pdf')}</a></div>
    </div>`;
  }
  function Notes() {
    var doc = SB.notes[SB.i18n.lang()] || SB.notes.en;
    return html`<div class="prose">
      <p class="lead">${doc.lead}</p>
      ${doc.sections.map(function (s) {
        return html`<section class="stack-sm" aria-labelledby=${'n-' + s.id}><h3 id=${'n-' + s.id}>${s.h}</h3>
          ${s.blocks.map(function (b) {
            if (typeof b === 'string') return html`<p>${b}</p>`;
            if (b.list) return html`<ul class="stack-sm">${b.list.map(function (x) { return html`<li>${x}</li>`; })}</ul>`;
            if (b.table) return html`<div class="table-wrap" tabindex="0" role="region" aria-label=${s.h}><table><thead><tr>${b.table[0].map(function (c) { return html`<th scope="col">${c}</th>`; })}</tr></thead><tbody>${b.table.slice(1).map(function (r) { return html`<tr>${r.map(function (c) { return html`<td>${c}</td>`; })}</tr>`; })}</tbody></table></div>`;
            if (b.refs) return html`<ol class="refs stack-sm">${b.refs.map(function (x) { return html`<li>${x}</li>`; })}</ol>`;
            if (b.callout) return html`<p class="callout">${b.callout}</p>`;
            return null;
          })}</section>`;
      })}
    </div>`;
  }
  function Play() {
    var a = A(), tb = a.state.table, inv = a.state.invited;
    function upd(p) { Object.assign(tb, p); a.emit(); }
    return html`<${U.Fragment}>
      <p class="lead">${t('club.play.lead')}</p>
      <fieldset class="fs"><legend>${t('club.play.who')}</legend>
        <div class="reg-list">${D.SCAMMERS.map(function (s) {
          var on = inv.indexOf(s.id) >= 0;
          return html`<button type="button" class="reg" style=${'--c:' + a.NPC_COLORS[s.id]} aria-pressed=${on ? 'true' : 'false'} onClick=${function () { a.toggleInvite(s.id); }}>
            <img src=${sc(s.id)} alt="" width="262" height="262" /><span class="reg__name">${L(s.name)}</span>
            ${on ? html`<span class="tag tag--gold"><${U.Icon} name="check" cls="inline-ico" /><span class="vh"> ${t('club.npc.invited')}</span></span>` : null}</button>`;
        })}</div></fieldset>
      <button type="button" class="btn btn--gold btn--lg btn--block" disabled=${!inv.length} onClick=${a.sitDown}><${U.Icon} name="play" />${t('club.play.sit')}</button>
      <p class="muted" style="font-size:var(--t-sm);text-align:center">${t('club.play.count', { n: inv.length })} · ${t('g3.goal', { n: tb.target })}</p>
      <div style="text-align:center"><${WatchGuide} /></div>
      <details class="more">
        <summary>${t('club.play.more')}</summary>
        <div class="stack" style="margin-top:.8rem">
          <${U.Seg} name="t-skill" legend=${t('club.play.skill')} value=${tb.skill} options=${['easy', 'normal', 'clever'].map(function (l) { return { value: l, label: t('setup.' + l) }; })} onChange=${function (v) { upd({ skill: v }); }} />
          <${U.Seg} name="t-len" stack=${true} legend=${t('setup.length')} value=${tb.target} options=${[{ value: 6, label: t('setup.short') }, { value: 10, label: t('setup.full') }]} onChange=${function (v) { upd({ target: v }); }} />
        </div>
      </details>
    <//>`;
  }
  // the kit, sheet by sheet: [thumbnail, label, file, pages, size]
  var KIT_ITEMS = [['rules', 'club.print.i.rules', 'rules', 13, '3.6 MB'], ['reference', 'club.print.i.reference', 'reference-cards', 1, '1.2 MB'],
                   ['board-mat', 'club.print.i.board', 'board-mat', 3, '1.6 MB'], ['player-mats', 'club.print.i.mats', 'player-mats', 4, '0.4 MB'],
                   ['victims', 'club.print.i.victims', 'victim-cards', 8, '6.5 MB'], ['defense', 'club.print.i.defense', 'defense-cards', 8, '4.8 MB'],
                   ['scammers', 'club.print.i.scammers', 'scammer-cards', 2, '1.4 MB'], ['chips', 'club.print.i.chips', 'chips', 2, '1.3 MB']];
  // the 3D print files, one zip per part (from the team's folder, without the paper rulebook): [file, thumbnail, size]
  var P3_FILES = [['1-game-board', 'tiles', '28 MB'], ['2-tactic-chips', 'chips', '13 MB'], ['3-player-mats', 'mat', '5.7 MB'],
                  ['4-storage-box', 'box-3d', '32 MB'], ['5-box-art', 'art-lid', '9.9 MB']];
  // one picture of the 3D-printed edition, with its caption (club.print.p3.cap<k>) and description (club.print.p3.alt<k>)
  function P3(p) {
    return html`<figure class=${'p3d' + (p.light ? ' p3d--light' : '') + (p.dark ? ' p3d--dark' : '')}>
      <span class="p3d__pic"><img src=${U.asset('print3d/' + p.src + '.webp')} alt=${t('club.print.p3.alt' + p.k)} width=${p.w} height=${p.h} loading="lazy" /></span>
      <figcaption>${t('club.print.p3.cap' + p.k)}</figcaption></figure>`;
  }
  function Print() {
    var a = A();
    return html`<${U.Fragment}>
      <div class="say-row say-row--top"><p class="lead">${t('club.print.lead')}</p><${U.ReadAloud} text=${t('club.print.title') + '. ' + t('club.print.lead')} what=${t('club.print.title')} compact=${true} /></div>
      <div class="print-dl">
        <a class="btn btn--gold btn--lg btn--block" href=${a.kitUrl()} download="Scamboo-Print-and-Play.pdf"><${U.Icon} name="download" />${t('club.print.download')}</a>
        <p class="muted" style="font-size:var(--t-sm);text-align:center">${t('club.print.meta')} · ${t('club.print.players')}</p>
      </div>
      <h3 class="h-gold">${t('club.print.inside')}</h3>
      <ul class="kit-grid">${KIT_ITEMS.map(function (i) {
        var file = 'Scamboo-' + i[2] + '.pdf';
        return html`<li><span class="kit-grid__img"><img src=${U.asset('print/' + i[0] + '.webp')} alt="" width="420" height="320" loading="lazy" /></span><span>${t(i[1])}</span>
          <a class="kit-grid__dl" href=${a.kitUrl(i[2])} download=${file} aria-label=${t('club.print.one', { what: t(i[1]) })}><${U.Icon} name="download" />PDF · ${i[3] === 1 ? t('club.print.page1') : t('club.print.pages', { n: i[3] })} · ${i[4]}</a></li>`; })}</ul>
      <div class="say-row"><h3 class="h-gold">${t('club.print.how')}</h3><${U.ReadAloud} text=${t('club.print.how') + '. ' + [1, 2, 3, 4, 5].map(function (n) { return t('club.print.h' + n); }).join(' ')} what=${t('club.print.how')} compact=${true} /></div>
      <ol class="stack-sm"><li>${t('club.print.h1')}</li><li>${t('club.print.h2')}</li><li>${t('club.print.h3')}</li><li>${t('club.print.h4')}</li><li>${t('club.print.h5')}</li></ol>
      <p class="callout">${t('club.print.share')}</p>
      <h3 class="h-gold">${t('club.print.p3.title')}</h3>
      <p>${t('club.print.p3.lead')}</p>
      <${P3} src="board" w="960" h="473" k="Board" />
      <ul class="stack-sm"><li>${t('club.print.p3.b1')}</li><li>${t('club.print.p3.b2')}</li><li>${t('club.print.p3.b3')}</li><li>${t('club.print.p3.b4')}</li><li>${t('club.print.p3.b5')}</li></ul>
      <h4 class="p3d-h">${t('club.print.p3.hFiles')}</h4>
      <p>${t('club.print.p3.filesLead')}</p>
      <ul class="kit-grid kit-grid--3d">${P3_FILES.map(function (z, i) {
        var what = t('club.print.p3.z' + (i + 1));
        return html`<li><span class="kit-grid__img"><img src=${U.asset('print3d/' + z[1] + '.webp')} alt="" width="420" height="320" loading="lazy" /></span><span>${what}</span>
          <span class="muted kit-grid__time">${t('club.print.p3.tm' + (i + 1))}</span>
          <a class="kit-grid__dl" href=${'assets/print3d/scamboo-3d-' + z[0] + '.zip'} download=${'Scamboo-3D-' + z[0] + '.zip'} aria-label=${t('club.print.p3.dl', { what: what })}><${U.Icon} name="download" />ZIP · ${z[2]}</a></li>`; })}</ul>
      <ul class="stack-sm"><li>${t('club.print.p3.f1')}</li><li>${t('club.print.p3.f2')}</li><li>${t('club.print.p3.f3')}</li><li>${t('club.print.p3.f4')}</li><li>${t('club.print.p3.f5')}</li></ul>
      <h4 class="p3d-h">${t('club.print.p3.hBoard')}</h4>
      <${P3} src="top" w="960" h="660" k="Top" dark />
      <div class="p3d-pair"><${P3} src="tiles" w="960" h="432" k="Tiles" /><${P3} src="joint" w="960" h="593" k="Joint" /></div>
      <h4 class="p3d-h">${t('club.print.p3.hChips')}</h4>
      <${P3} src="chips" w="960" h="440" k="Chips" />
      <div class="p3d-pair"><${P3} src="wells" w="960" h="593" k="Wells" /><${P3} src="braille" w="960" h="593" k="Braille" /></div>
      <figure class="p3d p3d--faces"><ul class="p3d-faces">${D.TACTICS.map(function (tac) {
        return html`<li><img src=${chipSrc(tac.id)} alt="" width="72" height="72" loading="lazy" /><span>${L(tac.name)}</span></li>`; })}</ul>
        <figcaption>${t('club.print.p3.capFaces')}</figcaption></figure>
      <h4 class="p3d-h">${t('club.print.p3.hMat')}</h4>
      <div class="p3d-pair"><${P3} src="mat" w="960" h="863" k="Mat" light /><${P3} src="tracker" w="600" h="748" k="Tracker" light /></div>
      <${P3} src="mat-peg" w="960" h="331" k="MatPeg" light />
      <h4 class="p3d-h">${t('club.print.p3.hBox')}</h4>
      <${P3} src="box-parts" w="960" h="426" k="Parts" light />
      <div class="p3d-pair"><${P3} src="box-3d" w="600" h="604" k="Box" dark /><${P3} src="box-top" w="600" h="600" k="BoxTop" dark /></div>
      <${P3} src="box-steps" w="960" h="942" k="Steps" light />
      <h4 class="p3d-h">${t('club.print.p3.hArt')}</h4>
      <div class="p3d-pair"><${P3} src="art-lid" w="600" h="600" k="Lid" light /><${P3} src="art-front" w="600" h="493" k="Front" light /></div>
      <div class="p3d-pair"><${P3} src="art-left" w="600" h="510" k="Left" light /><${P3} src="art-right" w="600" h="510" k="Right" light /></div>
    <//>`;
  }

  var BODIES = { tricks: Tricks, victims: Victims, defenses: Defenses, regulars: Regulars, why: Why, call: Call, rules: RulesBody, notes: Notes, print: Print, play: Play };
  function titleFor(sec) {
    if (sec.id === 'npc') return { eyebrow: t('club.npc.eyebrow'), title: L(D.scammer[sec.npc].name) };
    if (sec.id === 'notes') return { eyebrow: t('club.notes.eyebrow'), title: (SB.notes[SB.i18n.lang()] || SB.notes.en).title };
    if (sec.id === 'rules') return { eyebrow: t('club.rules.eyebrow'), title: t('club.rules.title') };
    return { eyebrow: t('club.' + sec.id + '.eyebrow'), title: t('club.' + sec.id + '.title') };
  }
  function SectionBody(props) {
    var sec = props.sec;
    if (sec.id === 'npc') return html`<${Npc} id=${sec.npc} key=${sec.npc} />`;
    var B = BODIES[sec.id];
    return B ? html`<${B} />` : null;
  }
  function nextOf(id) {
    var order = NAV.map(function (n) { return n[0]; }).filter(function (id) { return id !== 'video'; }).concat(['play']);
    var i = order.indexOf(id);
    return i >= 0 && i < order.length - 1 ? order[i + 1] : null;
  }
  function Panel(props) {
    var a = A(), sec = a.state.section;
    if (!sec) return null;
    var tt = titleFor(sec), nxt = sec.id === 'npc' ? null : nextOf(sec.id);
    var big = !props.plain && BIG.indexOf(sec.id) >= 0;   // these open large, in the middle, with the room dimmed behind
    return html`<${U.Fragment}>${big ? html`<div class="panel-scrim" aria-hidden="true" onClick=${a.closeSection}></div>` : null}
    <section class=${'panel' + (props.plain ? ' panel--plain' : '') + (big ? ' panel--big panel--' + sec.id : '')} aria-labelledby="panel-title" key=${sec.id + (sec.npc || '')}>
      <div class="panel__head"><div><p class="eyebrow">${tt.eyebrow}</p><h2 id="panel-title">${tt.title}</h2></div>
        ${props.plain ? null : html`<button type="button" class="icon-btn" aria-label=${t('club.back')} onClick=${a.closeSection}><${U.Icon} name="close" /></button>`}</div>
      <div class="panel__body" tabindex="0"><${SectionBody} sec=${sec} /></div>
      <div class="panel__foot">
        ${props.plain ? html`<span></span>` : html`<button type="button" class="btn btn--ghost" onClick=${a.closeSection}><${U.Icon} name="back" />${t('club.back')}</button>`}
        ${nxt ? html`<button type="button" class="btn btn--ghost" onClick=${function () { a.openSection(nxt); }}>${t('club.nextUp', { name: t('club.nav.' + nxt) })}<${U.Icon} name="next" /></button>` : null}
      </div>
    </section><//>`;
  }
  var BIG = ['print', 'regulars', 'npc'];

  /* ---------------- chrome ---------------- */
  function Menu() {
    var a = A(), cur = a.state.section && a.state.section.id;
    var wide = root.innerWidth >= 1100 && root.innerHeight >= 680;
    var st = useState(wide), open = st[0], setOpen = st[1];
    return html`<nav class="topleft" aria-label=${t('club.menu')}>
      <div class="row" style="gap:.5rem">
        <button type="button" class="brand" onClick=${a.closeSection} aria-label=${t('club.name') + ' · ' + t('club.room')}><${U.Logo} cls="" /><span aria-hidden="true">SCAMBOO!</span></button>
        <button type="button" class="pill menu-toggle" aria-expanded=${open ? 'true' : 'false'} aria-controls="club-menu" onClick=${function () { setOpen(!open); }}><${U.Icon} name=${open ? 'close' : 'menu'} /><span class="menu-toggle__lbl">${t('club.menu')}</span></button>
      </div>
      <ul class="menu" id="club-menu" hidden=${!open}>
        ${NAV.map(function (n) {
          return html`<li><button type="button" class="pill" aria-current=${cur === n[0] || (n[0] === 'regulars' && cur === 'npc') ? 'true' : null} onClick=${function () { if (n[0] === 'video') a.set({ modal: { type: 'video' } }); else a.openSection(n[0]); if (!wide) setOpen(false); }}><${U.Icon} name=${n[1]} />${t('club.nav.' + n[0])}</button></li>`;
        })}
      </ul>
    </nav>`;
  }
  function TopRight() {
    var a = A(), s = a.settings();
    return html`<div class="topright">
      <button type="button" class="btn btn--ghost print-cta-btn" onClick=${function () { a.openSection('print'); }}><${U.Icon} name="print" /><span class="btn__lbl">${t('club.print.ctaShort')}</span></button>
      <button type="button" class="btn btn--gold play-cta" onClick=${function () { a.openSection('play'); }}><${U.Icon} name="play" />${t('club.nav.play')}</button>
      <div class="seg-pill" role="group" aria-label=${t('lang.switch')}>
        <button type="button" lang="en" aria-label="English" aria-pressed=${s.lang === 'en' ? 'true' : 'false'} onClick=${function () { a.updateSettings({ lang: 'en' }); }}>EN</button>
        <button type="button" lang="zh-Hans" aria-pressed=${s.lang === 'zh' ? 'true' : 'false'} onClick=${function () { a.updateSettings({ lang: 'zh' }); }}>中文</button>
        <button type="button" lang="es" aria-label="Español" aria-pressed=${s.lang === 'es' ? 'true' : 'false'} onClick=${function () { a.updateSettings({ lang: 'es' }); }}>ES</button>
      </div>
      <button type="button" class="icon-btn" aria-label=${t('nav.comfort')} onClick=${function () { a.set({ modal: { type: 'settings' } }); }}><${U.Icon} name="aa" /></button>
      <button type="button" class="icon-btn" aria-pressed=${s.sound ? 'true' : 'false'} aria-label=${s.sound ? t('club.soundOn') : t('club.soundOff')} onClick=${function () { a.updateSettings({ sound: !s.sound }); }}><${U.Icon} name=${s.sound ? 'speaker' : 'mute'} /></button>
    </div>`;
  }
  function Hint() {
    var st = useState(true), show = st[0], setShow = st[1];
    useEffect(function () { var id = setTimeout(function () { setShow(false); }, 9000); return function () { clearTimeout(id); }; }, []);
    if (!show || A().state.section) return null;
    var touch = root.matchMedia && root.matchMedia('(pointer: coarse)').matches;
    return html`<p class="hint" role="status">${touch ? t('club.hintTouch') : t('club.hint')}</p>`;
  }
  /* the home page: what the game is, the box itself, and the ways in (the club, the kit to print, the video) */
  var HOME_CHIPS = ['moneyReward', 'urgency', 'authority', 'fear', 'secrecy', 'socialProof'];   // around the box, as on its lid
  function LangPick(props) {
    var a = A(), lang = a.settings().lang;
    return html`<div class=${'seg-pill' + (props.cls ? ' ' + props.cls : '')} role="group" aria-label=${t('lang.switch')}>
      <button type="button" lang="en" aria-pressed=${lang === 'en' ? 'true' : 'false'} onClick=${function () { a.updateSettings({ lang: 'en' }); }}>English</button>
      <button type="button" lang="zh-Hans" aria-pressed=${lang === 'zh' ? 'true' : 'false'} onClick=${function () { a.updateSettings({ lang: 'zh' }); }}>中文</button>
      <button type="button" lang="es" aria-pressed=${lang === 'es' ? 'true' : 'false'} onClick=${function () { a.updateSettings({ lang: 'es' }); }}>Español</button>
    </div>`;
  }
  function KitButton(props) {
    return html`<a class=${'btn btn--kit' + (props.lg ? ' btn--lg' : '')} href=${A().kitUrl()} download="Scamboo-Print-and-Play.pdf"><${U.Icon} name="download" />
      <span class="btn--kit__txt"><span>${t('club.enter.kit')}</span><small>${t('club.print.meta')} · ${t('club.print.players')}</small></span></a>`;
  }
  function Enter() {
    var a = A(), s = a.state;
    return html`<div class="enter" role="dialog" aria-modal="true" aria-labelledby="enter-title" aria-describedby="enter-desc">
      <${LangPick} cls="enter__lang" />
      <div class="enter__home">
        <div class="enter__art">
          <span class="enter__rays" aria-hidden="true"></span>
          ${HOME_CHIPS.map(function (id, i) { return html`<img class=${'enter__chip enter__chip--' + i} src=${chipSrc(id)} alt="" width="200" height="200" aria-hidden="true" />`; })}
          <img class="enter__boximg" src=${U.asset('home/box.webp')} alt=${t('club.enter.boxAlt')} width="880" height="857" />
        </div>
        <div class="enter__text">
          <p class="enter__tag">${t('club.enter.tag')}</p>
          <h1 id="enter-title" class="neon-title">SCAMBOO<br />CLUB</h1>
          <p id="enter-desc" class="enter__desc">${t('club.enter.desc')}</p>
          <ul class="enter__facts" aria-label=${t('club.enter.facts')}>
            <li><${U.Icon} name="users" />${t('club.enter.players')}</li>
            <li><span class="enter__age" aria-hidden="true">13+</span>${t('club.enter.ages')}</li>
            <li><${U.Icon} name="clock" />${t('club.enter.time')}</li>
          </ul>
          ${s.clubFailed ? html`<p class="callout">${t('club.enter.noGl')}</p>` : null}
          <div class="enter__actions">
            <button type="button" class="btn btn--gold btn--lg" data-autofocus onClick=${function () { a.enter(true); }}><${U.Icon} name="speaker" />${t('club.enter.go')}</button>
            <button type="button" class="btn btn--lg" onClick=${function () { a.enter(false); }}>${t('club.enter.quiet')}</button>
          </div>
          <p class="enter__site">${t('club.enter.site')}</p>
          <div class="enter__more"><${KitButton} lg=${true} /><${WatchGuide} cls="btn--cyan" /></div>
          ${!s.clubReady && !s.clubFailed ? html`<p class="muted" role="status">${t('club.enter.loading')}</p>` : null}
        </div>
      </div>
    </div>`;
  }
  function Plain() {
    var a = A(), sec = a.state.section || { id: 'why' };
    if (!a.state.section) a.state.section = sec;
    return html`<div class="plain"><div class="plain__inner">
      <div class="plain__top"><${LangPick} /></div>
      <div class="plain__hero"><img class="plain__box" src=${U.asset('home/box.webp')} alt=${t('club.enter.boxAlt')} width="880" height="857" />
        <div class="stack-sm"><p class="eyebrow">${t('club.enter.tag')}</p><h1 style="font-size:var(--t-2xl)">${t('club.plain.title')}</h1><p class="lead">${t('club.enter.desc')}</p><p class="muted">${t('club.plain.lead')}</p>
          <div class="row"><${KitButton} /><${WatchGuide} cls="btn--cyan" /></div></div></div>
      <nav class="plain__nav" aria-label=${t('club.menu')}>
        ${NAV.concat([['play', 'play']]).map(function (n) { return html`<button type="button" class=${'pill' + (n[0] === 'play' ? ' pill--play' : '')} aria-current=${sec.id === n[0] ? 'true' : null} onClick=${function () { if (n[0] === 'video') a.set({ modal: { type: 'video' } }); else a.openSection(n[0]); }}><${U.Icon} name=${n[1]} />${t('club.nav.' + n[0])}</button>`; })}
      </nav>
      <${Panel} plain=${true} />
      ${a.state.clubReady && !a.state.clubFailed ? html`<div><button type="button" class="btn btn--ghost" onClick=${function () { a.set({ plain: false, section: null }); }}>${t('club.plain.try3d')}</button></div>` : null}
    </div></div>`;
  }

  var voiceTick = 0;
  function VoicePicker() {
    var a = A(), s = a.settings(), sp = SB.services.speech, lang = s.lang === 'zh' || s.lang === 'es' ? s.lang : 'en';
    var st = useState(0), force = st[1];
    useEffect(function () { var alive = true; sp.onChange(function () { if (alive) force(++voiceTick); }); return function () { alive = false; }; }, []);
    var list = sp.voices(lang).slice(0, 16), key = lang === 'zh' ? 'voiceZh' : lang === 'es' ? 'voiceEs' : 'voiceEn', cur = s[key] || '';
    var best = list[0];
    return html`<div class="field"><label for="s-voice-pick">${t('set.voicePick')}</label>
      <div class="row" style="flex-wrap:wrap">
        <select id="s-voice-pick" class="input" style="flex:1 1 16rem;min-width:0" value=${cur} onChange=${function (e) { var p = {}; p[key] = e.target.value; a.updateSettings(p); }}>
          <option value="">${t('set.voiceAuto')}${best ? ' (' + best.name + ')' : ''}</option>
          ${list.map(function (v, i) { return html`<option value=${v.voiceURI}>${v.name}${i === 0 ? ' · ' + t('set.recommended') : ''}</option>`; })}
        </select>
        <button type="button" class="btn" onClick=${function () { sp.speak(t('set.voiceSample')); }}><${U.Icon} name="speaker" />${t('set.voiceTry')}</button>
      </div>
      <p class="muted" style="font-size:var(--t-sm);margin-top:.4rem">${t('set.voiceTip')}</p></div>`;
  }
  function SettingsModal() {
    var a = A(), s = a.settings(), up = a.updateSettings, sp = SB.services.speech;
    return html`<${U.Modal} title=${t('set.title')} id="set-title" wide=${true} onClose=${a.closeModal}>
      <div class="stack">
        <${U.Seg} name="s-lang" legend=${t('lang.switch')} value=${s.lang} options=${[{ value: 'en', label: 'English' }, { value: 'zh', label: '中文' }, { value: 'es', label: 'Español' }]} onChange=${function (v) { up({ lang: v }); }} />
        <${U.Seg} name="s-size" legend=${t('set.text')} value=${s.textScale} options=${[1, 1.25, 1.5, 1.75, 2].map(function (v) { return { value: v, label: Math.round(v * 100) + '%' }; })} onChange=${function (v) { up({ textScale: v }); }} />
        <div>
          <${U.Switch} id="s-contrast" label=${t('set.contrast')} help=${t('comfort.contrastDesc')} checked=${s.contrast === 'high'} onChange=${function (v) { up({ contrast: v ? 'high' : 'normal' }); }} />
          <${U.Switch} id="s-spacing" label=${t('set.spacing')} checked=${s.spacing === 'wide'} onChange=${function (v) { up({ spacing: v ? 'wide' : 'normal' }); }} />
          <${U.Switch} id="s-motion" label=${t('set.motion')} checked=${s.motion === 'reduce'} onChange=${function (v) { up({ motion: v ? 'reduce' : 'system' }); }} />
          <${U.Switch} id="s-sound" label=${t('club.sound')} checked=${!!s.sound} onChange=${function (v) { up({ sound: v }); }} />
        </div>
        <${U.Seg} name="s-font" stack=${true} legend=${t('set.font')} value=${s.font} options=${[{ value: 'atkinson', label: t('set.fontAtkinson') }, { value: 'lexend', label: t('set.fontLexend') }, { value: 'opendyslexic', label: t('set.fontDyslexic') }, { value: 'system', label: t('set.fontSystem') }]} onChange=${function (v) { up({ font: v }); }} />
        ${sp.supported ? html`<div><${U.Switch} id="s-voice" label=${t('set.voice')} help=${t('comfort.voiceDesc')} checked=${!!s.autoRead} onChange=${function (v) { up({ autoRead: v }); }} />
          <${U.Switch} id="s-talk" label=${t('set.talk')} help=${t('set.talkHelp')} checked=${a.voicesOn()} onChange=${function (v) { up({ talk: v }); }} />
          <div style="margin-top:.7rem"><${VoicePicker} /></div>
          <div style="margin-top:.7rem"><${U.Seg} name="s-rate" legend=${t('set.rate')} value=${s.rate} options=${[{ value: 0.8, label: t('set.rateSlow') }, { value: 0.95, label: t('set.rateNormal') }]} onChange=${function (v) { up({ rate: v }); }} /></div></div>` : html`<p class="callout">${t('set.noVoice')}</p>`}
        <${U.Seg} name="s-pace" legend=${t('set.pace')} value=${s.pace} options=${[{ value: 'step', label: t('set.paceStep') }, { value: 'slow', label: t('set.paceSlow') }, { value: 'normal', label: t('set.paceNormal') }, { value: 'fast', label: t('set.paceFast') }]} onChange=${function (v) { up({ pace: v }); }} />
        <${U.Seg} name="s-real" legend=${t('set.realLife')} value=${s.realLife} options=${[{ value: 'first', label: t('set.realFirst') }, { value: 'always', label: t('set.realAlways') }, { value: 'off', label: t('set.realOff') }]} onChange=${function (v) { up({ realLife: v }); }} />
        <${U.Seg} name="s-def" stack=${true} legend=${t('set.defensePrompt')} value=${s.defensePrompt} options=${[{ value: 'always', label: t('set.defAlways') }, { value: 'canBlock', label: t('set.defCan') }]} onChange=${function (v) { up({ defensePrompt: v }); }} />
        <${U.Switch} id="s-coach" label=${t('set.coach')} checked=${!!s.coach} onChange=${function (v) { up({ coach: v }); }} />
        <div class="row"><button type="button" class="btn btn--gold" data-autofocus onClick=${a.closeModal}><${U.Icon} name="check" />${t('nav.done')}</button>
          <button type="button" class="btn btn--ghost" onClick=${function () { up(Object.assign({}, SB.services.settings.DEFAULTS, { lang: s.lang, sound: s.sound, comfortDone: true })); }}>${t('set.reset')}</button></div>
      </div>
    <//>`;
  }

  /* the onboarding video guide. The captions are part of the picture. There are two cuts of the
     same picture: one with a recorded voice-over (the default) and one with music only. The button
     swaps the file and carries on from the same moment, so nothing ever pauses for a voice. */
  var vidVoice = { on: true };   // remembered while the page is open
  function VideoModal() {
    var a = A(), lang = ({ zh: 'zh', es: 'es' })[SB.i18n.lang()] || 'en';   // one cut per language
    // VID_V changes with every new cut, so a browser that kept an older video (or poster) fetches the new one
    var VID_V = '?v=16', base = 'assets/video/scamboo-onboarding-' + lang, file = function (on) { return base + (on ? '' : '-music') + '.mp4' + VID_V; };
    var st = useState(vidVoice.on), voice = st[0], setVoice = st[1];
    var first = useState(function () { return file(vidVoice.on); })[0];   // later swaps set the element's src directly
    useEffect(function () {
      if (SB.sound) SB.sound.duck(true); if (SB.services.speech) SB.services.speech.stop();
      return function () { if (SB.sound && A().state.route !== 'game') SB.sound.duck(false); };
    }, []);
    function toggle() {
      var on = !voice, v = document.getElementById('guide-video'); vidVoice.on = on; setVoice(on);
      if (!v) return;
      var at = v.currentTime, go = !v.paused && !v.ended;
      v.addEventListener('loadedmetadata', function back() {
        v.removeEventListener('loadedmetadata', back);
        try { v.currentTime = at; } catch (e) {}
        if (go) v.play().catch(function () {});
      });
      v.src = file(on);
    }
    var steps = []; for (var i = 0; i <= 7; i++) steps.push(i);
    return html`<${U.Modal} title=${t('vid.title')} kicker=${t('vid.kicker')} kickerIcon="play" id="vid-title" wide=${true} onClose=${a.closeModal}>
      <video id="guide-video" class="guide-video" controls autoplay playsinline preload="metadata" src=${first} poster=${base + '-poster.jpg' + VID_V} aria-describedby="vid-note" data-autofocus></video>
      <div class="row" style="align-items:center">
        <button type="button" id="vid-voice" class=${'btn' + (voice ? ' btn--cyan' : '')} aria-pressed=${voice ? 'true' : 'false'} onClick=${toggle}><${U.Icon} name=${voice ? 'speaker' : 'mute'} />${t('vid.narrate')}</button>
        <p class="muted" id="vid-note" style="font-size:var(--t-sm);flex:1 1 16rem;margin:0">${t('vid.note')}</p>
      </div>
      <details class="more"><summary>${t('vid.transcript')}</summary>
        <ol class="stack-sm" style="margin-top:.6rem">${steps.map(function (n) { return html`<li><strong>${t('vid.s' + n + 't')}.</strong> ${t('vid.s' + n + 'b')}</li>`; })}</ol></details>
      <div class="row"><button type="button" class="btn btn--gold" onClick=${a.closeModal}><${U.Icon} name="check" />${t('vid.close')}</button></div>
    <//>`;
  }
  function WatchGuide(props) {
    return html`<button type="button" class=${'btn ' + (props.cls || 'btn--ghost')} onClick=${function () { A().set({ modal: { type: 'video' } }); }}>
      <${U.Icon} name="play" />${t('vid.watch')}<span class="watch__len">· ${t('vid.len')}</span></button>`;
  }
  function ModalHost() {
    var a = A(), m = a.state.modal, G = SB.gameUi;
    if (!m) return null;
    switch (m.type) {
      case 'settings': return html`<${SettingsModal} />`;
      case 'video': return html`<${VideoModal} />`;
      case 'defense': return html`<${G.DefenseModal} />`;
      case 'outcome': return html`<${G.OutcomeModal} />`;
      case 'inspect': return html`<${G.InspectModal} />`;
      case 'howto': return html`<${G.HowToModal} />`;
      case 'endConfirm': return html`<${G.ConfirmModal} title=${t('game.endConfirm')} yes=${t('game.endYes')} no=${t('game.endNo')} onYes=${a.endGameNow} />`;
      case 'leave': return html`<${G.ConfirmModal} title=${t('g.leaveConfirm')} yes=${t('g.leaveYes')} no=${t('g.stay')} onYes=${a.leaveTable} />`;
      default: return null;
    }
  }

  function App() {
    var st = useState(0), force = st[1];
    useEffect(function () { A().subscribe(function () { force(function (n) { return n + 1; }); }); }, []);
    var a = A(), s = a.state, inGame = s.route === 'game' || s.route === 'over';
    var inWorld = !!(s.section && SB.inworld && SB.inworld.kinds.indexOf(s.section.id) >= 0 && SB.club && SB.club.inworld && !s.clubFailed);
    var blocked = !!s.modal;
    var bubbles = root.document.getElementById('bubbles');
    if (bubbles) bubbles.hidden = s.plain || !s.entered || (inGame && (s.route === 'over' || a.tableView() !== '3d'));
    return html`<${U.Fragment}>
      <a class="skip" href="#main-ui">${t('app.skip')}</a>
      <div id="main-ui" inert=${blocked ? true : undefined}>
        ${!s.entered ? html`<${Enter} />` : null}
        ${s.entered && s.plain && !inGame ? html`<${Plain} />` : null}
        ${s.entered && !s.plain && !inGame ? html`<div class=${'chrome' + (s.section && !inWorld ? ' chrome--panel' : '')}><${Menu} /><${TopRight} /><${Hint} />${!s.section ? html`<button type="button" class="btn btn--gold btn--lg fab-play" onClick=${function () { a.openSection('play'); }}><${U.Icon} name="play" />${t('club.nav.play')}</button>` : null}</div>${inWorld ? html`<${SB.inworld.InWorld} />` : html`<${Panel} />`}` : null}
        ${inGame ? html`<${SB.gameUi.GameRoot} />` : null}
      </div>
      <${ModalHost} />
      ${s.toast ? html`<div class="toast" role="status">${s.toast}</div>` : null}
    <//>`;
  }

  U.mount = function () { var el = root.document.getElementById('ui'); el.textContent = ''; U.render(html`<${App} />`, el); };
  SB.clubUi = { RulesBody: RulesBody };
})(window);
