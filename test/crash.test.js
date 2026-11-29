// Interrupted saves. A "crash" kills the process right after the nth storage mutation (setItem or removeItem):
// from then on every storage call throws, so nothing else can change. A fresh reader (a new Store over the same
// data) then recovers. What these tests prove, and what they cannot, is written at the top of src/systems/saves.js.

import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

import { createGame, serialize } from '../src/systems/game.js';
import { KEYS, inspectRaw, readSlot, writeSlot } from '../src/systems/saves.js';
import { roundTrip } from './busy-game.js';
import { Store, snapshot } from './store.js';

const KEY = KEYS.quick;
const MIN = 60000;
const base = roundTrip(serialize(createGame(7)));
const shiftAt = (n, bulk = 0) => ({ ...base, time: n, events: bulk ? [{ id: 1, text: 'x'.repeat(bulk), kind: 'info', t: 0 }] : [] });
const put = (store, n, at, bulk = 0) => writeSlot(store, KEY, { kind: 'quick', shift: shiftAt(n, bulk) }, { now: at });
const legacy = fs.readFileSync(new URL('./fixtures/legacy/v0.9.0-quick.json', import.meta.url), 'utf8');
const legacyTime = Math.round(JSON.parse(legacy).time);

/** A store that dies right after its nth mutation (optionally leaving that write torn: half of its text). */
class CrashStore extends Store {
  constructor(opts) {
    super(opts);
    Object.assign(this, { mutations: 0, crashAt: null, torn: false, dead: false });
  }

  alive() { if (this.dead) throw new Error('the process is gone'); }

  getItem(k) { this.alive(); return super.getItem(k); }

  setItem(k, v) {
    this.alive();
    this.mutations++;
    const crash = this.mutations === this.crashAt;
    try {
      super.setItem(k, crash && this.torn ? v.slice(0, Math.floor(v.length / 2)) : v); // a full browser still refuses it
    } finally {
      if (crash) this.dead = true;
    }
  }

  removeItem(k) {
    this.alive();
    this.mutations++;
    super.removeItem(k);
    if (this.mutations === this.crashAt) this.dead = true;
  }
}

/** A new process looking at what the old one left. */
const fresh = (store) => { const s = new Store({ cap: store.cap }); s.m = new Map(store.m); return s; };

const timeOfRaw = (raw) => {
  const v = JSON.parse(raw);
  return Math.round((v.shift ?? v).time);
};
const SUFFIXES = ['', '.undo', '.gen1', '.gen2', '.gen3'];
/** The times of every copy in the slot that reads. */
function copies(store) {
  const out = {};
  for (const sfx of SUFFIXES) {
    const raw = store.m.get(KEY + sfx);
    if (raw == null) continue;
    const info = inspectRaw(raw);
    if (info.status === 'ok' || info.status === 'migrated') out[sfx || 'live'] = timeOfRaw(raw);
  }
  return out;
}
const times = (store) => new Set(Object.values(copies(store)));

/** The situations a save can begin in. `act` is the save that gets interrupted. */
const SCENARIOS = {
  'an empty slot': () => {
    const store = new CrashStore();
    return { store, previous: null, keep: [], act: (s) => put(s, 10, 10 * MIN) };
  },
  'a live save and nothing else': () => {
    const store = new CrashStore();
    put(store, 1, 3 * MIN);
    return { store, previous: 1, keep: [], act: (s) => put(s, 10, 10 * MIN) };
  },
  'a live save and one backup': () => {
    const store = new CrashStore();
    put(store, 1, 3 * MIN);
    put(store, 2, 6 * MIN);
    return { store, previous: 2, keep: [1], act: (s) => put(s, 10, 10 * MIN) };
  },
  'a live save and three backups': () => {
    const store = new CrashStore();
    for (let i = 1; i <= 4; i++) put(store, i, i * 3 * MIN);
    return { store, previous: 4, keep: [3, 2], act: (s) => put(s, 10, 20 * MIN) };
  },
  'a save that arrives less than two minutes after the last (no rotation due)': () => {
    const store = new CrashStore();
    for (let i = 1; i <= 3; i++) put(store, i, i * 3 * MIN);
    return { store, previous: 3, keep: [2], act: (s) => put(s, 10, 9 * MIN + 30000) };
  },
  'a full browser (older backups are given up to make room)': () => {
    const store = new CrashStore();
    for (let i = 1; i <= 4; i++) put(store, i, i * 3 * MIN);
    const one = store.m.get(KEY).length;
    store.cap = store.size() + Math.floor(one * 0.5);
    return { store, previous: 4, keep: [3], act: (s) => put(s, 10, 20 * MIN, Math.floor(one * 1.2)) };
  },
  'the genuine 0.9 save as the live save': () => {
    const store = new CrashStore();
    store.m.set(KEY, legacy);
    return { store, previous: legacyTime, keep: [], legacyBak: true, act: (s) => put(s, 10, 10 * MIN) };
  },
};

/** How many storage mutations the uninterrupted save makes. */
const mutationsOf = (build) => {
  const { store, act } = build();
  store.mutations = 0;
  act(store);
  return store.mutations;
};

for (const [name, build] of Object.entries(SCENARIOS)) {
  test(`crash at every storage mutation, whole or torn: ${name}`, () => {
    const total = mutationsOf(build);
    assert.ok(total >= 1);
    let runs = 0;
    for (const torn of [false, true]) {
      for (let n = 1; n <= total; n++) {
        const { store, previous, keep, legacyBak, act } = build();
        const before = snapshot(store);
        store.mutations = 0;
        Object.assign(store, { crashAt: n, torn });
        act(store);
        runs++;
        const where = `${name}; crash after mutation ${n} of ${total}${torn ? ' (torn)' : ''}`;

        const reader = fresh(store);
        const got = readSlot(reader, KEY);
        if (previous == null) {
          // Nothing existed before: the new save is there, or the first write itself was torn (nothing was lost).
          assert.ok(['ok', 'none', 'corrupt'].includes(got.status), where);
          if (got.status === 'ok') assert.equal(got.shift.time, 10, where);
          continue;
        }
        // The guarantee: a save that existed, or the new one, is readable. The one place it degrades: a browser so
        // full that the journal and the new save do not both fit, AND a write that is torn. Then the live save
        // does not read and what is recovered is the newest backup.
        const tight = name.startsWith('a full browser');
        assert.ok(['ok', 'migrated'].includes(got.status), `${where}: ${got.status}`);
        const allowed = [previous, 10, ...(tight && torn ? keep : [])];
        assert.ok(allowed.includes(Math.round(got.shift.time)), `${where}: loaded ${got.shift.time}`);

        // The stronger property of the journal: the previous save is never lost (it is live, the journal or a backup)...
        const afterRead = copies(reader);
        const present = new Set(Object.values(afterRead));
        const journalCouldRun = !tight; // with no room for the journal the previous save may be replaced outright
        if (journalCouldRun) assert.ok(present.has(previous), `${where}: the previous save is gone: ${JSON.stringify(afterRead)}`);
        else if (!torn) assert.ok(present.has(previous) || present.has(10), `${where}: neither the previous nor the new save: ${JSON.stringify(afterRead)}`);
        // ...and the backups that were not being shifted out are still there
        for (const t of keep) assert.ok(present.has(t), `${where}: backup ${t} is gone: ${JSON.stringify(afterRead)}`);
        if (legacyBak && !torn) assert.equal(reader.m.get(`${KEY}.bak`), legacy, `${where}: the 0.9 backup changed`);
        assert.ok(!(`${KEY}.corrupt` in snapshot(reader)) || torn, `${where}: damage that was not torn`);

        // Recovery is deterministic: settling again changes nothing, and any order of reader and writer ends well.
        const once = snapshot(reader);
        readSlot(reader, KEY);
        assert.deepEqual(snapshot(reader), once, `${where}: recovery is not stable`);
        const writer = fresh(store);
        const w = put(writer, 99, 40 * MIN);
        assert.equal(w.ok, true, `${where}: a save after the interruption failed (${w.error})`);
        assert.equal(readSlot(writer, KEY).shift.time, 99);
        if (!tight) assert.equal(writer.m.has(`${KEY}.undo`), false, `${where}: a journal was left behind`);
        if (legacyBak) assert.equal(writer.m.get(`${KEY}.bak`), legacy, `${where}: the 0.9 backup is not whole after the next save`);
        const afterWrite = times(writer);
        assert.ok(afterWrite.has(99) && (afterWrite.has(previous) || afterWrite.has(10) || tight), `${where}: ${[...afterWrite]}`);
        // nothing that was not a backup of ours was touched
        for (const k of [`${KEY}.prev`, `${KEY}.bak`]) {
          if (k in before) assert.equal(writer.m.get(k), before[k], `${where}: ${k} changed`);
        }
      }
    }
    assert.equal(runs, total * 2);
  });
}

test('a newer save is untouched: the save makes no storage mutation at all, so no interruption can hurt it', () => {
  const store = new CrashStore();
  put(store, 1, 0);
  const env = JSON.parse(store.m.get(KEY));
  env.shift.version = 99;
  store.m.set(KEY, JSON.stringify(env));
  const before = snapshot(store);
  store.mutations = 0;
  const r = put(store, 2, 10 * MIN);
  assert.equal(r.reason, 'newer');
  assert.equal(store.mutations, 0);
  assert.deepEqual(snapshot(store), before);
});

test('the same crash always leaves the same storage, and recovery from it is the same (deterministic)', () => {
  const build = SCENARIOS['a live save and three backups'];
  const total = mutationsOf(build);
  for (let n = 1; n <= total; n++) {
    const outcomes = [0, 1].map(() => {
      const { store, act } = build();
      store.mutations = 0;
      store.crashAt = n;
      act(store);
      const left = snapshot(store);
      const reader = fresh(store);
      readSlot(reader, KEY);
      return { left, recovered: snapshot(reader) };
    });
    assert.deepEqual(outcomes[0], outcomes[1], `crash ${n}`);
  }
});

test('what a crash leaves, step by step (the journal protocol as the tests see it)', () => {
  const { store, act } = SCENARIOS['a live save and one backup']();
  const log = [];
  const set = store.setItem.bind(store);
  const del = store.removeItem.bind(store);
  store.setItem = (k, v) => { log.push(`set ${k.replace(KEY, '') || 'live'}`); set(k, v); };
  store.removeItem = (k) => { log.push(`remove ${k.replace(KEY, '')}`); del(k); };
  act(store);
  assert.deepEqual(log, ['set .undo', 'set live', 'set .gen2', 'set .gen1', 'remove .undo']);
});

test('a leftover journal next to a live save that reads is finished or dropped, never kept forever', () => {
  const store = new Store();
  for (let i = 1; i <= 3; i++) put(store, i, i * 3 * MIN);
  store.m.set(`${KEY}.undo`, store.m.get(`${KEY}.gen1`)); // a duplicate of a backup
  readSlot(store, KEY);
  assert.equal(store.m.has(`${KEY}.undo`), false);
  // a journal holding a save that is not yet a backup, and a backup is due: it is finished into gen1
  const s2 = new Store();
  put(s2, 1, 3 * MIN);
  put(s2, 2, 6 * MIN);
  const newest = s2.m.get(KEY);
  put(s2, 3, 9 * MIN);
  s2.m.set(`${KEY}.undo`, newest);
  s2.m.set(`${KEY}.gen1`, s2.m.get(`${KEY}.gen2`) ?? s2.m.get(`${KEY}.gen1`));
  readSlot(s2, KEY);
  assert.equal(s2.m.has(`${KEY}.undo`), false);
  assert.ok([...times(s2)].includes(2));
});

test('a damaged journal is dropped, and a journal beside a damaged live save is kept as the first place to look', () => {
  const store = new Store();
  put(store, 1, 3 * MIN);
  put(store, 2, 6 * MIN);
  store.m.set(`${KEY}.undo`, store.m.get(KEY).slice(0, 100));
  readSlot(store, KEY);
  assert.equal(store.m.has(`${KEY}.undo`), false, 'a torn journal is dropped');

  const s2 = new Store();
  put(s2, 1, 3 * MIN);
  put(s2, 2, 6 * MIN);
  s2.m.set(`${KEY}.undo`, s2.m.get(KEY)); // the previous save
  s2.m.set(KEY, s2.m.get(KEY).slice(0, 100)); // and the live one is torn
  const r = readSlot(s2, KEY);
  assert.equal(r.recoveredFrom, `${KEY}.undo`);
  assert.equal(s2.m.has(`${KEY}.undo`), true, 'a reader does not consume it');
  const w = put(s2, 3, 20 * MIN);
  assert.ok(w.ok);
  assert.ok(times(s2).has(2), 'the writer kept it as a backup before replacing the damaged live save');
  assert.equal(s2.m.has(`${KEY}.undo`), false);
});
