// Incomplete and damaged saves: what the envelope's counts and checksum can and cannot detect.
// (The mechanism is described at the top of src/systems/saves.js.)

import test from 'node:test';
import assert from 'node:assert/strict';

import { serialize } from '../src/systems/game.js';
import { startWildfire } from '../src/systems/wildfire.js';
import { addBlockade } from '../src/systems/blockades.js';
import { drowningCall } from '../src/systems/water.js';
import { KEYS, checksum, inspectRaw, readSlot, writeSlot } from '../src/systems/saves.js';
import { TILE } from '../src/core/config.js';
import { busyGame } from './busy-game.js';
import { Store } from './store.js';

const KEY = KEYS.quick;

/** A game with something in every list the envelope counts. */
function everything(mode = 'quick') {
  const s = busyGame(mode, { seconds: 120 });
  if ((s.wildfires ?? []).length === 0) startWildfire(s, 80 * TILE, 60 * TILE);
  if (s.victims.length === 0) drowningCall(s, () => true);
  if (s.blockades.length === 0) {
    const { road, w } = s.city;
    const st = s.city.station;
    for (let r = 14; r < 80 && s.blockades.length === 0; r++) {
      for (let dx = -r; dx <= r && s.blockades.length === 0; dx++) {
        const i = (st.y + r) * w + st.x + dx;
        if (road[i] && road[i + 1]) addBlockade(s, { tx: st.x + dx, ty: st.y + r, tw: 2, th: 1 }, { name: 'Wreck' });
      }
    }
  }
  return s;
}

const saved = new Map();
/** The text a game writes to its slot. */
function rawOf(mode) {
  if (!saved.has(mode)) {
    const s = everything(mode);
    const store = new Store();
    const r = writeSlot(store, KEY, { kind: mode, shift: serialize(s), campaign: s.campaign ? JSON.parse(JSON.stringify(s.campaign)) : null }, { now: 1000 });
    assert.ok(r.ok);
    saved.set(mode, store.m.get(KEY));
  }
  return saved.get(mode);
}
const edit = (raw, fn) => {
  const env = JSON.parse(raw);
  fn(env);
  return JSON.stringify(env);
};
const corrupt = (raw) => {
  const r = inspectRaw(raw);
  assert.equal(r.status, 'corrupt', 'expected the damage to be noticed');
  return r.error;
};

test('the busy saves have something in every counted list, and read back as good (no false alarms)', () => {
  for (const mode of ['quick', 'career', 'challenge']) {
    const raw = rawOf(mode);
    const env = JSON.parse(raw);
    for (const k of ['engines', 'crews', 'patients', 'victims', 'blockades', 'wildfires', 'buildings']) {
      assert.ok(env.shift[k].length > 0, `${mode}: no ${k} in the save`);
      assert.equal(env.check[k], env.shift[k].length);
    }
    assert.equal(typeof env.check.sum, 'string');
    assert.equal(inspectRaw(raw).status, 'ok', `${mode} reads back clean`);
    assert.ok(raw.length < 100000, `${mode}: ${raw.length} characters`);
  }
  assert.ok(JSON.parse(rawOf('career')).check.people > 0);
});

test('a save cut off anywhere cannot be read at all', () => {
  const raw = rawOf('quick');
  for (let i = 1; i <= 24; i++) {
    const cut = raw.slice(0, Math.floor((raw.length * i) / 25));
    assert.equal(inspectRaw(cut).status, 'corrupt', `cut at ${i}/25`);
  }
  assert.equal(inspectRaw(raw.slice(0, -1)).status, 'corrupt', 'even one character short');
  assert.equal(inspectRaw(raw.slice(0, -2)).status, 'corrupt');
});

for (const list of ['buildings', 'victims', 'blockades', 'wildfires', 'engines', 'crews', 'patients']) {
  test(`a save that parses but has lost ${list} is detected, by name`, () => {
    const raw = rawOf('quick');
    assert.match(corrupt(edit(raw, (e) => { e.shift[list] = e.shift[list].slice(0, -1); })), new RegExp(`incomplete \\(${list}`));
    assert.match(corrupt(edit(raw, (e) => { e.shift[list] = []; })), new RegExp(`incomplete \\(${list}`));
    assert.match(corrupt(edit(raw, (e) => { delete e.shift[list]; })), new RegExp(`incomplete \\(${list}`));
  });
}

test('a career that has lost people is detected', () => {
  const raw = rawOf('career');
  assert.match(corrupt(edit(raw, (e) => { e.campaign.personnel.pop(); })), /incomplete \(people\)/);
});

test('damage that keeps every list the same length is caught by the checksum', () => {
  const raw = rawOf('quick');
  // a field changed inside each kind of entity, a list swapped for another of the same length, a number nudged
  const cases = {
    building: (e) => { e.shift.buildings[0].fire = 0.123456; },
    victim: (e) => { e.shift.victims[0].life += 1; },
    blockade: (e) => { e.shift.blockades[0].progress = 0.5; },
    wildfire: (e) => { e.shift.wildfires[0].intensity = 0.99; },
    engine: (e) => { e.shift.engines[0].water -= 1; },
    patient: (e) => { e.shift.patients[0].severity = 0.01; },
    credits: (e) => { e.shift.credits += 1; },
    swapped: (e) => { e.shift.engines.reverse(); },
  };
  for (const [name, fn] of Object.entries(cases)) {
    assert.match(corrupt(edit(raw, fn)), /checksum/, name);
  }
});

test('a damaged live save with the right counts falls back to the newest good backup', () => {
  const store = new Store();
  const s = everything();
  writeSlot(store, KEY, { kind: 'quick', shift: { ...serialize(s), time: 1 } }, { now: 0 });
  writeSlot(store, KEY, { kind: 'quick', shift: { ...serialize(s), time: 2 } }, { now: 3 * 60000 });
  store.m.set(KEY, edit(store.m.get(KEY), (e) => { e.shift.buildings[0].fire = 0.5; }));
  const r = readSlot(store, KEY);
  assert.equal(r.recoveredFrom, `${KEY}.gen1`);
  assert.equal(r.shift.time, 1);
  assert.match(r.damaged, /checksum/);
  assert.ok(store.m.get(`${KEY}.corrupt`), 'the damaged text is kept');
});

test('envelopes written before 0.18 (format 2, no integrity block) are accepted as they are', () => {
  const raw = edit(rawOf('quick'), (e) => { delete e.check; e.format = 2; });
  assert.equal(inspectRaw(raw).status, 'ok');
  const career = edit(rawOf('career'), (e) => { delete e.check; e.format = 2; });
  assert.equal(inspectRaw(career).status, 'ok');
});

test('a save from a newer game is "newer", whatever its check says', () => {
  const raw = edit(rawOf('quick'), (e) => { e.shift.version = 99; e.check = { sum: 'x', buildings: 0 }; });
  assert.equal(inspectRaw(raw).status, 'newer');
  const career = edit(rawOf('career'), (e) => { e.campaign.version = 99; e.check = { sum: 'x', people: 0 }; });
  assert.equal(inspectRaw(career).status, 'newer');
});

test('the checksum: stable for the same text, different for any one-character change', () => {
  const text = JSON.stringify(serialize(everything()));
  assert.equal(checksum(text), checksum(text));
  for (const i of [0, 7, Math.floor(text.length / 2), text.length - 1]) {
    const other = text.slice(0, i) + (text[i] === 'x' ? 'y' : 'x') + text.slice(i + 1);
    assert.notEqual(checksum(other), checksum(text), `character ${i}`);
  }
  assert.notEqual(checksum('ab'), checksum('ba'));
});

test('what the check costs: a few dozen characters', () => {
  const env = JSON.parse(rawOf('quick'));
  assert.ok(JSON.stringify(env.check).length < 200, `${JSON.stringify(env.check).length} characters`);
});
