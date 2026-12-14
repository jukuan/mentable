/* Unit tests for the pure helpers in assets/core.js (run: npm test / node --test test/) */
const test = require('node:test');
const assert = require('node:assert');
const core = require('../assets/core.js');

test('findMatches: empty query → no results', () => {
  assert.deepStrictEqual(core.findMatches([], '  '), []);
});

test('findMatches: exact symbol floats to the top', () => {
  const res = core.findMatches(FIXTURES, 'he');
  assert.strictEqual(res[0].s, 'He');
});

test('findMatches: exact number beats everything', () => {
  const res = core.findMatches(FIXTURES, '26');
  assert.strictEqual(res[0].n, 26);
});

test('findMatches: name prefix match', () => {
  const res = core.findMatches(FIXTURES, 'сер');
  assert.ok(res.some(e => e.name === 'Сера'));
});

test('findMatches: results capped at 8', () => {
  const res = core.findMatches(FIXTURES, 'а');   // many substring hits
  assert.ok(res.length <= 8);
});

test('fmtT: null/undefined → dash', () => {
  assert.strictEqual(core.fmtT(null), '—');
  assert.strictEqual(core.fmtT(undefined), '—');
});

test('fmtT: number → °C string', () => {
  assert.strictEqual(core.fmtT(1064.18), '1064.18 °C');
  assert.strictEqual(core.fmtT(-259.16), '-259.16 °C');
});

test('formatDensity: null → dash', () => {
  assert.strictEqual(core.formatDensity({ density: null }), '—');
});

test('formatDensity: value + unit', () => {
  assert.strictEqual(
    core.formatDensity({ density: 19.3, dunit: 'g/cm³' }),
    '19.3 g/cm³');
});

test('formatDensity: prediction note appended', () => {
  assert.strictEqual(
    core.formatDensity({ density: 23.2, dunit: 'g/cm³', dnote: 'прагноз' }),
    '23.2 g/cm³ (прагноз)');
});

/* minimal dataset used by the search tests */
const FIXTURES = [
  { n: 26, s: 'Fe', name: 'Жалеза' },
  { n: 2,  s: 'He', name: 'Гелій' },
  { n: 16, s: 'S',  name: 'Сера' },
  { n: 47, s: 'Ag', name: 'Серабро' },
  { n: 79, s: 'Au', name: 'Золата' },
];
