/*
 * Scamboo! Digital — services: settings, read-aloud, screen-reader announcements,
 * local storage (never required: every read/write is wrapped) and sound.
 */
(function (root) {
  'use strict';
  var SB = (root.SB = root.SB || {});

  /* ---------------- storage ---------------- */
  var PREFIX = 'scamboo.';
  var storage = {
    get: function (key, fallback) {
      try {
        var v = root.localStorage.getItem(PREFIX + key);
        return v == null ? fallback : JSON.parse(v);
      } catch (e) { return fallback; }
    },
    set: function (key, value) {
      try { root.localStorage.setItem(PREFIX + key, JSON.stringify(value)); return true; } catch (e) { return false; }
    },
    remove: function (key) { try { root.localStorage.removeItem(PREFIX + key); } catch (e) { /* ignore */ } },
    sessions: function () { return storage.get('sessions', []) || []; },
    saveSession: function (s) {
      var all = storage.sessions().filter(function (x) { return x.id !== s.id; });
      all.push(s);
      return storage.set('sessions', all);
    },
    clearSessions: function () { storage.remove('sessions'); }
  };

  /* ---------------- settings ---------------- */
  var navLang = (root.navigator && (root.navigator.language || '')) || '';
  var DEFAULTS = {
    lang: /^zh/i.test(navLang) ? 'zh' : 'en',
    textScale: 1, theme: 'system', contrast: 'normal', font: 'atkinson', spacing: 'normal',
    autoRead: false, rate: 0.95, motion: 'system', pace: 'normal', coach: true,
    realLife: 'first', defensePrompt: 'always', sound: false, comfortDone: false
  };
  var hostTheme = null; // a theme the host page may already have set on <html>

  var settings = {
    DEFAULTS: DEFAULTS,
    load: function () {
      var saved = storage.get('settings', {}) || {};
      var s = {};
      Object.keys(DEFAULTS).forEach(function (k) { s[k] = saved[k] != null ? saved[k] : DEFAULTS[k]; });
      return s;
    },
    save: function (s) { storage.set('settings', s); },
    captureHost: function () {
      var el = root.document && root.document.documentElement;
      hostTheme = el ? el.getAttribute('data-theme') : null;
    },
    apply: function (s) {
      var el = root.document.documentElement;
      el.lang = s.lang === 'zh' ? 'zh-Hans' : 'en';
      el.style.setProperty('--scale', String(s.textScale));
      if (s.theme === 'light' || s.theme === 'dark') el.setAttribute('data-theme', s.theme);
      else if (hostTheme) el.setAttribute('data-theme', hostTheme);
      else el.removeAttribute('data-theme');
      toggleAttr(el, 'data-contrast', s.contrast === 'high' ? 'high' : null);
      el.setAttribute('data-font', s.font);
      toggleAttr(el, 'data-spacing', s.spacing === 'wide' ? 'wide' : null);
      toggleAttr(el, 'data-motion', s.motion === 'reduce' ? 'reduce' : null);
      toggleAttr(el, 'data-large', s.textScale >= 1.5 ? 'true' : null);
      SB.i18n.setLang(s.lang);
    }
  };
  function toggleAttr(el, name, val) { if (val) el.setAttribute(name, val); else el.removeAttribute(name); }

  function reducedMotion(s) {
    if (s && s.motion === 'reduce') return true;
    try { return root.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; }
  }

  /* ---------------- read aloud (Web Speech API) ---------------- */
  var synth = root.speechSynthesis;
  var speech = {
    supported: !!(synth && root.SpeechSynthesisUtterance),
    speaking: false,
    listeners: [],
    onChange: function (fn) { speech.listeners.push(fn); },
    _emit: function () { speech.listeners.forEach(function (fn) { try { fn(speech.speaking); } catch (e) { /* ignore */ } }); },
    voice: function (lang) {
      if (!speech.supported) return null;
      var want = lang === 'zh' ? /^zh(-|_)?(CN|Hans)?/i : /^en(-|_)?(US|GB)?/i;
      var voices = synth.getVoices() || [];
      var exact = voices.filter(function (v) { return want.test(v.lang); });
      var local = exact.filter(function (v) { return v.localService; });
      return (local[0] || exact[0]) || null;
    },
    /** Speak text. Long text is split into sentences (some browsers stop after ~15 s). */
    speak: function (text, opts) {
      if (!speech.supported || !text) return;
      opts = opts || {};
      var s = SB.app ? SB.app.settings() : DEFAULTS;
      var lang = opts.lang || s.lang;
      if (opts.interrupt !== false) synth.cancel();
      var parts = String(text).replace(/\s+/g, ' ').match(/[^.!?。！？]+[.!?。！？]*["”’」]?\s*/g) || [text];
      var v = speech.voice(lang);
      parts.forEach(function (p, i) {
        var u = new root.SpeechSynthesisUtterance(p.trim());
        u.lang = lang === 'zh' ? 'zh-CN' : 'en-US';
        u.rate = s.rate || 0.95;
        if (v) u.voice = v;
        if (i === 0) u.onstart = function () { speech.speaking = true; speech._emit(); };
        if (i === parts.length - 1) u.onend = u.onerror = function () { speech.speaking = false; speech._emit(); };
        synth.speak(u);
      });
    },
    stop: function () {
      if (!speech.supported) return;
      synth.cancel();
      speech.speaking = false; speech._emit();
    }
  };
  if (speech.supported && typeof synth.addEventListener === 'function') {
    synth.addEventListener('voiceschanged', function () { /* voices load lazily */ });
  }

  /* ---------------- screen-reader announcements ---------------- */
  var announceTimer = null;
  function announce(text, opts) {
    opts = opts || {};
    var id = opts.assertive ? 'sr-assertive' : 'sr-polite';
    var el = root.document.getElementById(id);
    if (el) {
      el.textContent = '';
      clearTimeout(announceTimer);
      announceTimer = setTimeout(function () { el.textContent = text; }, 60);
    }
    var s = SB.app ? SB.app.settings() : null;
    if (s && s.autoRead && opts.speak !== false) speech.speak(text, { interrupt: !!opts.interrupt });
  }

  /* ---------------- sound effects (optional, off by default) ---------------- */
  var ctx = null;
  function tone(freq, dur, type, when, gain) {
    var o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type || 'sine'; o.frequency.value = freq;
    g.gain.setValueAtTime(0.0001, ctx.currentTime + when);
    g.gain.exponentialRampToValueAtTime(gain || 0.12, ctx.currentTime + when + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + when + dur);
    o.connect(g); g.connect(ctx.destination);
    o.start(ctx.currentTime + when); o.stop(ctx.currentTime + when + dur + 0.05);
  }
  var sound = {
    play: function (name) {
      var s = SB.app ? SB.app.settings() : null;
      if (!s || !s.sound) return;
      try {
        ctx = ctx || new (root.AudioContext || root.webkitAudioContext)();
        if (name === 'success') { tone(523, 0.18, 'triangle', 0); tone(659, 0.18, 'triangle', 0.12); tone(784, 0.3, 'triangle', 0.24); }
        else if (name === 'block') { tone(330, 0.12, 'square', 0, 0.06); tone(247, 0.3, 'square', 0.1, 0.06); }
        else if (name === 'chip') { tone(880, 0.08, 'sine', 0, 0.08); }
        else if (name === 'turn') { tone(660, 0.12, 'sine', 0, 0.08); }
        else if (name === 'win') { [523, 659, 784, 1046].forEach(function (f, i) { tone(f, 0.25, 'triangle', i * 0.14); }); }
      } catch (e) { /* audio unavailable */ }
    }
  };

  SB.services = { storage: storage, settings: settings, speech: speech, announce: announce, sound: sound, reducedMotion: reducedMotion };
})(typeof window !== 'undefined' ? window : globalThis);
