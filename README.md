# Fire Station — Harbor City

A top-down emergency-services management game for Windows, in the spirit of **Emergency 4**: a
520×384 city (ten times the area of the first version) with forests, pharmacies, an airport, a railway, a tram and a waterfront,
a fleet of fourteen kinds of apparatus you buy and sell — engines, ladders, tankers, rescue units,
paramedic cars, ambulances and ambulance buses, rescue boats, fireboats, a helicopter, an air tanker and
**ambulances** — small calls and major incidents, injured civilians, forest fires, a loans-and-insurance economy,
synthesised sound, hospitals, blocked roads with live traffic, wind that drives the fire, chained incidents and a day/night cycle. Vanilla JavaScript, no dependencies; one self-contained
`index.html`.

![Harbor City](docs/screenshot-city.png)

> **شروع سریع:** روی `index.html` دوبار کلیک کنید. بازی بدون سرور، بدون نصب و بدون فایل exe
> اجرا می‌شود — همه‌ی کد و استایل داخل همان یک فایل HTML است.

## Running it

**Double-click `index.html`.** That is the whole game: one self-contained file with the JavaScript
and CSS inlined, so it runs straight from `file://` with no server, no Node and nothing installed.

`index.html` is generated. To change the game, edit `src/`, `styles/` or the markup between the
`build:` markers in `index.html`, then rebuild:

```powershell
node tools/build.mjs     # rebuild index.html from src/ and styles/
npm test                 # or: node --test test/
```

Node 18+ is only needed for the build and the tests; playing needs nothing but a browser.

Build and test from the project folder: `node tools/build.mjs` (or `npm run build`) regenerates `index.html`,
`npm test` runs every test (about a minute and a half).

## The shift

You command **Station 1** in Harbor City: about 1,400 buildings, 430 hydrants, 40 pharmacies, eight
forests, and **$3,000** to start. One engine and three firefighters are in quarters. Calls come in;
you send what fits, lay hose, pull people out, treat the injured, and spend what you earn on more
apparatus. The first calls come from near the station; the area the calls cover grows through a
15-minute cycle, with calls coming closer together and more of them open at once. Then it all resets
to a quiet start and builds up again, so the shift never snowballs.

There is **no lose state**. The city rating is a score that falls when buildings are lost and
recovers when you save them; at zero the shift still goes on. Only the clock and your wallet limit
the night.

| | |
|---|---|
| **Respond** | Select a vehicle (click it or press <kbd>1</kbd>–<kbd>6</kbd>) and right-click a fire. It takes the fastest road route and parks on the nearest street. With nothing selected, <kbd>D</kbd> sends the nearest idle vehicle. |
| **Deploy** | The crew ride along. On scene they dismount, walk to the fire and attack it on their own. <kbd>E</kbd> deploys them by hand, <kbd>R</kbd> packs them up. |
| **Equipment** | Each vehicle carries tools in its lockers, and a firefighter takes one at a time: **hose** (<kbd>F</kbd>), **chainsaw** (<kbd>X</kbd>), **diving gear** (<kbd>V</kbd>) or **rescue cutter** (<kbd>T</kbd>). Select a firefighter, or a vehicle (someone aboard steps out with it), and press the key or the button on the card. The card shows how many of each are left. Climbing back aboard puts the tool away. |
| **Chainsaw** | There are no roads inside the forests. With a chainsaw selected, right-click in the woods: the firefighter cuts a two-tile track from the nearest road toward that point, tree by tree, leaving stumps and log piles. Vehicles can drive the track, so an engine can reach a fire deep in the forest. |
| **Rescue** | A fire leaves people trapped — a red badge on the building shows how many. A crew at the building brings one person out at a time. If it collapses first, they are lost. Small rescue jobs exist too. |
| **Headquarters** | <kbd>B</kbd> opens a three-tab panel: **Fleet** (buy and sell, pick which station gets the vehicle, open Station 2 and the Harbour Dock), **Finance** and **Contracts**. |
| **Injured** | People hurt in a fire lie on the street with a countdown ring and a red cross. Right-click them or press <kbd>D</kbd> with an ambulance selected. Medical emergencies also come in as calls of their own. |
| **Pharmacy** | An ambulance carries 8 medical kits (one per patient). Restock slowly and free on the station apron, or fast beside any pharmacy for $12 a kit. <kbd>P</kbd> sends the selected ambulance to the nearest one. |
| **Hospital** | Each base has its own hospital beside the apron, and **any standing hospital in the city takes patients**. A **critical** patient (flagged on their card) is stabilised on the spot, put on a stretcher (two per ambulance, eight on a bus) and driven automatically to the hospital the ambulance reaches soonest by road, for $260 each. A hospital that is destroyed or on fire is out of service at once: an ambulance heading for it picks another from where it is, and with none left the patients stay aboard until one stands. The emergency medical service call-out takes its critical patients to a hospital too. <kbd>K</kbd> sends the ambulance by hand. **When an ambulance has finished its work it drives back to its station by itself.** |
| **Roads** | Wrecks and debris **block the street**: those tiles are closed to the fleet until a deployed crew clears them (a firefighter with a rescue cutter works 1.8× as fast). Engines on the move re-plan round a new blockage. Traffic fills every avenue, queues behind a wreck, and in rush hour (07–09 and 16:30–18:30) slows your response by 20%. |
| **Wind** | The top bar shows the wind. Fire spreads up to ~2.5× as often downwind and barely crosses upwind; a forest fire creeps downwind and throws embers further that way; smoke and sparks lean with it. It shifts every few minutes. |
| **Find it** | <kbd>Tab</kbd> jumps to the next incident (fire, forest fire, trapped people or an injured person), <kbd>Home</kbd> back to the station. Off-screen incidents get an arrow on the edge of the screen and a dot on the minimap. |
| **Hose** | Water only flows within the vehicle's hose range — the dashed circle around it. |
| **Hydrant** | Park within reach of a hydrant and press <kbd>G</kbd>. A supply line runs to the pump and the tank stays fed while the crew works. Drive off and it detaches. |
| **Water** | Tanks run from 600 L (rescue) to 6,000 L (tanker). The station apron refills; anywhere else you need the hydrant line. |
| **Calls** | Small jobs start arriving after 20 seconds, roughly every 38–60, about one in five a medical emergency. No new call comes while too many are open: two at the start of a cycle, five at its peak. **Major incidents start four minutes into a cycle**, only when the district is nearly clear, and pay far more. After 15 minutes the cycle resets to a short quiet spell. |
| **Night** | The shift starts at 07:00. Dusk comes at 18:00 and it is dark from 21:00 to 05:00. |
| **Save** | The shift autosaves every 30 seconds. <kbd>Ctrl</kbd>+<kbd>S</kbd> saves by hand; Headquarters has Save, Load and New shift. A saved shift appears as **Continue** on the start screen. |

### Apparatus and credits

| Vehicle | Crew | Water | Hose | Deck gun | Price |
|---|---|---|---|---|---|
| **Engine** | 3 | 1,800 L | 15 | 9 | $1,000 |
| **Ladder** | 3 | 1,200 L | 14 | 18 | $1,800 |
| **Tanker** | 2 | 6,000 L | 12 | 7 | $1,500 |
| **Rescue** | 4 | 600 L | 16 | 6 | $1,600 |
| **Ambulance** | 2 paramedics | 8 kits | walks 22 tiles | — | $1,400 |
| **Rapid response** | 2 | none (hydrant only) | 16 | — | $1,300 |
| **Helicopter** | none | 2,600 L | — | 11 (from the air) | $8,000 |
| **Air tanker** | none | 5,000 L | — | 8 (circling) | $11,000 |
| **Fireboat** | none | unlimited | — | 18 (from the water) | $6,200 |
| **Rescue boat** | 2 divers | — | — | — | $2,800 |
| **Paramedic car** | 1 paramedic | 4 kits | walks 18 tiles | — | $750 |
| **Ambulance bus** | 4 paramedics | 16 kits, 8 stretchers | walks 24 tiles | — | $3,400 |

- **Rapid response car:** a small, quick utility car with two crew and a locker of tools (a chainsaw, a rescue cutter and diving gear) but no pump, no tank and no deck gun. Sent to a fire it drives to the hydrant nearest the building, connects its supply line there by itself (or press <kbd>G</kbd>) and the crew run the hose out, up to 16 tiles. It is no use where there is no hydrant in hose reach, such as a forest fire. Dispatch picks it after the real engines.
- **Empty tank:** a fire vehicle whose tank runs dry drives back to its station to refill by itself (unless it is connected to a hydrant).
- **Lockers:** an **engine** carries a chainsaw and two sets of diving gear; a **ladder** one chainsaw; a
  **rescue** unit two chainsaws, two rescue cutters and two sets of diving gear; a **tanker** only hose.
- **Helicopter:** flies in a straight line over roads, wrecks and traffic and hovers over the target, dropping water on buildings and forest fires alike. It refills on any station apron or by dipping in the harbour (the south edge of the map), so it is fast but never close to the water. It is the first choice when you right-click a forest fire.
- **Station 2:** a second station in the Civic Quarter, for sale at $9,000. It adds sixteen bays and a second helipad, its apron refills and restocks like Station 1's, and calls begin to come from its district too.


Selling returns 60% of the price. Every incident carries its own reward:

| Incident | Reward |
|---|---|
| Structure fire | $300 |
| Block fire | $600 |
| Person trapped | $350 |
| Industrial fire (major) | $1,500 |
| Major block fire | $1,800 |
| Forest fire (major) | $2,200 |

### Buildings: small to very large

The city is meant to be about **50% small buildings** (houses, small shops, pharmacies), **30% medium** (apartment blocks,
bigger shops, villas), **12% large** (flats, offices, hotels, schools, warehouses) and **8% very large and rare**: **office
towers** (twelve to twenty-six storeys, with a helipad ring and a mast), **shopping centres**, **factories** (with chimney
stacks), **fuel tank farms** on the quay, and the biggest warehouses. Size is the footprint times the storeys; a final pass adds
storeys to buildings just under a class boundary until the mix is on target. **Commercial buildings (shops, offices, hotels,
towers) line the river**; industry is by the sea.

### How hard a fire is to fight

- **Size:** a small house is easy (water works almost twice as well as on an average building); a big or very large building is
  hard once the fire has taken hold (a third to half as well).
- **Early response:** the size only counts as the fire takes hold. A fire in a big building is still easy in its first minute or
  so, so a **fast response keeps a big fire easy**.
- **Neglect:** a fire nobody fights for a while (about seventy seconds, half that once it is roaring) takes hold of the whole
  building: the log says so, and from then on it is much harder, whatever its size. That only eases slowly once water is on it.
- The incident list and the building card show **Easy / Moderate / Hard / Very hard** for each fire, and why.

### Districts and their calls

The city is zoned like a real one, and the calls depend on where they come from (they start near your
stations and reach further as the shift goes on, so the industrial waterfront comes into play once
the dock or Station 2 is open or the shift is well along):

| District | Where | Calls |
|---|---|---|
| **Housing** (green lawns) | the neighbourhoods round the shopping streets: houses, **apartment blocks west of the river** and **villas with big gardens east of it**, a pharmacy and a school now and then | **Kitchen fire** ($330; the family may be trapped upstairs), **apartment block fire** ($560; three to six residents trapped), **gas explosion** ($460; the house is alight and two people are hurt), a resident who collapsed at home, a resident locked in behind a door |
| **Business districts** (pale paving) | round the seven commercial centres: offices, hotels, a few shops | **Office fire** ($650) and **hotel fire** ($720) with staff and guests trapped on the upper floors, **lift rescues** ($380), a worker who collapsed at the office; the major incident is a **high-rise fire** ($2,400, four to eight trapped) |
| **Shopping streets** | a ring of shops and flats round each centre | **Shopping-street fire**: the whole terrace goes up ($760 shared), a shopper who fainted |
| **Industrial** (dark yards) | **by the sea**: the quay rows along the harbour. Big warehouses, factories and, right on the quay, fuel tank farms | **Chemical fire** ($1,400; toxic smoke, spreads further and faster, may explode), **dockside fuel fire** ($1,550) on the waterfront, where a fireboat can reach it, an **industrial accident** (a worker crushed by machinery), a worker pinned under a fallen load, **a dock worker who has fallen off the quay** (divers); the major incident is an **industrial fire** at a works or a **fuel depot** on the waterfront |

The incident list and the building card show the kind of call (and the district) so you know what you
are driving into. The minimap is tinted by district.

### Finance

The **Finance** tab holds the levers:

- **Loans** in $5,000 steps up to $30,000, at 3% of what you owe every two real minutes.
- **Insurance** for $70 an hour: a lost building costs 40% instead of all of it.
- A breakdown of everything you earned and spent this shift, and a **day report** in the log every midnight.

**Contracts:** every five to eight minutes a sponsor offers a side job (knock down N fires, treat N people, reopen N roads, deliver critical patients, or go a stretch with no casualties). Accept up to two; finish in time and they pay, miss the deadline and you forfeit a quarter of the fee.

### Water: the river, the harbour and the dock

The south of the map is the **harbour** and a **river** runs down through the east, crossed by every street on a bridge. People go into the water (a car off a bridge, someone off the quay) and have about 80–130 seconds.

- **Presets can ask for a *Diving unit*** (any vehicle that can put divers in the water), which is what the built-in *Water rescue* preset does. In a career, **Dive Rescue Training** gives a crew member a certificate: a certified diver swims 25 % further from the vehicle and brings someone out 20 % faster; an uncertified one swims 20 % less far and works 20 % slower.
- **No special vehicle is needed to dive.** An engine or rescue unit drives to the bank, the firefighters it has diving gear for suit up and swim out, and the others stay aboard; the **rescue boat** sails to the casualty and puts its divers over the side. Right-click the person, or give a firefighter diving gear (<kbd>V</kbd>) yourself. Someone brought out is a critical patient: the ambulances and the hospital take over.
- **Fireboat** pumps river or harbour water without limit from 18 tiles out, but only works fires near the water. **Air tanker** circles a fire dropping water and skims the sea to refill. Both are strong, and neither is any use inland.
- Boats berth at the **Harbour Dock** ($6,500, sixteen berths on the quay), which has to be bought first.
- A fire that nobody is fighting spreads more and further the longer it burns dry, and is flagged **out of control** after a minute. Get water on it early.

### Chained incidents

One call can become several if you are slow:

- **Traffic accident** – a wreck blocks the road, one to three people are hurt, and the fuel is leaking. After 45–80 seconds it **sets the nearest building alight** (a fire worth $700 on its own). Clear the wreck first and it never happens, and you earn a quick-clearance bonus.
- **Pile-up** (major) – several wrecks in a row on one road, four to six injured, the same fuse on each.
- **Explosion** – a warehouse fire that runs hot (over 85%) can blow up: two neighbours catch, two bystanders are hurt and debris closes the street in front.
- **Forest fire** – embers light the buildings it reaches, further downwind.

### The money

There is no running budget: no subsidy and no vehicle upkeep. Credits come only from what you do.

- **Income:** incident rewards (with up to **+50% for a fast knockdown**), a knockdown fee of $260
  scaled by what the building is worth (a hotel pays 1.8× a shop, a house 0.8×), $120 per rescue, $160
  per treated patient, and the odd community donation.
- **Volunteers' grant:** very rarely a volunteers' foundation gives **$20,000–$50,000**. It can only
  happen after a run of 10–20 successful missions, only while the city is doing well (rating 85 or more,
  no forest fire, at most one building alight), and even then only on a lucky roll — a miss pushes the
  next chance a few missions on.
- **Time:** the clock runs 3× faster than it used to: a game hour is 40 real seconds and a day is 16 minutes, so a shift
  starting at 07:00 reaches dusk after about seven minutes and the rush hours come round quickly. Loan interest and insurance are charged on their own
  two-minute timer, so they are unchanged by the clock speed (`clockRate` in the config).
- **Night:** after dusk the vehicles light the scene: long headlight beams with a pool of light on the road, big alternating red
  and blue pulses from the light bars (red and white on an ambulance) across the street and the buildings, a floodlight round an
  engine working at a scene, a searchlight under a helicopter, and larger warm pools under the street lights.
- **Costs:** in Quick Response vehicles cost nothing to run (no upkeep, no crew wages); a career pays salaries and upkeep every game hour (see Game modes). Loan interest and the insurance premium, if you take them, are charged every two real minutes. A lost building costs $350 (scaled the same way), a life $700, and kits
  bought at a pharmacy $12 each.
- The balance can go negative; you just cannot buy anything until it recovers.

![Apparatus](docs/screenshot-station.png)

### Major incidents and the forest

Four minutes into each cycle the city can throw a **major incident**: an industrial fire, a
multi-building block fire, or a forest fire in one of the woods. Only one major incident is live at a
time, it waits until the district is nearly clear, and the small calls keep coming in the background.

The biggest woodland is the **Southeast Forest**: a pine forest of twenty-five blocks east of the river,
from the Eastside district down to the quay. No road runs through any forest, only round it, so a fire
deep inside is out of hose reach from the street: send the helicopter or the air tanker, or give a
firefighter the chainsaw and cut a track in for an engine.

A forest fire is an area, not a building. It grows, throws embers into any building it reaches, and
has to be fought on foot from the tree line: park on the nearest street, deploy the crew, and let
them work the edge. The deck gun can reach from the road if you get close enough. Select the fire on
the map (or click the smoke) to see its size, intensity and reward, and press **Dispatch**.

![Forest fire](docs/screenshot-wildfire.png)

### Sound

All sound is synthesised in the browser (no audio files): fire crackle, hose water, city wind, an engine
hum, sirens that wail for fire apparatus and yelp for ambulances (positioned left and right by where the
vehicle is on screen and quieter the further it is from the camera), station tones for a new call, a
klaxon for a major incident, chimes and a till for money, a boom when a building comes down, radio chirps
when you give an order. <kbd>M</kbd> or the Sound button mutes it; the setting is remembered. Browsers only
allow audio after a click or key press, so it starts with your first one.

### Shortcuts are on screen

Every action button carries its key, the roster numbers the vehicles, and a strip in the bottom-left
lists the pointer controls. <kbd>F1</kbd> opens the full list.

### Controls

**On a phone or tablet** the game is fully playable by touch, in portrait or landscape. Tap to select;
drag to pan; pinch to zoom (two fingers also pan). **Press and hold** on the map is the right-click:
it sends the selected unit there, or dispatches to a fire, wildfire, wreck or injured person. The
**Order** button does the same in two taps (tap it, then tap the map). The action bar at the bottom
scrolls sideways (Order, Dispatch, Deploy, Pack up, Station, Buy, Next); **Next** jumps to the next
incident. On narrow or short screens the unit list and incident list fold into popovers opened by the
**Units** and **Incidents** buttons, and the selection card becomes a sheet above the action bar.
Hydrant, pharmacy, hospital and equipment actions are buttons on the selection card.

| Input | Action |
|---|---|
| Left click | Select a vehicle, a crew member, a building, a wildfire, a wreck or an injured person |
| Right click | Send the selected unit there; on a burning building, wildfire, wreck or injured person, dispatch |
| Drag / arrow keys | Pan the map |
| Scroll | Zoom around the pointer |
| <kbd>1</kbd>–<kbd>9</kbd>, <kbd>0</kbd>, <kbd>Q</kbd> <kbd>W</kbd> <kbd>S</kbd> <kbd>I</kbd> <kbd>J</kbd> <kbd>L</kbd> <kbd>N</kbd> <kbd>O</kbd> <kbd>Y</kbd> | Select a vehicle. Every vehicle gets its own key (a digit first); select one and press **Shortcut** on its card, then the key you want, to change it. The vehicle that had that key takes the old one; Backspace clears a key |
| <kbd>D</kbd> | Dispatch the selected vehicle or firefighter (or the nearest idle one) to the selected building, else the fire that most needs it **and has the fewest units on it**; with nothing alight, to a forest fire or a building with people trapped. An ambulance goes to the nearest patient. If the selected engine is already on a job, <kbd>D</kbd> calls the next free one instead |
| <kbd>A</kbd> | **Dispatch all** (also the *Dispatch all* button above the incident list and *All* in the bottom bar): every free vehicle gets an incident of its own — fires, forest fires, injured people, people in the water, wrecks — nearest first, with fires and rescues before wrecks. Loaded ambulances head for the hospital. Exactly one vehicle goes to each incident, and vehicles with a nearly empty tank are not sent to fires. Nobody already on a job is pulled off it |
| <kbd>Z</kbd> | **Back all** (also a button beside *Dispatch all* and in the bottom bar): every vehicle drives back to its own station and drops its job; an ambulance with patients aboard goes to the hospital first |
| <kbd>U</kbd> | Show or hide the unit list (hidden by default) |
| <kbd>P</kbd> | Send the selected ambulance to the nearest pharmacy |
| <kbd>K</kbd> | Send the selected ambulance to the nearest hospital with its patients |
| <kbd>Tab</kbd> / <kbd>Home</kbd> | Next incident / back to Station 1 |
| <kbd>M</kbd> | Sound on or off |
| <kbd>E</kbd> / <kbd>R</kbd> | Deploy / recall the crew |
| <kbd>G</kbd> | Connect or detach the hydrant supply line |
| <kbd>F</kbd> / <kbd>X</kbd> / <kbd>V</kbd> / <kbd>T</kbd> | Hose / chainsaw / diving gear / rescue cutter for the selected firefighter (or someone from the selected vehicle) |
| Right-click with a chainsaw | Cut a track into the woods toward that point |
| <kbd>B</kbd> | Headquarters (fleet, finance, contracts) |
| <kbd>H</kbd> | Send the selected vehicle back to the station |
| <kbd>C</kbd> | Center on the selection |
| <kbd>Ctrl</kbd>+<kbd>S</kbd> | Save the shift |
| <kbd>Space</kbd> | Pause / resume |
| <kbd>F1</kbd> or <kbd>?</kbd> | Controls overlay |
| <kbd>Esc</kbd> | Close a panel, or clear the selection |

![On scene](docs/screenshot-engine.png)

## Game modes

The start screen offers three ways to play. **Quick Response** is the original game, unchanged: no
wages, no management. **Career** and **Challenges** are described below.

### Dispatch, ETA, reports and intel (all modes)

Select an incident and its card shows **intel** (severity, danger, explosion risk, secondary risks,
people trapped, the equipment it needs, the weather and traffic) and the **ETA** of every vehicle on
the way, drawn as a route on the map. **Presets** (Headquarters › Dispatch) send a whole combination
(for example two engines, a ladder, an ambulance and a rescue unit to a building fire) with one click;
a second click sends nothing more, and what is missing is reported. Presets can be created, edited and
deleted; units can be called off or sent to another incident. **Support agencies** (police, EMS, civil
protection, utility services, coast guard) are called from the card or the Dispatch tab. The
**Report** tab grades the shift S to A, B, C or D from resolution, response time, safety, property and
money — never from speed alone.

### Career

A persistent department. Hire and train firefighters, upgrade stations, manage money and reputation
over many 16-minute shifts, and grow from a Recruit Department to the National Emergency Service.

- **People**: each firefighter has a name, rank, level, five skills (firefighting, rescue, medical,
  driving, technical), certifications, fatigue and injuries. Skills change how fast water works, rescues
  and treatment go, and how fast a vehicle drives. A vehicle with no crew cannot be dispatched.
- **Stations**: seven upgrades (garage, training centre, medical centre, workshop, communication
  centre, equipment storage, fire watch tower), coverage by district and a comparison table.
- **Money**: salaries and maintenance every game hour, monthly government funding, budgets,
  bankruptcy warnings and emergency funding. The levels unlock vehicles, stations and upgrade levels.
- **Objectives**: main, secondary, daily and long-term goals with rewards.
- **End of shift**: Career › End shift (once half the shift has run) files the report, pays a performance
  bonus scaled to the time played, moves reputation and starts the next shift with your fleet, stations and
  people. Every shift has its own calls and wind.
- **Station budgets**: set a monthly budget per station in Stations (0 means no limit). Upkeep is always
  paid, but a vehicle, upgrade or training that would take the station over its budget is refused until
  next month or until you raise the budget.

### Sound

Headquarters has a sound panel: volume and five categories (alerts, radio, sirens, ambience, effects)
that can be switched off separately; <kbd>M</kbd> mutes everything. Police, EMS, civil protection, utility
services and the coast guard each have their own siren when they are on their way or on scene. Sounds are
rate-limited so a busy night never turns into noise.

### Advanced operations

Hazmat zones (protect crews with a hazmat unit or certified people; wash them down), structural
collapse (cutting gear, secondary collapses), evacuation zones with shelters, six multi-stage disasters
and weather. Disasters can strike a level-4 or higher career on their own; in any mode
`?disaster=earthquake` starts one.

### Challenges and scenarios

Eight scored challenges and a scenario editor (Headquarters › Play). Challenges and scenarios use
their own save slot and keep your best scores; they never touch Quick Response or career saves.

### Saves

Three independent slots: Quick Response (`firestation.save.v16`, the key earlier versions used), career
(`firestation.career.v1`) and the challenge in progress. A slot holds `{ format, kind, shift, campaign }`.
Shift saves are version 18 and campaigns version 2 (0.18).

- A bare version-16 Quick Response save still loads; the first time it is replaced a copy is kept
  under `<key>.bak`.
- A save from a newer game is never read or overwritten.
- An unreadable save is copied to `<key>.corrupt` rather than deleted.
- Missing or damaged fields get safe defaults; a damaged person record is repaired on load.
- Starting a new career asks first and keeps the old one under `firestation.career.v1.prev`.
- The first time a page writes to a slot, what was there is kept under `<slot>.replaced`.
- The start screen lists these backups under *Recover an earlier save*; restoring one keeps the save it
  replaces. An unloadable save says why instead of failing silently.
- A career is saved only while a shift is running; once a shift is filed the next shift is built
  before the next save.
- **The last three saves of each slot are kept** (`<key>.gen1` newest, `.gen2`, `.gen3`), at least two minutes
  apart, and appear under *Recover an earlier save*. What a failed save does:
  - *The live save* is never lost to it. If the browser refuses the write (storage full or blocked), or what was
    stored cannot be read back identical (or the read-back throws), the slot holds exactly what it held before, or
    stays empty; text that could not be checked is never left as the live save.
  - *The backups* are not touched by a failed save: every backup key is byte for byte as it was, on every failure
    path. A backup given up to make room for the new save is put back if the save then fails. They are only rotated
    after a new save has been written and read back, and a damaged live save is never copied over a good backup. To
    fit a save that is too big, a copy of the save being replaced (`.undo`, see below) goes first, then `.gen3`,
    `.gen2` and `.replaced`; the newest backup, the replaced career (`.prev`), the pre-0.18 save (`.bak`) and the copy
    of a damaged save (`.corrupt`) are never deleted to make room. Exception: if the repair write is refused as well
    and the browser is full, the given-up backups may not fit back.
  - *An interruption* (the tab or browser killed in the middle of a save). The save being replaced is first copied to
    `<key>.undo`, then the new save is written over the live slot and read back, then the previous save becomes
    `.gen1` and the copy is removed. A death after any one of those storage operations leaves the previous save
    and/or the new save readable; the next start settles it the same way every time (a leftover `.undo` is dropped if
    it duplicates a save, finished into `.gen1` when a backup is due, or used instead of a live save that does not
    read). This is proved by crashing a simulated browser after every storage operation of seven kinds of save.
    What it cannot do: a browser that stores half a value for one write loses the new save (never the old one); one
    that reports a write done and loses it later is undetectable; and when the browser is within about one save of
    full there is no room for both the copy and the new save, so a death in that window keeps the new save and the
    older backups but not the immediately previous save. localStorage has no transaction across keys, so nothing
    stronger can be promised.
- **Damaged or cut-short saves are noticed.** A write that was cut short cannot be parsed. A current save (envelope
  format 3) must carry an integrity block with the count of every list (vehicles, crews, patients, people in the
  water, wrecks, forest fires, changed buildings, a career's people) and a checksum of the shift and campaign text;
  a block that is missing, incomplete or malformed, or a save that no longer matches it, is damaged. Such a save is
  replaced on load by the newest readable copy, and a copy of it is kept. Saves written before 0.18 (0.17.1 wrote
  format 2 with no block) load as they always did; a hand-edited current save fails its checksum, so edit a copy,
  not the slot.
- A load repairs damaged values (a wrong type, an impossible number, a reference to something that is gone,
  a duplicated id), keeps fields it does not know, and tells you how many were repaired (the details are in the
  browser console).
- Saves are small: only buildings that changed are written. A shift in the middle of a busy incident is
  15–40 KB (it was over 200 KB), so with three backups a slot takes well under 200 KB.

## How it works

The game is a fixed 60 Hz simulation (`src/core/loop.js`) drawn to one canvas. Nothing in the
simulation knows about the DOM, and nothing in the renderer changes the simulation.

- **The city** (`src/data/city.js`) is generated from a seed: a 520×384 tile grid of blocks between 17
  avenues and 15 streets (not evenly spaced: the gaps are drawn from a seeded stream between fixed
  anchors), seven commercial centres, housing, shopping streets, industry on the quay and the river
  banks, parks, a big pine forest and several woods, pharmacies in a quarter of the blocks, and the
  original Station 1 quarter in the north-west where it always was. The sea is the southern shore and
  the river runs south through the east of the city under a bridge at every street.
- **The airport:** *Harbor City International Airport* in the east takes a box of blocks (the streets inside are taken out): a runway, a taxiway, an apron with
  parked airliners, a glass-roofed **terminal**, **hangars**, a **control tower**, a **fuel farm** and an
  airport fire station of their own. The paved airside counts as road, so engines can drive onto it.
- **Railway and tram:** big **railway stations** (vaulted roofs over the tracks) and **tram stops**
  (shelters with a yellow sign) stand in the business districts, along with a good many **malls**. The
  stations are joined by real lines (`src/data/transit.js`): the *Harbor Line* railway is an elevated
  viaduct over the streets with passenger trains running end to end and back, and two **tram** lines
  run on rails set into the streets, with overhead wire, yellow and red trams and a stop at each shelter.
  All of them are on the minimap. Where a train is depends only on the game clock.
- **Fire stations across the map:** Station 1 is yours; Station 2, the Harbour Dock, six regional
  stations (`$12,000`) and the airport station (`$18,000`) are for sale in Headquarters. Each has
  sixteen bays and a base hospital, and calls come from the district round every station you own.
- **Long drives:** a trip of more than about a hundred tiles is planned along the street lattice first
  (a few thousand junctions) and filled in leg by leg, so an engine crossing the whole map costs a few
  milliseconds, not seconds.
- **Incident scenes** (`src/systems/scenes.js`): sixty stories on top of the basic calls, each a row of
  data — a chimney or e-bike battery fire, carbon monoxide in a flat, a grease fire, a server-room fire,
  cladding racing up a tower, a crowd crush in a mall, a dust explosion, an ammonia leak, an aircraft
  overrunning the runway, a train derailment, a tram hitting a car, a tram derailment, a person under a tram, a fallen overhead wire, a
  campfire, lightning or arson in the woods, a bus crash, a tanker rollover, a kayaker in the river, and
  so on. A scene is something that can happen to a kind of building (or a stretch of forest, road or
  water) within reach of a station you own; it starts a fire, traps people, hurts people, spills
  chemicals or sets off a blast, and is scored like any other incident. Every block is cut into lots of different sizes, a
  few neighbouring blocks are merged (the street between them removed) into estates and squares, and
  each building knows its district (`building.zone`) and whether it is on the waterfront. The same
  seed always builds the same Harbor City.
- **Roads:** besides the straight avenues and streets there are about twenty **curvy roads**: winding
  streets through housing and shopping blocks, from one street to another (bezier curves stamped into
  the road map two tiles wide, drawn as smooth strokes; buildings are laid out round them).
- **Vehicles are not tied to roads:** they prefer roads (driving off them costs about a third more
  per tile) but take shortcuts across lots, lawns and lanes between the buildings, and park right
  beside the building they are sent to. They never go through a building, open water or the woods (a
  forest still needs a chainsaw track). A **wreck seals the whole width of the street**, pavement
  included, so nobody drives round it.
- **Navigation** (`src/systems/grid.js`, search buffers reused between calls) is A* on two tile layers: vehicles use open ground, preferring roads and the apron,
  crews walk anywhere that is not a building footprint. Paths are smoothed with a grid-traversal
  line check, so a diagonal can never clip a building.
- **Fire** (`src/systems/fire.js`) is a per-building intensity and structural integrity. Intensity
  grows, water knocks it down, integrity erodes, and a hot fire rolls to spread. A building at zero
  integrity becomes rubble and costs rating.
- **People** (`src/systems/civilians.js`) are inside every building at 07:00. Most get out, a few
  are trapped and marked on the building; a firefighter brings them out one at a time, and a
  collapse takes whoever is left.
- **The fleet** (`src/systems/units.js`) drives the roads, parks, deploys, walks to the nearest job
  it can reach with hose, sprays it, drains its tank, hooks up to hydrants and packs up. Each type
  has its own crew, tank, hose and deck-gun ranges.
- **Incidents** (`src/systems/incidents.js`) generate small calls near the station. Difficulty runs in
  cycles (`CONFIG.incidents.cycle`): the covered radius, call rate and the cap on open incidents grow
  through a cycle and reset at its end. Major incidents are gated to the later part of each cycle and
  to a nearly clear district, with rewards attached to each job.
- **Blockades and traffic** (`src/systems/blockades.js`) seal and reopen road tiles in the nav layer and run
  the traffic cars; **chains** (`src/systems/chains.js`) decides when a crash, a fuel fire, a pile-up or an
  explosion turns into the next incident; **wind** (`src/systems/wind.js`) is the shared direction and
  strength that fire, wildfire and particles read.
- **Medical** (`src/systems/medical.js`) owns the injured, their survival clocks, the kit stock and the
  hospital hand-over;
  **economy** (`src/systems/economy.js`) owns every credit that moves, the hourly payroll and the
  ledger; **audio** (`src/systems/audio.js`) is Web Audio synthesis driven by the state and the
  dispatch log.
- **Wildfires** (`src/systems/wildfire.js`) are growing areas that spread into buildings and are
  fought from the tree line.
- **Save** (`serialize` / `loadState` in `src/systems/game.js`) asks each system for its part through the
  persistence registry (`src/systems/persistence.js`); the entities' fields are declared in
  `src/systems/schema.js`. Everything goes to `localStorage`.
- **Rendering** (`src/render/render.js`) is a shallow 2.5D: footprints, lifted roofs, south walls,
  one painter's list for buildings, units and patients. Only the roads, trees and buildings in view
  are drawn, level-of-detail drops detail when zoomed out, district labels scale with the zoom and a
  cached minimap shows the whole map, the station, fires and patients. A day/night tint follows the clock.
- **UI** (`src/ui/hud.js`) is plain DOM over the canvas: the top bar, selection card, dispatch log,
  unit dock, incident list, Headquarters and overlays.

### Tuning

Every number lives in `src/core/config.js` — fire growth and spread, call cadence, vehicle stats and
prices, hydrant range, rewards, economy, camera and clock. Change one and rebuild; nothing else
needs editing.

### Development helpers

```
?autostart      skip the start screen
?warp=45        fast-forward 45 seconds before the first frame
?demo           start, light a hotel and send an engine
?burn           light three buildings
?buy=ladder     buy one vehicle of that type
?fleet=ladder,tanker,rescue   buy several
?credits=20000  override the starting credits
?station        open Headquarters
?water          start, open the Harbour Dock and buy boats, divers, an air tanker and the medic cars
?drown          start, and put people in the river or the harbour
?injured        start, and put two injured people near the station
?crash          start, and cause a traffic accident
?heli           start, and buy a helicopter
?pileup         start, and cause a pile-up
?fleet=ambulance,ladder   (buy several, ambulances included)
?hydrantpark    park Engine 1 beside a hydrant
?connect        connect that hydrant supply line
?wildfire       start a forest fire (the nearest wood to Station 1)
?scene=cladding play one incident scene by id (see src/systems/scenes.js)
?allstations    open every station
?goto=airport1  move the camera: airport1, rail, tram, station3, station4 ...
?zoom=0.8       set the opening zoom
?select=b7      select a building by id
?help           open the controls overlay
?career          start a career (?career=riverside or lean for the other starts)
?challenge=night start a built-in challenge by id (one-engine, no-water, night, highway, forest-siege, budget-crisis, mass-casualty, industrial)
?disaster=earthquake  start a disaster: earthquake, hurricane, airport, industrial, siege, blocks
```

`window.__fireStation` exposes the live state and camera for headless probes, and `step(seconds)` advances the
simulation by hand and draws a frame (for browsers that do not run animation frames in the background);
`lastStep` holds the sim, draw and HUD times of the last call.

## Project layout

```
index.html              the game — generated, self-contained, double-click to play
styles/game.css         the whole UI
src/main.js             canvas, camera, pointer, keyboard, save/load, HUD wiring
src/core/               config, maths, fixed-timestep loop
src/data/city.js        seeded Harbor City with its forest
src/systems/            navigation, fire, civilians, fleet, incidents, wildfires,
                        effects, events, game rules and save state
src/render/render.js    the 2.5D canvas renderer
src/ui/hud.js           DOM HUD, unit dock, incident list and screens
src/ui/command.js       Headquarters tabs (dispatch, people, stations, career, report, play), intel card
src/render/overlays.js  routes with ETAs, hazard and evacuation zones, collapses, upgrade markers
src/data/scenarios.js   the eight challenges and the scenario format and validator
test/                   city, navigation, fire, rescue, fleet, incidents, medical, economy,
                        world (map size, sound mapping, daylight) and save tests
tools/build.mjs         bundles src/ and the CSS into index.html
```

The distribution is the single `index.html`. Copy it to a desktop, a USB stick or a mail
attachment; it needs no other file and no network.

![Fire](docs/screenshot-fire.png)

![Hydrant supply](docs/screenshot-hydrant.png)

## Not built yet

An isometric art pass, a graphical map editor and recorded or voiced audio (the sound is all synthesised). The plan for what comes next is in NEXT_ROADMAP.md; what is verified and what is not is in RELEASE_STATUS.md; known weaknesses are in TECHNICAL_DEBT.md.
