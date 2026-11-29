// The combined failure: the first write is refused for lack of room, older backups are given up, a second write
// succeeds, and then the read-back fails (or throws). Every backup key must end up with exactly its original
// contents, and the previous live save must be back. (See the guarantees at the top of src/systems/saves.js.)

import test from 'node:test';
import assert from 'node:assert/strict';

import { createGame, serialize } from '../src/systems/game.js';
import { KEYS, readSlot, writeSlot } from '../src/systems/saves.js';
import { roundTrip } from './busy-game.js';
import { Store, snapshot } from './store.js';

const KEY = KEYS.quick;
const MIN = 60000;
const base = roundTrip(serialize(createGame(7)));
const shiftAt = (n, bulk = 0) => ({ ...base, time: n, events: bulk ? [{ id: 1, text: 'x'.repeat(bulk), kind: 'info', t: 0 }] : [] });
const put = (store, n, at, bulk = 0) => writeSlot(store, KEY, { kind: 'quick', shift: shiftAt(n, bulk) }, { now: at });

const BACKUP_KEYS = ['.gen1', '.gen2', '.gen3', '.replaced', '.prev', '.bak', '.corrupt'].map((k) => KEY + k);

/** Live = save 4; gen1..gen3 = saves 3, 2, 1; and one of every other kind of backup. A store that is nearly full. */
function crowded() {
  const store = new Store();
  for (let i = 1; i <= 4; i++) assert.ok(put(store, i, i * 3 * MIN).ok);
  store.m.set(`${KEY}.replaced`, store.m.get(`${KEY}.gen3`));
  store.m.set(`${KEY}.prev`, 'a replaced career');
  store.m.set(`${KEY}.bak`, 'a pre-0.18 save');
  store.m.set(`${KEY}.corrupt`, 'a damaged save');
  const one = store.m.get(KEY).length;
  store.cap = store.size() + Math.floor(one * 0.1);
  return { store, one };
}

/** Log every removal, and break the read-back of the live key once the new text has been stored there. */
function instrument(store, { mode, refuseRepair = false }) {
  const removed = [];
  const livePrev = store.m.get(KEY);
  const get = store.getItem.bind(store);
  const set = store.setItem.bind(store);
  const del = store.removeItem.bind(store);
  let armed = false;
  let liveWrites = 0;
  store.removeItem = (k) => { removed.push(k.replace(KEY, '')); del(k); };
  store.setItem = (k, v) => {
    if (k === KEY && v !== livePrev) {
      liveWrites++;
    }
    if (k === KEY && refuseRepair && v === livePrev) throw new Error('the repair write is refused');
    if (k === KEY && v !== livePrev && mode === 'torn') {
      set(k, v.slice(0, Math.floor(v.length / 2)));
      armed = false;
      return;
    }
    set(k, v);
    if (k === KEY && v !== livePrev && mode === 'throw') armed = true;
  };
  store.getItem = (k) => {
    if (armed && k === KEY) { armed = false; throw new Error('read-back blocked'); }
    return get(k);
  };
  return { removed, liveWrites: () => liveWrites };
}

for (const mode of ['torn', 'throw']) {
  test(`quota refuses the write, backups are given up, a second write is stored, the read-back ${mode === 'torn' ? 'does not match' : 'throws'}: everything is put back`, () => {
    const { store, one } = crowded();
    const before = snapshot(store);
    const probe = instrument(store, { mode });
    const r = put(store, 5, 20 * MIN, Math.floor(one * 1.3));
    assert.deepEqual([r.ok, r.reason], [false, 'verify']);
    assert.ok(probe.removed.some((k) => ['.gen3', '.gen2', '.replaced'].includes(k)), `an expendable backup was given up: ${probe.removed}`);
    assert.ok(probe.liveWrites() >= 1, 'a write of the new save did go through');
    // the live save is the previous one again, and every backup key holds exactly what it held
    assert.equal(store.m.get(KEY), before[KEY]);
    for (const k of BACKUP_KEYS) assert.equal(store.m.get(k), before[k], `${k} was not restored`);
    assert.deepEqual(snapshot(store), before, 'not one key differs, and no journal is left');
  });

  test(`... and when the repair write is refused too (${mode}): no backup is altered, and the ones that cannot be put back are only the expendable ones`, () => {
    const { store, one } = crowded();
    const before = snapshot(store);
    instrument(store, { mode, refuseRepair: true });
    const r = put(store, 5, 20 * MIN, Math.floor(one * 1.3));
    assert.deepEqual([r.ok, r.reason], [false, 'verify']);
    // With storage full and the repair refused, the unverified text still takes the room the given-up backups need,
    // so those cannot always go back. Nothing else may differ, and nothing may be changed, only missing.
    const EXPENDABLE = ['.gen3', '.gen2', '.replaced'].map((k) => KEY + k);
    for (const k of BACKUP_KEYS) {
      if (EXPENDABLE.includes(k)) assert.ok(!store.m.has(k) || store.m.get(k) === before[k], `${k} was altered`);
      else assert.equal(store.m.get(k), before[k], `${k} was touched`);
    }
    // no unexplained keys: at most the journal, which holds the previous save when there was room for it
    const extra = Object.keys(snapshot(store)).filter((k) => !(k in before));
    assert.ok(extra.every((k) => k === `${KEY}.undo`), `unexpected keys: ${extra}`);
    // and the player still gets a save: the unverified text if it is whole, otherwise the journal or the newest backup
    const read = readSlot(store, KEY);
    assert.ok(['ok', 'migrated'].includes(read.status), read.status);
    assert.ok([5, 4, 3].includes(Math.round(read.shift.time)), `time ${read.shift.time}`);
  });
}

test('the same combined failure with no quota pressure: plain rollback, nothing given up, nothing left over', () => {
  const store = new Store();
  for (let i = 1; i <= 4; i++) put(store, i, i * 3 * MIN);
  const before = snapshot(store);
  const probe = instrument(store, { mode: 'throw' });
  const r = put(store, 5, 20 * MIN);
  assert.equal(r.reason, 'verify');
  assert.deepEqual(probe.removed, ['.undo'], 'only the journal was ever removed');
  assert.deepEqual(snapshot(store), before);
});
