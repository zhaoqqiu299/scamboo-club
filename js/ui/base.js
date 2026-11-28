/*
 * Scamboo! Digital — shared UI building blocks (Preact + htm, no build step).
 */
(function (root) {
  'use strict';
  var SB = root.SB;
  var P = root.preact, HK = root.preactHooks;
  var h = P.h, html = root.htm.bind(h);
  var useState = HK.useState, useEffect = HK.useEffect, useRef = HK.useRef, useLayoutEffect = HK.useLayoutEffect;
  var t = SB.i18n.t, L = SB.i18n.L;

  function asset(p) { return (SB.ASSETS && SB.ASSETS[p]) || 'assets/img/' + p; }

  /* ---------------- icons ---------------- */
  var STROKE = {
    speaker: ['M11 5 6 9H3v6h3l5 4V5z', 'M15.5 8.5a5 5 0 0 1 0 7', 'M18.5 5.5a9 9 0 0 1 0 13'],
    mute: ['M11 5 6 9H3v6h3l5 4V5z', 'M16 9.5l5 5', 'M21 9.5l-5 5'],
    close: ['M6 6l12 12', 'M18 6 6 18'],
    menu: ['M4 7h16', 'M4 12h16', 'M4 17h16'],
    back: ['M15 18l-6-6 6-6'], next: ['M9 6l6 6-6 6'],
    check: ['M5 12.5l4.5 4.5L19 7'],
    x: ['M7 7l10 10', 'M17 7 7 17'],
    shield: ['M12 3l8 3v6c0 4.5-3.4 8.3-8 9-4.6-.7-8-4.5-8-9V6l8-3z', 'M8.5 12l2.5 2.5 4.5-5'],
    alarm: ['M12 2.5v2', 'M4.6 6.2 6 7.6', 'M19.4 6.2 18 7.6', 'M6.5 18v-5a5.5 5.5 0 0 1 11 0v5', 'M4 18h16v3H4z'],
    user: ['M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8z', 'M4 21c0-4 3.6-6.5 8-6.5s8 2.5 8 6.5'],
    robot: ['M6 8h12a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2z', 'M12 4v4', 'M9.5 13h.01', 'M14.5 13h.01', 'M10 16.5h4'],
    swap: ['M7 7h12l-3-3', 'M17 17H5l3 3'],
    aa: ['M3 19 7.5 6l4.5 13', 'M5 14.5h5', 'M14.5 19l3-8 3 8', 'M15.4 16.6h4.2'],
    info: ['M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z', 'M12 11v6', 'M12 7.5h.01'],
    bulb: ['M9 18h6', 'M10 21h4', 'M12 3a6 6 0 0 0-3.6 10.8c.7.5 1.1 1.3 1.1 2.2h5c0-.9.4-1.7 1.1-2.2A6 6 0 0 0 12 3z'],
    trophy: ['M8 4h8v5a4 4 0 0 1-8 0V4z', 'M8 6H5a3 3 0 0 0 3 4', 'M16 6h3a3 3 0 0 1-3 4', 'M12 13v4', 'M8 21h8', 'M9 17h6v4H9z'],
    sms: ['M4 5h16v11H9l-5 4V5z', 'M8 9.5h8', 'M8 12.5h5'],
    call: ['M5 4h3l2 5-2.5 1.5a11 11 0 0 0 6 6L15 14l5 2v3a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z'],
    email: ['M3 5h18v14H3z', 'M3 7l9 6 9-6'],
    social: ['M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z', 'M3 12h18', 'M12 3a14 14 0 0 1 0 18', 'M12 3a14 14 0 0 0 0 18'],
    letter: ['M5 3h14v18H5z', 'M8.5 8h7', 'M8.5 12h7', 'M8.5 16h4'],
    eyeoff: ['M3 3l18 18', 'M10.6 10.6a2 2 0 0 0 2.8 2.8', 'M9.9 5.2A9.7 9.7 0 0 1 12 5c5 0 9 4.5 10 7-.4 1-1.2 2.3-2.4 3.5', 'M6.1 6.1C4 7.5 2.6 9.6 2 12c1 2.5 5 7 10 7 1.6 0 3.1-.4 4.4-1.1'],
    plus: ['M12 5v14', 'M5 12h14'], minus: ['M5 12h14'],
    device: ['M8 2h8a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2z', 'M11 18h2'],
    copy: ['M9 9h11v11H9z', 'M15 9V4H4v11h5'],
    download: ['M12 4v11', 'M7 10l5 5 5-5', 'M5 20h14'],
    print: ['M7 9V3h10v6', 'M7 17H5a2 2 0 0 1-2-2v-4a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2h-2', 'M7 14h10v7H7z'],
    trash: ['M4 7h16', 'M10 11v6', 'M14 11v6', 'M6 7l1 13h10l1-13', 'M9 7V4h6v3'],
    flag: ['M5 21V4', 'M5 4h11l-2 4 2 4H5'],
    book: ['M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2V5z', 'M4 19a2 2 0 0 1 2-2h13'],
    school: ['M2 9l10-5 10 5-10 5L2 9z', 'M6 11v5c3 2.5 9 2.5 12 0v-5', 'M22 9v6'],
    play: ['M8 5v14l11-7z'], pause: ['M8 5v14', 'M16 5v14'],
    contrast: ['M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z', 'M12 3v18'],
    glasses: ['M6.5 17.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z', 'M17.5 17.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z', 'M10 14h4', 'M3 14 4.5 8', 'M21 14l-1.5-6'],
    clock: ['M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z', 'M12 7v5l3 2'],
    text: ['M5 6h14', 'M12 6v13', 'M9 19h6'],
    target: ['M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z', 'M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8z', 'M12 12h.01'],
    mask: ['M5 4l3 4h8l3-4v9a7 7 0 0 1-14 0V4z', 'M9 12.5l2 1', 'M15 12.5l-2 1', 'M10 16.5c1.3.8 2.7.8 4 0'],
    star: ['M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z']
  };

  function Icon(props) {
    var paths = STROKE[props.name] || [];
    return html`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width=${props.w || 2.1} stroke-linecap="round" stroke-linejoin="round"
      aria-hidden=${props.title ? null : 'true'} role=${props.title ? 'img' : null} focusable="false" class=${props.cls || null}>
      ${props.title ? html`<title>${props.title}</title>` : null}
      ${paths.map(function (d) { return html`<path d=${d} />`; })}
    </svg>`;
  }

  /* Tactic icons, drawn to echo the original chip art */
  var TACTIC_PATHS = {
    urgency: [['M13.6 2 4.6 13.6h6.2L9.6 22l10-12.6h-6.2L13.6 2z']],
    authority: [['M2.6 12.6c0-1 1.5-1.7 3.6-2.2l1.3-5.3c.3-1.2 1.4-1.7 2.5-1.3l2 .8 2-.8c1.1-.4 2.2.1 2.5 1.3l1.3 5.3c2.1.5 3.6 1.2 3.6 2.2 0 1.4-4.3 2.4-9.4 2.4S2.6 14 2.6 12.6z'],
                ['M14.6 15.6l3.2-1.3 3.2 1.3v2.4c0 2-1.4 3.5-3.2 4.2-1.8-.7-3.2-2.2-3.2-4.2v-2.4z', 'stroke']],
    scarcity: [['M6 2h12v2.4L13.3 12 18 19.6V22H6v-2.4L10.7 12 6 4.4V2z']],
    fear: [['M10.2 2.5h3.6l-.7 12h-2.2l-.7-12z'], ['M12 16.6a2.4 2.4 0 1 1 0 4.8 2.4 2.4 0 0 1 0-4.8z']],
    falseIdentity: [['M2 8.6c3.2-2 6.8-2 10 0 3.2-2 6.8-2 10 0 0 5.2-2.7 8.6-6 8.6-1.9 0-3.1-1.4-4-3-.9 1.6-2.1 3-4 3-3.3 0-6-3.4-6-8.6zM7 11c-1.3 0-2.2.6-2.7 1.4.8.8 1.7 1.3 2.8 1.3 1 0 1.9-.5 2.5-1.3C9 11.6 8.1 11 7 11zm10 0c-1.1 0-2 .6-2.6 1.4.6.8 1.5 1.3 2.5 1.3 1.1 0 2-.5 2.8-1.3-.5-.8-1.4-1.4-2.7-1.4z', 'evenodd']],
    flattery: [['M12 21s-8.5-5.3-8.5-11.2C3.5 6.9 5.6 5 8 5c1.7 0 3.1.9 4 2.3C12.9 5.9 14.3 5 16 5c2.4 0 4.5 1.9 4.5 4.8C20.5 15.7 12 21 12 21z']],
    socialProof: [['M12 4.6a3.2 3.2 0 1 1 0 6.4 3.2 3.2 0 0 1 0-6.4zM6.6 19.4c0-3.3 2.4-5.6 5.4-5.6s5.4 2.3 5.4 5.6v.9H6.6v-.9z'],
                  ['M5.4 7.8a2.3 2.3 0 1 1 0 4.6 2.3 2.3 0 0 1 0-4.6zM1.4 19.2c0-2.4 1.6-4.1 3.9-4.3-.8 1.2-1.2 2.7-1.2 4.4v1H1.4v-1.1zM18.6 7.8a2.3 2.3 0 1 1 0 4.6 2.3 2.3 0 0 1 0-4.6zM22.6 19.2c0-2.4-1.6-4.1-3.9-4.3.8 1.2 1.2 2.7 1.2 4.4v1h2.7v-1.1z']],
    secrecy: [['M7 10V7.5a5 5 0 0 1 10 0V10h.5A1.5 1.5 0 0 1 19 11.5v9a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 5 20.5v-9A1.5 1.5 0 0 1 6.5 10H7zm2.5 0h5V7.5a2.5 2.5 0 0 0-5 0V10zM12 14a1.7 1.7 0 0 0-.9 3.1V19h1.8v-1.9A1.7 1.7 0 0 0 12 14z', 'evenodd']],
    reciprocity: [['M3 8.6h8.1v4H3zM12.9 8.6H21v4h-8.1zM4.4 13.6h6.7V21H4.4zM12.9 13.6h6.7V21h-6.7z'],
                  ['M12 8.2C10.8 5.4 8.4 3.9 7 4.9c-1.3.9-.4 3.3 5 3.3zm0 0c1.2-2.8 3.6-4.3 5-3.3 1.3.9.4 3.3-5 3.3z']],
    moneyReward: [['M9 2.6h6l-1.6 2.8C17 6.8 20 10.4 20 14.6 20 18.9 16.4 21 12 21s-8-2.1-8-6.4c0-4.2 3-7.8 6.6-9.2L9 2.6z'],
                  ['M12.7 9.3v.9c.9.1 1.7.5 2.2 1l-.9 1.2c-.5-.4-1.1-.7-1.8-.7-.6 0-.9.2-.9.6 0 .3.3.5 1.2.8 1.5.5 2.5 1.1 2.5 2.4 0 1.1-.8 1.9-2.3 2.1v.9h-1.4v-.9c-1-.1-1.9-.5-2.5-1.1l.9-1.2c.6.5 1.3.8 2 .8.7 0 1-.3 1-.7 0-.4-.4-.6-1.3-.9-1.4-.5-2.4-1-2.4-2.3 0-1 .7-1.8 2.1-2v-.9h1.6z', 'cut']]
  };
  function TacticIcon(props) {
    var tac = SB.data.tactic[props.id];
    var parts = TACTIC_PATHS[props.id] || [];
    return html`<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      ${parts.map(function (p) {
        if (p[1] === 'stroke') return html`<path d=${p[0]} fill=${tac.color} stroke="currentColor" stroke-width="1.6" />`;
        if (p[1] === 'cut') return html`<path d=${p[0]} fill=${tac.color} />`;
        return html`<path d=${p[0]} fill="currentColor" fill-rule=${p[1] === 'evenodd' ? 'evenodd' : null} />`;
      })}
    </svg>`;
  }

  /** A tactic token: the original chip art plus, always, its name (colour is never the only cue). */
  function Chip(props) {
    var tac = SB.data.tactic[props.id];
    if (!tac) return null;
    var name = L(tac.name);
    return html`<span class=${'chip' + (props.size ? ' chip--' + props.size : '')} title=${props.label === false ? name : null}>
      <img class="chip__img" src=${asset('chips/' + tac.chip + '.webp')} alt="" width="200" height="200" />
      ${props.label === false ? html`<span class="vh">${name}</span>` : html`<span class="chip__label">${name}${props.count != null ? html` <span class="chip__count">×${props.count}</span>` : null}</span>`}
    </span>`;
  }

  function ChipList(props) {
    var ids = props.ids || [];
    var counts = props.counts || {};
    return html`<ul class="chip-list">${ids.map(function (id) {
      return html`<li><${Chip} id=${id} size=${props.size} count=${counts[id] != null && counts[id] !== 1 ? counts[id] : (props.showOne ? counts[id] : null)} /></li>`;
    })}</ul>`;
  }

  /* ---------------- read aloud ---------------- */
  function ReadAloud(props) {
    var sp = SB.services.speech;
    var st = useState(false), on = st[0], setOn = st[1];
    useEffect(function () {
      var fn = function (speaking) { if (!speaking) setOn(false); };
      sp.onChange(fn);
      return function () { sp.listeners = sp.listeners.filter(function (x) { return x !== fn; }); };
    }, []);
    if (!sp.supported) return null;
    var text = typeof props.text === 'function' ? props.text() : props.text;
    return html`<button type="button" class=${'read-btn' + (on ? ' read-btn--on' : '') + (props.cls ? ' ' + props.cls : '')}
      aria-label=${(on ? t('common.stop') : t('common.readAloud')) + (props.what ? ': ' + props.what : '')}
      onClick=${function () { if (on) { sp.stop(); setOn(false); } else { sp.speak(typeof props.text === 'function' ? props.text() : text); setOn(true); } }}>
      <${Icon} name="speaker" />${props.compact ? null : html`<span>${on ? t('common.stop') : t('common.readAloud')}</span>`}
    </button>`;
  }

  /* ---------------- modal (focus trap, Esc, focus return) ---------------- */
  var FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
  function Modal(props) {
    var ref = useRef(null);
    useLayoutEffect(function () {
      var prev = root.document.activeElement;
      var el = ref.current;
      var first = el && (el.querySelector('[data-autofocus]') || el.querySelector('h2') || el.querySelector(FOCUSABLE));
      if (first) { if (first.tagName === 'H2') first.setAttribute('tabindex', '-1'); first.focus({ preventScroll: false }); }
      function onKey(e) {
        if (e.key === 'Escape' && props.onClose) { e.preventDefault(); props.onClose(); return; }
        if (e.key !== 'Tab' || !el) return;
        var f = Array.prototype.slice.call(el.querySelectorAll(FOCUSABLE)).filter(function (n) { return n.offsetParent !== null; });
        if (!f.length) return;
        var a = f[0], b = f[f.length - 1];
        if (e.shiftKey && root.document.activeElement === a) { e.preventDefault(); b.focus(); }
        else if (!e.shiftKey && root.document.activeElement === b) { e.preventDefault(); a.focus(); }
      }
      root.document.addEventListener('keydown', onKey);
      return function () {
        root.document.removeEventListener('keydown', onKey);
        if (prev && prev.focus && root.document.contains(prev)) prev.focus({ preventScroll: true });
      };
    }, []);
    var id = props.id || 'modal-title';
    return html`<div class="modal-root" onClick=${function (e) { if (e.target === e.currentTarget && props.onClose) props.onClose(); }}>
      <div ref=${ref} class=${'modal' + (props.wide ? ' modal--wide' : '')} role=${props.alert ? 'alertdialog' : 'dialog'} aria-modal="true" aria-labelledby=${id}>
        <div class="modal__head">
          <div class="stack-sm">
            ${props.kicker ? html`<span class="modal__alarm"><${Icon} name=${props.kickerIcon || 'alarm'} />${props.kicker}</span>` : null}
            <h2 id=${id}>${props.title}</h2>
          </div>
          ${props.onClose ? html`<button type="button" class="icon-btn" aria-label=${t('common.close')} onClick=${props.onClose}><${Icon} name="close" /></button>` : null}
        </div>
        ${props.children}
      </div>
    </div>`;
  }

  /* ---------------- form controls ---------------- */
  function Switch(props) {
    var id = props.id;
    return html`<div class="switch">
      <div class="switch__text"><span id=${id + '-l'} class="label"><strong>${props.label}</strong></span>${props.help ? html`<span class="help" id=${id + '-h'}>${props.help}</span>` : null}</div>
      <div class="row" style="flex:none;gap:.5rem">
        <span class="switch__state" aria-hidden="true">${props.checked ? t('set.on') : t('set.off')}</span>
        <button type="button" id=${id} class="switch__btn" role="switch" aria-checked=${props.checked ? 'true' : 'false'}
          aria-labelledby=${id + '-l'} aria-describedby=${props.help ? id + '-h' : null}
          onClick=${function () { props.onChange(!props.checked); }}></button>
      </div>
    </div>`;
  }

  function Seg(props) {
    return html`<fieldset class=${'seg' + (props.stack ? ' seg--stack' : '')}>
      <legend>${props.legend}</legend>
      ${props.options.map(function (o) {
        var oid = props.name + '-' + String(o.value).replace(/\W/g, '_');
        return html`<div class="seg__opt">
          <input type="radio" id=${oid} name=${props.name} value=${String(o.value)} checked=${props.value === o.value}
            onChange=${function () { props.onChange(o.value); }} />
          <label for=${oid}>${o.icon ? html`<${Icon} name=${o.icon} />` : null}${o.label}</label>
        </div>`;
      })}
    </fieldset>`;
  }

  /* ---------------- images ---------------- */
  function VictimImg(props) {
    var v = SB.data.victim[props.id];
    return html`<img class=${props.cls || 'vcard__photo'} src=${asset('victims/' + props.id + '.webp')} alt=${props.decorative ? '' : L(v.name)} width="150" height="150" loading="lazy" />`;
  }
  function ScammerImg(props) {
    var s = SB.data.scammer[props.id];
    return html`<img class=${props.cls || 'scard__art'} src=${asset('scammers/' + s.img + '.webp')} alt=${props.decorative ? '' : L(s.name)} width="262" height="262" loading="lazy" />`;
  }
  function DefenseImg(props) {
    var d = SB.data.defense[props.id];
    return html`<img class=${props.cls || 'dcard__art'} src=${asset('defense/' + d.img + '.webp')} alt="" width="250" height="220" loading="lazy" />`;
  }

  /* Neon devil-cat logo, redrawn as SVG from the rules sheet */
  function Logo(props) {
    return html`<svg class=${props.cls || 'brand__logo'} viewBox="0 0 120 120" role=${props.title ? 'img' : null} aria-hidden=${props.title ? null : 'true'} focusable="false">
      ${props.title ? html`<title>${props.title}</title>` : null}
      <circle cx="60" cy="64" r="50" fill="#17141C" />
      <circle cx="60" cy="64" r="44" fill="none" stroke="#FF3EA5" stroke-width="7" />
      <path d="M33 47 28 22l18 12c4-1.6 9-2.4 14-2.4s10 .8 14 2.4l18-12-5 25c4 5.4 6 11.4 6 17.6C93 82 78 93 60 93S27 82 27 64.6c0-6.2 2-12.2 6-17.6z" fill="#221D29" stroke="#FF3EA5" stroke-width="3.4" stroke-linejoin="round" />
      <path d="M38 56l17 6-3 6c-6 .6-11-3-14-12zM82 56l-17 6 3 6c6 .6 11-3 14-12z" fill="#FFE135" />
      <path d="M46 76c9 5 19 5 28 0" fill="none" stroke="#FF3EA5" stroke-width="3" stroke-linecap="round" />
      <path d="M49 77.6l2.6 5.6 2.4-4.6M71 77.6l-2.6 5.6-2.4-4.6" fill="#FFFFFF" />
      <path d="M44 17l7 8 9-12 9 12 7-8-2 14H46l-2-14z" fill="#FFE135" stroke="#17141C" stroke-width="1.5" stroke-linejoin="round" />
    </svg>`;
  }

  SB.ui = {
    html: html, h: h, render: P.render, Fragment: P.Fragment,
    useState: useState, useEffect: useEffect, useRef: useRef, useLayoutEffect: useLayoutEffect, useMemo: HK.useMemo, useCallback: HK.useCallback,
    Icon: Icon, TacticIcon: TacticIcon, Chip: Chip, ChipList: ChipList, ReadAloud: ReadAloud, Modal: Modal, Switch: Switch, Seg: Seg,
    VictimImg: VictimImg, ScammerImg: ScammerImg, DefenseImg: DefenseImg, Logo: Logo, asset: asset
  };
})(window);
