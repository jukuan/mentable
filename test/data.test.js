/* Integrity tests: the generated dataset, resource files, and every URL the app references.
 * These catch the classic failures: mis-ordered data (the lexicographic-sort bug),
 * stale SW precache entries, and references to missing files. Run: npm test */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.resolve(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');

/* load window.PT_DATA without a browser */
const ctx = { window: {} };
vm.runInNewContext(read('assets/pwa-data.js'), ctx);
const DATA = ctx.window.PT_DATA;

test('dataset: 118 elements, one per atomic number, in order', () => {
  assert.strictEqual(DATA.length, 118);
  DATA.forEach((e, i) => assert.strictEqual(e.n, i + 1, `index ${i} must be element ${i + 1}`));
});

test('dataset: required fields present on every element', () => {
  for (const e of DATA) {
    for (const k of ['n', 's', 'name', 'mass', 'bg', 'fg', 'col', 'row', 'type', 'period', 'model']) {
      assert.ok(e[k] !== undefined && e[k] !== '', `#${e.n} missing ${k}`);
    }
    assert.ok(Array.isArray(e.shells) && e.shells.length > 0, `#${e.n} shells`);
  }
});

test('dataset: grid positions within the 18-column layout', () => {
  for (const e of DATA) {
    assert.ok(e.col >= 1 && e.col <= 18, `#${e.n} col`);
    assert.ok([2, 3, 4, 5, 6, 7, 8, 10, 11].includes(e.row), `#${e.n} row ${e.row}`);
  }
});

test('dataset: models are unique and well-formed', () => {
  const models = new Set(DATA.map(e => e.model));
  assert.strictEqual(models.size, 118);
  for (const m of models) assert.match(m, /^element_\d{3}_[a-z]+$/);
});

test('dataset: every glb and usdz file exists on disk', () => {
  for (const e of DATA) {
    for (const ext of ['glb', 'usdz']) {
      const p = path.join('resources', e.model, `${e.model}.${ext}`);
      assert.ok(fs.existsSync(path.join(ROOT, p)), `missing ${p}`);
    }
  }
});

test('dataset: colors are from the known palette', () => {
  const ok = new Set([
    'hsl(191,100%,92%)', 'hsl(0,100%,95%)', 'hsl(271,84%,95%)',
    'hsl(151,74%,91%)', 'hsl(46,94%,94%)', 'hsl(215,100%,94%)',
    'hsl(350,100%,95%)', 'hsl(316,100%,94%)', 'hsl(203,100%,94%)',
    'hsl(25,100%,92%)', 'hsl(240,7%,91%)',
  ]);
  for (const e of DATA) assert.ok(ok.has(e.bg), `#${e.n} bg ${e.bg}`);
});

test('sw.js: every precached file exists', () => {
  const sw = read('sw.js');
  const m = /const PRECACHE = \[([\s\S]*?)\];/.exec(sw);
  assert.ok(m, 'PRECACHE list found');
  const entries = [...m[1].matchAll(/'([^']+)'/g)].map(x => x[1]);
  assert.ok(entries.length >= 8, 'precache has shell files');
  for (const p of entries) {
    assert.ok(fs.existsSync(path.join(ROOT, p)), `stale precache entry: ${p}`);
  }
});

test('index.html: every referenced local asset exists', () => {
  const html = read('index.html');
  const refs = [...html.matchAll(/(?:src|href)="(\.\/[^"]+)"/g)].map(x => x[1]);
  assert.ok(refs.length >= 5, 'found asset references');
  for (const p of refs) {
    assert.ok(fs.existsSync(path.join(ROOT, p)), `broken reference: ${p}`);
  }
});

test('manifest: referenced files exist', () => {
  const man = JSON.parse(read('pwa.webmanifest'));
  assert.ok(fs.existsSync(path.join(ROOT, man.start_url.replace('./', ''))), 'start_url');
  for (const icon of man.icons) {
    assert.ok(fs.existsSync(path.join(ROOT, icon.src)), `icon ${icon.src}`);
  }
});
