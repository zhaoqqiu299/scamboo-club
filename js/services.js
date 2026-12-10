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
    lang: /^zh/i.test(navLang) ? 'zh' : /^es/i.test(navLang) ? 'es' : 'en',
    textScale: 1, theme: 'system', contrast: 'normal', font: 'atkinson', spacing: 'normal',
    autoRead: false, rate: 0.95, motion: 'system', pace: 'normal', coach: true,
    realLife: 'first', defensePrompt: 'always', sound: false, comfortDone: false,
    voiceEn: '', voiceZh: '', voiceEs: '', tableView: '', talk: null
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
      el.lang = s.lang === 'zh' ? 'zh-Hans' : s.lang === 'es' ? 'es' : 'en';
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

  /* ---------------- read aloud: recorded voices, else the browser's own (Web Speech API) ----------------
     The narrator of "Why it matters", the six regulars and the scam calls are recorded with natural voices
     (tools/voice-record.py, one voice per character). assets/voice/index.json lists every recorded line by
     language and speaker, as a hash of its text; a text is looked up whole, then sentence by sentence. What is
     not recorded is read by the browser's best voice, or left out where opts.clipsOnly asks for it. */
  var synth = root.speechSynthesis;
  var SPLIT = /[^.!?。！？;；]+[.!?。！？;；]*["”’」]?\s*/g;
  function norm(x) { return String(x).replace(/\s+/g, ' ').trim(); }
  function sentences(x) { return (norm(x).match(SPLIT) || [norm(x)]).map(norm).filter(Boolean); }
  function fnv(x) { var h = 0x811c9dc5; for (var i = 0; i < x.length; i++) { h ^= x.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return ('0000000' + h.toString(16)).slice(-8); }
  var clips = { index: null, base: 'assets/voice/' };
  function loadClips() {
    if (clips.loading || !root.fetch) return clips.loading;
    clips.loading = root.fetch(clips.base + 'index.json').then(function (r) { return r.ok ? r.json() : {}; })
      .then(function (j) { clips.index = j || {}; }, function () { clips.index = {}; });
    return clips.loading;
  }
  var player = null, SILENT = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=';
  function audio() {
    if (!player && root.Audio) { player = new root.Audio(); player.preload = 'auto'; }
    return player;
  }
  /* Safari lets an audio element play later, from a timer, once it has played after a tap: unlock it on the first one */
  function unlock() {
    root.removeEventListener('pointerdown', unlock, true); root.removeEventListener('keydown', unlock, true);
    var el = audio(); if (!el || queue.length) return;
    try { el.muted = true; el.src = SILENT; var pr = el.play(); if (pr && pr.then) pr.then(function () { el.pause(); el.muted = false; }, function () { el.muted = false; }); else el.muted = false; } catch (e) { el.muted = false; }
  }
  if (root.addEventListener) { root.addEventListener('pointerdown', unlock, true); root.addEventListener('keydown', unlock, true); }

  var warmed = {};
  function warm(file) { if (file && !warmed[file] && root.fetch) { warmed[file] = 1; root.fetch(clips.base + file).catch(function () { delete warmed[file]; }); } }
  /* What is said, one job at a time; each job is a list of recorded clips and sentences for the browser to read */
  var queue = [], current = null, paused = false;
  function settingsNow() { return SB.app ? SB.app.settings() : DEFAULTS; }
  function runNext() {
    if (current) return;
    var job = queue[0];
    if (!job) { if (speech.speaking) { speech.speaking = false; speech._emit(); } return; }
    if (!job.items.length) { queue.shift(); job.finish(); runNext(); return; }
    if (!speech.speaking) { speech.speaking = true; speech._emit(); }
    var it = job.items.shift(); current = { job: job, item: it };
    var after = job.items.concat(queue[1] ? queue[1].items : []).filter(function (x) { return x.clip; }).slice(0, 2);
    after.forEach(function (x) { warm(x.clip); });   // the next clips load while this one plays
    var next = function () { if (!current || current.item !== it) return; current = null; if (!job.items.length) { queue.shift(); job.finish(); } runNext(); };
    if (it.clip) {
      var el = audio(), s = settingsNow();
      el.onended = next;
      el.onerror = function () { if (!current || current.item !== it || paused) return; if (!job.clipsOnly && it.text) { current = null; job.items.unshift({ text: it.text }); runNext(); } else next(); };
      el.src = clips.base + it.clip;
      el.playbackRate = Math.max(0.6, Math.min(1.6, (s.rate || 0.95) / 0.95));
      try { el.preservesPitch = true; el.mozPreservesPitch = true; el.webkitPreservesPitch = true; } catch (e) { /* ignore */ }
      // a play cut short by pause() or by the next clip is not a failure; a blocked or broken one is
      var pr = el.play(); if (pr && pr.catch) pr.catch(function (e) { if (e && e.name === 'AbortError') return; if (current && current.item === it && !paused) el.onerror(); });
    } else {
      if (!synth || !root.SpeechSynthesisUtterance) { next(); return; }
      var u = new root.SpeechSynthesisUtterance(it.text), o = job.tts;
      u.lang = o.voice ? o.voice.lang : (o.lang === 'zh' ? 'zh-CN' : o.lang === 'es' ? 'es-ES' : 'en-US');
      u.rate = o.rate; u.pitch = o.pitch; u.volume = 1; if (o.voice) u.voice = o.voice;
      u.onend = u.onerror = next; current.u = u;   // keep a reference: Chrome drops events of utterances it has forgotten
      synth.speak(u);
    }
  }
  function halt() {
    var jobs = queue; queue = []; current = null; paused = false;
    if (synth) synth.cancel();
    if (player) { player.onended = player.onerror = null; try { player.pause(); } catch (e) { /* ignore */ } }
    jobs.forEach(function (j) { j.finish(); });
  }

  var speech = {
    supported: !!((synth && root.SpeechSynthesisUtterance) || root.Audio),
    speaking: false,
    listeners: [],
    onChange: function (fn) { speech.listeners.push(fn); },
    _emit: function () { speech.listeners.forEach(function (fn) { try { fn(speech.speaking); } catch (e) { /* ignore */ } }); },
    load: loadClips,
    sentences: sentences, hash: fnv,
    /** The recorded clip of a line, if there is one: { file, dur } */
    clip: function (lang, who, text) {
      var set = clips.index && clips.index[lang + '/' + (who || 'narrator')], k = fnv(norm(text));
      return set && set[k] != null ? { file: lang + '/' + (who || 'narrator') + '/' + k + '.mp3', dur: set[k] } : null;
    },
    /** Start loading the recording of a text that will be said soon */
    prefetch: function (text, who, lang) {
      lang = lang || settingsNow().lang; if (!text) return;
      var c = speech.clip(lang, who, text);
      if (c) warm(c.file); else sentences(text).forEach(function (x) { var p = speech.clip(lang, who, x); if (p) warm(p.file); });
    },
    /** How long the recording of a text lasts, in seconds (null when any of it is not recorded) */
    duration: function (text, who, lang) {
      lang = lang || settingsNow().lang;
      var c = speech.clip(lang, who, text); if (c) return c.dur;
      var tot = 0, parts = sentences(text);
      for (var i = 0; i < parts.length; i++) { var p = speech.clip(lang, who, parts[i]); if (!p) return null; tot += p.dur + 0.16; }
      return parts.length ? tot : null;
    },
    /* Rank the voices this browser offers so the most human-sounding one wins:
       Edge/Windows "Natural" (neural) voices, Apple "Premium"/"Enhanced" voices and
       Chrome's Google voices first; novelty and eSpeak voices last. */
    score: function (v, lang) {
      var n = (v.name || '') + ' ' + (v.voiceURI || ''), l = (v.lang || '').replace('_', '-'), sc = 0;
      if (lang === 'zh') { if (/^zh-(CN|Hans)/i.test(l)) sc += 30; else if (/^zh/i.test(l)) sc += 12; else return -999; if (/(HK|yue|Canton)/i.test(l + n)) sc -= 20; }
      else if (lang === 'es') { if (/^es-(ES|MX|US|419)/i.test(l)) sc += 30; else if (/^es/i.test(l)) sc += 24; else return -999; }
      else { if (/^en-US/i.test(l)) sc += 30; else if (/^en-(GB|AU|CA|IE|NZ)/i.test(l)) sc += 24; else if (/^en/i.test(l)) sc += 15; else return -999; }
      if (/natural|neural/i.test(n)) sc += 70;
      if (/premium/i.test(n)) sc += 60;
      if (/enhanced|improved/i.test(n)) sc += 48;
      if (/google/i.test(n)) sc += 40;
      if (/(Aria|Jenny|Guy|Ava|Andrew|Emma|Brian|Michelle|Sonia|Libby|Ryan|Xiaoxiao|Xiaoyi|Yunxi|Yunjian|Xiaochen|Xiaohan|Elvira|Alvaro|Dalia|Jorge|Paloma|Ximena)/.test(n)) sc += 12;
      if (/(Samantha|Allison|Susan|Zoe|Evan|Nathan|Joelle|Noelle|Tingting|Ting-Ting|Meijia|Lili|Yu-shu|Lilian|Shanshan|Monica|Mónica|Paulina|Marisol|Jimena)/i.test(n)) sc += 14;
      if (/(David|Zira|Mark|Hazel|George|Huihui|Kangkang|Yaoyao|Helena|Laura|Pablo|Raul|Sabina)/.test(n) && !/natural/i.test(n)) sc -= 25;
      if (/espeak|e-speak|mbrola/i.test(n)) sc -= 60;
      if (/(Albert|Bad News|Bahh|Bells|Boing|Bubbles|Cellos|Good News|Jester|Organ|Superstar|Trinoids|Whisper|Wobble|Zarvox|Fred|Junior|Ralph|Kathy|Princess|Deranged|Hysterical|Grandma|Grandpa|Rocko|Sandy|Shelley|Flo|Eddy|Reed)\b/.test(n)) sc -= 90;
      if (v['default']) sc += 3;
      return sc;
    },
    voices: function (lang) {
      if (!speech.supported) return [];
      return (synth.getVoices() || []).map(function (v) { return { v: v, s: speech.score(v, lang) }; })
        .filter(function (x) { return x.s > -999; }).sort(function (a, b) { return b.s - a.s; }).map(function (x) { return x.v; });
    },
    voice: function (lang) {
      if (!speech.supported) return null;
      var list = speech.voices(lang), s = SB.app ? SB.app.settings() : DEFAULTS;
      var want = lang === 'zh' ? s.voiceZh : lang === 'es' ? s.voiceEs : s.voiceEn;
      if (want) { var hit = list.filter(function (v) { return v.voiceURI === want || v.name === want; })[0]; if (hit) return hit; }
      return list[0] || null;
    },
    /** Make text easier to say: no symbols, "×2" as words. */
    tidy: function (text, lang) {
      return String(text).replace(/\s+/g, ' ').replace(/[★☆•·]/g, ', ').replace(/×\s?(\d+)/g, lang === 'zh' ? '$1 个' : lang === 'es' ? '$1 veces' : 'times $1')
        .replace(/[“”«»]/g, '"').replace(/\s+,/g, ',').replace(/(,\s*){2,}/g, ', ');
    },
    /** Speak text: its recording where there is one; the rest sentence by sentence (some browsers stop after ~15 s).
        opts: lang, who (whose recording), voice/pitch/rate (the browser voice), interrupt (default true),
        clipsOnly (say only what is recorded), onDone. */
    speak: function (text, opts) {
      opts = opts || {};
      var done = false, finish = function () { if (done) return; done = true; if (opts.onDone) opts.onDone(); };
      if (!speech.supported || !text) { finish(); return; }
      var s = settingsNow(), lang = opts.lang || s.lang, who = opts.who || 'narrator';
      if (opts.interrupt !== false) { halt(); if (speech.speaking) { speech.speaking = false; speech._emit(); } }
      if (!clips.index && clips.loading) {   // the list of recordings is still on its way (it is small)
        clips.loading.then(function () { speech.speak(text, Object.assign({}, opts, { interrupt: false, onDone: finish })); }); return;
      }
      var whole = speech.clip(lang, who, text), items = [];
      if (whole) items.push({ clip: whole.file, text: speech.tidy(norm(text), lang) });
      else sentences(text).forEach(function (raw) {
        var c = speech.clip(lang, who, raw), say = speech.tidy(raw, lang).trim();
        if (c) items.push({ clip: c.file, text: say }); else if (!opts.clipsOnly && say) items.push({ text: say });
      });
      var v = opts.voice || speech.voice(lang), natural = v && /natural|neural|premium|enhanced|google/i.test(v.name);
      var tts = { lang: lang, voice: v,   // natural voices sound best near their own pace; older voices a little slower and warmer
        rate: Math.max(0.6, Math.min(1.6, (s.rate || 0.95) * (natural ? 1.0 : 0.94) * (opts.rate || 1))),
        pitch: Math.max(0.5, Math.min(1.6, (natural ? 1 : 0.96) * (opts.pitch || 1))) };
      queue.push({ items: items, tts: tts, clipsOnly: !!opts.clipsOnly, finish: finish });
      runNext();
    },
    /* Each regular has a voice of their own: a different one of the device's best voices
       when there are several, and their own pitch and pace. */
    PROFILES: {
      'officer-whang': { slot: 1, pitch: 0.82, rate: 0.95 }, 'confidence-man': { slot: 1, pitch: 0.72, rate: 0.9 },
      'perfect-lover-alex': { slot: 0, pitch: 1.22, rate: 0.97 }, 'scamboo': { slot: 2, pitch: 1.12, rate: 1.12 },
      'yahooze': { slot: 3, pitch: 1.02, rate: 1.07 }, 'sagi-sushi': { slot: 2, pitch: 0.92, rate: 0.88 }
    },
    voiceFor: function (who, lang) {
      var list = speech.voices(lang); if (!list.length) return null;
      var best = speech.score(list[0], lang);
      var good = list.filter(function (v) { return speech.score(v, lang) >= best - 35; }).slice(0, 4);
      var pr = speech.PROFILES[who];
      return pr ? good[pr.slot % good.length] : speech.voice(lang);
    },
    speakAs: function (who, text, opts) {
      opts = Object.assign({}, opts || {});
      var s = settingsNow(), lang = opts.lang || s.lang, pr = speech.PROFILES[who] || {};
      opts.who = who; opts.voice = speech.voiceFor(who, lang); opts.pitch = pr.pitch || 1; opts.rate = pr.rate || 1;
      speech.speak(text, opts);
    },
    /** Pause a recording where it is (true), to go on with resume(); the browser's own voice can only stop. */
    pause: function () {
      if (!current || !current.item.clip || paused) return false;
      try { player.pause(); } catch (e) { return false; }
      paused = true; return true;
    },
    resume: function () {
      if (!paused || !current) return false;
      paused = false; var pr = player.play(); if (pr && pr.catch) pr.catch(function () { if (player.onerror) player.onerror(); });
      return true;
    },
    stop: function () {
      halt();
      if (speech.speaking) { speech.speaking = false; speech._emit(); }
    }
  };
  if (root.document) loadClips();
  if (synth && typeof synth.addEventListener === 'function') {
    synth.addEventListener('voiceschanged', function () { speech._emit(); /* voices load lazily; the settings list refreshes */ });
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
