// Every line the site plays as a recorded voice, in English, Chinese and Spanish, and the file each one is saved in.
//
//   node tools/voice-lines.js > voice-lines.json        then   python3 tools/voice-record.py voice-lines.json
//
// Who says what:
//   narrator  "Why it matters" on the club's TV, and what you hear after you answer a scam call
//   the six regulars, each in a voice of their own: their catchphrase, every line of their scam call, the scam they
//   pitch at the table for each Victim Card, and the short things they say while they play (their two asides,
//   "my Defense Card stops this!", "I'll pass", "{victim} falls for {tactics}.", "Then {victim} is mine next turn."
//   and the fixed sentences of their other thoughts). What changes with the chips in play ("I'll take 2 Fear.") is not
//   recorded: at the table the regulars say only what they have recorded, and the rest stays in their speech bubble.
//
// A line is found again on the site by its text: js/services.js (speech.clipFor) cuts a text into sentences the same
// way as sentences() here, and hashes each with fnv(). Change a text and its recording is simply not found until the
// line is recorded again (the browser's own voice reads it meanwhile).
'use strict';
const path = require('path');
globalThis.window = globalThis;
for (const f of ['i18n.js', 'core/data.js', 'i18n-club.js', 'i18n-v3.js', 'club/content.js']) require(path.join(__dirname, '../js', f));
const { i18n, data: D, clubContent: C } = globalThis.SB;

// the same two helpers as in js/services.js
function norm(s) { return String(s).replace(/\s+/g, ' ').trim(); }
function sentences(s) { return (norm(s).match(/[^.!?。！？;；]+[.!?。！？;；]*["”’」]?\s*/g) || [norm(s)]).map(norm).filter(Boolean); }
function fnv(s) { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return h.toString(16).padStart(8, '0'); }

const out = [], seen = new Set();
function add(lang, who, text) {
  text = norm(text); if (!text) return;
  const key = lang + '|' + who + '|' + text; if (seen.has(key)) return; seen.add(key);
  out.push({ lang, who, text, file: lang + '/' + who + '/' + fnv(text) + '.mp3' });
}
// the parts of a sentence pattern that never change ("{victim} is ready to fall for it. Here goes…" → "Here goes…")
function fixed(template) { return sentences(template.replace(/\{[a-z]+\}/g, '\u0001')).filter((x) => x.indexOf('\u0001') < 0); }

for (const lang of ['en', 'zh', 'es']) {
  i18n.setLang(lang);
  const t = i18n.t, L = (o) => i18n.L(o);
  for (const k of ['tv.s1', 'tv.s2', 'tv.s3', 'tv.s4', 'tv.s5', 'tv.s6']) add(lang, 'narrator', t(k));
  for (const c of C.CALLS) for (const ch of c.choices) add(lang, 'narrator', L(ch.reply));
  const tactics = (ids) => i18n.list(ids.map((k) => L(D.tactic[k].name)));
  for (const s of D.SCAMMERS) {
    const who = s.id;
    add(lang, who, L(s.quote));
    for (const c of C.CALLS.filter((c) => c.who === who)) for (const ln of c.lines) add(lang, who, L(ln.text));
    for (const k of ['fl.' + who + '.1', 'fl.' + who + '.2']) if (i18n.dict.en[k]) add(lang, who, t(k));
    for (const k of ['th.defYes', 'th.defMiss', 'th.pass']) add(lang, who, t(k));
    for (const k of ['th.attempt', 'th.collectAny', 'th.return']) for (const x of fixed(i18n.dict[lang][k] || i18n.dict.en[k])) add(lang, who, x);
    for (const v of D.VICTIMS) {
      const p = { victim: L(v.name), tactics: tactics(Object.keys(v.needs)), needs: tactics(Object.keys(v.needs)), because: L(v.because) };
      add(lang, who, t('pitch.scam', p));
      for (const x of sentences(t('th.collect', p) + ' ' + t('th.next', p))) add(lang, who, x);   // "Slow Snail falls for Urgency." "Then Slow Snail is mine next turn."
    }
  }
}
process.stdout.write(JSON.stringify(out, null, 0).replace(/\},\{/g, '},\n{') + '\n');
