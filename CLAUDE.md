# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```
node tools/build.mjs                  # rebuild index.html from src/ + styles/game.css (npm run build)
npm test                              # node --test test/  (a few minutes: several tests simulate minutes of game time; `createCity` is cached under Node so each game after the first costs ~0.1 s)
node --test test/fire.test.js         # a single test file
node --test --test-name-pattern="x" test/   # a single test by name
node tools/parity-run.mjs             # Quick Response regression run vs test/fixtures/parity-quick.json (--write only for an intended change)
```

No dependencies; Node 18+ is only needed for build and tests. There is no linter.

## Git: commits and pushes

- **Never mention Claude, Anthropic or AI in anything that goes to git or GitHub.** No `Co-Authored-By: Claude …` trailer, no "Generated with Claude Code" line in commit messages or PR descriptions, and no such text in code comments or docs. Commits are authored by the repository's configured git user and read as ordinary human commits. This overrides any default attribution a tool or harness suggests.
- Work on a feature branch (`feature/<short-name>`), not on `master`. Commit with a plain imperative subject and a short body saying what changed and why; push the branch to `origin` with `git push -u origin <branch>`.
- Rebuild `index.html` (`node tools/build.mjs`) and run `npm test` before committing; commit the regenerated `index.html` with the source change.
- Keep `.claude/` out of commits (it holds local launch configs).

## Build model — read this before editing

- The shipped game is **`index.html`, a generated, self-contained file** (JS and CSS inlined) so it runs by double-click from `file://`, where ES modules don't load. It is committed; **rebuild and commit it after any change to `src/` or `styles/`**.
- Edit only `src/`, `styles/game.css`, or the markup in `index.html` *outside* the `<!-- build:css|js:start/end -->` markers. Anything between the markers is overwritten on build.
- `tools/build.mjs` is a hand-rolled bundler that understands only: `import { a, b as c } from`, `import * as ns from`, and `export function|const|let|class` / `export { list }`. Other syntax (default exports, `export * from`, dynamic import, re-export `export { x } from '...'`) throws. Imports must be at line start. Module code must not contain a literal `</script`.
- Tests import `src/` directly as real ES modules, so they do not exercise the bundle; run the build to catch bundler-incompatible syntax.
- Dev query params (`?autostart`, `?demo`, `?wildfire`, `?injured`, `?warp=45`, `?buy=ladder`, `?fleet=ambulance,ladder`, `?credits=`, etc.) are handled at the bottom of `src/main.js`; README lists them. `window.__fireStation` exposes state/cam for probes. To look at the game in a browser pane, serve the folder over http (query params are lost on `file://` snapshots).

## Architecture

Top-down emergency-services sim (Harbor City, **520×384 tile grid**, `TILE` = 32 px per tile). Fixed 60 Hz simulation (`src/core/loop.js`) drawn to a single canvas. The key separation: **the simulation never touches the DOM, and the renderer never mutates the simulation.** Audio is the same kind of observer: it reads state each frame and never changes it.

- `src/main.js` — wiring only: canvas/camera, pointer + keyboard (incl. Tab = next incident, Home = station, M = sound, P = pharmacy), overlays, localStorage save/load (`firestation.save.v5`, autosave every 30 s), audio unlock on first gesture, and the bridge to the HUD. No game rules.
- `src/systems/game.js` — the facade the UI talks to. Owns `createGame`, the **tick order** in `update()` (wind → incidents → chains → traffic → economy → patients → units → fire → wildfires → fleeing civilians → effects), selection/picking (units, patients, wildfires, buildings), the `command*` functions (the UI's only way to give orders), and `serialize` / `loadState`.
- `src/data/transit.js` — the railway (elevated, over the streets) and the two tram lines (rails in the street), routed along the street lattice between the `railstation`/`tramstop` buildings and stored as `city.transit`; trains are a pure function of `state.time` (`trainsAt`), so nothing is simulated or saved. Drawn by `drawRail`/`drawTramRails`/`drawTrams` and on the minimap.
- `src/systems/scenes.js` — the incident *scenes*: data rows (id, label, the building types / forest / road / water it can happen to, fire, trapped, hurt, hazmat, blast, reward, text). `incidents.js` `spawnScene`/`playScene` plays one with the ordinary primitives; add a story by adding a row. `sceneCall`/`sceneBigCall` in the config set how often a call is a scene.
- `src/systems/*` — one module per domain: `units.js` (fleet: engines + crews, driving, parking, deploying, hydrant supply, buy/sell, and the ambulance/paramedic behaviour), `fire.js` (per-building intensity/integrity, spread), `wildfire.js` (area fires that ember into buildings), `civilians.js` (trapped/rescued/fleeing; a few evacuees and rescued people become patients), `medical.js` (injured people, survival clocks, treatment, medical kits and pharmacy restocking), `blockades.js` (road blockades edit `state.nav.drive`; also the traffic cars and the rush-hour factor), `chains.js` (crash → fuel fire, pile-up, warehouse explosion via `state.onExplosion`), `wind.js` (direction and strength; `downwindFactor` drives fire spread), `places.js` (district names for incident text), `water.js` (people in the water, divers' rescue, the drowning call), `contracts.js` (sponsor side jobs, counted off `state.stats`), `economy.js` (**every credit change goes through `earn`/`spend`**; hourly payroll, speed bonus, value factors, donations, ledger), `incidents.js` (call cadence in resetting cycles — `cyclePhase`: the coverage radius, call rate and the open-incident cap (`openLimit`/`openIncidents`) build up over `CONFIG.incidents.cycle` seconds and drop back at the reset; major-incident gating, rewards), `grid.js` (A* on separate road layer for vehicles and walkable layer for crews; search buffers are reused via generation stamps; a flat-array heap; long drives are first routed on the avenue/street lattice `nav.lattice`, then filled in leg by leg, and long trips use a weighted heuristic), `audio.js` (Web Audio synthesis, no asset files; `eventSound` maps log events to sounds), `effects.js`, `events.js` (dispatch log), `dispatch.js` ("Dispatch all": pairs free vehicles with open incidents nearest-first, exactly one each; `returnAll` is "Back all"; `isFree`/`openJobs` are reusable).
- `src/data/city.js` — the city is **generated deterministically from `CONFIG.city.seed`** (irregular `V_ROADS`/`H_ROADS` spacing with pinned anchors, zones `housing/company/commercial/industrial` per block, `building.zone` and `building.waterfront`, lots from `subdivide`, merged blocks via `plan.removed`; `ensureAccess` runs last and fences off any enclosed ground (so no vehicle is ever sent into a dead pocket between buildings) and opens a gap for a walled-in building; `incidents.js` picks the call by the building's zone); same seed → same city. The original 160×120 quarter (Station 1 at tile 50,44, its apron and bays) is kept in the north-west corner. Block kinds (downtown/market/houses/industry/park/forest/station/base/airport) come from `buildBlocks` (17×15 blocks; `DOWNTOWNS`, `BIG_FOREST_BOXES`, `AIRPORT_BOXES` and `BASE_TARGETS` place the districts, forests, the airport — a box of blocks merged into one, built by `buildAirport`, paved airside is `road[]` and listed in `city.airfields` for the renderer — and the regional stations; transport building types are `terminal`, `hangar`, `railstation`, `tramstop`); the generator takes a fraction of a second, but `createCity` caches under Node and hands each game its own copy of the buildings only — anything new that points at a building must be added to that copy; a quarter of the non-industrial blocks get a pharmacy (`city.pharmacies`). Saves store only mutable state keyed by building id and rebuild the city from the seed, so changing generation breaks old saves — bump `SAVE_KEY` in `main.js` and `version` in `serialize` when you do.
- `src/core/hotkeys.js` — unit selection keys (`engine.hotkey`, saved): digits first, then letters the game does not use; `RESERVED_KEYS` must list every key `main.js` handles.
- `src/core/config.js` — every tunable number (fire, calls, vehicle stats/prices/upkeep, the economy and budget, medical, rewards, camera, clock). Change balance here, not in systems.
- `src/render/render.js` — 2.5D painter's-order canvas renderer (culls roads, trees and buildings to the view, drops detail when zoomed out), cached minimap, day/night tint (`daylight(clock)`); `src/render/materials.js` — the ground, water and roof surfaces as repeating tiles built pixel by pixel from layered noise (`material(ctx, name)`, `roofLines`), a flat colour under Node; cars and tree crowns are cached sprites (`carSprite`, `crownSprite`), roofs are painted by kind (`ROOF_KIND`: pitched / metal / flat) and lit by `sunlit` from the same sun that throws the shadows; `src/ui/hud.js` — plain-DOM HUD: grouped unit dock, incident list, selection card, Headquarters (Fleet / Finance / Contracts) and screens; `src/ui/gestures.js` — DOM-free touch maths (pinch camera, compact-screen query, start zoom) so it can be unit-tested; `styles/game.css` — all UI styles. **Touch/mobile:** `main.js` tracks pointers in a map for pinch/pan, long-press (`CONFIG.touch`) is the right-click, and the Order button is a one-shot order mode; the CSS "compact" layer (`max-width: 900px` or `max-height: 520px`, mirrored by `COMPACT_QUERY` and the minimap in `render.js`) folds the docks into popovers and turns the roster into a scrollable bottom bar — keep those breakpoints in step.

Per-frame transient lists on `state` (`streams`, `hoses`) are cleared at the start of each `update()`: units declare what they spray/lay this tick and fire/effects consume it. `state.ui` is UI-only scratch space (hover, minimap rect) and is not serialized.

Fire difficulty is `fireResistance(b)` in `fire.js` (size from `b.w*b.h*floors`, a `stage` term so early fires in big buildings stay easy, and `b.neglect` that builds while nobody sprays); `city.js` types include tower/mall/factory/school/villa/tankfarm, `building.sizeClass` and `rebalanceSizes` (aim 50/30/12/8, `SIZE_TARGET`).

Game rules worth knowing: there is no lose state (rating is just a score, credits may go negative); units are "engines" (apparatus of types engine/ladder/tanker/rescue/ambulance, sixteen bays per station, bases — Station 1, Station 2, the Harbour Dock (index 2), then six regional stations and the airport station (index 3 up, `station.kind` is `'region'` or `'airport'`, bought with `commandBuyStation`), `city.stations`, `city.bays[i].station`, ownership in `state.ownedStations` (one entry per station); boats berth only at the dock, `freeBay(state, station, sea)`) with attached "crew" units. Each engine has an immutable `base` spec and a per-engine copy `spec` — never mutate `CONFIG.vehicles`. There are no wages and no vehicle upgrades. Helicopters (`spec.flying`) and air tankers (`spec.plane`, which orbit a target and skim the sea, `updatePlane`) have no crew and ignore the nav layer; boats (`spec.boat`) use the `sail` nav mode and divers (`crew.tool === 'diving'`) the `swim` mode (`nav.walk` excludes open water); equipment is `spec.tools` (counts in the lockers) and `crew.tool` / `crew.fetch` (hose, chainsaw, diving, cutter, medkit) — use `toolsFree`/`equipCrew`, and the rescue boat (`spec.diver`) is the only vehicle whose crew start as divers; forests have no roads inside (`city.roadRuns` holds what is left of each avenue and street), and chainsaw crews cut tracks into `state.cut`, which also sets `nav.drive`; use `isFirefighter` when choosing a vehicle for a fire; an ambulance has `spec.medical`, no water, kits instead of a tank, and paramedic crews (`crew.medic`) that walk to patients within `medRange`; critical patients (`patient.critical`) go on `engine.cargo` and are delivered to the base hospitals in `city.hospitals` (one per station), and an ambulance that has `worked` returns to its base by itself; people in the water are `state.victims`; vehicles drive on any open ground (`nav.drive`: not buildings, water or woods) at `OFFROAD_COST` extra off the road (`nav.driveCost`), and `city.curves` are curvy roads stamped into `city.road`; wrecks (`state.blockades`) seal the street's whole width (pavement too) and are cleared by deployed fire crews, and `repathEngines` re-plans every moving vehicle when one appears; finance (loan, insurance, contracts) lives on `state` and is saved; money comes from incident rewards (speed bonus), value-scaled knockdown fees, treatment fees and donations, and goes on loan interest, the insurance premium, kits and penalties (there is no budget, no upkeep and no crew training). `README.md` documents gameplay, controls and economy in detail.

## Modes, career and the command layer (added in 0.10–0.16)

`state.mode` is `'quick'` (the original game), `'career'` or `'challenge'`. Every career rule is a no-op
unless `isCareer(state)` (from `systems/modifiers.js`), so Quick Response must keep behaving as before.

- **Tick order** (end of `update()` in `game.js`): hazards → collapse → evacuation → support agencies →
  disasters → personnel → career finance → objectives → scenario → report observer.
- **Leaf modules**: `modifiers.js` (skill rates, speed, support lookups, hazmat protection), `hooks.js`
  (`on`/`emit`), `weather.js`. Units, fire and medical code may import these; they must import nothing of
  career code. **The bundler cannot handle import cycles** — never make a new module import its importer.
- **Campaign vs shift**: `campaign.js` (data, levels, reputation, `endShift`) is separate from the shift;
  `modes.js` builds a shift from a campaign (`buildCareerShift`) or a scenario and holds the UI-facing
  commands. A career has people in `state.campaign.personnel`; crew units carry `personId`.
- **Report** (`report.js`) is an observer: it scans the map ~4×/s and records incident start, first
  arrival and outcome; career XP and reputation come off its `incident:done` hook.
- **Saves** (`saves.js`): envelope `{ format, kind, check, shift, campaign }`, shift version 18 (`SHIFT_VERSION` lives in
  `persistence.js`), campaign version 2, migration steps in `STEPS` / `CAMPAIGN_STEPS`. The shift is written by the
  **persistence registry** (`persistence.js`: each system calls `registerPersistence({ key, save, load, order })` for
  what it owns) and entities by the declarative **schemas** (`schema.js`: every field is saved, derived or
  transient-with-a-reason). New field on an entity → declare it in its schema; `test/schema.test.js` fails until you
  do. Ids come from `nextId(state, name)` (per game, saved), never a module counter. `writeSlot` keeps three
  generations, journals the save it replaces in `<key>.undo`, and survives full, lying or dying storage; the exact
  guarantees and limits are at the top of `saves.js`. Envelope format 3 requires its integrity block (formats 1-2 do not). Legacy fixtures (genuine old saves) are in `test/fixtures/legacy`.
- **Scenarios** are plain data (`data/scenarios.js`): the eight challenges and the custom ones share a
  format and `validateScenario`. `challenges.js` runs them; `?challenge=<id>` starts one.
- **UI**: `ui/command.js` renders the Headquarters tabs and the incident-card extras and handles their
  actions; `hud.js` only hosts them. Do not rebuild the panel while someone is typing (`isEditing`).
- **Editing tips**: many source files are CRLF. When patching with a script, use a *function* replacer
  (`s.replace(a, () => b)`); a string replacer treats `$'` and `$&` specially and corrupts the file.
- `DEVELOPMENT_PROGRESS.md` is the honest status; update it and `CHANGELOG.md` with each release.
