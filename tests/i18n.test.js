/* Run: node --test tests/  — every interface text exists in English, Chinese and Spanish, with the same {placeholders} */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('path');

globalThis.window = globalThis;   // the text files attach to window, as in the browser
for (const f of ['i18n.js', 'core/data.js', 'i18n-club.js', 'i18n-v3.js', 'notes.js']) require(path.join(__dirname, '../js', f));
const { i18n } = globalThis.SB;
const holes = (s) => (String(s).match(/\{\w+\}/g) || []).sort().join(',');

for (const lang of ['zh', 'es']) {
  test('every English text has a ' + lang + ' version with the same placeholders', () => {
    const en = i18n.dict.en, other = i18n.dict[lang];
    // 'x1' is the singular form of 'x' ("1 point"); Chinese has no singular, so it may leave those out
    const singular = (k) => k.endsWith('1') && k.slice(0, -1) in en;
    const missing = Object.keys(en).filter((k) => !(k in other) && !(lang === 'zh' && singular(k)));
    assert.deepEqual(missing, [], 'missing in ' + lang);
    const bad = Object.keys(en).filter((k) => k in other && holes(en[k]) !== holes(other[k]));
    assert.deepEqual(bad, [], 'placeholders differ in ' + lang);
  });
}

test('the design notes have the same sections in every language', () => {
  const ids = (d) => d.sections.map((s) => s.id).join(',');
  assert.equal(ids(globalThis.SB.notes.zh), ids(globalThis.SB.notes.en));
  assert.equal(ids(globalThis.SB.notes.es), ids(globalThis.SB.notes.en));
});

test('Spanish falls back to English only where nothing is written', () => {
  i18n.setLang('es');
  assert.equal(i18n.pick('a', 'b', 'c'), 'c');
  assert.equal(i18n.pick('a', 'b'), 'a');
  assert.equal(i18n.L({ en: 'a', zh: 'b' }), 'a');
  assert.equal(i18n.L(globalThis.SB.data.tactic.urgency.name), 'Urgencia');
  assert.equal(i18n.list(['A', 'B', 'C']), 'A, B y C');
  i18n.setLang('en');
});
