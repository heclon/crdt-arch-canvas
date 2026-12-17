import test from 'node:test';
import assert from 'node:assert/strict';
import { Canvas, type Op } from '../src/canvas.ts';

test('the later edit wins and ties go to the larger replica id', () => {
  const a = new Canvas('a');
  const b = new Canvas('b');
  const o1 = a.set('box', 'x', 10);
  const o2 = b.set('box', 'x', 20); // same counter as o1, so replica b wins
  for (const c of [a, b]) {
    c.apply(o1);
    c.apply(o2);
  }
  assert.equal(a.snapshot().box.x, 20);
  assert.deepEqual(a.snapshot(), b.snapshot());
});

test('a delete is not undone by an older edit that arrives late', () => {
  const a = new Canvas('a');
  const b = new Canvas('b');
  const create = a.set('box', 'text', 'hello');
  b.apply(create);
  const edit = a.set('box', 'text', 'hello again');
  const del = b.remove('box');
  for (const op of [del, edit, create]) a.apply(op);
  for (const op of [create, edit, del]) b.apply(op);
  assert.deepEqual(a.visible(), []);
  assert.deepEqual(a.snapshot(), b.snapshot());
});

test('z order decides what is drawn on top', () => {
  const a = new Canvas('a');
  a.set('p', 'z', 2);
  a.set('q', 'z', 1);
  a.set('r', 'text', 'no z');
  a.remove('q');
  assert.deepEqual(a.visible(), ['r', 'p']);
});

function rng(seed: number) {
  let s = seed >>> 0;
  return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 2 ** 32);
}

test('three replicas converge when messages are shuffled and duplicated', () => {
  for (let seed = 1; seed <= 200; seed++) {
    const r = rng(seed);
    const pick = <T,>(xs: T[]) => xs[Math.floor(r() * xs.length)];
    const replicas = ['a', 'b', 'c'].map((n) => new Canvas(n));
    const all: Op[] = [];
    for (let i = 0; i < 40; i++) {
      const c = pick(replicas);
      // sometimes see another replica's ops first, so edits are concurrent or causal
      for (const op of all) if (r() < 0.2) c.apply(op);
      const id = pick(['s1', 's2', 's3', 's4']);
      all.push(r() < 0.15 ? c.remove(id) : c.set(id, pick(['x', 'y', 'text', 'z']), pick([1, 2, 3, 'u', 'v', null])));
    }
    for (const c of replicas) {
      const delivery = [...all, ...all.filter(() => r() < 0.5)]; // duplicates
      for (let i = delivery.length - 1; i > 0; i--) {
        const j = Math.floor(r() * (i + 1));
        [delivery[i], delivery[j]] = [delivery[j], delivery[i]];
      }
      for (const op of delivery) c.apply(op);
    }
    const [a, b, c] = replicas.map((x) => JSON.stringify(x.snapshot()));
    assert.equal(a, b, `seed ${seed}`);
    assert.equal(b, c, `seed ${seed}`);
    assert.deepEqual(replicas[0].visible(), replicas[2].visible());
  }
});
