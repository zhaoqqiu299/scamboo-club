/* Run: node --test tests/  — the recorded voices: the site finds each line the way tools/voice-lines.js named it */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('path');
const fs = require('fs');
const { execFileSync } = require('child_process');

globalThis.window = globalThis;
require(path.join(__dirname, '../js/services.js'));
const speech = globalThis.SB.services.speech;
const lines = JSON.parse(execFileSync(process.execPath, [path.join(__dirname, '../tools/voice-lines.js')], { maxBuffer: 1 << 26 }));
const index = JSON.parse(fs.readFileSync(path.join(__dirname, '../assets/voice/index.json'), 'utf8'));

test('the site names each line as the recording script does', () => {
  for (const x of lines) {
    assert.equal(x.file, x.lang + '/' + x.who + '/' + speech.hash(x.text.replace(/\s+/g, ' ').trim()) + '.mp3');
  }
});

test('a line is cut into sentences the same way on both sides', () => {
  assert.deepEqual(speech.sentences('Let me check the file.  Slow Snail is ready to fall for it. Here goes…'),
    ['Let me check the file.', 'Slow Snail is ready to fall for it.', 'Here goes…']);
  assert.deepEqual(speech.sentences('嗯……我拿不准，算了吧。开始！'), ['嗯……我拿不准，算了吧。', '开始！']);
});

test('every line is recorded, and every recording is a line', () => {
  const want = new Set(lines.map((x) => x.file)), have = new Set();
  for (const k of Object.keys(index)) for (const h of Object.keys(index[k])) have.add(k + '/' + h + '.mp3');
  assert.deepEqual([...want].filter((f) => !have.has(f)), [], 'not recorded');
  assert.deepEqual([...have].filter((f) => !want.has(f)), [], 'recorded but no longer said');
  for (const f of have) assert.ok(fs.existsSync(path.join(__dirname, '../assets/voice', f)), f);
});

test('the narrator and all six regulars speak all three languages', () => {
  for (const lang of ['en', 'zh', 'es']) {
    for (const who of ['narrator', 'yahooze', 'scamboo', 'sagi-sushi', 'officer-whang', 'confidence-man', 'perfect-lover-alex']) {
      assert.ok(Object.keys(index[lang + '/' + who] || {}).length > 0, lang + '/' + who);
    }
  }
});
