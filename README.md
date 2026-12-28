# Wheel of Samsara

An isometric action-RPG set in a Mahayana Buddhist universe. A monk descends through the six realms of rebirth (Deva, Human, Asura, Animal, Preta, Naraka) to reach Nirvana. Vampire Survivors-style auto-combat meets Diablo 2-style classes, skill trees, gear, quests and bosses.

**Play:** https://drummondworking-max.github.io/Samsara/

Works on desktop (fullscreen) and phone. Progress is saved in your browser.

## Build from source
`python3 build.py` concatenates `src/` into `dist/`. The playable file is `index.html`.

---

# Darwin's Room

*Evolve, Survive, Reproduce, Reboot*

A second, separate game in this repository: a turn-based nature roguelike for phones. Sculpt a species from parts, release it into a forest, city, desert, beach or mountain, and keep it alive while every rival evolves in answer to it.

**Play:** https://drummondworking-max.github.io/Samsara/darwins-room/ (once merged to the published branch)

No build step: open `darwins-room/index.html`.

| File | What it holds |
| --- | --- |
| `data.js`, `rules.js` | All content: parts, clashes, species, biomes, forms, wagers |
| `sim.js` | The ecosystem. Pure state in, state out |
| `art.js`, `body.js`, `scene.js`, `acts.js`, `ways.js`, `pack.js`, `elements.js`, `great.js`, `traces.js`, `weather.js`, `omens.js`, `slab.js` | Generated pixel sprites, 8-way creature rig, lit scene, the four actions and their second and third courses, the strike from the turn before to the quiet after, what the land does, and the great animals on stage |
| `props.js`, `city.js`, `lands.js`, `last.js`, `map.js`, `photo.js` | Plants, scenery, the last stage, the island map and the family picture |
| `darwin.js`, `tutorial.js`, `hatch.js` | Darwin, the family line and the guided first life, from the egg |
| `cards.js` | What a change card shows: gains and every cost as icons, held to the rules by `tools/cards.mjs`; `tools/fits.js` tries every card on the page |
| `tools/acts.js` | Film strips of the four actions in any land, on a virtual clock: `node tools/acts.js outdir city feed,hide want=all` shows every course |
| `tools/strike.js` | One strike as a film strip, beaten or lost: `node tools/strike.js outdir forest beaten,lost pop=34` |
| `tools/perf.js` | How smooth it runs on a slowed-down machine: frame times, longest stalls, finger to first movement, memory. `why=1` names the parts of the worst frames, `root=dir` measures another copy |
| `tools/fit.js` | Every page and question as a contact sheet, with the longest names and numbers, and a list of all writing that touches, is cut or leaves its button |
| `tools/lag.js` | Whole runs through the real interface, in processor time, so a busy desktop does not spoil it: every stretch of work that would make a phone stumble, and memory over several runs. `why=20` says what the longest are made of |
| `tools/ending.js` | The end of the grand last stage as a strip of whole screens: `node tools/ending.js out.png pages=1` |
| `tools/pall.js` | The hard time: stills of its steps, and the day as a strip: `node tools/pall.js outdir forest steps=1,4,7 ends=larder,trait,lost` |
| `tools/tour.js` | Every place outside a turn as a contact sheet, with a save about ten runs old, and the words on each: `node tools/tour.js outdir w=360 h=640 only=stats1,guide part=1` |
| `tools/across.js` | One land on several turns of a run, side by side: `node tools/across.js outdir lands=beach,city turns=5,15,25,35 bare=1 mark=burn` |
| `tools/moments.js` | Film strips of three short moments: the herd walking in, the home growing, the clouds going from over a new land: `node tools/moments.js outdir what=arrive,home,clouds lands=city press=700` |
| `tools/events.js` | Every weather of a land next to the same scene without it: `node tools/events.js outdir lands=desert only=drought hour=1` |
| `tools/quiet.js` | Quiet turns as a film, six pictures a turn: `node tools/quiet.js $PWD out.png beach 15 roam,feed 300` (the last argument, 0 to 2, asks for one course only) |
| `tools/undef.mjs` | Names nobody has defined, and names given twice in one class or object, in every js file; `check.mjs` calls it and fails on one: `node tools/undef.mjs` (needs eslint) |
| `tools/run.js` | One whole run through the interface at its real pace: a picture per choice and one in the middle of each turn, then per turn how long none of yours was on the stage and how long a banner stood over it, and how often two things stood in one place or more than one in the middle third (`V=1` lists them): `node tools/run.js . outdir city 1 11 1` (`Q=1` without pictures, `FILM=1` films what follows the last press, `LOSE=1` plays badly on purpose). `python3 tools/seen.py outdir` (output saved as `outdir.txt`) sums it up: animals and things on the stage, whether yours stands out most, seconds with nothing moving or more than three moving, seconds until the first number |
| `pall.js` | The hard time, seen coming: seven steps in each land, the store and its stake, the day itself and the thaw |
| `hours.js`, `flag.js` | One small thing far off at each dawn, dusk and night, different in every land; the last night, dawn on the flag and the family that made it |
| `flag.js` | The flag that grows at the last three turns, the last night, and the morning behind it |
| `signs.js` | The name of every small picture: a press on one says it, and How to play draws them all. `tools/lines.js` plays whole runs and checks that no line of the text box is cut |
| `creator.js`, `tries.js`, `room.js`, `main.js` | Species creator, Darwin's room, screens, turn loop, saving |
| `audio.js` | Generated sound |
| `tools/` | `balance.sh` and `bots.mjs` (balance bots), `play.js` (plays the real interface), `check.mjs` (rules), `names.mjs` (names defined twice), `words.js` (how much the text box says, and how often twice) |
