/*
 * Scamboo Club — looking closely at things in the room (no side panels).
 *
 * - Gallery: the evidence board (victims), the defense shield and the glass case
 *   (tricks). Real buttons sit over every photo, card and chip; choosing one
 *   takes it off the wall and shows an enlarged card next to it.
 * - Book: the rulebook and the designer's notebook fly out and open; the pages
 *   are real HTML laid over the open book, paginated like a book.
 * - TvPlayer: "Why it matters" plays on the TV, with captions and a transcript.
 */
(function (root) {
  'use strict';
  var SB = root.SB, U = SB.ui, html = U.html, t = SB.i18n.t, L = SB.i18n.L, D = SB.data;
  var useState = U.useState, useEffect = U.useEffect, useRef = U.useRef, useLayoutEffect = U.useLayoutEffect;
  function A() { return SB.app; }
  function club() { return SB.club && SB.club.inworld; }
  var FOCUSABLE = 'a[href],button:not([disabled]),input,select,textarea,[tabindex]:not([tabindex="-1"])';
  function px(r) { return 'left:' + Math.round(r.x) + 'px;top:' + Math.round(r.y) + 'px;width:' + Math.round(r.w) + 'px;height:' + Math.round(r.h) + 'px'; }
  function useResize() { var st = useState(0), set = st[1]; useEffect(function () { var f = function () { set(function (n) { return n + 1; }); }; root.addEventListener('resize', f); return function () { root.removeEventListener('resize', f); }; }, []); }
  /* dialog focus: focus the title, keep Tab inside, Escape closes, give focus back */
  function useDialog(ref, onClose, keys) {
    useLayoutEffect(function () {
      var prev = root.document.activeElement, el = ref.current;
      var h = el && el.querySelector('h2'); if (h) { h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: true }); }
      function onKey(e) {
        if (e.key === 'Escape') { e.preventDefault(); onClose(); return; }
        if (keys && keys[e.key] && !/INPUT|SELECT|TEXTAREA/.test((e.target && e.target.tagName) || '')) { e.preventDefault(); keys[e.key](); return; }
        if (e.key !== 'Tab' || !el) return;
        var f = Array.prototype.slice.call(el.querySelectorAll(FOCUSABLE)).filter(function (n) { return n.offsetParent !== null; });
        if (!f.length) return;
        var a = f[0], b = f[f.length - 1];
        if (e.shiftKey && root.document.activeElement === a) { e.preventDefault(); b.focus(); }
        else if (!e.shiftKey && root.document.activeElement === b) { e.preventDefault(); a.focus(); }
      }
      root.document.addEventListener('keydown', onKey);
      return function () { root.document.removeEventListener('keydown', onKey); if (prev && prev.focus && root.document.contains(prev)) prev.focus({ preventScroll: true }); };
    }, []);
  }

  /* ---------------- what each gallery holds ---------------- */
  var KINDS = {
    victims: { list: function () { return D.VICTIMS; }, name: function (x) { return L(x.name); }, aspect: 0.3 / 0.36, eyebrow: 'club.victims.eyebrow', title: 'club.victims.title', hint: 'iw.hint.victims' },
    defenses: { list: function () { return D.DEFENSES; }, name: function (x) { return L(x.name); }, aspect: 0.25 / 0.59, eyebrow: 'club.defenses.eyebrow', title: 'club.defenses.title', hint: 'iw.hint.defenses' },
    tricks: { list: function () { return D.TACTICS; }, name: function (x) { return L(x.name); }, aspect: 1, eyebrow: 'club.tricks.eyebrow', title: 'club.tricks.title', hint: 'iw.hint.tricks' }
  };
  function keyOf(kind, x) { return (kind === 'victims' ? 'victim:' : kind === 'defenses' ? 'defense:' : 'trick:') + x.id; }

  /* where the item and its card go on screen */
  function layout(kind) {
    var W = root.innerWidth, H = root.innerHeight, asp = KINDS[kind].aspect;
    if (W < 760) {
      var ph = Math.min(H * 0.3, (W - 40) / asp), pw = ph * asp;
      var photo = { x: (W - pw) / 2, y: 118, w: pw, h: ph };
      var top = photo.y + ph + 12;
      return { photo: photo, card: { x: 10, y: top, w: W - 20, h: H - top - 10 } };
    }
    var cardW = Math.min(470, W * 0.42), gap = 36;
    var phh = Math.min(H * (kind === 'defenses' ? 0.78 : 0.66), kind === 'tricks' ? 380 : 620), pww = phh * asp;
    var maxPw = Math.min(W - 64, 1100) - cardW - gap; if (pww > maxPw) { pww = maxPw; phh = pww / asp; }
    var left = (W - (pww + gap + cardW)) / 2, cardH = Math.min(H - 40, Math.max(phh, 440));
    return { photo: { x: left, y: (H - phh) / 2, w: pww, h: phh }, card: { x: left + pww + gap, y: (H - cardH) / 2, w: cardW, h: cardH } };
  }

  function VictimBody(props) {
    var v = props.item;
    return html`<${U.Fragment}>
      <p class="eyebrow">${t('card.victim')}</p>
      <h2 id="cu-title" class="iw-card__title">${L(v.name)} <span class="coin coin--sm" aria-hidden="true">${v.score}</span><span class="vh">, ${SB.i18n.plural('card.worth', v.score)}</span></h2>
      <p class="quote">“${L(v.quote)}”</p>
      <p><strong>${t('card.weak')}: ${L(v.trait)}.</strong> ${L(v.desc)}</p>
      <p><strong>${t('card.fallsFor')}:</strong></p><${U.ChipList} ids=${Object.keys(v.needs)} counts=${v.needs} showOne=${true} />
      <p class="callout"><strong>${t('g.realLife')}:</strong> ${L(v.real)}</p>
      <div><${U.ReadAloud} text=${SB.cards.victimSpeech(v.id)} /></div>
    <//>`;
  }
  function DefenseBody(props) {
    var d = props.item;
    return html`<${U.Fragment}>
      <p class="eyebrow" style="color:var(--cyan-ink)">${t('card.defense')}</p>
      <h2 id="cu-title" class="iw-card__title">${L(d.name)}</h2>
      <p class="lead">${L(d.tip)}</p>
      <p>${L(d.desc)}</p>
      <p><strong>${t('def.protects')}:</strong></p><${U.Chip} id=${d.counters} size="lg" />
      <p class="muted">${L(D.tactic[d.counters].short)}</p>
      <div><${U.ReadAloud} text=${L(d.name) + '. ' + L(d.tip) + ' ' + L(d.desc)} /></div>
    <//>`;
  }
  function TrickBody(props) {
    var tac = props.item, def = D.defense[tac.defense];
    return html`<${U.Fragment}>
      <p class="eyebrow">${t('iw.trick')}</p>
      <h2 id="cu-title" class="iw-card__title">${L(tac.name)}</h2>
      <p class="lead">${L(tac.short)}</p>
      <p class="item__ex">${L(tac.example)}</p>
      <p><strong>${t('guide.sounds')}:</strong></p>
      <ul class="words">${L(tac.phrases).map(function (w) { return html`<li>${w}</li>`; })}</ul>
      <p><strong>${t('guide.do')}:</strong> ${L(tac.todo)}</p>
      <p class="muted"><${U.Icon} name="shield" cls="inline-ico" /> ${t('guide.defense')}: ${L(def.name)}</p>
      <div><${U.ReadAloud} text=${L(tac.name) + '. ' + L(tac.short) + ' ' + L(tac.example) + ' ' + L(tac.todo)} /></div>
    <//>`;
  }

  function CloseUp(props) {
    var kind = props.kind, K = KINDS[kind], list = K.list(), item = list[props.index], key = keyOf(kind, item);
    var ref = useRef(null);
    useResize();
    useEffect(function () {
      if (club()) club().pick(key, function () { return layout(kind).photo; }, { spin: kind === 'tricks' });
      if (SB.sound) SB.sound.sfx('tick');
    }, [key]);
    useEffect(function () { return function () { if (club()) club().drop(); }; }, []);
    useDialog(ref, props.onClose, { ArrowLeft: props.onPrev, ArrowRight: props.onNext });
    var lay = layout(kind);
    var Body = kind === 'victims' ? VictimBody : kind === 'defenses' ? DefenseBody : TrickBody;
    return html`<div class="iw-close" ref=${ref} role="dialog" aria-modal="true" aria-labelledby="cu-title">
      <div class="iw-close__backdrop" onClick=${props.onClose}></div>
      <div class="iw-photo" style=${px(lay.photo)} aria-hidden="true"></div>
      <section class="iw-card" style=${px(lay.card)}>
        <div class="iw-card__body" tabindex="0" key=${key}><${Body} item=${item} /></div>
        <div class="iw-card__nav">
          <button type="button" class="icon-btn" aria-label=${t('iw.prev')} onClick=${props.onPrev}><${U.Icon} name="back" /></button>
          <span class="tnum muted" aria-live="polite">${t('iw.count', { n: props.index + 1, total: list.length })}</span>
          <button type="button" class="icon-btn" aria-label=${t('iw.next')} onClick=${props.onNext}><${U.Icon} name="next" /></button>
          <button type="button" class="btn btn--gold" onClick=${props.onClose}><${U.Icon} name="check" />${t('iw.putBack')}</button>
        </div>
      </section>
    </div>`;
  }

  function Gallery(props) {
    var a = A(), kind = props.kind, K = KINDS[kind], list = K.list();
    var st = useState(null), open = st[0], setOpen = st[1];
    var back = useRef(null);
    function show(i) { setOpen(i); }
    function close() { var i = open; setOpen(null); setTimeout(function () { var el = root.document.querySelector('[data-room-anchor="' + keyOf(kind, list[i] || list[0]) + '"]'); if (el) el.focus({ preventScroll: true }); }, 30); }
    function step(d) { setOpen(function (i) { return (i + d + list.length) % list.length; }); }
    function hover(key) { if (club()) club().hover(key); }
    return html`<div class="iw" aria-labelledby="iw-title">
      <header class="iw-head" hidden=${open != null}>
        <div class="iw-head__txt"><p class="eyebrow">${t(K.eyebrow)}</p>
          <h1 id="iw-title" class="iw-head__title" tabindex="-1">${t(K.title)}</h1>
          <p class="iw-head__hint">${t(K.hint)}</p></div>
        <button type="button" class="btn" ref=${back} onClick=${a.closeSection}><${U.Icon} name="back" />${t('club.back')}</button>
      </header>
      <ul class="iw-hits" aria-label=${t(K.title)}>${list.map(function (x, i) {
        var key = keyOf(kind, x);
        return html`<li key=${key}><button type="button" class="hit hit--room" data-room-anchor=${key} aria-label=${K.name(x)} onClick=${function () { show(i); }}
          onPointerEnter=${function () { hover(key); }} onPointerLeave=${function () { hover(null); }} onFocus=${function () { hover(key); }} onBlur=${function () { hover(null); }}></button></li>`;
      })}</ul>
      ${open != null ? html`<${CloseUp} kind=${kind} index=${open} onClose=${close} onPrev=${function () { step(-1); }} onNext=${function () { step(1); }} />` : null}
    </div>`;
  }

  /* ---------------- books ---------------- */
  function bookRect() {
    var W = root.innerWidth, H = root.innerHeight, asp = 1 / 0.66;   // two 0.5 × 0.66 pages
    if (W < 760) return { x: 8, y: 56, w: W - 16, h: H - 56 - 76, narrow: true };
    var w = Math.min(W - 56, 1240, (H - 150) * asp), h = w / asp;
    return { x: (W - w) / 2, y: Math.max(16, (H - h) / 2 - 26), w: w, h: h };
  }
  function book3dRect() {   // the 3D book keeps its own shape; on phones it sits behind the page
    var r = bookRect(); if (!r.narrow) return r;
    var asp = 1 / 0.66, w = r.w, h = w / asp; return { x: r.x, y: r.y + (r.h - h) / 2, w: w, h: h };
  }
  function RulesBook() {
    var pics = [U.asset('scammers/scamboo.webp'), U.asset('victims/lonely-lizard.webp'), U.asset('chips/urgency.svg'), U.asset('scammers/officer-whang.webp'), U.asset('defense/verify-identity.webp'), U.asset('chips/money-reward.svg')];
    return html`<${U.Fragment}>
      <h2 id="book-title" class="book__h1">${t('club.rules.title')}</h2>
      <p class="book__lead">${t('iw.rules.lead')}</p>
      ${[1, 2, 3, 4, 5, 6].map(function (n, i) {
        return html`<section class="book__step"><img src=${pics[i]} alt="" width="160" height="160" /><div><h3><span class="book__n">${n}</span>${t('tour.' + n + 't')}</h3><p>${t('tour.' + n + 'b')}</p></div></section>`;
      })}
      <h3 class="book__h2">${t('rules.bg')}</h3>
      <p class="book__callout">${t('rules.bgNote')}</p>
      <ol class="book__rules">${[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(function (n) { return html`<li>${t('rules.b' + n)}</li>`; })}</ol>
      <p><a href=${A().kitUrl('rules')} download="Scamboo-rules.pdf">${t('rules.pdf')}</a></p>
    <//>`;
  }
  function NotesBook() {
    var doc = SB.notes[SB.i18n.lang()] || SB.notes.en;
    return html`<${U.Fragment}>
      <h2 id="book-title" class="book__h1">${doc.title}</h2>
      <p class="book__lead">${doc.lead}</p>
      ${doc.sections.map(function (s) {
        return html`<section aria-labelledby=${'bn-' + s.id}><h3 class="book__h2" id=${'bn-' + s.id}>${s.h}</h3>
          ${s.blocks.map(function (b) {
            if (typeof b === 'string') return html`<p>${b}</p>`;
            if (b.list) return html`<ul>${b.list.map(function (x) { return html`<li>${x}</li>`; })}</ul>`;
            if (b.table) return html`<table class="book__table"><thead><tr>${b.table[0].map(function (c) { return html`<th scope="col">${c}</th>`; })}</tr></thead><tbody>${b.table.slice(1).map(function (r) { return html`<tr>${r.map(function (c) { return html`<td>${c}</td>`; })}</tr>`; })}</tbody></table>`;
            if (b.refs) return html`<ol class="book__refs">${b.refs.map(function (x) { return html`<li>${x}</li>`; })}</ol>`;
            if (b.callout) return html`<p class="book__callout">${b.callout}</p>`;
            return null;
          })}</section>`;
      })}
    <//>`;
  }
  function Book(props) {
    var a = A(), kind = props.kind;
    var st = useState(false), open = st[0], setOpen = st[1];
    var sp = useState(0), spread = sp[0], setSpread = sp[1];
    var tp = useState(1), total = tp[0], setTotal = tp[1];
    var ref = useRef(null), flow = useRef(null), closing = useRef(false);
    useResize();
    var r = bookRect(), perView = r.narrow ? 1 : 2, pad = r.narrow ? 20 : Math.round(r.w * 0.045), gap = pad * 2;
    var viewW = r.w - pad * 2, colW = (viewW - gap * (perView - 1)) / perView, innerH = Math.floor(r.h - pad * 2 - (r.narrow ? 0 : 6));
    useEffect(function () {
      if (club()) club().openBook(kind, book3dRect, function () { setOpen(true); });
      else setOpen(true);
      var safety = setTimeout(function () { setOpen(true); }, 2600);
      return function () { clearTimeout(safety); if (!closing.current && club()) club().closeBook(kind); };
    }, []);
    useLayoutEffect(function () {
      var f = flow.current; if (!f || !open) return;
      var cols = Math.max(1, Math.round((f.scrollWidth + gap) / (colW + gap)));
      var n = Math.max(1, Math.ceil(cols / perView)); if (n !== total) setTotal(n);
      if (spread > n - 1) setSpread(n - 1);
    });
    function close() {
      if (closing.current) return; closing.current = true; setOpen(false); SB.services.speech.stop();
      var mine = function () { var sec = a.state.section; if (sec && sec.id === kind) a.closeSection(); };
      if (club()) club().closeBook(kind, mine); else mine();
    }
    function go(d) { setSpread(function (s) { return Math.max(0, Math.min(total - 1, s + d)); }); if (SB.sound) SB.sound.sfx('tick'); }
    useDialog(ref, close, { ArrowLeft: function () { go(-1); }, ArrowRight: function () { go(1); } });
    var shift = spread * (viewW + gap);
    var label = perView === 2 ? t('iw.pages', { a: spread * 2 + 1, b: Math.min(spread * 2 + 2, total * 2), total: total * 2 }) : t('iw.page', { n: spread + 1, total: total });
    return html`<div class="book-root" ref=${ref} role="dialog" aria-modal="true" aria-labelledby="book-title">
      <div class=${'book' + (open ? ' book--open' : '') + (r.narrow ? ' book--narrow' : '')} style=${px(r)}>
        <div class="book__view" style=${'left:' + pad + 'px;top:' + pad + 'px;right:' + pad + 'px;bottom:' + pad + 'px'}>
          <div class="book__flow" ref=${flow} tabindex="0" style=${'height:' + innerH + 'px;column-count:' + perView + ';column-gap:' + gap + 'px;transform:translateX(' + (-shift) + 'px)'}>
            ${kind === 'rules' ? html`<${RulesBook} />` : html`<${NotesBook} />`}
          </div>
        </div>
      </div>
      <nav class="book-nav" aria-label=${t('iw.bookNav')} style=${'top:' + Math.round(r.y + r.h + 12) + 'px'}>
        <button type="button" class="btn" disabled=${spread <= 0} onClick=${function () { go(-1); }}><${U.Icon} name="back" />${t('iw.prevPage')}</button>
        <span class="tnum book-nav__n" aria-live="polite">${label}</span>
        <button type="button" class="btn" disabled=${spread >= total - 1} onClick=${function () { go(1); }}>${t('iw.nextPage')}<${U.Icon} name="next" /></button>
        <button type="button" class="btn btn--gold" onClick=${close}><${U.Icon} name="book" />${t('iw.closeBook')}</button>
      </nav>
    </div>`;
  }

  /* ---------------- the TV explainer ---------------- */
  function TvPlayer() {
    var a = A(), P = SB.tvPlayer;
    var st = useState(0), force = st[1];
    var cc = useState(true), caps = cc[0], setCaps = cc[1];
    var tr = useState(false), trans = tr[0], setTrans = tr[1];
    useEffect(function () { return P.subscribe(function () { force(function (n) { return n + 1; }); }); }, []);
    var total = SB.explainer.count, i = P.idx, voices = P.voices();
    return html`<div class="iw iw--tv" aria-labelledby="tv-title">
      <h1 id="tv-title" class="vh" tabindex="-1">${t('tv.title')}</h1>
      <div class="tv-under" data-room-anchor="tv" data-place="below">
        ${caps ? html`<p class="tv-cap" aria-live=${voices ? 'off' : 'polite'}>${SB.explainer.narration(i)}</p>` : null}
        <div class="tv-ctrl" role="group" aria-label=${t('tv.title')}>
          <button type="button" class="icon-btn" aria-label=${t('tv.prev')} disabled=${i <= 0} onClick=${function () { P.go(i - 1); }}><${U.Icon} name="back" /></button>
          <button type="button" class="btn btn--gold" onClick=${function () { if (P.playing) P.pause(); else P.play(); }}><${U.Icon} name=${P.playing ? 'pause' : 'play'} />${P.playing ? t('tv.pause') : t('tv.play')}</button>
          <button type="button" class="icon-btn" aria-label=${t('tv.next')} disabled=${i >= total - 1} onClick=${function () { P.go(i + 1); }}><${U.Icon} name="next" /></button>
          <span class="tnum muted">${t('tv.scene', { n: i + 1, total: total })}</span>
          <button type="button" class="btn btn--ghost btn--sm" aria-pressed=${caps ? 'true' : 'false'} onClick=${function () { setCaps(!caps); }}>CC <span class="vh">${t('tv.cc')}</span></button>
          <button type="button" class="btn btn--ghost btn--sm" aria-expanded=${trans ? 'true' : 'false'} aria-controls="tv-transcript" onClick=${function () { setTrans(!trans); }}><${U.Icon} name="letter" />${t('tv.transcript')}</button>
          <button type="button" class="btn btn--sm" onClick=${a.closeSection}><${U.Icon} name="back" />${t('tv.close')}</button>
        </div>
      </div>
      ${trans ? html`<section class="tv-transcript" id="tv-transcript" aria-labelledby="tvt-h" tabindex="0">
        <div class="row" style="justify-content:space-between"><h2 id="tvt-h">${t('tv.transcript')}</h2>
          <button type="button" class="icon-btn" aria-label=${t('g3.hide')} onClick=${function () { setTrans(false); }}><${U.Icon} name="close" /></button></div>
        <ol>${Array.from({ length: total }, function (_, k) { return html`<li class=${k === i ? 'is-now' : ''}><button type="button" class="tv-transcript__go" onClick=${function () { P.go(k); if (!P.playing) P.play(); }}>${SB.explainer.narration(k)}</button></li>`; })}</ol>
        <p class="muted" style="font-size:var(--t-sm)">${t('tv.source')}</p>
      </section>` : null}
    </div>`;
  }

  function InWorld() {
    var s = A().state, id = s.section && s.section.id;
    if (id === 'victims' || id === 'defenses' || id === 'tricks') return html`<${Gallery} kind=${id} key=${id} />`;
    if (id === 'rules' || id === 'notes') return html`<${Book} kind=${id} key=${id} />`;
    if (id === 'why') return html`<${TvPlayer} />`;
    return null;
  }

  SB.inworld = { kinds: ['victims', 'defenses', 'tricks', 'why', 'rules', 'notes'], InWorld: InWorld };
})(window);
