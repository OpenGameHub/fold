// Run: node --test test/*.test.js
// Every shipped level must be beatable by replaying its stored solution through the real rules.
const test = require('node:test'), assert = require('node:assert');

test('fold: levels solve, clashes block', () => {
  const R = require('../src/rules.js'), L = require('../src/levels.js');
  assert.strictEqual(L.length, 30);
  for (const l of L) {
    let s = R.parse(l.sheet);
    for (const [a, k] of l.line) { assert.strictEqual(R.status(s), 'play'); const r = R.fold(s, a, k); assert.ok(r.ok); s = r.state; }
    assert.strictEqual(R.status(s), 'won');
    for (s = R.parse(l.sheet); !R.isClear(s);) { const m = R.solve(s); assert.ok(m); s = R.fold(s, m[0], m[1]).state; }
  }
  assert.strictEqual(R.solve(R.parse('12')), null, 'a lost sheet has no hint');
  assert.deepStrictEqual(R.fold(R.parse('12'), 'x', 1), { ok: false, clash: [0, 1] });
  assert.deepStrictEqual(R.fold(R.parse('1023'), 'x', 1).state, { w: 3, h: 1, cells: [1, 2, 3] });
});
