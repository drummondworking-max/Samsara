/* Darwin's Room: the room itself. A study that fills up with everything you have met, raised and become. */
(() => {
const { BIOMES, ORDER, TIERS, PARTS, FOUNDERS, COATS, EVENTS, TRAITS } = DATA, { FORMS } = RULES;
/* ---------- field notes, one dry line each ---------- */
const NOTES = {
  Snapdragon: 'It snapped at me. I had been warned, and by its own name.',
  Mossbell: 'Eaten by everyone, resented by no one. I aspire to its temperament.',
  Lanternfruit: 'Glows so that it may be found. I question the strategy.',
  Elderwick: 'I tasted a small piece. The wallpaper has been talking since Tuesday.',
  'Gilt moth': 'Ate the lining of my good coat, and then, I am told, the good coat.',
  Rotweevil: 'Cleans up after everybody. Is never invited to anything.',
  Thistlehare: 'Two ears, four legs and no intention of staying for the drawing.',
  Toadstool: 'Sat on it once. We were both changed by the experience.',
  Bramblebuck: 'Grows a hedge on its head and then gets it caught in a hedge.',
  Duskfang: 'Comes out at dusk. I have begun going in at dusk.',
  Needlegnat: 'I have studied it closely. It insisted.',
  Conkerhog: 'Every autumn boys try to thread it on a string. Every autumn they learn.',
  Knitviper: 'My aunt made one just like it. Hers was also too tight at the neck.',
  Moonhoot: 'It waxes, it wanes, and it never once blinks first.',
  Snufflemaw: 'Will eat a mushroom, a mouse or a notebook. I know about the notebook.',
  Crabapple: 'Keeps the doctor away by pinching the doctor.',
  Gloamwing: 'Hangs upside down and thinks the rest of us odd.',
  Lunawolf: 'Howls at the moon, then flies into it, repeatedly.',
  Dandelion: 'One good sneeze and the king of beasts is bald.',
  'Briar King': 'Bowed to it, out of respect. Remained down there, out of sense.',
  Pavobear: 'Fans out its tail so that you may admire what is about to eat you.',
  'Pitcher plant': 'Smiles at flies. I was offered a glass and declined.',
  Kerbthistle: 'Thrives where nobody has watered anything in years.',
  'Brimming bin': 'I listed it as a plant. It has roots. Do not look at the roots.',
  Lampcap: 'A mushroom that keeps office hours.',
  'Lamp moth': 'Has loved one lamp all its life. The lamp has said nothing.',
  'Drain roach': 'Will outlive us all, and has already chosen the furniture.',
  Statuedove: 'So still that a second pigeon had already sat on it.',
  Hydrangutan: 'I asked it the way to the zoo. It offered me a shower.',
  Pineapigeon: 'Prickly outside, sweet within, and on my window sill at five.',
  'Signal fox': 'Its tail showed green. I crossed. I should not have crossed.',
  'Mattress bug': 'We have been sharing a bed. Only one of us was told.',
  Crumbdove: 'Always lands butter side down.',
  Brollybat: 'Opens indoors. My luck has not been the same.',
  Potholer: 'The road was perfectly good until it had an idea.',
  'Bin bandit': 'Wears a mask, washes its hands, steals the soap.',
  Coconoon: 'I dropped it to see if it would crack. The floor cracked.',
  'The Commuter': 'Moves in herds, avoids all eye contact, feeds on the 8.15.',
  Bananape: 'Slips on its own relations.',
  'Underpass king': 'It asked for a toll. I gave it my hat and considered it cheap.',
  Taxigator: 'It stopped when I raised my arm. It very nearly kept the arm.',
  'Prickly hare': 'Sat still for an hour before I saw that it was planted.',
  Candlespine: 'Lights up at night, so you can see what you have sat on.',
  'Ghost agave': 'Waits a hundred years to flower. I missed it by an afternoon.',
  Rustbrush: 'Tastes of nails. I did not ask myself how I knew.',
  'Ember locust': 'One is a guest. A thousand is a weather report.',
  'Glass scarab': 'So polished that I caught it admiring me in it.',
  'Dune jerrit': 'Has never drunk water, and makes sure one knows it.',
  Cactupine: 'I offered my hand in friendship. The tweezers are over there.',
  Sandwhip: 'The dune moved. Then the dune looked at me.',
  'Dust tick': 'Patience, thirst and eight legs. It would do well in law.',
  Pyramidillo: 'Rolls up when alarmed, but only onto a side.',
  'Jackal lantern': 'Grins all night. By November it is not smiling so much.',
  Pharaonyx: 'Expects to be buried with its servants. I declined the post.',
  'Kettle skink': 'Whistles when it is ready. Ready for what, I did not stay to see.',
  Watermelephant: 'Never forgets, and spits the pips at whoever it remembers.',
  Sunstalker: 'Hunts at noon, when only it and one naturalist are outdoors.',
  Sunflowl: 'Turns its face to the sun all day, and its head all the way round.',
  Corncobra: 'In very hot weather it goes off. Stand well back.',
  'Mirage wyrm': 'I ran from it for an hour. It may not have been there.',
  Scorvulture: 'Too impatient to circle. It brings its own ending.',
  'Bird of paradise': 'Waited all day for it to fly off. It has roots.',
  Seagrape: 'Neither of the sea nor a grape. Bottles rather well.',
  Tasselpalm: 'Drops its fruit on the thoughtful. I now think elsewhere.',
  Tidekelp: 'Has been waving at me all morning. I waved back, once.',
  Foamfly: 'Lives one day and spends it at the seaside. Quite right.',
  Sandhopper: 'I turned over a stone. Four hundred had other plans.',
  Pebbleback: 'I put my tea on it. Both were gone by four o\'clock.',
  Jellyhart: 'Graceful, transparent, and not to be stroked. I have the rash to prove it.',
  'Reef stoat': 'Got into the hamper. Left the cucumber sandwiches, as anyone would.',
  'Kelp louse': 'Small, damp, attached. I had a cousin like it.',
  Cloudcalf: 'Light rain is expected wherever it is upset.',
  Coralk: 'Every spring it sheds a reef.',
  'Beacon walrus': 'Guides ships home, and eats what falls off them.',
  'Gull warden': 'Took my chip, my hat and my faith in birds.',
  Lobstrich: 'Buries its head in the sand and leaves the claws outside.',
  Brinejaw: 'Smiles with all of it. There is a good deal of it.',
  'Drowned queen': 'Curtsey, and walk backwards. Do not stop walking backwards.',
  Kraquila: 'Eight arms and two wings. It never has to choose.',
  Coralligator: 'I took it for a reef and moored to it. We went quite a distance.',
  'Tiger lily': 'I water it from the far end of the garden.',
  Snowcress: 'Peppery, cheerful, and first up after the avalanche.',
  Ironlichen: 'Grows a thumb\'s width in a century. Finds me hasty.',
  'Dwarf pine': 'A mighty tree, if one lies down.',
  Frostmidge: 'I had thought the cold would keep them off. It keeps them fresh.',
  'Stone beetle': 'I pocketed it as a pebble. It pocketed my lunch.',
  Pikling: 'Shouts at everything from a rock. It would do well in Parliament.',
  Ramshell: 'Charges at one mile a day. I had time to finish my tea.',
  Whitefoot: 'The snow was empty. Then the snow had eyes.',
  'Chill mite': 'Bites so cold that one is grateful for the swelling.',
  Marmitten: 'There is only ever one. The other is always lost.',
  Lynxicle: 'Hangs from the ledge until the thaw, or until dinner.',
  Volcanyak: 'Placid for centuries. I arrived, as usual, on the day.',
  'Raven duke': 'Holds a title, a grudge and my pocket watch.',
  Pinegolin: 'Opens in dry weather. Shuts on fingers.',
  'Talus wolf': 'Polite enough to let me see it. Clever enough to be the second one.',
  Strawbeary: 'Smells wonderful. So did I, evidently.',
  Avalanche: 'I shouted its name to make a note of it. That was the mistake.',
  Mantoth: 'It appears to be praying. So, shortly, was I.',
  Rabbage: 'I brought two home to compare. I have moved out of the kitchen.',
  Monstera: 'Follows the postman. Requires indirect light.',
  Bindweasel: 'Pulled one up. There are now three, and they are cross.',
  'The Visitor': 'Not descended from anything here. Seemed sorry for us.',
  Glimmerling: 'My lamp went out when it came in, and I could still read.',
};
const CHANGED = {
  wings: 'It let go of the ground first and thought about it second.', hooks: 'It now looks at trees the way I look at stairs.', spades: 'The lawn is finished.', springs: 'Goes up beautifully. Coming down is still under study.', sting: 'The end of the animal is now the end of the matter.', grinders: 'It ate its greens, and then whoever had been growing them.', shed: 'Lighter, quicker, and rather chilly.', twohead: 'They agree on dinner and nothing else.', giant: 'We have had to widen the page.', dwarf: 'Everything is there. There is just less of it.', nocturnal: 'It keeps the hours of a poet and the diet of a burglar.', sixlegs: 'Two spare, in case of bears.', longneck: 'It sees everything coming, and is seen seeing it.', pouch: 'Contains two young, a snail and my other glove.', glow: 'One can read by it. One can also find it.', stubbed: 'It has already forgiven the tail.', lantern: 'Supper comes to look at it. I went to look at it too.', finery: 'Late for everything, and worth it.', crust: 'I sat down on it. It was not a rock.',
  vampire: 'Declined the garlic. Asked about my neighbours.', hedgehog: 'The pack has reconsidered.', granary: 'Forgets where it buried things. Forests result.', owl: 'I looked away first. One does.', siren: 'I heard it sing and have now proposed to a pond.', stampede: 'The meadow is where it was. It is flatter.',
  kraken: 'We shook hands. It took most of the morning.', phoenix: 'I had already written the obituary. Kept it, for next time.', snail: 'Knocked twice. It was in, and not receiving.', medusa: 'Sketched it in a mirror. The snakes posed separately.', treant: 'I sat in its shade until the shade left.', pharaoh: 'It has asked for a pyramid. I offered the shed.', dragon: 'Supper is served warm, along with the table.', unicorn: 'Saw one. Nobody believes the sketch, me included.',
  jugger: 'I counted eleven teeth around it. None were its own.', swarm: 'I began a census. The census has been eaten.', ghost: 'This jar is occupied. I am nearly sure.', venom: 'Nothing has eaten two.', apex: 'The food chain is now rather a short one.', garden: 'It weeds. I have offered it a position.', court: 'The night is in session. All rise, quietly.', weather: 'Went out in the storm to complain that it was mild.', wind: 'My sketch of it is one line.', canopy: 'Has not touched the ground since March, on principle.', symb: 'It and its fleas have come to an understanding.',
};
/* ---------- the catalogue ---------- */
const blank = () => Object.fromEntries(Object.keys(TRAITS).map(k => [k, 0]));
const BOOK = {}, HOME = {}, reg = (d, b, late) => { (BOOK[d.name] ||= { ...d, t: { ...blank(), ...d.t }, in: [], late, when: d.when || '' }).in.push(b); (HOME[b] ||= []).includes(d.name) || HOME[b].push(d.name); };
for (const b of ORDER) { const B = BIOMES[b], T = B.temp; B.start.forEach(d => reg(d, b, 0)); (B.alt || []).forEach(d => reg(d, b, -1)); B.arrive.forEach(([at, ...L]) => L.forEach(d => reg(d, b, at))); for (const n of HOME[b]) { const t = BOOK[n].t; if (BOOK[n].kind !== 'plant') { t.heat = Math.max(t.heat, Math.max(...T) - 1); t.cold = Math.max(t.cold, -Math.min(...T) - 1); } } }
for (const k in EVENTS) if (EVENTS[k].sp) reg(EVENTS[k].sp, 'far', 9);
const NAMES = Object.keys(BOOK), TURNS = () => [...Object.keys(RULES.MUTS || {}), ...Object.keys(RULES.FUSE || {}), ...Object.keys(FORMS)], TURN = id => FORMS[id] || RULES.MUTS?.[id] || RULES.FUSE?.[id];
const MILES = [[6, 'rug', 'a rug'], [14, 'fern', 'a fern'], [24, 'drapes', 'curtains'], [36, 'skull', 'a fossil'], [48, 'scope', 'a telescope'], [62, 'clock', 'a clock'], [78, 'bowl', 'a goldfish'], [NAMES.length, 'crown', 'a crown for the cat']];
/* ---------- the record, kept inside M so it travels with the save ---------- */
const KEEP = 24, mem = () => globalThis.GAME?.M;
function rec(M = mem()) {
  if (!M) return { m: [], r: [], t: [], n: 0 };
  let q = M.room; if (q && Array.isArray(q.m) && Array.isArray(q.r) && Array.isArray(q.t)) return q;
  q = M.room = { m: [], r: [], t: [], n: 0 };
  for (const k in M.medals || {}) { const B = BIOMES[k.slice(0, -1)]; if (B && M.medals[k]) for (const d of B.start) if (!q.m.includes(d.name)) q.m.push(d.name); }
  for (const k in M.claimed || {}) { const [s, id] = k.split('.'), n = PARTS[s]?.[id]?.from; if (BOOK[n] && !q.m.includes(n)) q.m.push(n); }
  return q;
}
const things = q => MILES.filter(m => m[0] <= q.m.length).length;
const met = x => { const q = rec(); q.h ??= things(q); for (const n of typeof x === 'string' ? [x] : x.sp.map(s => s.name)) if (BOOK[n] && !q.m.includes(n)) q.m.push(n); };
const took = id => { const q = rec(); if (TURN(id) && !q.t.includes(id)) q.t.push(id); };
const lean = o => Object.fromEntries(Object.entries(o || {}).filter(([, v]) => v).map(([k, v]) => [k, typeof v === 'number' ? Math.round(v * 100) / 100 : v]));
function raised(S) {
  const q = rec(); if (q.r[0]?.s === S.seed) return; // the end screen can be reached twice after a reload
  const G = ART.now(S), t = SIM.me(S).t, won = S.over === 'won', D = Object.entries(S.deaths).sort((a, b) => b[1] - a[1])[0], by = Object.entries(S.by).sort((a, b) => b[1] - a[1])[0];
  const best = Object.entries(t).filter(([k]) => k !== 'size').sort((a, b) => b[1] - a[1])[0];
  q.r.unshift({ s: S.seed, n: S.name, b: S.biome, i: S.tier, u: S.turn, w: won ? 1 : 0, p: Math.round(S.peakPop), k: Math.round(SIM.heads(S)), q: best, f: S.forms[S.forms.length - 1], e: D[1] < 1 ? '' : D[0] === 'hunted' && by ? by[0] : D[0], g: { ...G, traits: lean(G.traits), show: lean(G.show), armor: undefined, toxin: undefined } });
  while (q.r.length > KEEP) { let j = q.r.length - 1; while (j > 1 && q.r[j].a) j--; q.r.splice(j, 1); } /* whoever Darwin asked for stays */ q.n = (q.n || 0) + 1;
}
/* the gallery: every win a frame. Kept is what it takes to paint the picture again, never the picture. Newest first */
const HOOKS = 11, prints = new Map();
function wall() {
  const q = rec(); if (Array.isArray(q.g)) return q.g; /* saves from before the gallery: the winners on the shelf sit for a portrait, one animal each */
  q.g = q.r.filter(r => r.w && r.g?.parts && BIOMES[r.b]).slice(0, HOOKS).map(r => ({ s: r.s, n: r.n, b: r.b, i: r.i, h: `${r.f && FORMS[r.f] ? FORMS[r.f].name + ' of' : 'Won'} the ${BIOMES[r.b].name}${['', ' II', ' III'][r.i] || ''}`, t: r.u, x: `${r.k} of them saw the end`, l: [JSON.parse(JSON.stringify(r.g))] })); return q.g;
}
/* over the number, the oldest picture of a stage that hangs there twice goes first. The one from the last door stays */
function hang(n) { const L = wall(); if (L[0]?.s === n.s) return L[0]; L.unshift(n); while (L.length > HOOKS) { const at = o => o.b + o.i; let j = L.length - 1; while (j > 0 && (L[j].g || L.filter(o => at(o) === at(L[j])).length < 2)) j--; if (!j) { j = L.length - 1; while (j > 1 && L[j].g) j--; } L.splice(j, 1); } return n; }
const print = (n, c) => prints.set(n.s, c);
/* ---------- Darwin's commission: one sheet for each wish. In pencil what he imagines; once it has stood before him, your animal in ink over it ---------- */
const WISH = { dove: { arms: 'wing', mouth: 'beak', body: 'puff', tail: 'stub', ears: 'nub', skin: 'feather', size: 3 }, badger: { arms: 'claw', mouth: 'fang', body: 'lope', eyes: 'hunter', tail: 'brush', size: 4 }, knight: { skin: 'plate', arms: 'fore', legs: 'paw', tail: 'club', ears: 'nub', body: 'hunch', size: 4 }, miser: { mouth: 'mixed', body: 'puff', tail: 'brush', ears: 'tall', arms: 'spade', size: 3 }, ox: { ears: 'ram', body: 'hunch', mouth: 'tusk', legs: 'hoof', size: 6 }, wasp: { arms: 'moth', tail: 'sting', eyes: 'comp', skin: 'slick', size: 2 }, owl: { mouth: 'fang', eyes: 'wide', ears: 'fan', body: 'slink', tail: 'brush', size: 4 }, monk: { arms: 'spade', eyes: 'bead', body: 'slink', ears: 'nub', mouth: 'molar', size: 3 }, hare: { ears: 'tall', legs: 'spring', body: 'lope', tail: 'stub', size: 3 }, odd: { mouth: 'trunk', ears: 'petal', legs: 'stilt', tail: 'train', arms: 'pincer', size: 4 } };
const asks = () => RULES.COMMISSION.list, drawn = id => rec().r.find(r => r.a === id), done1 = () => asks().filter(w => mem()?.asked?.[w.id]);
/* every line of a figure and nothing else: the edge, and wherever light turns to dark inside it */
const lines = (c, f) => { const w = c.width, h = c.height, d = c.getContext('2d').getImageData(0, 0, w, h).data, at = (x, y) => { const i = (y * w + x) * 4; return x < 0 || y < 0 || x >= w || y >= h || d[i + 3] < 90 ? -1 : d[i] * .3 + d[i + 1] * .6 + d[i + 2] * .1; }; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const v = at(x, y); if (v < 0) continue; const i = (y * w + x) * 4, edge = at(x - 1, y) < 0 || at(x + 1, y) < 0 || at(x, y - 1) < 0 || at(x, y + 1) < 0, n = !edge && Math.max(at(x + 1, y), at(x, y + 1)) - v > 26 || !edge && v - Math.max(at(x + 1, y), at(x, y + 1)) > 60; f(x, y, edge ? 2 : n ? 1 : 0, v, [d[i], d[i + 1], d[i + 2]]); } };
const imagined = id => once('wish' + id, () => { const { size, ...p } = WISH[id], F = FOUNDERS[0], t = blank(); t.size = size; return fit(s => ART.creature(ART.preview({ ...F.parts, ...p }, {}, {}, t, { at: F.at, c: F.c || COATS[F.hue].c, pat: 0, form: [], mut: [], lead: 0, last: '' }), { a: /wing|moth/.test(p.arms) ? 'air' : 'idle', p: /wing|moth/.test(p.arms) ? .8 : .15 }, s, { dir: /wing|moth/.test(p.arms) ? 0 : 1 }).lit(), 3.4, 82, 60); });
/* u: how far the pen has come, 0 to 1 */
function paper(id, u = 1, w = 100, h = 74) {
  const c = ART.canvas(w, h), was = g, r = drawn(id), base = h - 9; g = c.getContext('2d'); R(0, 0, w, h, '#efe0bc'); for (let i = 0; i < 90; i++) R(i * 37 % w, i * 53 % h, 2, 1, i % 3 ? '#e6d4aa' : '#f6eacc'); R(0, h - 2, w, 2, '#d8c294'); R(w - 2, 0, 2, h, '#d8c294');
  const s = imagined(id), x0 = (w - s.width >> 1), y0 = base - s.height, ink = !!r && u > 0, dot = (x, y, k, a) => { g.globalAlpha = a; R(x, y, 1, 1, k); };
  for (let x = 8; x < w - 8; x++) if ((x * 7) % 11 < 8) dot(x, base + (Math.sin(x * .3) * .8 | 0), '#8a7a6a', .55); /* the ground, one stroke */
  lines(s, (x, y, k, v) => { const j = Math.round(Math.sin(y * .23 + 1) * .8), pale = ink ? .3 : 1; if (k === 2) { dot(x0 + x + j, y0 + y, '#5a4e54', .85 * pale); if (y % 13 < 5) dot(x0 + x + j + (x < s.width / 2 ? -2 : 2), y0 + y - 1, '#8a7c78', .3 * pale); } else if (v < 45) dot(x0 + x + j, y0 + y, '#4a3e48', .9 * pale); else if (k) dot(x0 + x + j, y0 + y, '#6a5c60', .7 * pale); else if (v < 120 && (x + y) % 3 === 0) dot(x0 + x + j, y0 + y, '#7a6c6c', .5 * pale); });
  if (ink) { const m = once('ink' + r.s, () => fit(s => ART.creature(genome(r), { a: 'idle', p: .15 }, s, { dir: 1 }).lit(), 3.4, 82, 60)), X = w - m.width >> 1, Y = base - m.height, end = Math.round(m.width * u); lines(m, (x, y, k, v, q) => { if (x > end) return; if (k === 2) return dot(X + x, Y + y, '#1c1638', 1); if (x < end - 6) { g.globalAlpha = .8; R(X + x, Y + y, 1, 1, `rgb(${q})`); } if (k) dot(X + x, Y + y, '#1c1638', .8); }); if (u < 1) { g.globalAlpha = 1; line(X + end, Y + (m.height >> 1), X + end + 9, Y + (m.height >> 1) - 15, K, 3); line(X + end + 1, Y + (m.height >> 1) - 1, X + end + 9, Y + (m.height >> 1) - 15, '#f4f0ff', 1); } }
  g.globalAlpha = 1; g = was; return c;
}
/* the sheet as a page for main.js: the picture, and a way to let the pen run */
const sheet9 = (id, run, calm9) => { const c = paper(id, run && !calm9 ? 0 : 1); if (run && !calm9) { const t0 = performance.now(); const go = () => { const u = Math.min(1, Math.max(0, (performance.now() - t0 - 700) / 1500)); c.getContext('2d').drawImage(paper(id, u), 0, 0); if (u < 1 && (c.isConnected || u === 0 && performance.now() - t0 < 3000)) requestAnimationFrame(go); }; requestAnimationFrame(go); } return c; };
const granted = id => { const q = rec(); if (q.r[0]) q.r[0].a = id; };
const genome = r => ({ ...r.g, traits: { ...blank(), ...r.g.traits }, armor: r.g.traits?.armor || 0, toxin: r.g.traits?.toxin || 0 });
/* ---------- drawing animals ---------- */
const bugS = d => d.look.bug, art = (d, sc, pose, p, dir = 1) => d.kind === 'plant' ? ART.plant(d.look.plant, d.look.c, d.t, 5, sc, .1).lit() : d.look.bug ? ART.insect({ ...d.look, armor: d.t.armor, t: d.t }, p, sc * 1.8, dir).lit() : ART.creature(d.G ||= ART.wildLook({ ...d, muts: [] }), { a: pose || rest(d.look), p }, sc, { dir }).lit();
const rest = l => /wing|moth/.test(l?.arms) ? 'air' : 'idle';
const fit = (f, sc, w, h) => { let c = f(sc); if (c.width > w || c.height > h) c = f(sc * Math.max(.4, Math.min(w / c.width, h / c.height) * .97)); return c; };
const kept = new Map(), once = (k, f) => { if (!kept.has(k)) kept.set(k, f()); return kept.get(k); };
const portrait = n => once('s' + n, () => { const d = BOOK[n]; return fit(s => art(d, s, 0, .15), d.kind === 'plant' ? .8 : .72 + d.t.size * .022, 20, 19); });
const shade = (k, c, col) => once('x' + k, () => { const o = ART.canvas(c.width, c.height), g = o.getContext('2d'); g.drawImage(c, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = col; g.fillRect(0, 0, o.width, o.height); return o; });
const jarred = (r, w = 17, h = 17) => once('r' + r.n + r.u + r.b + r.i + r.p, () => fit(s => ART.creature(genome(r), { a: 'idle', p: .15 }, s, { dir: 1 }).lit(), .85, w, h));
const model = id => { const f = FOUNDERS[0], F = FORMS[id], U = RULES.FUSE?.[id], W = RULES.MUTS?.[id]; const t = blank(), parts = { ...f.parts, ...(W?.swap ? { [W.swap[0]]: W.swap[1] } : {}) }; if (F) for (const k in F.need) t[k] = F.need[k]; return ART.preview(parts, {}, {}, t, { at: f.at, c: f.c || COATS[f.hue].c, pat: f.pat, form: F ? [id] : [], mut: F ? [] : [id], lead: F ? id : 0, last: F || U ? '' : 'mut:' + id }); };
const plate = id => once('t' + id, () => fit(s => ART.creature(model(id), { a: 'idle', p: .15 }, s, { dir: 1 }).lit(), .85, 21, 20));
/* ---------- the brush ---------- */
const K = '#160e1e', W0 = '#3a2026', W1 = '#5c3226', W2 = '#87482c', W3 = '#b26a34', W4 = '#dc9a4a';
let g; const R = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x | 0, y | 0, w | 0, h | 0); };
const box = (x, y, w, h, c, hi, lo) => { R(x, y, w, h, K); R(x + 1, y + 1, w - 2, h - 2, c); if (hi) R(x + 1, y + 1, w - 2, 1, hi); if (lo) { R(x + 1, y + h - 2, w - 2, 1, lo); R(x + w - 2, y + 1, 1, h - 2, lo); } };
const disc = (x, y, rx, ry, c) => { for (let j = -ry; j <= ry; j++) { const w = Math.round(rx * Math.sqrt(Math.max(0, 1 - (j / (ry + .4)) ** 2))); R(x - w, y + j, w * 2 + 1, 1, c); } };
const line = (x0, y0, x1, y1, c, w = 1) => { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1); for (let i = 0; i <= n; i++) R(Math.round(x0 + (x1 - x0) * i / n), Math.round(y0 + (y1 - y0) * i / n), w, w, c); };
const map = (x, y, rows, pal) => rows.forEach((r, j) => { for (let i = 0; i < r.length; i++) if (pal[r[i]]) R(x + i, y + j, 1, 1, pal[r[i]]); });
const put = (c, x, y, flip) => { x = Math.round(x - c.width / 2); y = Math.round(y - c.height); if (!flip) return g.drawImage(c, x, y); g.save(); g.translate(x + c.width, y); g.scale(-1, 1); g.drawImage(c, 0, 0); g.restore(); };
const rnd = s => () => (s = Math.imul(s ^ s >>> 15, 2246822519) + 1 | 0, (s >>> 8 & 0xffff) / 65536);
const HUE = { forest: ['#24483c', '#2c5646', '#cfe0b0', '#8fb46c'], city: ['#332a5a', '#3d336a', '#d8ccf0', '#9484c8'], desert: ['#6a3330', '#7a3f36', '#f6dcaa', '#dc9c58'], beach: ['#1f4a66', '#285876', '#c4ecec', '#e8cc88'], mountain: ['#303c68', '#3a4878', '#dce8fa', '#96a8d4'], far: ['#2a2048', '#352a5a', '#c8f0dc', '#6cb89c'], wall: ['#54202e', '#642a36', '#f6dcaa', '#dc9c58'] };
/* ---------- the study: where things stand ---------- */
function plan(W, H) {
  const wide = W >= 340, h = Math.max(H, wide ? 151 : 236), low = wide && h < 208, top = low ? 33 : 40, F = h - (low ? 42 : wide ? 52 : 60), cw = wide ? W < 412 ? 60 : 84 : 52;
  const cases = wide ? [{ x: 10, w: cw }, { x: W - cw - 10, w: cw }] : [{ x: 3, w: cw }], win = wide ? { x: (W >> 1) - 92, y: low ? 28 : 34, w: 90, h: low ? F - 63 : 72 } : { x: 55 + (W - 55 - 46 >> 1), y: 44, w: 46, h: 50 };
  const desk = wide ? { x: (W >> 1) + 14, w: 92 } : { x: 61, w: W - 65 }; desk.y = F - 22; const shelf = wide ? { x: (W >> 1) + 20, w: 78, y: low ? 48 : 74 } : { x: 62, w: W - 68, y: 120 };
  return { W, h, F, top, wide, cases, win, desk, shelf, rug: { x: wide ? W >> 1 : (W >> 1) + 2, y: h - (low ? 19 : wide ? 24 : 27), rx: wide ? 92 : 45, ry: low ? 12 : wide ? 14 : 15 }, lamp: { x: desk.x + 11, y: desk.y }, globe: { x: desk.x + desk.w - 15, y: desk.y }, cat: { x: wide ? (W >> 1) - 46 : (W >> 1) - 22, y: h - (low ? 12 : wide ? 18 : 20) }, fern: { x: wide ? 112 : 13, y: h - 6 }, scope: { x: wide ? W - 116 : W - 17, y: h - 5 } };
}
const rows = P => Math.floor((P.F - 14 - P.top - 2) / 27);
function bookcase(C, P, q, second) {
  const { x, w } = C, y = P.top, b = P.F + 7, n = rows(P), r = rnd(second ? 91 : 17), per = Math.floor((w - 6) / 22); C.jars = [];
  R(x + 2, b, w, 3, '#00000050'); box(x, y, w, b - y, W1, W3, W0); R(x + 3, y + 3, w - 6, b - y - 6, '#2c161e'); box(x - 2, y - 3, w + 4, 5, W3, W4, W2);
  for (let i = 0; i < n; i++) { const fy = y + 27 * (i + 1); R(x + 3, fy - 25, w - 6, 3, '#1e0f18'); R(x + 1, fy, w - 2, 3, W2); R(x + 1, fy, w - 2, 1, W4); R(x + 1, fy + 3, w - 2, 1, K); C.jars.push(fy); }
  const cy = y + 27 * n + 4; if (b - cy > 9) { for (const s of [0, 1]) { const dw = w - 6 >> 1; box(x + 3 + s * dw, cy, dw, b - cy - 3, W2, W3, W1); R(x + 3 + (s ? dw + 3 : dw - 5), cy + (b - cy >> 1) - 2, 2, 2, W4); } }
  /* books: one more for every few species met */
  const BC = ['#b43c40', '#2f7a68', '#d89a3a', '#3d5a9c', '#7c4a8c', '#e0d0a8', '#5c8a3c'], shelves = second ? [0, 1] : [0], total = Math.round(q.m.length / NAMES.length * shelves.length * (w - 8) / 3.4); let c = 0;
  for (const s of shelves) { let bx = x + 4; const fy = C.jars[s]; while (c < total && bx < x + w - 7) { const bw = 3 + (r() * 2 | 0), bh = 13 + (r() * 7 | 0), k = BC[r() * 7 | 0]; R(bx, fy - bh, bw, bh, K); R(bx, fy - bh + 1, bw - 1, bh - 1, k); R(bx, fy - bh + 3, bw - 1, 1, '#f0d890'); bx += bw; c++; } if (bx < x + w - 14 && bx > x + 4) { line(bx + 1, fy - 13, bx + 5, fy - 1, K, 3); line(bx + 2, fy - 12, bx + 5, fy - 2, '#c86a3a', 1); } }
  if (!total) { const X = x + w - 4, Y = C.jars[0] - 24; for (const d of [3, 6, 9]) line(X - d, Y, X, Y + d, '#8c8498'); line(X, Y, X - 6, Y + 6, '#8c8498'); }
  C.slots = []; for (let i = shelves.length; i < n; i++) for (let k = 0; k < per; k++) C.slots.push([x + 3 + (w - 6) / per * (k + .5) | 0, C.jars[i]]);
}
const wishAt = P => [P.desk.x + (P.desk.w >> 1) - 34, P.desk.y + 2];
function jar(x, y, c, won, empty) { /* x centre, y shelf */
  R(x - 10, y - 3, 21, 3, K); R(x - 9, y - 3, 19, 2, won === 2 ? '#c8404c' : won ? '#e8b440' : W2); R(x - 9, y - 3, 19, 1, won === 2 ? '#ff8a80' : won ? '#ffe28a' : W3); if (empty) { R(x - 6, y - 4, 13, 1, '#5a4a5c'); return; }
  R(x - 8, y - 20, 17, 17, '#b8dcdc30'); put(c, x, y - 3); const L = '#dff4f0', D = '#7fb0b8';
  R(x - 9, y - 17, 1, 14, D); R(x + 9, y - 17, 1, 14, D); R(x - 8, y - 19, 1, 2, D); R(x + 8, y - 19, 1, 2, D); R(x - 6, y - 20, 2, 1, D); R(x + 5, y - 20, 2, 1, D); R(x - 4, y - 21, 9, 1, L); R(x - 1, y - 23, 3, 2, won === 2 ? '#e8544c' : won ? '#ffd25e' : D); R(x - 7, y - 17, 1, 8, L); R(x - 6, y - 18, 1, 2, L);
}
function crate(x, y, s) { const w = 22, h = 17; R(x - 11, y, w + 2, 2, '#00000050'); box(x - 11, y - h, w, h, '#b98a52', '#dcb274', '#8c6238'); R(x - 2, y - h + 1, 4, h - 2, '#dcc08a'); R(x - 11, y - h + 5, w, 1, '#8c6238'); if (s) { box(x - 8, y - h - 11, 17, 12, '#a87a48', '#cca064', '#7c5430'); R(x - 1, y - h - 10, 3, 10, '#d0b07c'); } }
function globe(x, y, M, big = 1) {
  const r = 9 * big | 0, cy = y - r - 5 * big; if (big === 1) { R(x - 5, y - 2, 11, 2, K); R(x - 4, y - 2, 9, 1, W4); R(x - 1, y - 5, 3, 3, W3); } else { R(x - 14, y - 4, 29, 4, K); R(x - 13, y - 4, 27, 2, W4); R(x - 2, y - 11, 5, 7, W3); }
  disc(x, cy, r + 1, r + 1, K); disc(x, cy, r, r, '#2a6090'); disc(x - 1, cy - 1, r - 1, r - 1, '#3f8cc0');
  for (const [a, b, c, d] of [[-.62, -.55, .7, .42], [-.45, -.2, .4, .5], [.15, -.3, .55, .45], [.3, .12, .3, .5], [-.7, .35, .4, .2], [0, -.8, .4, .16]]) { for (let j = 0; j < d * r; j++) for (let i = 0; i < c * r; i++) { const X = a * r + i, Y = b * r + j; if (X * X + Y * Y < (r - .5) ** 2) R(x + X, cy + Y, 1, 1, X + Y > r * .5 ? '#4f8a48' : '#7cb858'); } }
  /* small, each biome has one pin in the colour of its highest stage; the card has room for all three */
  const S = [[-.5, -.42], [.12, -.66], [.52, -.12], [-.34, .34], [.2, .46]]; ORDER.forEach((b, i) => { const on = TIERS.map((_, t) => !!M.medals?.[b + t]), hi = on.lastIndexOf(true); if (hi < 0) return; const X = Math.round(x + S[i][0] * r), Y = Math.round(cy + S[i][1] * r);
    if (big === 1) { R(X - 1, Y - 1, 4, 4, K); R(X, Y, 2, 2, PIN[hi]); return; } on.forEach((q, t) => { if (!q) return; const u = X + (t - 1) * 6; R(u, Y + 1, 1, 4, K); R(u - 2, Y - 4, 5, 5, K); R(u - 1, Y - 3, 3, 3, PIN[t]); R(u - 1, Y - 3, 1, 1, '#fff'); }); });
  if (big === 1) { R(x - r + 3, cy - r + 3, 2, 1, '#d8f4ff'); for (let a = -1.9; a < 1.3; a += .08) R(Math.round(x + Math.cos(a) * (r + 2)), Math.round(cy + Math.sin(a) * (r + 2)), 1, 1, W4); } else R(x - r * .6, cy - r * .62, 5, 2, '#d8f4ff');
}
const PIN = ['#f08a4a', '#e8f0ff', '#ffd84a'];
const CAT = ['....................', '..KK................', '..KOK..KK...........', '..KOOKKOKKKKKK......', '..KOOOOOKOObOOKK....', '.KOOOOOOOOObOObOK...', '.KKKOOKKOOOObOObOK..', '.KOOOOOOOObOOOObOK..', '.KWWKWWOObOOOOOOOK..', '..KWWWWWOOOOOOOObOK.', '..KKWWWOOWWWOOOOOOK.', '.KObOObOObOKWOOOOK..', '.KKKKKKKKKKKKKKKK...'];
const CATC = { K, O: '#f0903c', b: '#b8542c', W: '#fff0d4' };
let veil = ''; /* the piece still in the air */ const has = k => k !== veil && rec().m.length >= MILES.find(m => m[1] === k)[0];
function furnish(P, q, M) {
  const { W, h, F } = P, r = rnd(5);
  R(0, 0, W, F, '#2e5c52'); for (let y = 3; y < F - 26; y += 12) for (let x = (y / 12 & 1) * 7 + 3; x < W; x += 14) { R(x, y, 1, 3, '#3c7062'); R(x - 1, y + 1, 3, 1, '#3c7062'); }
  R(0, 0, W, 4, W1); R(0, 4, W, 1, K); R(0, 3, W, 1, W3); R(0, F - 26, W, 26, W1); R(0, F - 27, W, 1, K); R(0, F - 26, W, 2, W3); for (let x = 5; x < W; x += 18) { R(x, F - 20, 13, 14, W0); R(x + 1, F - 19, 12, 13, '#6c3c2c'); } R(0, F - 3, W, 3, W2); R(0, F - 1, W, 1, K);
  for (let y = F, i = 0, d = 7; y < h; i++) { R(0, y, W, d, i & 1 ? '#a4623a' : '#b06c40'); R(0, y + d - 1, W, 1, '#74402c'); for (let x = (i * 37) % 48; x < W; x += 48) R(x, y, 1, d, '#74402c'); for (let k = 0; k < 3; k++) R(r() * W, y + 2, 5, 1, '#c07c4a'); y += d; d += 2; }
  if (has('rug')) PIECE.rug(P);
  P.cases.forEach((C, i) => bookcase(C, P, q, i));
  const n = P.win; box(n.x - 4, n.y - 4, n.w + 8, n.h + 8, W3, W4, W2); R(n.x - 1, n.y - 1, n.w + 2, n.h + 2, K); box(n.x - 7, n.y + n.h + 3, n.w + 14, 4, W3, W4, W2);
  const s = P.shelf; if (q.m.length >= 36 || !P.wide) { box(s.x, s.y, s.w, 4, W3, W4, W2); for (const x of [s.x + 5, s.x + s.w - 8]) { R(x, s.y + 4, 3, 5, K); R(x + 1, s.y + 4, 1, 4, W2); } }
  if (has('skull')) PIECE.skull(P);
  if (has('clock')) PIECE.clock(P);
  P.bowl = has('bowl');
  ORDER.forEach((b, i) => { const on = TIERS.reduce((k, _, t) => k + !!M.medals?.[b + t], 0), x = s.x + 1 + i * (s.w - 2) / 5 + (s.w / 5 - 9 >> 1) | 0, y = s.y + (P.wide ? 12 : 9); if (!i) R(s.x + 2, y - 1, s.w - 4, 1, '#e8d8b0'); if (!on) return; const c = { forest: '#5cb060', city: '#b070e0', desert: '#f09040', beach: '#48c0d0', mountain: '#90a8f0' }[b]; for (let j = 0; j < 10; j++) { const w = 9 - j; if (w > 0) { R(x + (j >> 1) - 1, y + j, w + 2 - (j & 1), 1, K); if (w > 1) R(x + (j >> 1), y + j, w - (j & 1), 1, c); } } for (let t = 0; t < on; t++) R(x + 1 + t * 3, y + 2, 2, 2, PIN[t]); });
  const d = P.desk; R(d.x + 3, F + 7, d.w - 2, 3, '#00000045'); for (const x of [d.x + 3, d.x + d.w - 9]) box(x, d.y + 4, 6, F + 9 - d.y - 4, W2, 0, W1); box(d.x + 2, d.y + 3, d.w - 4, 10, W2, W1, W1); box(d.x + (d.w >> 1) - 9, d.y + 5, 18, 7, W3, W4, W2); R(d.x + (d.w >> 1) - 1, d.y + 8, 3, 2, '#ffd25e'); box(d.x, d.y, d.w, 5, W3, W4, W2);
  const bx = d.x + 23, by = d.y; R(bx, by - 3, 17, 4, K); R(bx + 1, by - 3, 7, 2, '#fff4dc'); R(bx + 9, by - 3, 7, 2, '#ece0c4'); R(bx + 1, by - 1, 15, 1, '#b43c40'); line(bx + 10, by - 4, bx + 15, by - 12, K, 2); line(bx + 11, by - 5, bx + 15, by - 12, '#f4f0ff', 1);
  if (P.wide) { box(d.x + 46, by - 7, 9, 7, '#2c3a5c', '#54689c'); }
  if (SIM.asked(mem() || {}) || done1().length) { const [x, y] = wishAt(P); R(x - 1, y - 1, 19, 17, K); R(x, y, 17, 15, '#f6eacc'); R(x, y + 13, 17, 2, '#d8c294'); for (const [a, b, w] of [[4, 6, 7], [3, 8, 10], [4, 10, 2], [10, 10, 2], [11, 4, 3]]) R(x + a, y + b, w, 1, '#6a5c60'); R(x + 7, y - 2, 3, 3, K); R(x + 8, y - 2, 1, 2, '#e8544c'); } /* pinned to the front of the desk */
  globe(P.globe.x, P.globe.y, M); const L = P.lamp; R(L.x - 6, L.y - 2, 13, 2, K); R(L.x - 5, L.y - 2, 11, 1, '#e8b440'); R(L.x - 1, L.y - 14, 3, 12, K); R(L.x, L.y - 14, 1, 12, '#e8b440');
  if (has('fern')) PIECE.fern(P); else crate(P.fern.x, P.fern.y, 1); if (has('scope')) PIECE.scope(P); else crate(P.scope.x + 4, P.scope.y, q.m.length < 24);
}
const PIECE = {
  rug: P => { const u = P.rug; disc(u.x, u.y + 1, u.rx + 1, u.ry + 1, '#1c1024'); disc(u.x, u.y, u.rx, u.ry, '#e4b04c'); disc(u.x, u.y, u.rx - 3, u.ry - 2, '#a83040'); disc(u.x, u.y, u.rx - 9, u.ry - 5, '#d8584c'); disc(u.x, u.y, u.rx - 12, u.ry - 6, '#a83040'); disc(u.x, u.y, Math.round(u.rx * .4), 4, '#e4b04c'); disc(u.x, u.y, Math.round(u.rx * .4) - 2, 3, '#2f4a78'); for (let i = -u.ry + 2; i < u.ry - 1; i += 2) for (const s of [-1, 1]) { const e = Math.round(u.rx * Math.sqrt(1 - (i / (u.ry + .4)) ** 2)); R(u.x + s * (e + 2), u.y + i, 2, 1, '#f0dca8'); } },
  skull: P => { const s = P.shelf; map(s.x + 2, s.y - 13, ['...KKKKKK......', '..KWWWWWWKK....', '.KWWWWWWWWWKK..', 'KWWWKKWWWWWWWK.', 'KWWKKKKWWKKWWWK', 'KWWKKKKWWWWWKWK', '.KWWKKWWWWWWWWK', '.KsWWWWWWWWWWK.', '..KsWKWKWKWKK..', '..KsKKKKKKKK...', '..KWWWWWWWWK...', '...KsWsWsWK....', '....KKKKKK.....'], { K, W: '#f4e8cc', s: '#c0a888' }); },
  clock: P => { const s = P.shelf, x = s.x + (s.w >> 1); box(x - 6, s.y - 15, 14, 15, W2, W4, W1); box(x - 4, s.y - 13, 10, 9, '#fff4d8'); R(x, s.y - 11, 1, 3, K); R(x, s.y - 9, 3, 1, K); R(x - 5, s.y - 1, 12, 1, W4); R(x - 1, s.y - 17, 4, 2, '#ffd25e'); },
  drapes: (P, nt) => { const n = P.win, a = nt ? '#74283c' : '#c03c44', b = nt ? '#501c34' : '#8c2838'; for (const s of [0, 1]) for (let j = 0; j < n.h + 6; j++) { const m = Math.max(5, Math.round(n.w * .24 * (j < n.h * .55 ? 1 - j / n.h * .9 : .5 + (j - n.h * .55) / n.h * .3))), x0 = n.x - 6, x = s ? n.x + n.w + 6 - m : x0; R(x - (s ? 1 : 0), n.y - 4 + j, m + 1, 1, K); R(x, n.y - 4 + j, m, 1, a); for (let e = 2; e < m; e += 4) R(x + e, n.y - 4 + j, 1, 1, b); if (Math.abs(j - n.h * .55) < 1.5) R(x, n.y - 4 + j, m, 1, '#ffd25e'); } box(n.x - 9, n.y - 7, n.w + 18, 4, nt ? '#a8743c' : '#e8b440', nt ? '#d0a050' : '#fff0a8'); },
  bowl: (P, nt) => { const x = P.shelf.x + P.shelf.w - 10, y = P.shelf.y; disc(x, y - 6, 7, 6, K); disc(x, y - 6, 6, 5, nt ? '#3c78a8' : '#7cc8e8'); R(x - 4, y - 11, 9, 2, nt ? '#7ca8c8' : '#d8f4fc'); const f = calm ? 0 : Math.round(Math.sin(T * .9) * 2), d = Math.cos(T * .9) > 0 ? 1 : -1; R(x + f - 1, y - 7, 4, 3, '#ff8c30'); R(x + f + (d > 0 ? -2 : 3), y - 8, 1, 4, '#ffb850'); R(x + f + (d > 0 ? 2 : -1), y - 7, 1, 1, K); R(x - 4, y - 8, 1, 3, '#f0fcff'); },
  fern: P => fern(P.fern.x, P.fern.y), scope: P => scope(P.scope.x, P.scope.y, P.wide)
};
function fern(x, y) { for (const [a, b, c] of [[-13, -20, 0], [13, -21, 0], [-15, -12, 1], [15, -12, 1], [-6, -28, 0], [6, -27, 1], [0, -24, 0]]) { let px = x, py = y - 10; for (let i = 1; i <= 8; i++) { const t = i / 8, nx = x + a * t, ny = y - 10 + b * Math.sin(t * 2.1) * .95; line(px, py, nx, ny, K, 4); px = nx; py = ny; } px = x; py = y - 10; for (let i = 1; i <= 8; i++) { const t = i / 8, nx = x + a * t, ny = y - 10 + b * Math.sin(t * 2.1) * .95; line(px + 1, py + 1, nx + 1, ny + 1, c ? '#3c8a4c' : '#68b850', 2); px = nx; py = ny; } } box(x - 7, y - 11, 15, 4, '#d0603c', '#f09060', '#983c30'); box(x - 6, y - 8, 13, 9, '#c0543a', 0, '#8c3830'); }
function scope(x, y, flip) { const s = flip ? -1 : 1, l = (a, b, c, d, k, w) => line(x + a * s, y + b, x + c * s, y + d, k, w); l(0, -20, -8, 0, K, 3); l(0, -20, 8, 0, K, 3); l(0, -20, 0, -2, K, 3); l(0, -19, -7, 0, W3, 1); l(1, -19, 9, 0, W2, 1); l(1, -19, 1, -2, W3, 1); l(9, -16, -9, -31, K, 7); l(9, -15, -8, -30, '#d89a38', 5); l(8, -17, -8, -30, '#ffe08a', 1); l(-8, -31, -10, -33, K, 8); l(-8, -30, -10, -32, '#8c5430', 6); }
/* ---------- the window ---------- */
const SKY = [['#6a5a9c', '#e88a90', '#ffd8a0'], ['#3f9ce0', '#7cc8f0', '#d4f0f4'], ['#4a3478', '#d8566c', '#ffae58'], ['#101038', '#24245c', '#40407c']];
const blend = (a, b, t) => { const A = ART.hex(a), B = ART.hex(b); return ART.toHex(A.map((v, i) => v + (B[i] - v) * t)); };
const BAY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + .5) / 16);
function vista(b, w, h, tod, t, wet, still) { /* drawn into the current brush at 0,0 */
  const i = Math.floor(tod) % 4, f = Math.max(0, Math.min(1, (tod % 1 - .7) / .3)), c = SKY[i].map((s, k) => blend(s, SKY[(i + 1) % 4][k], f)), nt = i === 3 ? 1 - f : i === 2 ? f : 0, amb = [.18, 0, .24, .62][i] * (1 - f) + [.18, 0, .24, .62][(i + 1) % 4] * f, T = x => blend(x, i === 3 || nt > .5 ? '#181848' : '#6c3c78', amb), hz = h * .62 | 0;
  for (let y = 0; y < hz; y++) { const v = y / hz * 2, a = v < 1 ? c[0] : c[1], z = v < 1 ? c[1] : c[2], u = Math.round((v % 1) * 4) / 4; R(0, y, w, 1, blend(a, z, u)); }
  if (wet) { g.globalAlpha = .55; R(0, 0, w, hz, '#56607c'); g.globalAlpha = 1; }
  if (nt > .4 && !wet) { const r = rnd(7); for (let k = 0; k < w / 3; k++) { const x = r() * w | 0, y = r() * hz * .8 | 0; if (still || (t * 1.3 + k) % 5 > .5) R(x, y, 1, 1, '#f4f0ff'); } disc(w * .74, h * .2, 5, 5, '#fff8d8'); disc(w * .74 + 2, h * .2 - 1, 4, 4, c[0]); } else if (!wet) { const y = [.44, .17, .46, .5][i] * h; disc(w * .3, y, 6, 6, i === 1 ? '#fff0a0' : '#ffd070'); disc(w * .3, y, 4, 4, '#fffbe0'); }
  if (nt < .5) for (const [a, y, l] of [[.1, .16, 14], [.62, .28, 18], [.4, .08, 10]]) { const x = ((a * w + (still ? 0 : t * .5)) % (w + 24)) - 20; R(x, h * y, l, 3, wet ? '#aab0c4' : blend('#ffffff', c[2], i === 1 ? 0 : .5)); R(x + 3, h * y - 2, l - 7, 2, wet ? '#c4cad8' : '#ffffff'); }
  const hill = (y, amp, sc, col, ph) => { for (let x = 0; x < w; x++) { const q = y + Math.round(Math.sin(x / sc + ph) * amp + Math.sin(x / sc * 2.3 + ph) * amp * .4); R(x, q, 1, h - q, col); } };
  if (b === 'forest') { hill(hz - 5, 3, 9, T('#5c9c84'), 1); for (let x = -3, k = 0; x < w; x += 9, k++) { const y = hz + (k * 5 % 4) + 5, d = 20 + k * 7 % 9; for (let j = 0; j < d; j++) R(x + 4 - (j % 7) / 1.6 - j / 9, y - d + j, 1 + 2 * ((j % 7) / 1.6 + j / 9), 1, T(j % 7 < 2 ? '#4c9c5c' : '#2c6c50')); R(x + 3, y, 3, 5, T('#5c3a30')); } hill(hz + 6, 2, 11, T('#7cb848'), 2); hill(hz + 11, 2, 8, T('#5a9a40'), 0); }
  else if (b === 'city') { const r = rnd(12); for (const [d, col, lit] of [[0, '#6c78b0', 0], [1, '#3c3c74', 1]]) for (let x = -4; x < w;) { const bw = 7 + (r() * 7 | 0), bh = (d ? h * .24 : h * .34) + (r() * h * .24 | 0), y = hz + (d ? 10 : 4) - bh | 0; R(x, y, bw - 1, h - y, T(col)); R(x, y, 1, h - y, T(d ? '#5c5ca0' : '#8c98cc')); if (lit) for (let j = y + 3; j < hz + 8; j += 4) for (let k = x + 2; k < x + bw - 2; k += 3) if (r() < .55) R(k, j, 1, 2, nt > .4 || i === 2 ? '#ffd860' : T('#a8d0f0')); x += bw; } R(0, hz + 10, w, h, T('#58587c')); R(0, hz + 10, w, 1, T('#8c8cb0')); for (let x = 2; x < w; x += 9) R(x, hz + 15, 5, 1, T('#f0e8c0')); }
  else if (b === 'desert') { hill(hz - 2, 2, 14, T('#e8a860'), 0); const p = w * .66 | 0, s = Math.min(22, w * .34) | 0; for (let j = 0; j < s; j++) { R(p - j, hz + 3 - s + j, j, 1, T('#f8d088')); R(p, hz + 3 - s + j, j, 1, T('#b86c48')); } hill(hz + 4, 3, 10, T('#f0b860'), 1.4); hill(hz + 11, 2, 13, T('#d08a48'), 3); const x = w * .2 | 0; R(x, hz - 5, 4, 17, T('#3c8050')); R(x, hz - 5, 1, 17, T('#68b060')); R(x - 4, hz, 3, 6, T('#3c8050')); R(x - 3, hz + 4, 4, 2, T('#3c8050')); R(x + 5, hz - 3, 3, 6, T('#3c8050')); R(x + 4, hz + 2, 3, 2, T('#3c8050')); }
  else if (b === 'beach') { R(0, hz - 4, w, h, T('#2c88b8')); R(0, hz - 4, w, 1, T('#a8ecf0')); for (let k = 0; k < 7; k++) R(((k * 17 + (still ? 0 : t * 2)) % (w + 8)) - 8, hz + k * 2 - 2, 7, 1, T('#6cd0dc')); hill(hz + 11, 1, 10, T('#e8f8f0'), still ? 0 : t * .6); hill(hz + 12, 1, 10, T('#f4d890'), still ? 0 : t * .6); const x = w * .7 | 0; for (let j = 0; j < 24; j++) R(x + Math.round(Math.sin(j / 9) * 4), hz + 13 - j, 3, 1, T(j % 4 ? '#a8703c' : '#7c4c30')); const X = x + 3, Y = hz - 11; for (const [a, d] of [[-11, 5], [11, 6], [-9, -2], [9, -2], [-5, 10], [6, 11]]) { line(X, Y, X + a * .6, Y - 3 + d * .2, T('#2c7c4c'), 3); line(X + a * .6, Y - 3 + d * .2, X + a, Y + d, T('#48a858'), 2); } }
  else if (b === 'mountain') { const pk = (x, y, s, a, z, sn) => { for (let j = 0; j < s; j++) { const l = Math.round(j * .8); R(x - l, y - s + j, l, 1, T(j < s * .34 + (l & 3 ? 1 : 0) ? '#f8fcff' : a)); R(x, y - s + j, l, 1, T(j < s * .3 ? sn : z)); } }; pk(w * .2 | 0, hz + 12, 28, '#8894c8', '#6470a8', '#b8c8ec'); pk(w * .66 | 0, hz + 14, 40, '#6c78b4', '#485490', '#a8bce8'); hill(hz + 9, 2, 9, T('#dce8f8'), 0); hill(hz + 13, 2, 12, T('#f8fcff'), 2); for (const x of [3, w - 9]) for (let j = 0; j < 14; j++) R(x + 3 - j % 5 / 2 - j / 8, hz + j, 1 + (j % 5) + j / 4, 1, T('#2c5c5c')); }
  else { hill(hz - 3, 2, 12, T('#8cb48c'), 0); hill(hz + 5, 2, 9, T('#6c9c70'), 1); for (let y = hz - 8; y < h; y += 4) { g.globalAlpha = .4; R(((y * 13 + (still ? 0 : t)) % 20) - 10, y, w + 10, 2, '#e4ecec'); g.globalAlpha = 1; } }
  if (wet) for (let k = 0; k < w * .7; k++) { const sn = b === 'mountain', s = k * 7.31 % 1 + .6, y = ((k * 37 % h) + (still ? 0 : t * (sn ? 9 : 70) * s)) % h, x = (k * 23 + (sn ? Math.sin(t + k) * 2 : -y * .2) + w) % w; R(x, y, 1, sn ? 1 : 3, sn ? '#ffffff' : '#b8d8f4'); }
}
/* ---------- light ---------- */
const AMB = [[.8, .68, .84], [.88, .85, .9], [.84, .6, .68], [.42, .42, .72]], GLOW = [.6, .12, .8, 1], SHAFT = [[1, .84, .78], [1, 1, .97], [1, .76, .56], [.5, .54, .86]];
function lightmap(P, tod) {
  const i = Math.floor(tod) % 4, j = (i + 1) % 4, f = Math.max(0, Math.min(1, (tod % 1 - .7) / .3)), mx = (a, b) => a + (b - a) * f, A = AMB[i].map((v, k) => mx(v, AMB[j][k])), G = mx(GLOW[i], GLOW[j]), S = SHAFT[i].map((v, k) => mx(v, SHAFT[j][k])), { W, h, F, win } = P, L = P.lamp, c = ART.canvas(W, h), q = c.getContext('2d'), D = q.createImageData(W, h), d = D.data, wm = [1, .93, .76];
  for (let y = 0; y < h; y++) for (let x = 0; x < W; x++) {
    const b = BAY[(y & 3) * 4 + (x & 3)], r = Math.hypot(x - L.x, (y - L.y + 20) * .92) / (P.wide ? 200 : 110); let v = Math.max(0, 1.3 - r * 1.05) * 3; v = Math.min(3, Math.floor(v + b * .8)) / 3 * G;
    const k = (y - win.y) / (h - win.y), sx = x - (win.x - (y - win.y) * .22), s = y > F - 4 && sx > 0 && sx < win.w && Math.abs(sx - win.w / 2) > 1.5 && k < .97 ? 1 : 0;
    for (let e = 0, o = (y * W + x) * 4; e < 3; e++) { const a = s ? S[e] : A[e]; d[o + e] = Math.min(1, a + (Math.max(a, wm[e]) - a) * v) * 255; } d[(y * W + x) * 4 + 3] = 255;
  }
  q.putImageData(D, 0, 0); return c;
}
/* ---------- the floors below: jars, a cabinet for each biome, and every change taken ---------- */
const TITLE = b => b === 'far' ? 'From elsewhere' : BIOMES[b].name;
function floors(P, q) {
  const out = [], W = P.W; let y = P.h; const add = (k, title, hue, items, cw, ch, count) => { if (!items.length) return; const per = Math.floor((W - 4) / cw), n = Math.ceil(items.length / per), h = 30 + n * ch + 8, x0 = Math.round((W - Math.min(per, items.length) * cw) / 2); out.push({ k, title, hue, y, h, count, items: items.map((it, i) => ({ ...it, x: x0 + i % per * cw, y: y + 28 + (i / per | 0) * ch, w: cw, h: ch })) }); y += h; };
  { /* the newest picture large, the others smaller beside or below it, then one empty frame */
    const L = wall(), n = L.length, tag = Math.ceil(50 / k), fh = 118 + 10 + tag, sh = 59 + 10 + tag, small = [...L.slice(1).map((o, i) => ({ p: i + 1 })), ...n && n < HOOKS && wish ? [{ p: -1 }] : []], beside = W >= 236, cols = beside ? Math.min(small.length, Math.max(1, Math.floor((W - 122) / 60)), Math.max(2, Math.ceil(small.length / 2))) : 2, wide = beside && cols ? 112 + cols * 60 : 106, x0 = Math.round((W - wide) / 2), items = [{ k: 'p', p: n ? 0 : -1, big: 1, x: x0, y: y + 32, w: 106, h: fh }], gx = beside ? x0 + 118 : Math.round((W - (small.length < 2 ? 56 : 116)) / 2), gy = y + 32 + (beside ? 0 : fh + 8);
    small.forEach((o, i) => items.push({ k: 'p', ...o, x: gx + i % cols * 60, y: gy + Math.floor(i / cols) * (sh + 7), w: 56, h: sh })); const h = Math.max(...items.map(i => i.y + i.h)) - y + 14; out.push({ k: 'wall', title: 'Gallery', hue: 'wall', y, h, count: n || 'empty', items }); y += h; }
  const J = [...q.r.map((r, i) => ({ k: 'r', i }))]; while (J.length < Math.max(P.wide ? 14 : 10, Math.min(KEEP, Math.ceil((q.r.length + 1) / 5) * 5))) J.push({ k: 'r', i: -1 });
  add('jars', 'Raised', 'far', J, 25, 30, q.r.length ? `${q.n || q.r.length} in all` : 'none yet');
  for (const b of [...ORDER, 'far']) add('b' + b, TITLE(b), b, HOME[b].map(n => ({ k: 's', n })), 25, 27, `${HOME[b].filter(n => q.m.includes(n)).length} of ${HOME[b].length}`);
  add('turns', 'Changes taken', 'city', TURNS().map(id => ({ k: 't', id })), 29, 28, `${q.t.length} of ${TURNS().length}`); P.H = y + 4; return out;
}
function floorPaint(P, f) {
  const { W } = P, [a, b] = HUE[f.hue], y = f.y, h = f.h; R(0, y, W, h, a); for (let j = 6; j < h; j += 10) for (let x = (j / 10 & 1) * 6; x < W; x += 12) R(x + 2, y + j, 2, 2, b);
  R(0, y, W, 7, W1); R(0, y, W, 1, K); R(0, y + 1, W, 2, W3); R(0, y + 6, W, 1, K); for (let x = 12; x < W; x += 40) { R(x, y + 2, 1, 4, W0); } R(0, y + 7, W, 3, '#00000040');
  if (f.k !== 'wall') for (let x = W / 2 % 130; x < W; x += 130) { const X = P.wide ? x : W - 12; for (let j = 0; j < h; j++) for (let i = 0; i < W; i++) { if (P.wide && Math.abs(i - X) > 65) continue; const r = Math.hypot(i - X, (j - 20) * .9) / 74, v = Math.floor(Math.max(0, 1 - r) * 3 + BAY[(j & 3) * 4 + (i & 3)] * .8); if (v > 0) R(i, y + 10 + j, 1, j + 10 < h ? 1 : 0, '#ffd88018'); if (v > 1) R(i, y + 10 + j, 1, j + 10 < h ? 1 : 0, '#ffd8801c'); }
    R(X, y + 7, 1, 5, K); box(X - 4, y + 12, 9, 10, '#ffd25e', '#fff4c0', '#f09a3c'); R(X - 3, y + 10, 7, 3, K); R(X - 2, y + 11, 5, 1, W4); if (!P.wide) break; }
  if (f.k === 'wall') { const p = f.items[0], cx = p.x + 53; for (let j = 0; j < h - 11; j++) for (let i = 0; i < W; i++) { const u = Math.hypot((i - cx) / 92, (j - 70) / 118), v = Math.floor(Math.max(0, 1 - u) * 3 + BAY[(j & 3) * 4 + (i & 3)] * .8); if (v > 0) R(i, y + 10 + j, 1, 1, v > 1 ? '#ffd88026' : '#ffd88014'); } /* a lamp for the newest */
    R(cx, y + 8, 1, 12, K); box(cx - 17, y + 22, 35, 6, '#e8b440', '#fff0a8', '#b0742c'); R(cx - 1, y + 18, 3, 4, '#b0742c'); R(cx - 15, y + 27, 31, 1, '#fffbe0'); }
  if (f.k === 'jars') for (const y1 of new Set(f.items.map(i => i.y + 28))) { box(2, y1, W - 4, 5, W2, W4, W1); R(2, y1 + 5, W - 4, 1, '#00000050'); }
}
function cell(it, q) {
  const { x, y, w, h } = it;
  if (it.k === 'p') { const ph = it.big ? 126 : 67, pw = it.w, e = it.p < 0, D = e ? ['#7c4a30', '#a8683c', '#4c2820'] : ['#e8b440', '#fff0a8', '#a8642c'], ty = y + ph + 1, th = h - ph - 2;
    R(x + 2, y + 3, pw, ph, '#00000050'); box(x, y, pw, ph, ...D); R(x + 3, y + 3, pw - 6, ph - 6, K); R(x + 2, y + ph - 3, pw - 4, 1, D[2]); if (!e) for (const [a, b] of [[0, 0], [pw - 5, 0], [0, ph - 5], [pw - 5, ph - 5]]) { R(x + a, y + b, 5, 5, K); R(x + a + 1, y + b + 1, 3, 3, D[1]); }
    const ix = x + 4, iy = y + 4, iw = pw - 8, ih = ph - 8; R(ix, iy, iw, ih, e ? '#2e1420' : '#3a2438'); if (e) { if (BIOMES[wish?.b]) { const o = ART.canvas(iw, ih), was = g; g = o.getContext('2d'); vista(wish.b, iw, ih, 2.2, 0, 0, true); if (wish.G) { const c = once('w' + it.big + JSON.stringify([wish.G.parts, wish.G.c]), () => ART.creature(wish.G, { a: 'idle', p: .15 }, it.big ? 2.4 : 1.25, { dir: 1 }).lit()); put(shade('w' + it.big + wish.b, c, '#1a0c18'), iw / 2, ih * .86 | 0); } g = was; g.globalAlpha = .42; g.drawImage(o, ix, iy); g.globalAlpha = 1; } /* what could hang here: the next land, and one's own animal in it as a shadow */
      for (let i = 0; i < iw; i += 6) { R(ix + i, iy, 3, 1, '#7c4a4c'); R(ix + i, iy + ih - 1, 3, 1, '#7c4a4c'); } for (let j = 0; j < ih; j += 6) { R(ix, iy + j, 1, 3, '#7c4a4c'); R(ix + iw - 1, iy + j, 1, 3, '#7c4a4c'); } }
    R(x + 5, ty + 1, pw - 10, th, '#00000040'); box(x + 4, ty, pw - 8, th, e ? '#6a4638' : '#d8a44c', e ? '#8c6048' : '#f8dc90', e ? '#4a2c28' : '#9c6428'); return; }
  if (it.k === 'r') { const r = q.r[it.i]; return jar(x + (w >> 1), y + 28, r && jarred(r), r?.a ? 2 : r?.w, !r); }
  const on = it.k === 's' ? q.m.includes(it.n) : q.t.includes(it.id), c = it.k === 's' ? portrait(it.n) : plate(it.id), d = BOOK[it.n], hue = HUE[it.k === 's' ? d.in[0] : FORMS[it.id] ? 'desert' : RULES.FUSE?.[it.id] ? 'far' : 'beach'], gold = d?.apex || FORMS[it.id], fw = w - 2, fh = h - 2;
  R(x + 2, y + fh, fw, 2, '#00000048'); box(x, y, fw, fh, on ? gold ? '#e8b440' : W3 : '#4c3a48', on ? gold ? '#fff0a8' : W4 : '#66505e', on ? gold ? '#b0742c' : W2 : '#382a38');
  R(x + 2, y + 2, fw - 4, fh - 4, K); R(x + 3, y + 3, fw - 6, fh - 6, on ? hue[2] : '#8076a0'); R(x + 3, y + fh - 7, fw - 6, 4, on ? hue[3] : '#685e88'); put(on ? c : shade((it.n || it.id), c, '#2c2042'), x + fw / 2, y + fh - 4);
}
/* ---------- the page ---------- */
const CSS = `#room{position:fixed;inset:0;z-index:8;background:#160e1e;color:#fff4dc;font-family:var(--px);font-size:21px;line-height:1.1;--e:#8c5a34}#room[hidden]{display:none}
#room .rs{position:absolute;inset:0;overflow:hidden auto;scrollbar-width:none;overscroll-behavior:contain}#room .rs::-webkit-scrollbar{display:none}#room .rw{position:relative;margin:auto;overflow:hidden}#room canvas{image-rendering:pixelated;display:block}
#room .rh{position:absolute;background:none;border:0;padding:0;cursor:pointer}#room .rh:focus-visible{outline:3px solid #ffd25e;outline-offset:-3px}#room .rh:active{background:#fff3}
#room .rl{position:absolute;display:flex;gap:10px;align-items:baseline;font-size:27px;text-shadow:0 3px 0 #160e1e,3px 0 0 #160e1e,-3px 0 0 #160e1e,0 -3px 0 #160e1e;pointer-events:none}#room .rl span{font-size:21px;color:#ffd890}
#room .rt{position:absolute;inset:0 0 auto;padding:calc(10px + env(safe-area-inset-top)) 10px 0;display:flex;gap:8px;justify-content:space-between;pointer-events:none;max-width:1100px;margin:auto}#room .rt>*{pointer-events:auto}#room .rt::before{content:"";position:absolute;inset:0 -50vw -10px;background:#160e1e;opacity:0}#room .rt.dn::before{opacity:1}#room .rt>*{position:relative}
#room .wb{background:#5c3226;color:#fff4dc;box-shadow:inset 0 0 0 3px #b26a34,inset 0 -6px 0 #3a2026;border:0;font:inherit;min-height:46px;padding:5px 14px 8px;cursor:pointer;clip-path:polygon(0 3px,3px 3px,3px 0,calc(100% - 3px) 0,calc(100% - 3px) 3px,100% 3px,100% calc(100% - 3px),calc(100% - 3px) calc(100% - 3px),calc(100% - 3px) 100%,3px 100%,3px calc(100% - 3px),0 calc(100% - 3px))}#room .wb:active{transform:translateY(2px)}
#room .pq{text-align:left;min-width:170px}#room .pq i{display:block;height:6px;background:#2a1620;margin-top:4px}#room .pq i b{display:block;height:100%;background:#ffd25e}#room .pq small{font-size:17px;color:#ffd890;display:block;margin-top:3px}
#room .rn{position:absolute;inset:auto 0 0;display:grid;grid-template-columns:repeat(5,auto);gap:4px;padding:6px 6px calc(6px + env(safe-area-inset-bottom));background:#160e1e}#room .rn .wb{padding-inline:2px;font-size:19px}#room .rn .on{background:#ffd25e;color:#2a1620;box-shadow:inset 0 -6px 0 #c98a2c}
#room .rc{position:absolute;inset:0;background:#0a0612c0;display:grid;place-items:end center;z-index:2}#room .rc[hidden]{display:none}#room .pg{width:100%;max-width:440px;max-height:100%;overflow:auto;scrollbar-width:none;background:#f6e6c4;color:#3a2026;padding:12px 12px calc(12px + env(safe-area-inset-bottom));box-shadow:inset 0 0 0 4px #87482c;display:flex;flex-direction:column;gap:9px}
#room .pg canvas{width:100%;box-shadow:0 0 0 3px #160e1e}#room .pg h2{font-size:36px;line-height:.95}#room .pg .sub{color:#7c4a30;font-size:20px}#room .pg q{quotes:none;font-size:24px;line-height:1.08;color:#a02c38;border-left:4px solid #d8584c;padding-left:10px;display:block}#room .pg dl{display:grid;grid-template-columns:auto 1fr;gap:5px 12px;margin:0;font-size:20px}#room .pg dt{color:#9c6a40}#room .pg dd{margin:0}#room .few{display:flex;gap:12px;align-items:end;min-height:44px}#room .few canvas{box-shadow:none!important;image-rendering:pixelated;display:block}#room .dw{align-items:center;gap:8px 12px!important}#room .sg{display:inline-flex;align-items:center;gap:5px;margin-right:18px;font-size:28px}#room .pg .fx{justify-content:flex-start;gap:6px 18px;font-size:28px;line-height:28px;background:#1a1038;padding:8px 12px}#room .pg .fx .good{color:#8ce08a}#room .pg .rr{display:flex;gap:8px}#room .pg .rr .wb{flex:1}#room .pg .rr .ar{flex:0 0 58px;font-size:30px;line-height:.8}
#room .pn{display:inline-flex;gap:3px;align-items:center;min-width:76px}#room .pn i{width:9px;height:9px;background:#d8bc90}#room .pn i.on{background:#d8584c;box-shadow:0 0 0 2px #3a2026}#room .pn i:first-child{margin-left:5px}
#room.vis .rt,#room.vis .rn{display:none}#room.vis .rs{overflow:hidden}#room.vis .rl{visibility:hidden}#room .vd{position:absolute;inset:0 auto auto 0;z-index:3;filter:none}#room .vt{position:absolute;inset:0;width:100%;height:100%;background:none;border:0;z-index:5;cursor:pointer;outline:0}#room .vb{position:absolute;inset:auto 0 0;margin:auto;max-width:460px;padding:0 10px calc(12px + env(safe-area-inset-bottom));z-index:2;visibility:hidden}#room .vb.on{visibility:visible}#room .vb .say{font-family:var(--px)}
#room .vf{position:absolute;left:0;top:0;animation:none!important}#room.vis .fr.big{visibility:hidden}#room.vis .fr.big.dn{visibility:visible;animation:drop9 .3s steps(8) both}#room.vis .fr.big.in{visibility:visible;transform-origin:50% 0;animation:sway9 .7s steps(9) both}@keyframes drop9{from{transform:translateY(-420px)}}@keyframes sway9{0%{transform:rotate(0)}22%{transform:rotate(3deg)}48%{transform:rotate(-2deg)}74%{transform:rotate(1deg)}}
#room .fr i{position:absolute;overflow:hidden}#room .fr canvas{width:100%;height:100%;animation:hung .5s steps(5)}@keyframes hung{from{opacity:0}}#room .fr span{position:absolute;inset-inline:0;display:flex;flex-direction:column;justify-content:center;padding-block:0 3px!important;font-size:17px;line-height:17px;color:#5a2c1c;white-space:nowrap;overflow:hidden}#room .fr b{font-weight:400;font-size:20px;line-height:19px;color:#2a1620}#room .fr.no span{color:#e0b890}#room .fr.no b{color:#fff0d0}#room .fr.big span{font-size:19px;line-height:18px}#room .fr.big b{font-size:26px;line-height:21px}#room .fr:active{background:none;transform:translateY(2px)}@media(prefers-reduced-motion:reduce){#room .fr canvas{animation:none}}@media(max-width:374px){#room .rn .wb{font-size:17px}}@media(max-width:350px){#room .rn .wb{font-size:17px}#room .pq{min-width:0;font-size:19px}#room .pq small{font-size:15px;white-space:nowrap}}@media(min-width:700px){#room .rc{place-items:center}}`;
let el, P, FL, base, light, cv, k = 3, T = 0, tod = 1, wet = 0, view = '', lt = -1, timer = 0, queue = [], open_ = false, card = null, walk, calm = false, stay = null;
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]), $ = s => el.querySelector(s), tap = () => globalThis.AUDIO?.play('tap');
const won = () => { const M = mem()?.medals || {}; return ORDER.filter(b => TIERS.some((_, t) => M[b + t])); };
/* one frame: the picture lies on it at twice the room's grain. The large one shows them all, a small one the last of the line */
const framed = it => { const n = wall()[it.p], a = it.big ? 126 : 67, T = n ? [n.n, it.big ? n.h : `${BIOMES[n.b].name}${['', ' II', ' III'][n.i] || ''}`] : it.big ? ['Your first win', wish ? wish.at : ''] : ['Next', wish.at]; if (n?.g) T[1] = it.big ? n.h : 'The last door';
  return `<button class="rh fr${it.big ? ' big' : ''}${n ? '' : ' no'}" data-h="${n ? 'p' + it.p : 'e'}" aria-label="${esc(n ? globalThis.PHOTO?.says(n) || n.n : 'An empty frame. ' + T.join(': '))}" style="left:${it.x * k}px;top:${it.y * k}px;width:${it.w * k}px;height:${it.h * k}px"><i style="left:${4 * k}px;top:${4 * k}px;width:${(it.w - 8) * k}px;height:${(a - 8) * k}px"></i><span style="top:${(a + 1) * k}px;height:${(it.h - a - 2) * k}px;padding:0 ${5 * k}px"><b>${esc(T[0])}</b>${T[1]}</span></button>`; };
const mount = i => { const n = wall()[i], c = prints.get(n?.s)?.wall, e = el?.querySelector(`[data-h="p${i}"] i`); if (!c || !e || e.firstChild) return; const big = !i, w = big ? 196 : 98, h = big ? 236 : 118, m = n.l.length, x = big ? 0 : Math.max(0, Math.min(98, Math.round(196 * [.5, .5, .6, .62, .63, .64][m]) - 49)), o = ART.canvas(w, h); o.getContext('2d').drawImage(c, -x, big ? -104 : -226); e.append(o); };
/* painted while one looks: a slice at a time, the frames in sight first, and one that was tapped before all others */
let brush = null, wanted = -1, wish = null;
function studio() {
  if (!open_) return; const sc = globalThis.GAME?.scene, t0 = performance.now(); let busy = 0;
  if (sc && globalThis.PHOTO && !queue.length) { if (!brush) { const y0 = $('.rs').scrollTop / k, y1 = y0 + el.clientHeight / k, F = FL.find(f => f.k === 'wall'), L = wall(), it = wanted >= 0 && !prints.has(L[wanted].s) ? { p: wanted } : F.items.find(i => i.p >= 0 && !prints.has(L[i.p].s) && i.y < y1 + 60 && i.y + i.h > y0 - 60); if (it) brush = { n: L[it.p], g: PHOTO.take(sc, L[it.p]) }; }
    if (brush) { busy = 1; let q; try { do q = brush.g.next(); while (!q.done && performance.now() - t0 < 7); } catch { q = { done: 1 }; } if (q.done) { const n = brush.n, i = wall().indexOf(n); brush = null; prints.set(n.s, q.value || {}); mount(i); if (wanted === i) { wanted = -1; if (q.value) PHOTO.open(q.value, PHOTO.says(n)); } } } }
  open.t = setTimeout(studio, busy ? 16 : 200);
}
function build() {
  const q = rec(), M = mem() || {}, w = el.clientWidth, H = el.clientHeight; k = Math.max(2, Math.min(5, Math.floor(Math.min(w / 118, H / 215)))); const W = Math.ceil(w / k); P = plan(W, Math.floor((H - 58) / k)); FL = floors(P, q); lt = -1;
  base = ART.canvas(W, P.h); g = base.getContext('2d'); furnish(P, q, M); const slots = P.cases.flatMap(C => C.slots).sort((a, b) => a[1] - b[1]); P.shown = slots.slice(0, q.r.length).map((s, i) => ({ s, i }));
  cv = $('.rw>canvas'); cv.width = W; cv.height = P.H + 24; cv.style.width = W * k + 'px'; cv.style.height = cv.height * k + 'px'; const rw = $('.rw'); rw.style.width = w + 'px'; rw.style.height = cv.height * k + 'px';
  g = cv.getContext('2d'); R(0, 0, W, cv.height, '#160e1e'); for (const f of FL) floorPaint(P, f); queue = FL.flatMap(f => f.items);
  const hot = (x, y, a, b, id, lab) => `<button class="rh" data-h="${id}" aria-label="${esc(lab)}" style="left:${x * k}px;top:${y * k}px;width:${a * k}px;height:${b * k}px"></button>`, n = P.win;
  $('.ro').innerHTML = hot(n.x - 7, n.y - 4, n.w + 14, n.h + 11, 'w', 'Window: change the view') + hot(P.globe.x - 13, P.globe.y - 26, 27, 27, 'g', 'Globe: medals') + hot(P.lamp.x - 10, P.lamp.y - 27, 21, 28, 'l', 'Lamp: change the time of day') + hot(P.cat.x - 12, P.cat.y - 15, 25, 18, 'c', 'Cat') + (SIM.asked(mem() || {}) || done1().length ? hot(wishAt(P)[0] - 3, wishAt(P)[1] - 3, 23, 22, 'o', 'A sheet on the desk: Darwin asks') : '') + hot(sageAt(P)[0] - 11, sageAt(P)[1] - 32, 22, 32, 'd', 'Darwin') + P.shown.map(({ s, i }) => hot(s[0] - 11, s[1] - 24, 22, 25, 'r' + i, q.r[i].n)).join('')
    + FL.map(f => `<div class="rl" style="left:${5 * k}px;top:${(f.y + 11) * k}px">${f.title}<span>${f.count}</span></div>` + f.items.map(it => it.k === 'p' ? framed(it) : it.k === 'r' && it.i < 0 ? '' : hot(it.x, it.y, it.w, it.h, it.k + (it.n || it.id || it.i), it.k === 's' ? q.m.includes(it.n) ? it.n : 'Not met yet' : it.k === 't' ? TURN(it.id).name : q.r[it.i].n)).join('')).join('');
  wall().forEach((n, i) => { if (prints.has(n.s)) mount(i); });
  const m = q.m.filter(x => BOOK[x]).length, next = MILES.find(x => x[0] > m); $('.pq').innerHTML = `${m} of ${NAMES.length} met<i><b style="width:${m / NAMES.length * 100}%"></b></i><small>${next ? `${next[0] - m} more: ${next[2]}` : 'The room is full'}</small>`;
  const L = q.r.find(r => r.w) || q.r[0]; if (!walk || walk.r !== L) walk = L && { r: L, x: P.rug.x + 16, d: -1, wait: 2, a: 0, G: genome(L), f: {} }; if (walk) walk.x = Math.max(P.rug.x - 4, Math.min(P.rug.x + P.rug.rx - 14, walk.x));
}
/* the master of the room, between the desk and the rug: he writes most of the time, and looks up when he is tapped */
let hail = -9; const sageAt = P => [P.wide ? P.desk.x + P.desk.w - 26 : P.desk.x + P.desk.w - 22, P.rug.y - P.rug.ry + 6];
function sage() { const F = ART.darwinFigure; if (!F) return; const [x, y] = sageAt(P), c = T % 23, m = T - hail < 1.6 ? 'wave' : c < 14 ? 'write' : c < 18 ? 'idle' : c < 20 ? 'speak' : 'write', i = calm ? 0 : Math.floor(T / F.t(m) * F.n(m)) % F.n(m); R(x - 8, y - 1, 17, 2, '#00000048'); put(once('sage' + m + i, () => F.shot(m, i)), x, y + 1, true); }
/* the winner potters about on the rug */
function potter(dt) {
  if (!walk || stay) return; const z = P.rug, lo = P.wide ? z.x - 20 : z.x - 2, hi = z.x + z.rx - 13; if (walk.wait > 0) { walk.wait -= dt; if (walk.wait <= 0 && !calm) walk.d = walk.x > (lo + hi) / 2 ? -1 : 1; } else if (!calm) { walk.x += walk.d * dt * 7; walk.a += dt * 1.1; if (walk.x < lo || walk.x > hi) { walk.x = Math.max(lo, Math.min(hi, walk.x)); walk.wait = 3 + T % 4; } }
  const go = walk.wait <= 0, fly = rest(walk.G.parts) === 'air', n = go || fly ? 6 : 4, i = Math.floor((go ? walk.a : T * .5) * n) % n, a = fly ? 'air' : go ? 'walk' : 'idle', c = walk.f[a + i] ||= ART.creature(walk.G, { a, p: i / n }, .95, { dir: 1 }).lit(); R(walk.x - 7, z.y + 3, 15, 2, '#00000048'); put(c, walk.x, z.y + 5 - (fly ? 5 : 0), walk.d < 0);
}
function paint() {
  const { W, h, win: n } = P, q = rec(); g = cv.getContext('2d'); if (lt < 0 || Math.abs(tod - lt) > .04) { light = lightmap(P, tod); lt = tod; }
  g.drawImage(base, 0, 0); for (const { s, i } of P.shown) if (i || !stay?.jar) jar(s[0], s[1], jarred(q.r[i]), q.r[i].a ? 2 : q.r[i].w);
  potter(card ? 0 : .1); sage(); const y = P.cat.y, br = Math.floor(T * .8) % 2, X = P.cat.x; R(X - 10, y - 1, 20, 2, '#00000048'); map(X - 10, y - 12 - br, CAT.slice(0, 9), CATC); map(X - 10, y - 3, CAT.slice(9), CATC); if (has('crown')) map(X - 9, y - 14 - br, ['y.y.y', 'yyyyy'], { y: '#ffd84a' });
  if (!calm && T % 9 < 5) { const z = T % 3; map(X - 12 + z * 2 | 0, y - 18 - z * 4 | 0, ['zzz', '.z.', 'zzz'], { z: '#f4ecff' }); }
  if (stay && !stay.late) stay.draw?.();
  g.globalCompositeOperation = 'multiply'; g.drawImage(light, 0, 0); g.globalCompositeOperation = 'source-over';
  const dim = [.15, 0, .15, .55][Math.floor(tod) % 4]; if (dim) { g.globalAlpha = dim; for (const { s, i } of P.shown) if (i || !stay?.jar) jar(s[0], s[1], jarred(q.r[i]), q.r[i].a ? 2 : q.r[i].w); g.globalAlpha = 1; } /* the jars hold a little light of their own */
  /* what gives its own light goes on top */
  g.save(); g.beginPath(); g.rect(n.x, n.y, n.w, n.h); g.clip(); g.translate(n.x, n.y); vista(view, n.w, n.h, tod, T, wet, calm); g.restore();
  const nt = tod % 4 > 2.85 || tod % 4 < .2, bar = nt ? '#5c3430' : W3; R(n.x + (n.w >> 1) - 1, n.y, 3, n.h, K); R(n.x + (n.w >> 1), n.y, 1, n.h, bar); R(n.x, n.y + (n.h * .42 | 0) - 1, n.w, 3, K); R(n.x, n.y + (n.h * .42 | 0), n.w, 1, bar);
  if (has('drapes')) PIECE.drapes(P, nt);
  const L = P.lamp, fl = [.7, .1, .9, 1][Math.floor(tod) % 4]; disc(L.x, L.y - 16, 9, 2, K); for (let j = 0; j < 8; j++) { R(L.x - 4 - j * .6, L.y - 24 + j, 9 + Math.floor(j * .6) * 2, 1, K); R(L.x - 3 - j * .6, L.y - 24 + j, 7 + Math.floor(j * .6) * 2, 1, fl > .5 ? j < 3 ? '#3cb870' : j < 6 ? '#58d888' : '#b8f8a8' : j < 5 ? '#2c8458' : '#44a468'); } R(L.x - 7, L.y - 16, 15, 1, fl > .5 ? '#fff8c8' : '#e8e0b0');
  if (P.bowl) PIECE.bowl(P, nt); if (stay?.late) stay.draw(); stay?.glow?.();
}
function tick() {
  if (!open_) return; T += .1; if (!calm && !card) tod = (tod + .0016) % 4; const y = $('.rs').scrollTop / k;
  if (queue.length) { const q = rec(), t0 = performance.now(); g = cv.getContext('2d'); const a = y, b = y + el.clientHeight / k; queue.sort((m, n) => (n.y > a - 30 && n.y < b) - (m.y > a - 30 && m.y < b)); while (queue.length && performance.now() - t0 < 14) cell(queue.shift(), q); }
  $('.rt').classList.toggle('dn', y > P.h - 60); if (y < P.h) paint(); if (card) card.draw();
  const now = y < P.h - 60 ? 0 : [...FL].reverse().find(f => f.y - 50 < y)?.k, id = now ? now[0] === 'b' ? 3 : now === 'jars' ? 2 : now === 'wall' ? 1 : 4 : 0; el.querySelectorAll('.rn .wb').forEach((b, i) => b.classList.toggle('on', i === (y + 2 >= cv.height - el.clientHeight / k ? 4 : id)));
}
/* ---------- cards ---------- */
const QUIET = { sense: 0, toxin: 0, phase: 1, my: {} }, FAKE = { forms: [], perks: {}, parts: {}, sp: [] };
const near = d => [...new Set(d.in.flatMap(b => b === 'far' ? ORDER.flatMap(x => HOME[x]) : [...HOME[b], ...HOME.far]))].map(n => BOOK[n]).filter(o => o !== d);
const vs = (a, b) => SIM.edge(FAKE, a, b, QUIET), rank = (L, f) => L.map(o => [o, f(o)]).filter(x => x[1] > .1).sort((a, b) => b[1] - a[1]).slice(0, 3).map(x => x[0].name);
const say = L => L.length < 2 ? L.join('') : L.slice(0, -1).join(', ') + ' and ' + L[L.length - 1];
function facts(d) {
  const o = near(d), t = d.t, hunts = d.kind === 'plant' ? [] : rank(o, x => vs(d, x)), by = rank(o, x => vs(x, d)), q = rec(), hide = L => `<span class="few">${L.map(n => `<i data-mini="${n}" data-say="${q.m.includes(n) ? n : 'Not met yet'}"></i>`).join('')}</span>`, sign = (k, v = '') => `<span class="sg" data-sign="${k}">${GAME.ico(k, 2)}${v !== '' ? `<b>${v}+</b>` : ''}</span>`;
  let beat; /* what works against it, or to eat it: signs with the number to reach */
  if (d.kind === 'carn' || d.kind === 'omni') { const w = [['hide', t.sense], ['speed', t.speed], ['armor', t.bite]].sort((a, b) => a[1] - b[1])[0]; beat = sign(w[0], Math.max(1, w[1] + 1)); if (t.detox < 2) beat += sign('toxin'); }
  else if (d.kind === 'para') beat = sign('immune') + sign('roam'); else { const w = [['bite', t.armor], ['speed', d.kind === 'plant' ? 0 : t.speed], ['eye', t.stealth], ['detox', t.toxin]].sort((a, b) => b[1] - a[1])[0]; beat = w[1] ? sign(w[0], w[1] + 1) : ''; }
  return [hunts.length && ['Hunts', hide(hunts)], by.length && [d.kind === 'plant' ? 'Feeds' : 'Hunted by', hide(by)], beat && [/carn|omni|para/.test(d.kind) ? 'Beat it with' : 'Eat it with', beat]].filter(Boolean);
}
/* one small animal for a card, a dark shape until it is met */
const mini1 = (n, met) => { const d = BOOK[n], L = d.look, c = d.kind === 'plant' ? ART.plant(L.plant, L.c, d.t, 5, 1, .1).lit() : L.bug ? ART.insect({ ...L, armor: d.t.armor, t: d.t }, .1, 1.7, 1).lit() : ART.creature(d.G ||= ART.wildLook({ ...d, muts: [] }), { a: 'idle', p: .15 }, .9, { dir: 1 }).lit(), o = ART.canvas(c.width, c.height), x = o.getContext('2d'); x.drawImage(c, 0, 0); if (!met) { x.globalCompositeOperation = 'source-in'; x.fillStyle = '#4a3a50'; x.fillRect(0, 0, o.width, o.height); } return GAME.trim(o); };
const where = d => { const b = d.in[0], M = mem()?.medals || {}, B = BIOMES[b]; if (b === 'far') return 'Not from any one place. It turns up in the longer stages, uninvited.'; if (B.after && !M[B.after + 0]) return `Somewhere in the ${B.name.toLowerCase()}. Win ${BIOMES[B.after].name} I to go there.`; return d.late > 0 ? `It comes to the ${B.name.toLowerCase()} ${d.late < .3 ? 'early on' : d.late < .5 ? 'halfway through' : 'late'}. Survive to turn ${Math.max(1, Math.ceil(d.late * TIERS[0].turns))}.` : d.late < 0 ? `It sometimes takes another animal’s place in the ${B.name.toLowerCase()}. Try again there.` : `It is in the ${B.name.toLowerCase()} from the first turn.`; };
const END = { '': 'Faded away', hunted: 'Hunted out', exposure: 'Taken by the weather', parasites: 'Bled by parasites', hunger: 'Starved', wager: 'Lost on a wager' };
const list = h => { const q = rec(); if (h[0] === 'o') { const now = SIM.asked(mem()); return [...done1(), ...(now ? [now] : [])].map(w => 'o' + w.id); } return h[0] === 's' ? FL.flatMap(f => f.k[0] === 'b' ? f.items : []).map(i => 's' + i.n).filter((x, i, a) => a.indexOf(x) === i) : h[0] === 't' ? TURNS().map(i => 't' + i) : q.r.map((_, i) => 'r' + i); };
function show(h) {
  const q = rec(), M = mem() || {}, box_ = $('.rc'), id = h.slice(1), z = ART.canvas(100, 52), first = box_.hidden; let html, hue = 'forest', draw, on = true, t0 = T, q0 = T + 1.2;
  const beast = (G, sc, bug) => { const f = {}, N = 8; return () => { const quirk = T >= q0 && T < q0 + 1.6 && !calm, a = bug ? 'bug' : quirk ? 'quirk' : rest(G.parts || G.look), p = quirk ? (T - q0) / 1.6 : calm ? .15 : (T - t0) * .7 % 1, i = Math.min(N - 1, p * N | 0), dir = bug ? 1 : 1; if (T > q0 + 5) q0 = T + 1; return f[a + i] ||= bug ? ART.insect(bug, i / N, sc, dir).lit() : ART.creature(G, { a, p: i / N }, sc, { dir }).lit(); }; };
  if (h[0] === 's') { const d = BOOK[id]; on = q.m.includes(id); hue = d.in[0]; const L = d.look; draw = d.kind === 'plant' ? () => once('P' + id, () => ART.plant(L.plant, L.c, d.t, 5, 1.2, .1).lit()) : L.bug ? beast(null, 2.6, { ...L, armor: d.t.armor, t: d.t }) : beast(d.G ||= ART.wildLook({ ...d, muts: [] }), ART.bodyScale(d.t.size) * 1.1);
    html = on ? `<div><h2>${id}</h2><div class="sub">${d.mix || { plant: 'Plant', bug: 'Insect', para: 'Parasite', herb: 'Plant eater', omni: 'Eats anything', carn: 'Hunter' }[d.kind]}${d.apex ? ', top of the food chain' : ''}. ${d.in.map(TITLE).join(', ')}${d.kind === 'plant' || !d.when ? '' : d.when === 'day' ? ', by day' : ', by night'}</div></div><q>${NOTES[id] || ''}</q><dl class="dw">${facts(d).map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('')}</dl>` : `<div><h2>Not met yet</h2><div class="sub">${d.kind === 'plant' ? 'A plant' : d.apex ? 'Something very large' : 'An animal'}</div></div><q>${where(d)}</q>`; }
  else if (h[0] === 't') { const F = TURN(id); on = q.t.includes(id); hue = FORMS[id] ? 'desert' : RULES.FUSE?.[id] ? 'far' : 'beach'; draw = beast(model(id), 1.35); const kind = FORMS[id] ? 'Form' : RULES.FUSE?.[id] ? 'Fusion' : 'Mutation', need = FORMS[id] ? `${Object.entries(F.need).map(([a, b]) => `${TRAITS[a][0]} ${b}`).join(' and ')}, with ${DATA.PERKS[F.perk].name}` : RULES.FUSE?.[id] ? `Two upgrades of ${DATA.SLOTS?.[F.part[0]] || F.part[0]}, with ${DATA.PERKS[F.perk].name}` : 'Chance. It is offered now and then.';
    html = `<div><h2>${F.name}</h2><div class="sub">${kind}${on ? '' : ', not taken yet'}</div></div>${on ? `<q>${CHANGED[id] || ''}</q>` : ''}${(f => `<div class="fx">${['good', 'bad'].map(c => f[c].map(x => `<span class="${c}" data-sign="${x.i}${x.v === CARDS.NO ? ',bad' : ''}"${x.k ? ` data-trait="${x.k}"` : ''}>${x.i.map(i => GAME.ico(i, 2)).join('')}${x.v === CARDS.NO ? GAME.ico('bad', 2) : x.v ? `<b>${x.v}</b>` : ''}</span>`).join('')).join('')}</div>`)(CARDS.plain(id))}<dl><dt>Does</dt><dd>${F.text}</dd>${F.cost ? `<dt>Costs</dt><dd>${F.cost}</dd>` : ''}<dt>Needs</dt><dd>${need}</dd></dl>`; }
  else if (h[0] === 'r') { const r = q.r[id]; if (!r) return; hue = r.b; draw = beast(genome(r), ART.bodyScale(r.g.traits.size || 1) * 1.1); const B = BIOMES[r.b], e = END[r.e] || (r.e ? `Eaten, mostly by ${r.e}` : END['']);
    html = `<div><h2>${esc(r.n)}</h2><div class="sub">${B.name} ${TIERS[r.i].name}, ${r.w ? 'survived' : 'lost'}</div></div><q>${r.w ? r.f ? `Finished as ${FORMS[r.f].name}. ${CHANGED[r.f]}` : r.k > 20 ? 'Left the place rather full of itself.' : r.k < 6 ? 'It was close. I had already bought the wreath.' : 'It did what was asked. I asked a good deal.' : r.u < 5 ? 'We had hardly been introduced.' : r.e === 'hunger' ? 'A splendid animal, and a poor shopper.' : r.e === 'exposure' ? 'Dressed for quite a different climate.' : r.e === 'parasites' ? 'Generous to a fault, and to four hundred ticks.' : 'Well made, well liked, and evidently well flavoured.'}</q><dl><dt>Lasted</dt><dd>${r.u} turns</dd><dt>At its peak</dt><dd>${r.p} alive</dd><dt>Best trait</dt><dd>${TRAITS[r.q[0]][0]} ${Math.round(r.q[1])}</dd>${r.f ? `<dt>Form</dt><dd>${FORMS[r.f].name}</dd>` : ''}<dt>Ending</dt><dd>${r.w ? `${r.k} still out there` : e}</dd></dl>`; }
  else if (h[0] === 'o') { const now = SIM.asked(M), L9 = [...done1(), ...(now ? [now] : [])], w = asks().find(o => o.id === id) || now || L9.at(-1), i = asks().indexOf(w), r = drawn(w.id), ok = !!M.asked?.[w.id]; h = 'o' + w.id; hue = 'o'; draw = null;
    html = `<div><h2>${ok ? r ? esc(r.n) : 'It was here' : 'Darwin asks'}</h2><div class="sub">Wish ${i + 1} of ${asks().length}${ok && r ? `, ${BIOMES[r.b].name} ${TIERS[r.i].name}` : ''}</div></div>${ok ? `<q>${w.say}</q><p>${w.ask}</p>` : `<q>${w.ask}</q><p>Bring me one from a run of ${RULES.COMMISSION.turns} turns or more. Won or lost, I do not mind. ${RULES.COMMISSION.xp} experience, and a jar on the shelf.</p>`}`; }
  else if (h === 'g') { draw = null; const all = ORDER.flatMap(b => TIERS.map((_, t) => M.medals?.[b + t] || 0)), n = all.filter(Boolean).length; html = `<div><h2>The globe</h2><div class="sub">${n} of ${all.length} stages survived</div></div><dl>${ORDER.map(b => `<dt>${BIOMES[b].name}</dt><dd>${TIERS.map((_, t) => { const m = M.medals?.[b + t]; return `<span class="pn">${TIERS[t].name}${[1, 2, 4].map(x => `<i class="${m & x ? 'on' : ''}"></i>`).join('')}</span>`; }).join('')}</dd>`).join('')}</dl><div class="sub">One mark each for surviving, holding 40% of the land and taking a Form.</div>`; }
  else { const by = [...ORDER, 'far'].map(b => [b, HOME[b].length - HOME[b].filter(n => q.m.includes(n)).length]), next = MILES.find(x => x[0] > q.m.length); draw = null; html = `<div><h2>Still missing</h2><div class="sub">${NAMES.length - q.m.length} species, ${TURNS().length - q.t.length} changes</div></div><dl>${by.map(([b, n]) => `<dt>${TITLE(b)}</dt><dd>${n ? n + ' to meet' : 'All met'}</dd>`).join('')}</dl><q>${next ? `Meet ${next[0] - q.m.length} more and I shall buy ${next[2]}.` : 'Nothing is missing. I hardly know what to do with my mornings.'}</q>`; }
  if (h[0] === 'o') { z.height = 74; z.className = 'o9'; } const L = 'srto'.includes(h[0]) && h.length > 1 ? list(h) : [], at = L.indexOf(h); $('.pg').innerHTML = html + `<div class="rr">${L.length > 1 ? '<button class="wb ar" data-go="-1" aria-label="Previous">&lsaquo;</button>' : ''}<button class="wb" data-x>Close</button>${L.length > 1 ? '<button class="wb ar" data-go="1" aria-label="Next">&rsaquo;</button>' : ''}</div>`; if (h !== 'm') $('.pg').prepend(z); $('.pg').querySelectorAll('[data-mini]').forEach(e => { const c = mini1(e.dataset.mini, q.m.includes(e.dataset.mini)), m = Math.min(2, 60 / c.width, 44 / c.height), n = m >= 1 ? Math.floor(m * 2) / 2 : m; c.style.cssText = `width:${c.width * n}px;height:${c.height * n}px`; e.append(c); });
  $('.pg').querySelectorAll('[data-go]').forEach(b => b.onclick = () => { tap(); show(L[(at + +b.dataset.go + L.length) % L.length]); $(`[data-go="${b.dataset.go}"]`)?.focus(); }); $('[data-x]').onclick = shut; z.onclick = () => { q0 = T; };
  card = { h, draw() { g = z.getContext('2d'); const c = HUE[hue]; if (h === 'g') { R(0, 0, 100, 52, '#5a3a2c'); for (let y = 0; y < 52; y += 8) R(0, y, 100, 1, '#4a2c24'); return globe(50, 51, M, 2); } if (h === 'm') return; if (h[0] === 'o') return g.drawImage(paper(h.slice(1)), 0, 0); if (!on) { R(0, 0, 100, 52, '#8076a0'); R(0, 40, 100, 12, '#685e88'); } else { R(0, 0, 100, 52, c[2]); disc(50, 26, 27, 22, '#ffffff50'); R(0, 40, 100, 12, c[3]); for (let x = 0; x < 100; x += 4) R(x, 39, 2, 1, c[3]); R(0, 41, 100, 1, '#ffffff40'); }
      const s = draw(), fly = !on ? 0 : /wing|moth/.test((BOOK[id]?.look || (h[0] === 'r' ? q.r[id].g.parts : 0))?.arms || BOOK[id]?.look.bug || '') ? 6 : 0; disc(50, 45, Math.min(24, s.width * .42) | 0, 2, '#00000038'); put(on ? s : shade('L' + h, s, '#1c1230'), 50, 46 - fly); } };
  box_.hidden = false; card.draw(); $('.pg').scrollTop = 0; if (first) $('[data-x]').focus({ preventScroll: true });
}
function shut() { tap(); $('.rc').hidden = true; card = null; }
/* ---------- something new: seen once on the way from one run to the next, and announced on the title ---------- */
const PART = { mut: { twohead: 'the two heads', longneck: 'the long neck', sixlegs: 'the six legs', pouch: 'the pouch' },
  mouth: { star: 'the star nose', trunk: 'the trunk', saber: 'the sabres', tusk: 'the tusks', tongue: 'the long tongue', sieve: 'the siphon' },
  ears: { antler: 'the antlers', ram: 'the ram horns', petal: 'the petals', cap: 'the toadstool', lure: 'the lamp', fluff: 'the seed clock', hood: 'the husk', fan: 'the large ears', gill: 'the gills', feeler: 'the feelers' },
  arms: { wing: 'the wings', moth: 'the moth wings', scythe: 'the scythes', pincer: 'the pincers' },
  tail: { train: 'the peacock tail', sting: 'the sting', shell: 'the spiral shell', club: 'the club tail', paddle: 'the paddle', fan: 'the fan tail' },
  skin: { star: 'stars on its skin', cactus: 'the spines', jelly: 'nothing to hide', berry: 'the berries', coral: 'the coral', cone: 'the cones', quill: 'the quills', plate: 'the armour' },
  legs: { tent: 'the tentacles', crab: 'the crab legs', stilt: 'the stilts', spring: 'the springs' }, eyes: { third: 'the third eye', human: 'my uncle’s eyes', comp: 'all the eyes' } };
const TOLD = { speed: 'The quick one', bite: 'The one that bites', armor: 'The hard one', stealth: 'The one I keep losing', fert: 'The one with all the children', sense: 'The one that heard me coming', toxin: 'The one nobody licks', detox: 'The one that eats anything twice', gut: 'The one that is always full', heat: 'The one by the stove', cold: 'The one by the open window', immune: 'The one that never sneezes' };
/* this animal, in a few words: what one sees first, else how it went, else its name */
function whom(r) { const G = r.g, w = DATA.WEARS[G.wear], f = (G.mut || []).find(m => RULES.FUSE[m]); if (r.f && FORMS[r.f]) return `The ${FORMS[r.f].name}`; if (f) return `The ${RULES.FUSE[f].name}`; for (const m of G.mut || []) if (PART.mut[m]) return `The one with ${PART.mut[m]}`; if (w && /hat|crown|jersey|nest|cone/i.test(w.name)) return `The one in the ${w.name.toLowerCase()}`;
  for (const s of ['mouth', 'ears', 'tail', 'arms', 'legs', 'eyes', 'skin']) if (PART[s][G.parts[s]]) return `The one with ${PART[s][G.parts[s]]}`; if (!r.w && r.e && !(r.e in END)) return `The one the ${r.e.replace(/^The /, '').toLowerCase()} ate`; return TOLD[r.q?.[0]] || r.n; }
const HUNG = { forest: 'The trees held still. It did not.', city: 'It has asked who gets the rent.', desert: 'There is sand in the paint.', beach: 'The sea moved. I painted it anyway.', mountain: 'My fingers have nearly thawed.' };
const CAME = { rug: w => `A rug. ${w} kept slipping.`, fern: w => `A fern. ${w} has already bitten it.`, drapes: w => `Curtains. ${w} does not care to be watched.`, skull: w => `A fossil. ${w} asked if they were related.`, scope: w => `A telescope. ${w} looked back at me through it.`, clock: w => `A clock. ${w} is late for supper regardless.`, bowl: w => `A goldfish. ${w} is not to be left alone with it.`, crown: w => `The cat has a crown. ${w} bowed. So did I.` };
const words = (o, r) => { const w = esc(whom(r)), a = r.w ? ['I shall need a bigger shelf.', 'It walked in as if it paid the rent.', 'It chose its own place.'] : ['It lost, and is very proud of it.', 'It bit me while I wrote the label.', 'It wanted the place by the window.']; return o.k === 'f' ? `My first ${RULES.FUSE[o.id].name.toLowerCase()}. ${CHANGED[o.id]}` : o.k === 't' ? CAME[o.id](w) : o.k === 'p' ? `${o.one ? 'My first picture. ' : ''}${w}. ${HUNG[r.b]}` : `<b>${esc(r.n)}</b>. ${w === esc(r.n) ? '' : w + '. '}${a[Math.abs(r.s | 0) % 3]}`; };
/* asked before the run is written down. GAP: at least two runs go by between two visits */
const GAP = 3;
function news(S) {
  const q = rec(), M = mem(), L = []; if (!M || q.r[0]?.s === S.seed) return null; const n = things(q), f = (S.mut || []).find(id => RULES.FUSE[id]), b = S.biome; q.h ??= n;
  if (!q.r.length) L.push({ k: 'r' }); if (f && !Object.keys(M.fused || {}).length) L.push({ k: 'f', id: f }); if (n > q.h) L.push({ k: 't', id: MILES[n - 1][1] }); q.h = n;
  if (S.over === 'won' && !S.grand && !wall().some(o => o.b === b) && !TIERS.some((_, t) => M.medals?.[b + t])) L.push({ k: 'p', one: wall().length ? 0 : 1 }); if (q.r.length && !q.r.some(r => r.n === S.name)) L.push({ k: 'r' });
  if (L.length) q.w = { ...L[0], s: S.seed }; return L;
}
/* a piece on a sheet of its own, cut to its edges */
const alone = (w, h, f) => { const was = g, o = ART.canvas(w, h); g = o.getContext('2d'); f(); g = was; const d = o.getContext('2d').getImageData(0, 0, w, h).data; let a = w, b = h, c = 0, e = 0; for (let i = 3; i < d.length; i += 4) if (d[i]) { const x = (i >> 2) % w, y = (i >> 2) / w | 0; a = Math.min(a, x); c = Math.max(c, x); b = Math.min(b, y); e = Math.max(e, y); } const s = ART.canvas(c - a + 1, e - b + 1); s.getContext('2d').drawImage(o, -a, -b); return { c: s, x: a, y: b, w: s.width, h: s.height }; };
const crown = () => map(20, 20, ['y.y.y', 'yyyyy'], { y: '#ffd84a' });
/* the sign on the title: the new thing itself, small */
function sign(M) {
  const q = rec(M), o = q.w, r = o && (q.r.find(r => r.s === o.s) || q.r[0]); if (!r) return null; const F = { rug: { x: 30, y: 30, rx: 11, ry: 6 }, win: { x: 20, y: 20, w: 24, h: 18 }, shelf: { x: 10, y: 40, w: 40 }, fern: { x: 30, y: 40 }, scope: { x: 30, y: 40 } };
  return alone(80, 60, () => o.k === 't' ? o.id === 'crown' ? crown() : PIECE[o.id](F) : o.k === 'p' ? (box(10, 10, 32, 28, '#e8b440', '#fff0a8', '#a8642c'), R(13, 13, 26, 22, K), R(14, 14, 24, 20, HUE[r.b][2]), R(14, 29, 24, 5, HUE[r.b][3]), put(jarred(r), 26, 32)) : jar(30, 40, jarred(r), r.a ? 2 : r.w)).c;
}
/* the door, seen from the passage; it swings inwards */
function door(c, a) {
  const W = c.width, H = c.height, x = c.getContext('2d'); if (!door.c || door.c.width !== W || door.c.height !== H) { door.c = ART.canvas(W, H); const was = g; g = door.c.getContext('2d'); R(0, 0, W, H, K); R(2, 2, W - 4, H - 2, W2); for (let i = 2; i < W - 2; i += 13) { R(i, 2, 1, H, W1); R(i + 1, 2, 1, H, W3); }
    const m = W >> 1, w = Math.min(W - 20, 150), n = [[.2, .24], [.56, .34]]; for (const [y, h] of n) { box(m - (w >> 1), H * y | 0, w, H * h | 0, W1, W0, W3); box(m - (w >> 1) + 5, (H * y | 0) + 5, w - 10, (H * h | 0) - 10, W2, W4, W1); }
    box(m - 27, (H * .1 | 0) - 2, 54, 13, '#e8b440', '#fff0a8', '#a8642c'); for (let i = 0; i < 9; i++) R(m - 20 + i * 5 - (i > 5 ? -1 : 0), H * .1 + 3, i % 3 ? 3 : 4, 2, '#7c4a30'); disc(m + (w >> 1) - 1, H * .5 | 0, 5, 5, K); disc(m + (w >> 1) - 1, H * .5 | 0, 4, 4, '#e8b440'); R(m + (w >> 1) - 3, (H * .5 | 0) - 2, 2, 2, '#fff8d0'); g = was; }
  x.clearRect(0, 0, W, H); const w = Math.round(W * Math.cos(a * Math.PI / 2)), d = Math.sin(a * Math.PI / 2) * .22; for (let i = 0; i < w; i++) { const t = i / w, h = H * (1 - d * t); x.drawImage(door.c, t * W | 0, 0, 1, H, i, Math.round((H - h) / 2), 1, Math.round(h)); } x.fillStyle = '#0a061280'; for (let i = 0; i < 3; i++) if (a) x.fillRect(w - 1 - i, 0, 1, H);
}
/* the visit itself: the door opens, the new thing falls into place, one line. It ends by itself, or at a tap. False if there is nothing to go in for */
function visit(L, done) {
  const q = rec(), r = q.r[0], o = r && L?.find(o => o.k !== 'p' || prints.get(wall()[0]?.s)?.wall && wall()[0].s === r.s); if (!o || q.v && q.n - q.v < GAP) return false; q.v = q.n;
  open(null, null, 1); clearTimeout(open.t); el.classList.add('vis'); queue = []; const W = P.W, rw = $('.rw'), vw = el.clientWidth, vh = el.clientHeight, jar_ = o.k === 'r' || o.k === 'f', hung = o.k === 'p', slot = P.shown[0]?.s, late = o.id === 'drapes' || o.id === 'bowl';
  if (o.k === 't') { veil = o.id; build(); queue = []; }
  const own = jar_ ? null : hung ? null : alone(W, P.h + 30, () => o.id === 'crown' ? map(P.cat.x - 9, P.cat.y - 14, ['y.y.y', 'yyyyy'], { y: '#ffd84a' }) : PIECE[o.id](P)), wallF = FL.find(f => f.k === 'wall'), big = wallF.items[0];
  /* the animal stands beside what it brought: [x, y, looks left] */
  const S0 = P.shelf, beside = { fern: [P.fern.x + 26, P.fern.y, 1], scope: [P.scope.x - 27, P.scope.y, 0], skull: [S0.x + 31, S0.y, 1], clock: [S0.x + S0.w - 12, S0.y, 1], bowl: [S0.x + (S0.w >> 1) - 2, S0.y, 0], drapes: [P.win.x + (P.win.w >> 1), P.win.y + P.win.h + 3, 0], crown: [P.cat.x + 24, P.cat.y, 1], rug: [P.rug.x + 4, P.rug.y + 5, 0] }[o.id], G = genome(r), pal = {};
  const T0 = hung ? { x: big.x, y: big.y, w: big.w, h: big.h } : jar_ ? { x: slot[0] - 10, y: slot[1] - 23, w: 21, h: 24 } : own;
  const talk = document.createElement('div'); talk.className = 'vb'; talk.innerHTML = TUTOR.markup(words(o, r), 'pleased', 'big'); const cover = document.createElement('button'); cover.className = 'vt'; cover.setAttribute('aria-label', 'Go on'); const d = document.createElement('canvas'); d.className = 'vd'; d.width = Math.ceil(vw / k); d.height = Math.ceil(vh / k); d.style.cssText = `width:${d.width * k}px;height:${d.height * k}px`; el.append(talk, d, cover);
  /* as near as the thing allows, in whole steps of the grain */
  const free = vh - talk.offsetHeight - 20, z = Math.max(1, Math.min(3 * k, Math.floor(Math.min(vw * .86 / (beside && o.id !== 'rug' ? Math.max(T0.x + T0.w, beside[0] + 13) - Math.min(T0.x, beside[0] - 13) : T0.w), free * .72 / T0.h))) / k), cx = (beside ? (Math.min(T0.x, beside[0] - 13) + Math.max(T0.x + T0.w, beside[0] + 13)) / 2 : T0.x + T0.w / 2) * k * z, cy = (T0.y + T0.h / 2) * k * z, tx = Math.min(0, Math.max(vw - vw * z, vw / 2 - cx)), ty = Math.min(0, Math.max(free / 2 - cy, free - P.h * k * z), Math.max(free / 2 - cy, free - 26 - (T0.y + T0.h) * k * z)), near = `translate(${Math.round(tx)}px,${Math.round(ty)}px) scale(${z})`;
  g = cv.getContext('2d'); if (hung) { for (const it of wallF.items.slice(1)) if (it.y < big.y + 260) cell(it, q); const e = $('.fr.big'), f = ART.canvas(big.w + 2, big.h + 4), was = g; g = f.getContext('2d'); cell({ ...big, x: 0, y: 0 }, q); g = was; f.className = 'vf'; f.style.cssText = `width:${f.width * k}px;height:${f.height * k}px`; e.prepend(f); }
  rw.style.transformOrigin = '0 0'; if (hung) rw.style.transform = near;
  const START = calm ? 0 : 420, OPEN = 420, FALL = calm ? 0 : START + OPEN + 260, DROP = 300, HOLD = Math.max(1700, talk.textContent.split(' ').length * 215); let t0 = performance.now(), was = t0, down = calm, spoke = 0, over = 0, heard = 0, end = calm ? 2500 + HOLD : FALL + DROP + HOLD;
  const land = () => { down = true; AUDIO.play('thump'); if (o.k === 't') { veil = ''; const at = $('.rw').style.transform; build(); queue = []; rw.style.transform = at; } if (stay) stay.jar = false; if (hung) $('.fr.big').classList.add('in'); };
  const go = () => { if (over || performance.now() - t0 < (calm ? 300 : START + 200)) return; over = 1; removeEventListener('keydown', key, true); tap(); done(); }, key = e => { if (e.key === 'Escape') { e.stopImmediatePropagation(); go(); } }; cover.onclick = go; addEventListener('keydown', key, true); cover.focus({ preventScroll: true });
  const stand = () => { if (!beside) return; const n = 4, i = calm ? 0 : Math.floor(T * 2.2) % n, hop = down && !calm ? Math.max(0, Math.round(Math.sin(Math.min(1, (performance.now() - t0 - FALL - DROP) / 380) * Math.PI) * 5)) : 0; R(beside[0] - 7, beside[1] - 1, 15, 2, '#00000048'); put(pal[i] ||= ART.creature(G, { a: 'idle', p: i / n }, .95, { dir: 1 }).lit(), beside[0], beside[1] + 1 - hop, beside[2]); };
  stay = { jar: jar_, late, glow() { if (o.id === 'rug') stand(); else if (!down) return stand(); if (jar_) jar(slot[0], slot[1], jarred(r), r.a ? 2 : r.w); else if (own && !late && o.id !== 'rug') g.drawImage(own.c, own.x, own.y); if (o.id !== 'rug') stand(); }, /* the new one stands in its own light */ draw() { const t = performance.now() - t0 - FALL, u = t / DROP, X = T0.x + T0.w / 2, Y = T0.y + T0.h; if (!down && u > 0 && !hung) { const dy = Math.round(-(1 - Math.min(1, u) ** 2) * Math.min(T0.y + T0.h, free / k / z)); if (jar_) jar(slot[0], slot[1] + dy, jarred(r), r.a ? 2 : r.w); else if (o.id === 'drapes') g.drawImage(own.c, 0, 0, own.w, Math.max(1, own.h * Math.min(1, u)), own.x, own.y, own.w, Math.max(1, own.h * Math.min(1, u))); else g.drawImage(own.c, own.x, own.y + dy); }
    const s = (t - DROP) / 420; if (down && !calm && s > 0 && s < 1 && !hung) for (let i = 0; i < 8; i++) { const v = i < 4 ? -1 : 1, j = i % 4, n = s < .5 ? 3 : s < .8 ? 2 : 1; R(X + v * (T0.w / 2 + s * (5 + j * 3)), Y - 2 - j * s * 5, n, n, i & 1 ? '#fff0c8' : '#d8b888'); }
  } };
  const step = () => { if (!open_ || !stay) return clearInterval(timer); const now = performance.now(), t = now - t0; T += (now - was) / 1000; was = now; if (d.isConnected) { const a = calm ? 1 : Math.max(0, Math.min(1, (t - START) / OPEN)); if (a && !heard) { heard = 1; AUDIO.play('door'); } if (a >= 1) d.remove(); else door(d, a * a); }
    if (t > START + 200 && rw.style.transform !== near) { rw.style.transition = calm ? 'none' : 'transform .42s steps(9)'; rw.style.transform = near; } if (hung && t > FALL) $('.fr.big').classList.add('dn'); if (!down && t > FALL + DROP) land();
    if (!spoke && t > FALL + DROP - 60) { spoke = 1; talk.classList.add('on'); TUTOR.wake(talk); } if (!hung) paint(); if (t > end) go(); };
  if (calm) land(); clearInterval(timer); timer = setInterval(step, 40); step(); return true;
}
/* ---------- in and out ---------- */
function open(back, w, quiet) {
  wish = w || null; wanted = -1; for (const x of kept.keys()) if (x[0] === 'w' || x.startsWith('xw')) kept.delete(x);
  if (!el) { const s = document.createElement('style'); s.textContent = CSS; document.head.append(s); el = document.createElement('div'); el.id = 'room'; el.hidden = true; document.body.append(el);
    el.innerHTML = '<div class="rs"><div class="rw"><canvas></canvas><div class="ro"></div></div></div><div class="rt"><button class="wb" data-back>Back</button><button class="wb pq" data-m></button></div><nav class="rn"><button class="wb" data-n="0">Study</button><button class="wb" data-n="wall">Gallery</button><button class="wb" data-n="jars">Raised</button><button class="wb" data-n="bforest">Species</button><button class="wb" data-n="turns">Changes</button></nav><div class="rc" role="dialog" aria-modal="true" hidden><div class="pg"></div></div>';
    el.addEventListener('click', e => { const b = e.target.closest('button'), r = $('.rc'); if (e.target === r) return shut(); if (!b) return; if (b.dataset.n) { tap(); const f = FL.find(f => f.k === b.dataset.n); return $('.rs').scrollTo({ top: f ? (f.y + 11) * k - 97 : 0, behavior: calm ? 'auto' : 'smooth' }); } if ('m' in b.dataset) { tap(); return show('m'); }
      const h = b.dataset.h; if (!h) return; tap(); if (h === 'w') { const L = won(); view = L.length ? L[(L.indexOf(view) + 1) % L.length] : ''; } else if (h === 'l') { tod = (Math.floor(tod) + 1) % 4 + .2; } else if (h[0] === 'p') { const n = wall()[+h.slice(1)], c = prints.get(n.s); if (c?.wall) PHOTO.open(c, PHOTO.says(n)); else if (!c) wanted = +h.slice(1); } else if (h === 'e') wish?.go(); else if (h === 'd') { hail = T; globalThis.AUDIO?.play('talk'); } else if (h === 'c') { T = Math.ceil(T / 9) * 9; globalThis.AUDIO?.play('hide'); } else show(h); if (!card) paint(); });
    addEventListener('keydown', e => { if (open_ && e.key === 'Escape') card ? shut() : $('[data-back]').click(); }); new ResizeObserver(() => open_ && !stay && build()).observe(el); }
  calm = matchMedia('(prefers-reduced-motion: reduce)').matches; const H = new Date().getHours() + new Date().getMinutes() / 60, L = won(); tod = H < 5 ? 3.1 : H < 8 ? .2 : H < 17 ? 1.2 : H < 20.5 ? 2.1 : 3.1; wet = Math.random() < .3 ? 1 : 0; if (!L.includes(view)) view = L[L.length - 1] || '';
  { stay = quiet ? {} : null; el.classList.remove('vis'); el.querySelectorAll('.vd,.vb,.vt').forEach(e => e.remove()); $('.rw').style.cssText = ''; veil = ''; }
  el.hidden = false; open_ = true; const sc = globalThis.GAME?.scene; if (sc) sc.tick = () => {}; card = null; $('.rc').hidden = true; $('[data-back]').onclick = () => { tap(); (globalThis.GAME && back || (f => f()))(close); }; build(); $('.rs').scrollTop = !quiet && rec().w?.k === 'p' ? FL.find(f => f.k === 'wall').y * k : 0; if (!quiet) delete rec().w; clearInterval(timer); if (quiet) return; timer = setInterval(tick, 100); tick(); clearTimeout(open.t); open.t = setTimeout(studio, 300);
}
function close() { open_ = false; stay = null; clearInterval(timer); el.hidden = true; if (globalThis.GAME?.scene) delete GAME.scene.tick; }
globalThis.ROOM = { granted, sheet9, met, took, news, visit, sign, raised, hang, print, wall, open, close, count: M => [rec(M).m.length, NAMES.length], NAMES, show, get set() { return { tod: v => { tod = v; lt = -1; }, wet: v => { wet = v; }, view: v => { view = v; } }; } };
})();
