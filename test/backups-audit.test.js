// Audit of what a failed save does to the live save and to each backup generation, and of compatibility.
// The guarantees are written at the top of src/systems/saves.js.

import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

import { createGame, loadState, serialize } from '../src/systems/game.js';
import { KEYS, SHIFT_VERSION, readSlot, restoreBackup, writeSlot } from '../src/systems/saves.js';
import { roundTrip } from './busy-game.js';
import { Store, snapshot } from './store.js';

const KEY = KEYS.quick;
const MIN = 60000;
const base = roundTrip(serialize(createGame(7)));
const shiftAt = (n, bulk = 0) => ({ ...base, time: n, events: bulk ? [{ id: 1, text: 'x'.repeat(bulk), kind: 'info', t: 0 }] : [] });
const timeOf = (store, key) => JSON.parse(store.getItem(key)).shift.time;
const put = (store, n, at, bulk = 0) => writeSlot(store, KEY, { kind: 'quick', shift: shiftAt(n, bulk) }, { now: at });
const gensOf = (store) => [1, 2, 3].map((g) => (store.m.has(`${KEY}.gen${g}`) ? timeOf(store, `${KEY}.gen${g}`) : null));

/** live = save 4, gen1 = 3, gen2 = 2, gen3 = 1 */
const full = () => {
  const store = new Store();
  for (let i = 1; i <= 4; i++) assert.ok(put(store, i, i * 3 * MIN).ok);
  return store;
};

test('1a quota exhausted: the live save and every generation are byte for byte unchanged and still recoverable', () => {
  const s = full();
  s.cap = s.size() + 200; // no room for anything bigger
  const before = snapshot(s);
  const r = put(s, 5, 15 * MIN, 400000);
  assert.deepEqual([r.ok, r.reason], [false, 'quota']);
  assert.deepEqual(snapshot(s), before, 'not one byte of any slot changed');
  assert.deepEqual(gensOf(s), [3, 2, 1]);
  for (const g of [1, 2, 3]) {
    const t = new Store();
    t.m = new Map(s.m);
    assert.equal(restoreBackup(t, `${KEY}.gen${g}`).ok, true, `gen${g} restores`);
  }
  assert.equal(readSlot(s, KEY).status, 'ok');
});

test('1b a save that fits only if older backups go: it succeeds, gen3 goes first, gen1 and the other backups stay', () => {
  const s = full();
  s.m.set(`${KEY}.prev`, s.m.get(KEY));
  s.m.set(`${KEY}.bak`, s.m.get(KEY));
  s.m.set(`${KEY}.corrupt`, 'damaged text');
  const one = s.m.get(KEY).length;
  s.cap = s.size() + Math.floor(one * 0.5);
  const r = put(s, 5, 15 * MIN, Math.floor(1.2 * one));
  assert.equal(r.ok, true, r.error);
  assert.ok(r.freed.includes('gen3'), 'the oldest generation went first');
  assert.equal(timeOf(s, KEY), 5);
  for (const k of ['.prev', '.bak', '.corrupt']) assert.ok(s.m.has(KEY + k), `${k} was never given up`);
});

test('1c the career backup, the pre-0.18 backup and the damaged-save copy are never deleted to make room', () => {
  const s = new Store();
  assert.ok(put(s, 1, 3 * MIN).ok);
  s.m.set(`${KEY}.prev`, 'p'.repeat(3000));
  s.m.set(`${KEY}.bak`, 'b'.repeat(3000));
  s.m.set(`${KEY}.corrupt`, 'c'.repeat(3000));
  s.cap = s.size() + 100;
  const before = snapshot(s);
  const r = put(s, 2, 6 * MIN, 20000);
  assert.equal(r.ok, false);
  assert.deepEqual(snapshot(s), before);
});

test('1d rotation never destroys the only other copy: a failed save leaves two saves as two saves', () => {
  const s = new Store();
  put(s, 1, 3 * MIN);
  put(s, 2, 6 * MIN); // live = 2, gen1 = 1
  const before = snapshot(s);
  s.truncate = KEY; // the browser stores half of the next write
  const r = put(s, 3, 9 * MIN);
  assert.deepEqual([r.ok, r.reason], [false, 'verify']);
  assert.deepEqual(snapshot(s), before, 'nothing was rotated by a failed save');
});

test('1e backups are rotated only after the new live save was written and read back', () => {
  const s = new Store();
  put(s, 1, 3 * MIN);
  const order = [];
  const set = s.setItem.bind(s);
  s.setItem = (k, v) => { order.push(k.replace(KEY, '')); set(k, v); };
  assert.ok(put(s, 2, 6 * MIN).ok);
  assert.deepEqual(order, ['.undo', '', '.gen1'], 'the journal, then the live save, then the backup copy');
  assert.equal(s.m.has(`${KEY}.undo`), false, 'and the journal is closed at the end');
});

test('1f a damaged live save is never copied over a good backup', () => {
  const s = new Store();
  put(s, 1, 3 * MIN);
  put(s, 2, 6 * MIN);
  const good = s.m.get(`${KEY}.gen1`);
  s.m.set(KEY, s.m.get(KEY).slice(0, 200)); // the live save is damaged
  assert.ok(put(s, 3, 9 * MIN).ok);
  assert.equal(s.m.get(`${KEY}.gen1`), good, 'gen1 is still the good save, not the damaged text');
  assert.equal(timeOf(s, KEY), 3);
});

test('1g getItem throws while the write is read back: the write is not trusted and the previous save is put back', () => {
  const s = new Store();
  put(s, 1, 3 * MIN);
  const live = s.m.get(KEY);
  const before = snapshot(s);
  const get = s.getItem.bind(s);
  const set = s.setItem.bind(s);
  let armed = false;
  s.setItem = (k, v) => { set(k, v); if (k === KEY && v !== live) armed = true; };
  s.getItem = (k) => { if (armed && k === KEY) { armed = false; throw new Error('read blocked'); } return get(k); };
  const r = put(s, 2, 6 * MIN);
  assert.deepEqual([r.ok, r.reason], [false, 'verify']);
  assert.deepEqual(snapshot(s), before, 'the live slot holds the previous save again and nothing else moved');
});

test('1h a failed verification on an empty slot leaves the slot empty', () => {
  const s = new Store();
  s.truncate = KEY;
  const r = put(s, 1, 0);
  assert.deepEqual([r.ok, r.reason], [false, 'verify']);
  assert.equal(s.m.has(KEY), false, 'no unchecked text is left as the live save');
  assert.equal(readSlot(s, KEY).status, 'none');

  const t = new Store();
  const get = t.getItem.bind(t);
  const set = t.setItem.bind(t);
  let written = false;
  t.setItem = (k, v) => { set(k, v); written = true; };
  t.getItem = (k) => { if (written && k === KEY) throw new Error('no'); return get(k); };
  assert.equal(put(t, 1, 0).reason, 'verify');
  assert.equal(t.m.has(KEY), false);
});

test('1i if even the repair write is refused, the generations are untouched and the previous save survives in the journal', () => {
  const s = new Store();
  put(s, 1, 3 * MIN);
  put(s, 2, 6 * MIN); // live 2, gen1 1
  const gen1 = s.m.get(`${KEY}.gen1`);
  s.truncate = KEY;
  const set = s.setItem.bind(s);
  let writes = 0;
  s.setItem = (k, v) => { if (k === KEY && ++writes > 1) throw new Error('refused'); set(k, v); };
  const r = put(s, 3, 9 * MIN);
  assert.equal(r.reason, 'verify');
  assert.equal(s.m.get(`${KEY}.gen1`), gen1);
  const read = readSlot(s, KEY);
  assert.ok(['ok', 'migrated'].includes(read.status), 'the damaged live text falls back to the newest readable copy');
  assert.equal(read.recoveredFrom, `${KEY}.undo`);
  assert.equal(read.shift.time, 2, 'the save that was being replaced, not an older one');
});

// ---------------------------------------------------------------- compatibility ---

test('3a a newer save is never overwritten, shuffled into the backups or deleted to make room (every way it can be newer)', () => {
  for (const mutate of [
    (e) => { e.format = 4; },
    (e) => { e.shift.version = SHIFT_VERSION + 1; },
    (e) => { e.version = SHIFT_VERSION + 5; },
  ]) {
    const s = new Store();
    put(s, 1, 0);
    const env = JSON.parse(s.m.get(KEY));
    mutate(env);
    s.m.set(KEY, JSON.stringify(env));
    s.cap = s.size() + 50;
    const before = snapshot(s);
    const r = put(s, 2, 10 * MIN);
    assert.deepEqual([r.ok, r.reason], [false, 'newer']);
    assert.deepEqual(snapshot(s), before);
    assert.equal(readSlot(s, KEY).status, 'newer');
  }
});

test('3a a newer save is judged by its own rules: a checksum this build cannot understand does not make it "corrupt"', () => {
  const s = new Store();
  put(s, 1, 0);
  put(s, 2, 3 * MIN); // there is an older generation that must NOT be loaded instead
  const env = JSON.parse(s.m.get(KEY));
  env.shift.version = SHIFT_VERSION + 1;
  env.check = { sum: 'from-a-newer-build', lists: 99 };
  s.m.set(KEY, JSON.stringify(env));
  const r = readSlot(s, KEY);
  assert.equal(r.status, 'newer');
  assert.equal(r.recoveredFrom, undefined);
  assert.equal(s.m.has(`${KEY}.corrupt`), false);
});

test('3b the genuine 0.9 save stays intact byte for byte through migration, re-save, further saves and a full browser', () => {
  const text = fs.readFileSync(new URL('./fixtures/legacy/v0.9.0-quick.json', import.meta.url), 'utf8');
  const s = new Store();
  s.m.set(KEY, text);
  const read = readSlot(s, KEY);
  assert.equal(read.status, 'migrated');
  const state = loadState(read.shift);
  for (let i = 1; i <= 4; i++) assert.ok(writeSlot(s, KEY, { kind: 'quick', shift: serialize(state) }, { now: i * 3 * MIN }).ok);
  assert.equal(s.m.get(`${KEY}.bak`), text, 'the 0.9 save is still there, byte for byte');
  s.cap = s.size() + 20;
  const bulky = { ...serialize(state), events: [{ id: 1, text: 'x'.repeat(50000), kind: 'info', t: 0 }] };
  assert.equal(writeSlot(s, KEY, { kind: 'quick', shift: bulky }, { now: 30 * MIN }).ok, false);
  assert.equal(s.m.get(`${KEY}.bak`), text, 'and a full browser did not delete it');
});
