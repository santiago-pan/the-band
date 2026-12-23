import test from 'node:test';
import assert from 'node:assert/strict';
import { around, reach, ring } from '../src/motion.js';

const rest = { x: 0, y: 0, o: 0 };
const list = [{ t: 1, x: 10, y: 5, o: 0 }, { t: 2, x: 20, y: 5, o: 0 }, { t: 8, x: 30, y: 5, o: 0 }];

test('a hand is on its target exactly on the beat', () => {
  for (const e of list) { const h = reach(list, e.t, 40, rest); assert.ok(Math.abs(h.x - e.x) < 1e-6 && Math.abs(h.lift) < 1e-6, JSON.stringify(h)); }
});

test('a hand never jumps', () => {
  let was = reach(list, 0, 40, rest);
  for (let t = 0.01; t < 12; t += 0.01) { const h = reach(list, t, 40, rest); assert.ok(Math.abs(h.x - was.x) < 2 && Math.abs(h.lift - was.lift) < 6, `jump at ${t}`); was = h; }
});

test('a hand rests before, between and after its notes', () => {
  for (const t of [0, 5, 12]) assert.deepEqual(reach(list, t, 40, rest), { x: 0, y: 0, o: 0, lift: 0 });
});

test('nothing rings before the first note', () => {
  assert.equal(ring(list, 0, 5), 0);
  assert.equal(around(list, 0).prev, undefined);
});
