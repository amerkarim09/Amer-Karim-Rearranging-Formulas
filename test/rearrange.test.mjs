import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const R = require('../lib.js');
const near = (a, b, tol = 1e-9) => assert.ok(Math.abs(a - b) <= tol * Math.max(1, Math.abs(b)), `${a} != ${b}`);

test('six formulas, each with its variables and targets', () => {
  const l = R.list();
  assert.equal(l.length, 6);
  for (const f of l) {
    assert.ok(f.name && f.vars.length >= 3, f.id);
    assert.ok(f.targets.length >= 1, f.id);
  }
});

test('the acceleration from a change of velocity over a time', () => {
  const r = R.solve('motion', 'a', { v: 20, u: 0, t: 4 });
  near(r.value, 5);
  assert.equal(r.text, 'a = (v - u) / t');
});

test('the time and the initial velocity from the same formula', () => {
  near(R.solve('motion', 't', { v: 20, u: 0, a: 5 }).value, 4);
  near(R.solve('motion', 'u', { v: 20, a: 5, t: 4 }).value, 0);
});

test('the speed from the kinetic energy and the mass', () => {
  near(R.solve('kinetic', 'v', { E: 100, m: 2 }).value, 10);
  near(R.solve('kinetic', 'm', { E: 100, v: 10 }).value, 2);
});

test('the gas law gives the temperature and the volume', () => {
  const t = R.solve('gas', 'T', { P: 101325, V: 0.024, n: 1 });
  near(t.value, 101325 * 0.024 / 8.314);
  near(R.solve('gas', 'V', { n: 1, T: 300, P: 101325 }).value, 8.314 * 300 / 101325);
});

test('the density formula gives the volume', () => {
  near(R.solve('density', 'V', { m: 2700, 'ρ': 2700 }).value, 1);
  near(R.solve('density', 'm', { 'ρ': 2700, V: 2 }).value, 5400);
});

test('the pendulum gives gravity and length', () => {
  const g = R.solve('pendulum', 'g', { l: 1, T: 2.006 });
  near(g.value, 4 * Math.PI * Math.PI / (2.006 * 2.006));
  near(R.solve('pendulum', 'l', { g: 9.81, T: 2.006 }).value, 9.81 * 2.006 * 2.006 / (4 * Math.PI * Math.PI));
});

test('Coulomb gives the separation', () => {
  const r = R.solve('coulomb', 'r', { q1: 1e-6, q2: 1e-6, F: 8.99e-3 });
  near(r.value, 1, 1e-6);
});

test('every solved value passes the substitution check', () => {
  const cases = [
    ['motion', 'a', { v: 20, u: 0, t: 4 }],
    ['motion', 't', { v: 20, u: 0, a: 5 }],
    ['motion', 'u', { v: 20, a: 5, t: 4 }],
    ['kinetic', 'v', { E: 100, m: 2 }],
    ['kinetic', 'm', { E: 100, v: 10 }],
    ['gas', 'T', { P: 101325, V: 0.024, n: 1 }],
    ['gas', 'n', { P: 101325, V: 0.024, T: 293 }],
    ['gas', 'V', { n: 1, T: 300, P: 101325 }],
    ['density', 'V', { m: 2700, 'ρ': 2700 }],
    ['density', 'm', { 'ρ': 2700, V: 2 }],
    ['pendulum', 'g', { l: 1, T: 2.006 }],
    ['pendulum', 'l', { g: 9.81, T: 2.006 }],
    ['coulomb', 'r', { q1: 1e-6, q2: 1e-6, F: 8.99e-3 }]
  ];
  for (const [id, target, values] of cases) {
    const solved = R.solve(id, target, values).value;
    const c = R.check(id, target, values, solved);
    assert.ok(c.agrees, `${id}/${target}: ${c.left} vs ${c.right}`);
  }
});

test('a wrong value fails the substitution check', () => {
  const c = R.check('motion', 'a', { v: 20, u: 0, t: 4 }, 4);
  assert.equal(c.agrees, false);
  near(c.difference, 4);
});

test('the refusals carry their Arabic messages', () => {
  assert.throws(() => R.solve('nope', 'a', {}), /مفيش صيغة بالاسم ده/);
  assert.throws(() => R.solve('motion', 'E', { v: 1, u: 0, t: 1 }), /مش من أهداف الصيغة/);
  assert.throws(() => R.solve('motion', 'a', { v: 20, u: 0 }), /قيمة t لازم تكون رقم/);
  assert.throws(() => R.solve('motion', 'a', { v: 20, u: 0, t: 0 }), /الزمن لازم يكون أكبر من صفر/);
  assert.throws(() => R.solve('kinetic', 'v', { E: 100, m: 0 }), /الكتلة لازم تكون أكبر من صفر/);
  assert.throws(() => R.solve('gas', 'T', { P: 1, V: 1, n: 0 }), /عدد المولات لازم يكون أكبر من صفر/);
  assert.throws(() => R.solve('coulomb', 'r', { q1: 1e-6, q2: -1e-6, F: 1 }), /حاصل ضرب الشحنتين/);
  assert.throws(() => R.check('motion', 'a', { v: 20, u: 0, t: 4 }, 'x'), /قيمة غير صالحة/);
});

test('the target list carries the rearranged form and what it needs', () => {
  const t = R.targetsOf('kinetic');
  const v = t.find((x) => x.target === 'v');
  assert.equal(v.text, 'v = √(2E / m)');
  assert.deepEqual(v.needs, ['E', 'm']);
});

test('the library loads in a bare context with no module', () => {
  const src = readFileSync(new URL('../lib.js', import.meta.url), 'utf8');
  const sandbox = { self: {} };
  sandbox.self = sandbox;
  vm.createContext(sandbox);
  vm.runInContext(src, sandbox);
  assert.equal(typeof sandbox.Rearranger.solve, 'function');
  near(sandbox.Rearranger.solve('motion', 'a', { v: 20, u: 0, t: 4 }).value, 5);
});

test('no id appears twice on the page', () => {
  const page = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const ids = [...page.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
  const seen = new Set();
  for (const id of ids) {
    assert.ok(!seen.has(id), `duplicate id ${id}`);
    seen.add(id);
  }
});

test('the page loads the same library and does not solve anything itself', () => {
  const page = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  assert.match(page, /<script src="lib\.js\?v=\d+[a-z]?"><\/script>/);
  assert.match(page, /Rearranger\.solve/);
  assert.match(page, /Rearranger\.check/);
  assert.match(page, /Rearranger\.targetsOf/);
  const inline = page.split('<script>')[1] || '';
  assert.doesNotMatch(inline, /Math\.sqrt\(2/);
});
