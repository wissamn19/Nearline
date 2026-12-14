// Runs the same checks as Test.html, without a browser, so GitHub can run them on every push.
// Run locally from the repo root:  node --test tests/*.test.mjs
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import test from 'node:test';
import assert from 'node:assert/strict';

// Load the same scripts the page loads, in the same order.
const ctx = vm.createContext({ TextEncoder, console });
for (const file of ['ml/model.js', 'classifier.js', 'ml/golden.js']) {
  vm.runInContext(readFileSync(file, 'utf8'), ctx, { filename: file });
}
const run = (code) => vm.runInContext(code, ctx);

test('landing and app pages load the model from ml/', () => {
  for (const file of ['index.html', 'app.html']) {
    const html = readFileSync(file, 'utf8');
    assert.match(html, /<script src="ml\/model\.js"><\/script>/);
  }
});

const bytes = (s) => new TextEncoder().encode(s);
const sum = (v) => v.reduce((a, b) => a + b, 0);
const checksum = (v) => v.reduce((s, c, i) => s + i * c, 0);

test('fnv1a matches the standard test vectors', () => {
  assert.equal(ctx.fnv1a(bytes('')), 0x811C9DC5);
  assert.equal(ctx.fnv1a(bytes('a')), 0xE40C292C);
  assert.equal(ctx.fnv1a(bytes('foobar')), 0xBF9CF968);
});

test('featurize gives the same counts as Python', () => {
  const v = ctx.featurize('buy milk');
  assert.equal(v.length, 2048);
  assert.equal(sum(v), 24);
  assert.equal(checksum(v), 21941);
  assert.equal(checksum(ctx.featurize('call mom')), 28353);
  assert.equal(checksum(ctx.featurize('caf\u00e9')), 10138);
});

test('capitals and extra spaces are normalized', () => {
  assert.deepEqual(ctx.featurize('Buy  Milk '), ctx.featurize('buy milk'));
});

test('empty text gives a single n-gram', () => {
  assert.equal(sum(ctx.featurize('')), 1);
});

test('the model file has 2048 weights', () => {
  assert.equal(run('NEARLINE_MODEL.size'), 2048);
  assert.equal(run('NEARLINE_MODEL.coef.length'), 2048);
});

test('every golden case gives the same probability as Python', () => {
  const golden = run('GOLDEN');
  assert.ok(golden.length > 0);
  for (const g of golden) {
    const p = ctx.pTask(g.text);
    assert.ok(Math.abs(p - g.p) < 1e-9, `${JSON.stringify(g.text)}: js ${p}, python ${g.p}`);
  }
});
