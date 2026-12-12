const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const { webcrypto } = require('node:crypto');
const { TextEncoder } = require('node:util');

let randomValue = 123456;
const crypto = {
  subtle: webcrypto.subtle,
  getRandomValues(array) { array[0] = randomValue; return array; }
};
const context = { crypto, TextEncoder, window: {} };
vm.runInNewContext(fs.readFileSync(require('node:path').join(__dirname, '..', 'chaos-engine.js'), 'utf8'), context);
const chaos = context.window.ChaosEngine;

test('English ordinal values and reductions match the brief', () => {
  const cases = [['Jim', 32, 5], ['Wazza', 77, 5], ['Warren', 79, 7]];
  for (const [name, total, reduced] of cases) {
    const result = chaos.nameNumerology(name);
    assert.equal(result.total, total);
    assert.equal(result.reduced, reduced);
    assert.equal(result.letters.reduce((sum, item) => sum + item.value, 0), total);
  }
  assert.deepEqual(chaos.nameNumerology('').supported, false);
  assert.equal(chaos.nameNumerology('วาซซา').supported, false);
});

test('Law of Fives is accurate, bounded, and records the Warren construction', () => {
  const warren = chaos.lawOfFives(79);
  assert.equal(warren.relationship.expression, '7 − 2 = 5');
  assert.equal(warren.relationship.result, 5);
  assert.equal(warren.effort, 4);
  assert.deepEqual(Array.from(warren.attempts, item => item.level), [1, 2, 3, 4]);
  for (let n = 0; n < 10000; n += 137) {
    const result = chaos.lawOfFives(n);
    assert.ok(result.attempts.length <= 5);
    assert.ok(result.attempts.every(item => item.result === null || Number.isFinite(item.result)));
  }
});

test('SHA-256 seed is reproducible for fixed synthetic input', async () => {
  const material = { events: ['2026-12-12T00:00:00Z', 50, 100], cards: ['a', 'b', 'c'], entropy: 17 };
  assert.equal(await chaos.deriveSeed(material), await chaos.deriveSeed(material));
});

test('symbolic calculations observe cards without mutating the draw', async () => {
  const cards = [
    { id: 'major-5', name: 'The Hierophant', arcana: 'Major', number: 5, orientation: 'reversed' },
    { id: 'cups-five', name: 'Five of Cups', arcana: 'Minor', number: 5, suit: 'Cups', orientation: 'upright' },
    { id: 'wands-five', name: 'Five of Wands', arcana: 'Minor', number: 5, suit: 'Wands', orientation: 'upright' }
  ];
  const before = JSON.stringify(cards);
  const result = await chaos.createInfluences({ name: 'Jim', cards, temporal: { intervals: [5, 10] } });
  assert.equal(JSON.stringify(cards), before);
  assert.ok(result.symbolic.coincidences.some(item => item.kind === 'direct name/card'));
  assert.ok(result.symbolic.coincidences.some(item => item.kind === 'repeated rank'));
  assert.ok(result.symbolic.coincidences.some(item => item.kind === 'temporal five'));
  assert.ok(Number.isInteger(result.seed));
});

test('numerology does not call minor ranks a Major Arcana coincidence', () => {
  const name = chaos.nameNumerology('Jim');
  const matches = chaos.coincidences(name, [{ name: 'Five of Cups', arcana: 'Minor', number: 5, suit: 'Cups', orientation: 'upright' }], {});
  assert.equal(matches.some(item => item.kind === 'direct name/card'), false);
});

test("Pope Kael fixture matches the engine supplied numerical observations", () => {
  const name = chaos.nameNumerology('Pope Kael');
  assert.equal(name.total, 81);
  assert.equal(name.reduced, 9);
  assert.equal(name.reversed, 18);
  const law = chaos.lawOfFives(name.total);
  assert.equal(law.effort, 5);
  assert.equal(law.attempts.length, 5);
  assert.equal(law.relationship.method, 'divine intervention');
  const cards = [
    { name: 'Six of Swords', arcana: 'Minor', number: 6, suit: 'Swords', orientation: 'reversed' },
    { name: 'The World', arcana: 'Major', number: 21, suit: '', orientation: 'reversed' },
    { name: 'The Emperor', arcana: 'Major', number: 4, suit: '', orientation: 'upright' }
  ];
  assert.deepEqual(Array.from(chaos.coincidences(name, cards, {})), []);
  const styles = ['measured', 'wry', 'mischievous', 'philosophical', 'tender'];
  assert.equal(styles[1408143300 % 5], 'measured');
  assert.equal(styles[1408143302 % 5], 'mischievous');
  assert.equal(styles[1408143303 % 5], 'philosophical');
});
