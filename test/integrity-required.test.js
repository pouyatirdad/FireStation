// From envelope format 3 (0.18) the integrity block is required and must be complete. Envelopes written before
// 0.18 (format 1, and format 2 from 0.17.1, which had no block) must keep loading as they always did.

import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

import { serialize } from '../src/systems/game.js';
import { ENVELOPE_FORMAT, KEYS, inspectRaw, readSlot, writeSlot } from '../src/systems/saves.js';
import { busyGame } from './busy-game.js';
import { Store } from './store.js';

const KEY = KEYS.quick;
const COUNTS = ['engines', 'crews', 'patients', 'victims', 'blockades', 'wildfires', 'buildings'];

function rawOf(mode) {
  const s = busyGame(mode, { seconds: 90 });
  const store = new Store();
  const campaign = s.campaign ? JSON.parse(JSON.stringify(s.campaign)) : null;
  assert.ok(writeSlot(store, KEY, { kind: mode, shift: serialize(s), campaign }, { now: 1000 }).ok);
  return store.m.get(KEY);
}
const quick = rawOf('quick');
const career = rawOf('career');
const edit = (raw, fn) => { const e = JSON.parse(raw); fn(e); return JSON.stringify(e); };
const damaged = (raw, pattern, label) => {
  const r = inspectRaw(raw);
  assert.equal(r.status, 'corrupt', `${label}: expected the save to be refused, got ${r.status}`);
  assert.match(r.error, pattern, label);
};

test('the writer produces format 3, and format 3 is what requires the block', () => {
  assert.equal(ENVELOPE_FORMAT, 3);
  assert.equal(JSON.parse(quick).format, 3);
  assert.equal(inspectRaw(quick).status, 'ok');
  assert.equal(inspectRaw(career).status, 'ok');
});

test('a format 3 save with the whole check block removed is damaged', () => {
  damaged(edit(quick, (e) => { delete e.check; }), /integrity block is missing/, 'quick');
  damaged(edit(career, (e) => { delete e.check; }), /integrity block is missing/, 'career');
});

test('a check block that is not an object is damaged', () => {
  for (const bad of [null, 'ok', 5, [], true]) damaged(edit(quick, (e) => { e.check = bad; }), /integrity block is missing/, JSON.stringify(bad));
});

test('a format 3 save without its checksum is damaged', () => {
  damaged(edit(quick, (e) => { delete e.check.sum; }), /checksum is missing/, 'no sum');
  for (const bad of ['', 5, null, ['x']]) damaged(edit(quick, (e) => { e.check.sum = bad; }), /checksum is missing/, `sum = ${JSON.stringify(bad)}`);
});

for (const list of COUNTS) {
  test(`a format 3 save without its ${list} count, or with it malformed, is damaged`, () => {
    damaged(edit(quick, (e) => { delete e.check[list]; }), new RegExp(`${list} count is missing or invalid`), `${list} removed`);
    for (const bad of ['3', null, -1, 1.5, true, [], {}]) {
      damaged(edit(quick, (e) => { e.check[list] = bad; }), new RegExp(`${list} count is missing or invalid`), `${list} = ${JSON.stringify(bad)}`);
    }
  });
}

test('a career save without a valid people count is damaged; a Quick save does not need one', () => {
  damaged(edit(career, (e) => { delete e.check.people; }), /people count is missing or invalid/, 'removed');
  for (const bad of ['6', null, -2, 2.5]) damaged(edit(career, (e) => { e.check.people = bad; }), /people count is missing or invalid/, JSON.stringify(bad));
  assert.equal(inspectRaw(edit(quick, (e) => { delete e.check.people; })).status, 'ok');
  // a career envelope that lost its campaign is damaged too, whatever its block says
  assert.equal(inspectRaw(edit(career, (e) => { delete e.campaign; })).status, 'corrupt');
});

test('a damaged live save with its block removed falls back to the newest good backup, like any damaged save', () => {
  const store = new Store();
  const s = busyGame('quick', { seconds: 60 });
  writeSlot(store, KEY, { kind: 'quick', shift: { ...serialize(s), time: 1 } }, { now: 0 });
  writeSlot(store, KEY, { kind: 'quick', shift: { ...serialize(s), time: 2 } }, { now: 3 * 60000 });
  store.m.set(KEY, edit(store.m.get(KEY), (e) => { delete e.check; }));
  const r = readSlot(store, KEY);
  assert.equal(r.recoveredFrom, `${KEY}.gen1`);
  assert.equal(r.shift.time, 1);
  assert.match(r.damaged, /integrity block is missing/);
});

// ------------------------------------------------------------- legacy saves ---

test('envelopes without a block that predate 0.18 are accepted: format 2 (0.17.1) and format 1 (a bare shift)', () => {
  assert.equal(inspectRaw(edit(quick, (e) => { delete e.check; e.format = 2; })).status, 'ok');
  assert.equal(inspectRaw(edit(career, (e) => { delete e.check; e.format = 2; })).status, 'ok');
  assert.equal(inspectRaw(JSON.stringify(JSON.parse(quick).shift)).status, 'migrated', 'a bare shift has no envelope at all');
});

test('a format 2 envelope that does carry a block is still checked against it', () => {
  assert.equal(inspectRaw(edit(quick, (e) => { e.format = 2; })).status, 'ok');
  damaged(edit(quick, (e) => { e.format = 2; e.check.engines += 1; }), /incomplete \(engines/, 'wrong count');
  damaged(edit(quick, (e) => { e.format = 2; e.shift.credits += 1; }), /checksum/, 'wrong sum');
  // a block with fewer entries (an earlier development build wrote only some counts and no checksum) is fine
  assert.equal(inspectRaw(edit(quick, (e) => { e.format = 2; e.check = { engines: e.check.engines, crews: e.check.crews, patients: e.check.patients }; })).status, 'ok');
});

test('the genuine legacy fixtures all still load: 0.9 (bare), and 0.17.1 Quick, Career and Challenge (format 2, no block)', () => {
  const manifest = JSON.parse(fs.readFileSync(new URL('./fixtures/legacy/manifest.json', import.meta.url), 'utf8'));
  assert.equal(manifest.length, 4);
  for (const m of manifest) {
    const raw = fs.readFileSync(new URL(`./fixtures/legacy/${m.file}`, import.meta.url), 'utf8');
    const v = JSON.parse(raw);
    assert.ok((v.format ?? 1) < 3, `${m.file} predates the integrity block`);
    assert.equal(v.check, undefined, `${m.file} has no integrity block`);
    const r = inspectRaw(raw);
    assert.equal(r.status, 'migrated', `${m.file}: ${r.error}`);
  }
});

test('a legacy save is replaced by a format 3 save the first time, and from then on it is required to have its block', () => {
  const raw = fs.readFileSync(new URL('./fixtures/legacy/v0.17.1-quick.json', import.meta.url), 'utf8');
  const store = new Store();
  store.m.set(KEY, raw);
  const read = readSlot(store, KEY);
  assert.equal(read.status, 'migrated');
  const s = busyGame('quick', { seconds: 30 });
  assert.ok(writeSlot(store, KEY, { kind: 'quick', shift: serialize(s) }, { now: 5 * 60000 }).ok);
  const now = JSON.parse(store.m.get(KEY));
  assert.equal(now.format, 3);
  assert.equal(readSlot(store, KEY).status, 'ok');
  store.m.set(KEY, edit(store.m.get(KEY), (e) => { delete e.check; }));
  assert.notEqual(readSlot(store, KEY).status, 'ok', 'without its block it no longer passes as a current save');
});
