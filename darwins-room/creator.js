/* Darwin's Room: the workbench. Drag the spine to sculpt, drag parts along the body, paint. Shape has consequences. */
(() => {
const { PARTS, SLOTS, FOUNDERS, COATS, WEARS, TRAITS, DIETS, BIOMES, clash, budget, spent } = DATA, { creature, PLANS, AT, PATS, clamp, canvas, TILT, rng } = ART;
const $ = s => document.querySelector(s), esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const TABS = { body: 'Shape', paint: 'Paint', mouth: 'Teeth', eyes: 'Eyes', ears: 'Ears', legs: 'Legs', arms: 'Arms', skin: 'Skin', tail: 'Tail' };
const PAL = ['#fff4e0', '#b9b4c8', '#5a5672', '#2a2440', '#f0c04a', '#f08a3c', '#d8483c', '#8a2440', '#f08ab0', '#b060c0', '#5a3a90', '#3a5ac0', '#58a8e8', '#58d0c0', '#2a8a78', '#5aa848', '#b8d050', '#8a6040'];
const clone = o => JSON.parse(JSON.stringify(o));

/* What the sculpted shape does. Compared with the body plan you started from. */
function shapeTraits(D) {
  const P = PLANS[D.parts.body], n = D.body.n, vol = a => a.reduce((s, q) => s + q[2] ** 2, 0), len = a => a.slice(1).reduce((s, q, i) => s + Math.hypot(q[0] - a[i][0], q[1] - a[i][1]), 0), avg = a => a.reduce((s, q) => s + q[2], 0) / a.length;
  const bulk = vol(n) / vol(P.n), slim = (len(n) / avg(n)) / (len(P.n) / avg(P.n)), leg = D.body.leg / P.leg, head = n[4][2] / P.n[4][2], t = {}, add = (k, v) => { v = Math.round(v); if (v) t[k] = (t[k] || 0) + v; };
  add('size', clamp((bulk - 1) * 3.2, -2, 3)); add('speed', clamp((slim - 1) * 4, -2, 2)); add('armor', clamp((1 - slim) * 2.5, -1, 1)); add('speed', clamp((leg - 1) * 2.4, -1, 2)); add('stealth', clamp((1 - leg) * 2.2, -2, 1)); add('bite', clamp((head - 1) * 4, -1, 2)); add('stealth', clamp((1 - head) * 3, -1, 1));
  let up = Math.round((bulk - 1) * 2);
  for (const s of ['mouth', 'eyes', 'ears', 'legs', 'arms', 'tail']) { const k = D.at?.[s]?.s ?? 1, main = Object.entries(PARTS[s][D.parts[s]].t).sort((a, b) => b[1] - a[1])[0]?.[0]; if (!main) continue; if (k > 1.22) { add(main, 1); up++; } if (k < .8) { add(main, -1); up--; } }
  return { t, up };
}
const fresh = f => ({ name: f.name, parts: { ...f.parts }, body: { ...clone(PLANS[f.parts.body]), ...clone(f.shape || {}) }, at: clone(f.at || {}), c: [...(f.c || COATS[f.hue].c)], pat: f.pat || 'none' });
const genome = D => ({ body: { ...D.body, us: PLANS[D.parts.body].us }, parts: D.parts, at: D.at, c: D.c, pat: D.pat, wear: D.wear });

/* ---------- Surprise me ----------
   Not dice: a theme picks parts that belong together, a coat that suits them, and one feature to exaggerate. */
const KIND = [
  { of: 'wood', body: 'puff lope hunch titan ape', mouth: 'molar mixed tusk trunk star', eyes: 'bead wide', ears: 'antler tall ram nub', legs: 'paw hoof spring', arms: 'fore spade claw', skin: 'fur hide quill', tail: 'brush stub paddle', c: 'Apricot Moss Chestnut Plum Oat', pat: 'none patch socks mask spot belt' },
  { of: 'hunt', body: 'lope slink hunch', mouth: 'fang saber mixed', eyes: 'hunter wide bead', ears: 'tall nub', legs: 'paw spring', arms: 'claw scythe fore', skin: 'fur hide', tail: 'brush whip', c: 'Frost Midnight Chestnut Ember Oat', pat: 'stripe mask socks back spot' },
  { of: 'sun', body: 'slink strut hunch titan', mouth: 'mixed beak tusk tongue', eyes: 'bead hunter', ears: 'fan hood nub', legs: 'paw stilt web', arms: 'claw fore', skin: 'scale cactus hide plate', tail: 'whip club stub', c: 'Verdigris Moss Coral Ember Lagoon', pat: 'back stripe none belt' },
  { of: 'wing', body: 'strut puff lope', mouth: 'beak mixed molar', eyes: 'wide hunter bead', ears: 'nub tall', legs: 'web stilt paw', arms: 'wing moth fore', skin: 'feather fur', tail: 'fan train brush', c: 'Parrot Frost Coral Plum Gilded', pat: 'socks mask none belt' },
  { of: 'sea', body: 'octo slink puff', mouth: 'sieve mixed beak tongue', eyes: 'wide comp human bead', ears: 'gill lure feeler fan', legs: 'tent web crab', arms: 'pincer fore', skin: 'jelly slick coral hide scale', tail: 'stub shell whip', c: 'Lagoon Bubblegum Verdigris Midnight Coral', pat: 'spot none belt patch' },
  { of: 'wall', body: 'hunch titan slink ape', mouth: 'tusk molar mixed', eyes: 'bead', ears: 'ram antler nub', legs: 'paw web hoof', arms: 'fore spade', skin: 'plate cone scale coral quill', tail: 'shell club stub paddle', c: 'Chestnut Moss Slate Gilded Verdigris', pat: 'none back belt' },
  { of: 'bug', body: 'slink puff strut', mouth: 'sieve fang mixed', eyes: 'comp third bead', ears: 'feeler nub', legs: 'crab stilt spring paw', arms: 'scythe pincer moth fore', skin: 'plate slick star hide scale', tail: 'sting whip stub', c: 'Ember Midnight Bubblegum Parrot Slate', pat: 'stripe belt back none' },
  { of: 'grow', body: 'apple puff hunch', mouth: 'molar trunk mixed', eyes: 'human bead wide', ears: 'petal fluff cap nub', legs: 'crab paw web', arms: 'fore pincer', skin: 'berry cactus cone hide fur', tail: 'stub fan', c: 'Coral Moss Bubblegum Oat Apricot', pat: 'none spot patch' },
];
/* ways to push a body: [length, girth of rump belly chest neck head, neck lift, leg] */
const MOULD = {
  plain: [1, 1, 1, 1, 1, 1, 0, 1], round: [.88, 1.12, 1.3, 1.16, 1.1, 1.05, 0, .75], tower: [.94, .95, .95, .95, .85, 1, 6, 1.55], noodle: [1.4, .9, .9, .9, .9, 1.05, 0, .8], bighead: [.9, .78, .85, .9, .95, 1.42, 1, .85], brute: [1.05, .72, .9, 1.32, 1.25, .95, 0, .9], swan: [1, 1.1, 1.15, .95, .72, .95, 9, 1], pear: [.95, 1.4, 1.25, .9, .8, .95, 2, .9], leggy: [.86, .9, .95, .95, .85, .98, 2, 1.9],
};
const FITS = { ape: 'plain brute round', apple: 'plain', octo: 'plain bighead', titan: 'plain brute pear', puff: 'round bighead tower pear plain leggy', slink: 'noodle plain swan bighead', hunch: 'brute plain round tower', lope: 'tower leggy swan plain bighead', strut: 'swan plain leggy pear' };
/* parts that shout: three at most, and only one crowding the face */
const LOUD = /antler|ram|petal|fluff|hood|cap|fan|pincer|moth|scythe|wing|sting|train|shell|club|trunk|tusk|saber|star|slick|cactus|coral|cone|plate|crab|tent|comp|third|quill|gill|lure|paddle/, FRONT = /tongue|star$|pincer|scythe|spade|trunk|tusk|saber|sieve/;
function surprise(m, seed = Math.random() * 1e9) {
  const R = rng(seed | 0), pick = a => a[Math.floor(R() * a.length)], have = (s, id) => { const p = PARTS[s][id]; return p && (p.from ? !!m.claimed?.[s + '.' + id] : p.lv <= m.lv); };
  /* themes the lineage can dress best come up most */
  const rich = KIND.map(k => { let n = 1; for (const s in SLOTS) k[s].split(' ').forEach((id, i) => { if (have(s, id) && (PARTS[s][id].cost > 1 || i === 0)) n++; }); return n * n; }); let r = R() * rich.reduce((a, b) => a + b, 0), K = KIND[0]; for (let i = 0; i < KIND.length; i++) if ((r -= rich[i]) < 0) { K = KIND[i]; break; }
  const cheap = { body: 'slink', mouth: 'molar', eyes: 'bead', ears: 'nub', legs: 'paw', arms: 'fore', skin: 'hide', tail: 'stub' }, parts = { ...cheap }, purse = budget(m.lv) - Math.floor(R() * 2);
  const order = ['body', 'mouth', ...['ears', 'arms', 'skin', 'tail', 'legs', 'eyes'].map(s => [R(), s]).sort((a, b) => a[0] - b[0]).map(q => q[1])]; let showy = 0;
  for (const s of order) { const ok = K[s].split(' ').filter(id => have(s, id) && !clash(parts, s, id) && spent({ ...parts, [s]: id }) <= purse); if (!ok.length) continue; const id = ok[Math.min(ok.length - 1, Math.floor(R() ** 1.7 * ok.length))]; if (s !== 'body' && (LOUD.test(id) && showy > 2 || FRONT.test(id) && FRONT.test(parts.mouth + parts.arms))) continue; if (LOUD.test(id)) showy++; parts[s] = id; }
  const pl = PLANS[parts.body], name = pick(FITS[parts.body].split(' ')), M = MOULD[name], n = pl.n.map(([x, y, q], i) => [x * M[0], y - (i > 2 ? M[6] * (i - 2) / 2 : 0), clamp(q * M[i + 1] * (.96 + R() * .08), 2.4, 13)]);
  const at = {}, big = ['ears', 'tail', 'mouth', 'arms', 'eyes'].filter(s => !/^(nub|stub|fore|bead|molar)$/.test(parts[s])); if (big.length) at[pick(big)] = { s: 1.25 + R() * .3 }; if (at.arms && parts.arms === 'pincer') at.arms.s = 1.1; if (parts.eyes === 'bead' && R() < .5) at.eyes = { s: 1.35 }; if (parts.ears === 'nub' && R() < .4) at.ears = { s: 1.5 }; if (/stub/.test(parts.tail) && R() < .3) at.tail = { s: 1.5 };
  const coats = K.c.split(' ').map(k => COATS.find(c => c.name === k)).filter(Boolean), quiet = /scale|plate|cone|cactus|berry|star|slick|jelly|coral/.test(parts.skin), pat = quiet ? pick(['none', 'none', 'mask', 'socks']) : pick(K.pat.split(' '));
  const d = { name: '', parts, body: { n, leg: clamp(pl.leg * M[7], 2.4, 19) }, at, c: [...(pick(coats) || COATS[0]).c], pat }; d.name = christen(d, '', R); return d;
}
/* names built from what the animal wears; never one that is taken */
const WORD = { ears: { gill: 'Frill Axo', lure: 'Lumen', antler: 'Tine Brack', ram: 'Curl Whorn', tall: 'Lop Hark', fan: 'Flap Vane', feeler: 'Twitch', cap: 'Spore', petal: 'Bloom', fluff: 'Puff Drift', hood: 'Husk' }, tail: { paddle: 'Slap', shell: 'Whorl Snail', club: 'Thud Mace', brush: 'Swish', whip: 'Lash', fan: 'Flaunt', train: 'Plume', sting: 'Barb' }, arms: { wing: 'Glide Flit', moth: 'Luna Dusk', scythe: 'Reap', pincer: 'Nip', spade: 'Dig Delve', claw: 'Hook' }, skin: { quill: 'Quill Spike', fur: 'Fuzz Shag', scale: 'Skink Slate', feather: 'Down', plate: 'Slab', cactus: 'Prick', jelly: 'Wobble', star: 'Astro', slick: 'Ooze', berry: 'Jam', coral: 'Reef', cone: 'Pine', hide: 'Dun' }, mouth: { tongue: 'Flick', star: 'Snuff', saber: 'Sabre', tusk: 'Tusk', fang: 'Fang', beak: 'Peck', trunk: 'Toot', sieve: 'Sip' }, legs: { crab: 'Scuttle', tent: 'Squid', stilt: 'Stilt', spring: 'Boing', hoof: 'Clop' }, eyes: { comp: 'Gleam', third: 'Omen', human: 'Stare', wide: 'Moon' } };
const TAILWORD = { puff: 'ling kin puff bun', lope: 'elope ick ard let', slink: 'inx ide ster el', hunch: 'ock odon back grum', strut: 'ow ander ick ibis', titan: 'odon asaur ath olith', apple: 'apple pip core', octo: 'opus ula ode', ape: 'ong ibble ock' };
let taken; const names = () => { if (taken) return taken; taken = new Set(); const walk = (o, d) => { if (o && typeof o === 'object' && d < 6) for (const k in o) if (k === 'name' && typeof o[k] === 'string') taken.add(o[k].toLowerCase()); else walk(o[k], d + 1); }; walk([DATA.CHIMERAS, DATA.BIOMES, DATA.EVENTS, FOUNDERS, PARTS], 0); return taken; };
function christen(D, not = '', R = Math.random) {
  const first = []; for (const s in WORD) { const w = WORD[s][D.parts[s]]; if (w) for (const k of w.split(' ')) { first.push(k); if ((PARTS[s][D.parts[s]].cost || 0) > 1) first.push(k, k); } } if (!first.length) first.push('Nub', 'Dun', 'Pip');
  for (let i = 0; i < 60; i++) { const a = first[Math.floor(R() * first.length)], ends = TAILWORD[D.parts.body].split(' '), b = ends[Math.floor(R() * ends.length)], v = /^[aeiou]/.test(b), n = (v && /e$/.test(a) ? a.slice(0, -1) : v && /[^aeiou][aeiou][bgmnpt]$/i.test(a) && a.length < 5 ? a + a[a.length - 1] : a) + b; if (n.length <= 12 && n !== not && !names().has(n.toLowerCase()) && !a.toLowerCase().startsWith(b)) return n; } return 'Nameless';
}

/* a part tried on the player's own animal. o (optional): { show, form, armor, toxin } as in a run, before: 1 for the animal as it is now, up: levels to add to the part. slot may be null for the whole animal */
const thumbs = new Map();
function thumb(slot, id, D, o = {}) {
  const swap = slot && !o.before && D.parts[slot] !== id, parts = swap ? { ...D.parts, [slot]: id } : D.parts, at = { ...D.at }; if (swap) delete at[slot];
  const show = { ...o.show }; if (slot && !o.before && o.up) show[slot] = (show[slot] || 0) + o.up;
  const G = { body: swap && slot === 'body' ? PLANS[id] : { ...D.body, us: PLANS[parts.body].us }, parts, at, c: D.c, pat: D.pat, show, perks: o.perks, traits: o.traits, form: o.form, armor: o.armor, toxin: o.toxin }, k = slot + JSON.stringify(G); if (thumbs.has(k)) return copy(thumbs.get(k));
  const c = creature(G, { a: slot === 'arms' && /wing|moth/.test(parts.arms) ? 'air' : 'idle', p: .15 }, slot === 'body' ? .9 : 1.05, { dir: 1 }).lit(); if (thumbs.size > 240) thumbs.clear(); thumbs.set(k, c); return copy(c);
}
/* a finished picture of any genome, kept for next time */
function shot(G, scale = 1.05, dir = 1) { const k = scale + '.' + dir + JSON.stringify(G); if (!thumbs.has(k)) { if (thumbs.size > 240) thumbs.clear(); thumbs.set(k, creature(G, { a: 'idle', p: .15 }, scale, { dir }).lit()); } return copy(thumbs.get(k)); }
/* the part itself, large: a square cut from this very animal round the part, everything else in shade. Teeth show in an open mouth, wings spread */
const WHO = [, 'body', 'legs', 'tail', 'skin', 'ears', 'mouth', 'eyes', 'arms'], CROP = 96;
function crop(slot, id, D, big = 1.7) {
  const swap = D.parts[slot] !== id, parts = { ...D.parts, [slot]: id }, at = { ...D.at }; if (swap) delete at[slot]; const G = { body: swap && slot === 'body' ? PLANS[id] : { ...D.body, us: PLANS[parts.body].us }, parts, at, c: D.c, pat: D.pat }, k = 'crop' + big + slot + JSON.stringify(G); if (thumbs.has(k)) return copy(thumbs.get(k));
  const fly = slot === 'arms' && /wing|moth/.test(id), bake = z => creature(G, slot === 'mouth' ? { a: 'bite', p: .3 } : { a: fly ? 'air' : 'idle', p: fly ? .3 : 0 }, z, { dir: /body|tail|skin/.test(slot) ? 0 : 1, who: 1 }), whole = slot === 'body', s = bake(big);
  const pic = s.lit(), n = slot === 'arms' && !s.who.includes(8) ? 2 : WHO.indexOf(slot), paw = n === 2 && slot === 'arms'; let x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1;
  const I = pic.getContext('2d').getImageData(0, 0, pic.width, pic.height), a = I.data; for (let i = 0; i < s.who.length; i++) if (whole ? a[i * 4 + 3] : slot === 'skin' ? s.who[i] === 1 || s.who[i] === 4 : s.who[i] === n && !(paw && i % s.w < s.w * .55)) { const x = i % s.w, y = i / s.w | 0; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  if (x1 < 0) { x0 = y0 = 0; x1 = pic.width; y1 = pic.height; } let side = Math.max(x1 - x0, y1 - y0) + 5; if (whole && side > 48 && big === 1.7) { const c = crop(slot, id, D, 1.7 * 45 / side); thumbs.set(k, c); return copy(c); } let cx = (x0 + x1) / 2, cy = (y0 + y1) / 2; if (slot === 'skin') side = Math.min(side, 26), cx = x0 + (x1 - x0) * .42, cy = y0 + (y1 - y0) * .5; const z = clamp(Math.floor(CROP / side), 1, 5), w = Math.ceil(CROP / z), c = canvas(w, w), g = c.getContext('2d');
  if (!whole && slot !== 'skin') { for (let i = 0; i < s.who.length; i++) if (s.who[i] !== n || paw && i % s.w < s.w * .5) { const l = (a[i * 4] + a[i * 4 + 1] + a[i * 4 + 2]) / 765; a[i * 4] = 18 + l * 26; a[i * 4 + 1] = 32 + l * 40; a[i * 4 + 2] = 40 + l * 40; } }
  const q = canvas(pic.width, pic.height); q.getContext('2d').putImageData(I, 0, 0); g.drawImage(q, Math.round(w / 2 - cx), Math.round(w / 2 - cy)); c.style.width = c.style.height = w * z + 'px'; if (thumbs.size > 240) thumbs.clear(); thumbs.set(k, c); return copy(c);
}
/* the part alone, for the finger */
function cut(slot, id) { const k = 'cut' + slot + id + D.c; if (!thumbs.has(k)) { const G = { ...genome(D), parts: { ...D.parts, [slot]: id }, at: {}, body: slot === 'body' ? PLANS[id] : { ...D.body, us: PLANS[D.parts.body].us } }, s = creature(G, { a: slot === 'arms' && /wing|moth/.test(id) ? 'air' : 'idle', p: .15 }, 1.7, { dir: 1, who: 1 }), p = s.lit(), n = WHO.indexOf(slot), g = copy(p).getContext('2d'), I = g.getImageData(0, 0, p.width, p.height); if (!/body|skin/.test(slot) && s.who.includes(n)) for (let i = 0; i < s.who.length; i++) if (s.who[i] !== n) I.data[i * 4 + 3] = 0; let l = 1e9, t = 1e9, r = 0, b = 0; for (let i = 0; i < s.who.length; i++) if (I.data[i * 4 + 3]) { const x = i % s.w, y = i / s.w | 0; l = Math.min(l, x); r = Math.max(r, x); t = Math.min(t, y); b = Math.max(b, y); } g.putImageData(I, 0, 0); const c = canvas(r - l + 1, b - t + 1); c.getContext('2d').drawImage(g.canvas, -l, -t); thumbs.set(k, c); } return copy(thumbs.get(k)); }
const copy = c => { const o = canvas(c.width, c.height); o.getContext('2d').drawImage(c, 0, 0); o.style.cssText = c.style.cssText; return o; };

/* what sets a body apart from the founders, not what is merely high */
const GOOD = ['fert', 'stealth', 'speed', 'sense', 'bite', 'armor', 'gut', 'size', 'heat', 'cold'], TIC = { fert: 'breed', stealth: 'hide', sense: 'eye', gut: 'gut', heat: 'sun' }, icon = (k, z = 2) => GAME.ico(TIC[k] || k, z);
let ranks = null; function edge(d, t = traitsOf(d)) {
  ranks ||= Object.fromEntries(GOOD.map(k => { const v = FOUNDERS.map(f => traitsOf(fresh(f))[k]), m = v.reduce((a, b) => a + b) / v.length; return [k, [m, Math.sqrt(v.reduce((a, b) => a + (b - m) ** 2, 0) / v.length) || 1]]; }));
  const l = GOOD.map(k => [k, (t[k] - ranks[k][0]) / ranks[k][1] + (t[k] > 4 ? .3 : 0)]).sort((a, b) => b[1] - a[1]); return { up: l.slice(0, 2).map(q => q[0]), down: l.filter(q => !/heat|cold/.test(q[0])).at(-1)[0], t }; }
/* the body in a breath: what it does, what it is best at, where it is weak */
const BEST = { fert: 'Breeds fast', stealth: 'Sneaky', speed: 'Fast', sense: 'Sharp senses', bite: 'Strong bite', armor: 'Tough', gut: 'Good gut', size: 'Big', heat: 'Bears heat', cold: 'Bears cold' }, WORST = { fert: 'Breeds slowly', stealth: 'Easy to spot', speed: 'Slow', sense: 'Dull senses', bite: 'Weak bite', armor: 'Fragile', gut: 'Poor gut', size: 'Small' };
const phrase = (d, e = edge(d)) => `${/wing|moth/.test(d.parts.arms) ? 'Flier' : d.parts.arms === 'spade' ? 'Digger' : d.parts.arms === 'claw' || d.parts.legs === 'tent' ? 'Climber' : { herb: 'Grazer', omni: 'Forager', carn: 'Hunter' }[PARTS.mouth[d.parts.mouth].diet]}. ${BEST[e.up[0]]}. ${WORST[e.down]}.`;

let D, tab, sel, dir, meta, done, view, act = null, drag = null, gaze = null, past = [], last = '', t = 0, on = false, back, page = 'parts', peek = null, dye = 'coat', todo = [], poked = 0, pokes = 0, pokedAt = '';
const owned = (slot, id) => { const p = PARTS[slot][id]; return p.from ? !!meta.claimed[slot + '.' + id] : p.lv <= meta.lv; };

function open(m, design, cb, out) { meta = m; D = design || fresh(FOUNDERS[0]); tab = 'body'; sel = 2; dir = 0; done = cb; back = out; on = true; page = 'parts'; dye = 'coat'; peek = act = drag = gaze = null; home(); past = []; last = JSON.stringify(D); touch.clear(); marksFor = ''; $('#bench').hidden = false; $('#stage').style.touchAction = 'none'; tools(); title(); fit(); draw(); panel(); }
function close() { if (on) { hush(); roll = null; } if (on) $('#stage').style.touchAction = ''; on = false; $('#bench').hidden = true; $('#handles').innerHTML = ''; }
/* undo keeps whole designs */
const commit = () => { const now = JSON.stringify(D); if (now !== last) { past.push(last); if (past.length > 40) past.shift(); last = now; } const u = $('#undo'); if (u) u.hidden = !past.length; };
const become = d => { for (const k in D) delete D[k]; Object.assign(D, d); };
function tools() { $('#tools').innerHTML = '<button id="spin">Turn</button><button id="undo" hidden>Undo</button><button id="fine" aria-expanded="false">Fine shape</button>';
  $('#spin').onclick = turn; $('#fine').onclick = () => { AUDIO.play('tap'); page = page === 'fine' ? 'parts' : 'fine'; if (tab === 'paint') tab = 'body'; draw(); panel(); };
  $('#undo').onclick = () => { if (!past.length) return; unghost(); hush(); last = past.pop(); become(JSON.parse(last)); AUDIO.play('tap'); peek = null; commit(); fit(); draw(); title(); panel(); }; }
/* four shapes flicker by, then one steps out */
function lucky() { if (roll) return; unghost(); hush(); let d = surprise(meta); for (let i = 0; i < 3 && d.parts.body === D.parts.body; i++) d = surprise(meta); home(); sel = 2; dir = dir === 3 || dir > 4 ? 1 : dir; peek = null; act = null; if (scene().calm) { become(d); commit(); fit(); draw(); title(); panel(); AUDIO.play('mutate'); return; } roll = { n: 5, t: 1, d }; AUDIO.play('hush'); }
/* the name stands over the animal. Tap it to write another; while writing, the button beside it thinks one up */
function title() {
  $('#hero').innerHTML = `<div id="name"><input type="text" id="nm" maxlength="14" autocomplete="off" autocapitalize="words" spellcheck="false" enterkeyhint="done" aria-label="Species name" value="${esc(D.name)}"><button id="dub" aria-label="Change the name">${GAME.ico('pen', 2)}</button></div>`; if (!$('#pop')) { const e = document.createElement('div'); e.id = 'pop'; e.hidden = true; $('#handles').after(e); }
  const n = $('#nm'), b = $('#dub'), wide = () => { n.style.width = Math.max(3, n.value.length + 1) * .47 + 'em'; }, set = v => { D.name = v; last = JSON.stringify(D); wide(); }; wide();
  n.oninput = () => set(n.value); n.onfocus = () => { b.textContent = 'Suggest'; b.setAttribute('aria-label', 'Suggest a name'); n.select(); }; n.onblur = () => { b.innerHTML = GAME.ico('pen', 2); b.setAttribute('aria-label', 'Change the name'); }; n.onkeydown = e => { if (e.key === 'Enter') n.blur(); };
  b.onpointerdown = e => e.preventDefault(); b.onclick = () => { AUDIO.play('tap'); if (document.activeElement !== n) return n.focus(); set(n.value = christen(D, D.name)); };
}

function traitsOf(d) { const k = D; D = d; const t = traits().t; D = k; return t; }
function traits() { const t = Object.fromEntries(Object.keys(TRAITS).map(k => [k, 0])); for (const s in D.parts) for (const [k, v] of Object.entries(PARTS[s][D.parts[s]].t)) t[k] += v; const sh = shapeTraits(D); for (const k in sh.t) t[k] += sh.t[k]; return { t, sh, up: Math.max(0, sh.up + Object.keys(D.parts).reduce((n, s) => n + PARTS[s][D.parts[s]].cost, 0)) }; }

/* ---------- the stage: everything is done on the animal itself ---------- */
const TILE = 1.7, HEAD = /mouth|eyes|ears/;
const play = (a, d = a === 'hurt' ? .42 : .5) => { act = { a, t: 0, d, n: 1 }; };
const refuse = () => { play('hurt'); act.shake = 1; AUDIO.play('miss'); };
/* the animal answers a new part, or a finger on an old one, with that very part */
const HARD = /plate|cone|coral|scale|cactus/, REACT = { mouth: () => ['bite', .5, 'munch'], eyes: () => ['blink', .9, 'tap'], ears: () => ['shake', .6, 'tap'], legs: () => ['stamp', .6, 'thump'], arms: p => /wing|moth/.test(p.arms) ? ['flap', .9, 'roam', 2] : ({ spade: ['dig', .8, 'dig', 2], claw: ['climb', .9, 'step', 2], fore: ['beg', .8, 'step', 2], pincer: ['snip', .55, 'crack'], scythe: ['slash', .55, 'miss'] })[p.arms] || ['bite', .5, 'crack'], tail: p => p.tail === 'sting' ? ['sting', .6, 'tap'] : ['call', .9, 'tap'], skin: p => HARD.test(p.skin) || p.tail === 'shell' ? ['block', .8, 'clang'] : ['shake', .6, 'step'], body: () => ['hop', .5, 'step'] };
/* a new part is tried out in front of everybody (tries.js); an old one, tapped, just answers */
let ghost = null, roll = null, bored = 0, idleAt = 5;
function shade(col, tall) { const B = biomeOf(), s = B.start.concat(...B.arrive.map(a => a.slice(1))).find(s => s.kind === 'carn' && !s.look.bug), k = 'try' + s.name + col + tall; if (!SHADE.has(k)) { const c = shadow(s, col, 1.3), f = Math.min(1, tall / c.height); SHADE.set(k, f < 1 ? shadow(s, col, 1.3 * f) : c); } return SHADE.get(k); }
function cast() { /* where everything is, in the animal's own big pixels, seen from the side */
  const s = bake({ a: 'idle', p: 0 }), z = view.zoom, f = flipped() ? -1 : 1, R = rig(), at = k => onStage(R.at(k)).map(v => v / z), L = view.x / z - (f < 0 ? s.w - s.ox : s.ox), T = view.y / z - s.oy, top = []; let kids, l = 1e9, r = -1, t = 1e9; for (let i = 0; i < s.who.length; i++) if (s.who[i]) { const x0 = i % s.w, x = f < 0 ? s.w - 1 - x0 : x0, y = i / s.w | 0; l = Math.min(l, x); r = Math.max(r, x); t = Math.min(t, y); top[x] = Math.min(top[x] ?? 1e9, y); }
  const W = Math.ceil(view.w / z), H = Math.ceil(view.h / z), m = at('mouth'), h = at('n4'), n = Math.round(Math.min(3, Math.max(2, traits().t.fert / 2))), a = { slot: tab, W, H, f, l: L + l, r: L + r, t: T + t, b: (view.y + view.low * z) / z, mx: m[0], my: m[1], hx: h[0], hy: h[1], sky: 74 / z, back: x => T + (top[Math.round(x - L)] ?? t + 4), diet: PARTS.mouth[D.parts.mouth].diet, get foe() { return shade('#120c22', (s.h - t) * .8); }, get sick() { return shade('#3f7a34', (s.h - t) * .8); }, get kids() { return kids ||= Array(n).fill(shot(genome(D), .62)); } }; a.fr = f > 0 ? a.r : W - a.l; return a;
}
const roofOf = () => { const a = $('#name').getBoundingClientRect(), b = $('#stage').getBoundingClientRect(); return a.bottom - b.top + 6; };
const tag = (k, v) => { const e = $('#pop'); if (!e) return; const h = onStage(rig().at('n4')), b = view.top + 6; e.innerHTML = `${icon(k)}${TRAITS[k][0]} <b>${v > 0 ? '+' : '−'}${Math.abs(v)}</b>`; e.className = v < 0 ? 'bad' : ''; e.hidden = false; const w = e.offsetWidth / 2 + 8; e.style.left = clamp(h[0], w, view.w - w) + 'px'; e.style.top = Math.max(roofOf(), b - 40) + 'px'; e.style.animation = 'none'; void e.offsetWidth; e.style.animation = ''; };
const hush = () => { TRIES.stop(); ghost = null; stageOf = null; const e = $('#pop'), x = $('#fx'); if (e) e.hidden = true; if (x) x.hidden = true; $('#hue').style.opacity = 0; $('#handles').classList.remove('off'); };
let stageOf = null;
function show(slot, t = PARTS[slot][D.parts[slot]].t) {
  hush(); act = null; const l = TRIES.plan(slot, D.parts[slot], t); AUDIO.play('mutate'); if (scene().calm) { tag(l[1].tr, l[1].v); react(slot); clearTimeout(show.t); show.t = setTimeout(() => { if (on && !TRIES.on) hush(); }, 1600); return; }
  if (!/^(body|tail|skin|legs)$/.test(slot) && dir > 1 || dir > 0 && dir !== 4) { dir = 0; fit(); } stageOf = cast(); $('#handles').classList.add('off'); TRIES.start(slot, D.parts[slot], t, { sound: k => AUDIO.play(k), tag }); draw();
}
const react = slot => { const [a, d, snd, n] = REACT[slot](D.parts); play(a, scene().calm ? .3 : d); act.n = n || 1; AUDIO.play(snd); }, scene = () => GAME.scene;
/* poked again and again it stops finding it funny */
function poke(slot) { pokes = slot === pokedAt && t - poked < 1.3 ? pokes + 1 : 0; poked = t; pokedAt = slot; if (slot === 'body' || pokes > 2) { const [a, d] = [['hop', .5], ['startle', .55], ['shake', .6], ['threat', 1]][Math.min(3, pokes)]; play(a, d); act.n = 1; AUDIO.voice({ herb: 'herb', omni: 'herb', carn: 'carn' }[PARTS.mouth[D.parts.mouth].diet], traits().t.size, pokes > 2 ? 'alarm' : 'glad'); } else react(slot); }
/* the same body in the same pose is drawn once and kept a while */
const KEPT = new Map(), kept = (k, f) => { let v = KEPT.get(k); if (v) KEPT.delete(k); else { v = f(); if (KEPT.size > 40) KEPT.delete(KEPT.keys().next().value); } KEPT.set(k, v); return v; }, same = q => JSON.stringify([dir, D.parts, D.body, D.at, D.c, D.pat, D.wear, q]);
const bake = pose => kept(same([pose, TRIES.on && TRIES.on.slot]), () => creature(TRIES.on ? { ...genome(D), last: TRIES.on.slot } : genome(D), pose, TILE, { dir: ART.heading(dir)[0], who: 1, gaze: pose.look }));
const flipped = () => ART.heading(dir)[1];
const rig = () => kept(same('rig'), () => creature(genome(D), { a: 'idle', p: 0 }, 1, { dir: ART.heading(dir)[0], rig: 1 }));
/* model units to stage pixels, and back */
const onStage = q => [view.x + (flipped() ? -q[0] : q[0]) * view.k, view.y + q[1] * view.k], offStage = (X, Y) => [(X - view.x) / view.k * (flipped() ? -1 : 1), (Y - view.y) / view.k];

/* the camera: two fingers or the wheel move it nearer, farther or across; the animal itself keeps its size */
const cam = { z: 1, x: 0, y: 0, held: 0 }, home = () => { cam.z = 1; cam.x = cam.y = cam.held = 0; };
function zoomTo(z, X, Y, q = offStage(X, Y)) { cam.z = clamp(z, .3, 2); cam.held = 0; fit(); if (view.zoom > view.full) { const p = onStage(q); cam.x += X - p[0]; cam.y += Y - p[1]; fit(); } }
/* stand the animal on the path at the largest whole-pixel zoom that shows all of it. hold keeps the zoom while it still fits, so growing looks like growing */
function fit(hold) {
  const st = $('#stage').getBoundingClientRect(), s = bake({ a: 'idle', p: 0 }), roof = $('#name') ? Math.min(56, st.height * .17) : 6, floor = Math.round(Math.min(st.height * .86, st.height - 40)), low = s.geo.ground * TILE / 2 * Math.cos(TILT), up = s.oy + low, base = Math.floor(Math.min(st.width / 52, st.height / 46) * 2 / TILE);
  const full = clamp(Math.floor(Math.min((st.width * .82) / (s.w - 4), (floor - roof) * .96 / up)), 2, Math.max(3, base)); if (hold === 1) { cam.z = cam.z > 1 && !cam.held ? view.zoom / full : Math.min(1, view.zoom / full); cam.held = 1; } const zoom = clamp(Math.round(full * cam.z), 1, Math.max(full + 1, Math.round(full * 2))), ox = flipped() ? s.w - s.ox : s.ox;
  if (zoom <= full) cam.x = cam.y = 0; const rx = s.w * zoom / 2, ry = up * zoom / 2; cam.x = clamp(cam.x, -rx, rx); cam.y = clamp(cam.y, -ry, ry * 2);
  view = { zoom, full, k: TILE / 2 * zoom, x: Math.round(st.width / 2 - (s.w / 2 - ox) * zoom + cam.x), y: Math.round(floor - low * zoom + cam.y), low, w: st.width, h: st.height };
}
function draw() {
  const q9 = TRIES.on && stageOf, X9 = q9 && $('#fx'); let sh9 = null; if (q9) { X9.hidden = false; X9.width = q9.W; X9.height = q9.H; X9.style.width = q9.W * view.zoom + 'px'; sh9 = TRIES.paint(X9.getContext('2d'), q9); const h = $('#hue').style; h.background = sh9.tint?.[0] || ''; h.opacity = sh9.tint?.[1] || 0; }
  const pose = sh9 ? { ...sh9.pose } : act ? act.a === 'blink' ? { a: 'idle', p: 0, blink: Math.floor(act.t / act.d * 5) & 1, look: [Math.floor(act.t / act.d * 5) > 2 ? -.8 : .8, 0, 0] } : { a: act.a, p: Math.floor(Math.min(.999, act.t / act.d) * act.n % 1 * 16) / 16 } : { a: drag ? 'idle' : tab === 'legs' ? 'walk' : tab === 'arms' && /wing|moth/.test(D.parts.arms) ? 'air' : 'idle', p: tab === 'body' || drag ? 0 : Math.floor(t * 6) % 6 / 6, blink: t % 4 > 3.85 && tab !== 'eyes' };
  if (gaze && !act && !(drag && (drag.head || drag.key[0] === 'n')) && dir < 5) pose.look = gaze;
  const s = bake(pose), b = $('#bench'), fl = flipped(), z = view.zoom, g = b.getContext('2d'), pic = blot(s, sh9), ox = fl ? pic.width - s.ox : s.ox, sh = Math.ceil(view.low + s.oy), H = Math.max(pic.height, sh + 3), lift = Math.round(sh9?.up || 0); b.width = pic.width; b.height = H;
  /* a chunky shadow holds it to the ground */
  g.fillStyle = '#1a10386b'; const n = D.body.n, half = Math.abs(n[4][0] - n[0][0]) * .5 * Math.max(.3, Math.abs(Math.cos(s.geo.yaw))) * TILE / 2 + 5; for (let i = -1; i < 3; i++) { const w = Math.round(half * [.8, 1, .95, .7][i + 1]), c = Math.round(ox + (fl ? -1 : 1) * (n[0][0] + n[4][0]) / 2 * Math.cos(s.geo.yaw) * TILE / 2); g.fillRect(c - w, sh + i, w * 2, 1); }
  g.save(); if (fl) { g.translate(pic.width, 0); g.scale(-1, 1); } g.drawImage(pic, 0, 0); g.restore();
  const left = view.x - ox * z + (act?.shake ? Math.round(Math.sin(act.t * 50) * 2 * (1 - act.t / act.d)) * z : 0), top = view.y - s.oy * z; b.style.transform = lift || sh9?.dx ? `translate(${(sh9.dx || 0) * z}px,${-lift * z}px)` : ''; if (sh9?.quake) b.style.transform += ' translateY(2px)'; Object.assign(b.style, { left: left + 'px', top: top + 'px', width: pic.width * z + 'px', height: H * z + 'px' });
  Object.assign(view, { left, top, who: s.who, sw: s.w, sh: s.h, col: s.A.data }); marks();
}
/* the new part flashes as it arrives; a part not yet earned is worn as a dark shape with a golden rim */
function blot(s, show) {
  const pic = s.lit(), now = TRIES.on, flash = now && now.i === 0 && (now.t < .13 || now.t > .2 && now.t < .27) ? now.slot : null, dark = ghost?.slot || (roll ? 'body' : null), k = flash || dark; if (!k) return pic; const n = WHO.indexOf(k), all = k === 'body', c = copy(pic), g = c.getContext('2d'), I = g.getImageData(0, 0, c.width, c.height), a = I.data, w = s.w, mine = i => i >= 0 && i < s.who.length && (all ? a0[i * 4 + 3] > 0 : k === 'skin' ? s.who[i] === 1 || s.who[i] === 4 : s.who[i] === n || k === 'arms' && !has && s.who[i] === 2), a0 = Uint8ClampedArray.from(a), has = s.who.includes(8);
  for (let i = 0; i < s.who.length; i++) if (mine(i)) { const rim = !flash && !roll && (!mine(i - 1) || !mine(i + 1) || !mine(i - w) || !mine(i + w)), q = flash ? [255, 246, 214] : rim ? [255, 210, 94] : [30, 20, 62]; a.set(q, i * 4); } g.putImageData(I, 0, 0); return c;
}
/* which part is under a point: the pixel itself, else the nearest one within a fingertip */
function under(X, Y, reach = 2) {
  if (!view.who) draw(); const { who, sw, sh, zoom } = view, a = Math.floor((X - view.left) / zoom), y = Math.floor((Y - view.top) / zoom), x = flipped() ? sw - 1 - a : a; let best = 1e9, hit = null;
  for (let j = -reach; j <= reach; j++) for (let i = -reach; i <= reach; i++) { const u = x + i, v = y + j; if (u < 0 || v < 0 || u >= sw || v >= sh) continue; const w = WHO[who[v * sw + u]], d = i * i + j * j + (w === 'body' ? 2 : 0); if (w && d < best) { best = d; hit = { slot: w, px: (v * sw + u) * 4 }; } } return hit;
}

/* the squares: one per spine joint, or one on the chosen part with a frame and a corner to size it by */
const told = k => meta.told?.[k];
let marksFor = '', pins = [], spotFor = '', spotAt = null;
/* the blue corner stands in empty air as near its part as it can: off the animal, never on the face, never on another square */
function clear([ax, ay], g, r0) {
  const { who, sw, sh, zoom, w, h } = view, fr = pins.find(p => p.kind === 'frame'); let best = 1e9, out = [g.x, g.y];
  const cost = (X, Y) => { let c = Math.hypot(X - g.x, Y - g.y) * .1 + Math.hypot(X - ax, Y - ay) * .05; for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) { const a = Math.floor((X + i * 7 - view.left) / zoom), v = Math.floor((Y + j * 7 - view.top) / zoom), u = flipped() ? sw - 1 - a : a; if (u >= 0 && v >= 0 && u < sw && v < sh && who[v * sw + u]) c += /mouth|eyes/.test(WHO[who[v * sw + u]]) ? 14 : 3; } for (const p of pins) if (p !== g && p.kind !== 'frame' && p.kind !== 'bare') c += Math.max(0, 38 - Math.hypot(p.x - X, p.y - Y)) * 2; return c; };
  const start = Math.max(r0, fr ? 22 : 0); for (let r = start; r < start + 150; r += 9) for (let i = 0; i < 24; i++) { const q = i / 24 * Math.PI * 2, X = ax + Math.cos(q) * r, Y = ay + Math.sin(q) * r; if (X < 22 || Y < 70 || X > w - 22 || Y > h - 76) continue; const c = cost(X, Y); if (c < best) { best = c; out = [X, Y]; } } return out;
}
function marks() {
  const H = $('#handles'), R = rig(), end = dir === 2 || dir === 6, box = [1e9, 1e9, -1, -1], slot = WHO.indexOf(tab), hasPart = tab in AT && D.parts[tab] !== 'none'; let count = 0;
  if (tab !== 'body' && slot > 0) for (let i = 0; i < view.who.length; i++) if (view.who[i] === slot) { const x = i % view.sw, y = i / view.sw | 0; count++; box[0] = Math.min(box[0], x); box[1] = Math.min(box[1], y); box[2] = Math.max(box[2], x + 1); box[3] = Math.max(box[3], y + 1); }
  pins = []; const seen = count > 3 || drag?.key === tab || drag?.key === 'hips', add = (key, label, q, kind) => pins.push({ key, label, x: q[0], y: q[1], kind });
  if (tab === 'body') { D.body.n.forEach((n, i) => (!end || i === sel) && add('n' + i, ['Rump', 'Belly', 'Chest', 'Neck', 'Head'][i], ((q, r) => i < 4 ? q : [q[0] + (end ? 0 : flipped() ? -r : r) * .3, q[1] - r * .8])(onStage(R.at('n' + i)), n[2] * view.k), i === sel /* the head's square sits on the brow, clear of the eye */ ? 'on' : '')); const q = onStage(R.at('n' + sel)); add('fat', 'Width of the ' + ['rump', 'belly', 'chest', 'neck', 'head'][sel], [q[0], clamp(q[1] + (sel > 2 ? -1 : 1) * (D.body.n[sel][2] * view.k + 15), 16, view.h - 68)], 'size'); }
  else if (hasPart && tab !== 'skin' && seen) { if (tab !== 'legs' || D.body.leg) { add(tab, 'Move ' + TABS[tab], onStage(R.at(tab)), tab === 'legs' ? '' : 'bare'); if (tab === 'legs' && !R.us && !R.biped && !/crab|tent/.test(D.parts.legs)) add('hips', 'Move back legs', onStage(R.at('hips')), ''); }
    const z = view.zoom, f = flipped(), L = view.left + (f ? view.sw - box[2] : box[0]) * z - 7, T = view.top + box[1] * z - 7, W = (box[2] - box[0]) * z + 14, V = (box[3] - box[1]) * z + 14; add('frame', '', [L, T, W, V], 'frame'); const c = pins[0], gx = L + W + 8 > view.w - 14 ? -1 : 1; let x = gx > 0 ? L + W + 8 : L - 8, y = T - 8; if (c && c.key === tab) { const d = Math.max(0, 42 - Math.hypot(x - c.x, y - c.y)) * .75; x += gx * d; y -= d; } /* the grip stands clear of a small part */ add('size', 'Size of ' + TABS[tab], [clamp(x, 14, view.w - 14), clamp(y, 14, view.h - 68)], 'size'); }
  /* joints too close to tell apart make way: the chosen one, then the ends, then whatever still has room. A tap on the body picks the nearest hidden one */
  if (tab === 'body') { const keep = []; for (const i of [sel, 4, 0, 2, 1, 3]) { const p = pins.find(q => q.key === 'n' + i); if (p && !keep.includes(p) && keep.every(q => Math.hypot(q.x - p.x, q.y - p.y) > (view.k < 5 ? 31 : 27))) keep.push(p); } pins = pins.filter(p => p.key[0] !== 'n' || keep.includes(p)); }
  { const g = pins.find(p => p.kind === 'size'); if (g) { view.hub = onStage(g.key === 'fat' ? R.at('n' + sel) : R.at(tab)); if (drag?.key === g.key && drag.at) [g.x, g.y] = drag.at; else { const a = view.hub, k = [JSON.stringify(D), tab, sel, dir, view.zoom, view.x, view.y].join(); if (k !== spotFor) { spotFor = k; spotAt = clear(a, g, g.key === 'fat' ? D.body.n[sel][2] * view.k + 14 : 0); } [g.x, g.y] = spotAt; } } }
  const sig = pins.map(p => p.key + p.kind).join(); if (sig !== marksFor || !H.firstChild) { marksFor = sig; H.innerHTML = pins.map(p => p.kind === 'frame' ? `<div class="hold">${tab === 'legs' ? told('joint') ? '' : '<b>Pull the feet</b>' : told('part') ? '' : '<b>Drag it</b>'}</div>` : `<button class="h ${p.kind}" data-key="${p.key}" aria-label="${p.label}">${p.kind === 'bare' ? '' : GAME.ico(p.kind === 'size' ? 'stretch' : p.kind === 'on' ? 'move' : 'bead', p.kind ? 3 : 2)}${p.kind === 'size' && !told('size') && told(tab === 'body' || tab === 'legs' ? 'joint' : 'part') ? '<b>Size</b>' : p.kind === 'on' && !told('joint') ? '<b>Pull</b>' : ''}</button>`).join(''); }
  /* spine squares that would crowd each other shrink, except the chosen one; the touch area stays */
  pins.forEach((p, i) => { const e = H.children[i].style; e.left = p.x + 'px'; e.top = p.y + 'px'; if (p.kind !== 'frame') H.children[i].classList.toggle('top', p.y > view.h - 90); if (p.kind === 'size') { const c = view.hub || [0, 0]; H.children[i].classList.toggle('alt', (p.x - c[0]) * (p.y - c[1]) > 0); } if (p.key[0] === 'n') e.transform = p.kind !== 'on' && pins.some(q => q !== p && q.key[0] === 'n' && Math.hypot(q.x - p.x, q.y - p.y) < 34) ? 'scale(.6)' : ''; });
  pins.forEach((p, i) => { if (p.kind !== 'frame') return; const e = H.children[i].style, b = box, z = view.zoom; H.children[i].classList.toggle('top', p.y + (b[3] - b[1]) * z + 14 > view.h - 76); e.width = (b[2] - b[0]) * z + 14 + 'px'; e.height = (b[3] - b[1]) * z + 14 + 'px'; });
}

/* ---------- putting a part where the finger is ----------
   The rig answers "where would this placement be drawn?", so look for the placement drawn nearest the finger:
   first anywhere on the skin, then, past the edge of the body, by pulling the part out on a stub of flesh. */
const REACH = { mouth: { u: [4, 4], v: [-.9, 1.1], w: [-.55, .1], pull: 7 }, eyes: { u: [2, 4], v: [-1, .75], w: [-1, 1.4], pull: 6 }, ears: { u: [.2, 4], v: [-1, .45], w: [-1, .9], pull: 5 }, arms: { u: [.3, 3.9], v: [-.95, .85], w: [0, 0], pull: 4 }, tail: { u: [0, 2.6], v: [-1.04, 1.04], w: [0, 0], pull: 6 } };
function place(slot, X, Y) {
  const R = rig(), flat = dir === 2 || dir === 6, home = slot === 'hips' ? 'legs' : slot, was = { ...AT[home], ...D.at[home] };
  if (slot === 'legs' || slot === 'hips') { const hind = slot === 'hips', key = hind || R.biped ? 'u' : 'u2', lim = R.biped ? [-1.4, 3.2] : hind ? [-.6, was.u2 - .7] : [R.us ? .5 : was.u + .7, R.us ? 5 : 4], at = u => R.at(slot, { ...was, [key]: u, leg: D.body.leg }); let u = was[key];
    if (!flat) { let best = 1e9; for (let i = 0; i <= 120; i++) { const v = lim[0] + (lim[1] - lim[0]) * i / 120, e = Math.abs(at(v)[0] - X) + Math.abs(v - was[key]) * .02; if (e < best) { best = e; u = v; } } }
    D.at.legs = { ...D.at.legs, [key]: u }; D.body.leg = clamp(D.body.leg + (Y - at(u)[1]) / Math.cos(TILT), 2, 20); return; }
  const L = REACH[slot], s = was.s, mid = R.at('n4')[2], free = { x: 0, y: 0, s };
  const miss = (u, v, w) => { const q = R.at(slot, { ...free, u, v, w }), e = (flat ? 0 : (q[0] - X) ** 2) + (q[1] - Y) ** 2 + (flat && slot !== 'mouth' && !R.lone && !R.ruff && slot !== 'tail' ? (q[0] - X) ** 2 : 0); return e + ((u - was.u) ** 2 + (v - was.v) ** 2 + (w - (was.w || 0)) ** 2) * .03 + (dir === 2 && slot === 'eyes' && q[2] < mid ? (mid - q[2]) ** 2 : 0) + (w && u < 3 ? 1 : 0); };
  let best = 1e9, b; const steps = (r, n) => r[0] === r[1] ? [r[0]] : Array.from({ length: n }, (_, i) => r[0] + (r[1] - r[0]) * i / (n - 1));
  for (const u of steps(L.u, 14)) for (const v of steps(L.v, 9)) for (const w of u < 3 ? [0] : steps(L.w, 7)) { const e = miss(u, v, w); if (e < best) { best = e; b = [u, v, w]; } }
  { const e = miss(was.u, was.v, was.w || 0); if (e < best) { best = e; b = [was.u, was.v, was.w || 0]; } }
  for (let st = .16; st > .004; st /= 2) for (let go = true; go;) { go = false; for (let k = 0; k < 3; k++) for (const d of [st, -st]) { const c = [...b], r = L['uvw'[k]]; c[k] = clamp(c[k] + d * (k ? 1 : 1.4), ...r); const e = miss(...c); if (e < best - 1e-4) { best = e; b = c; go = true; } } }
  const [u, v, w] = b, to = { ...D.at[slot], u, v, w, x: 0, y: 0, z: 0 }, q = R.at(slot, to), ex = R.at(slot, { ...to, x: 1 }), a = ex[0] - q[0], c = ex[1] - q[1], dy = Math.cos(TILT); let x = !flat && Math.abs(a) > .25 ? (X - q[0]) / a : 0, y = (Y - q[1] - x * c) / dy, z = 0; if (flat) { const o = R.at(slot, { ...to, z: 1 })[0] - q[0]; if (Math.abs(o) > .25) z = clamp((X - q[0]) / o, -9, 6); } const l = Math.hypot(x, y); if (l > L.pull) { x *= L.pull / l; y *= L.pull / l; } if (Math.hypot(x, y, z) < .7) x = y = z = 0; D.at[slot] = { ...to, x, y, z };
}
/* a joint goes where it is dragged and shoves its neighbours along rather than stopping at them */
function bend(i, from, X, Y) {
  const R = drag.rig, p0 = R.at('n' + i), c = R.pt([1, 0, 0])[0] - R.pt([0, 0, 0])[0], e = R.pt([1, 0, 0])[1] - R.pt([0, 0, 0])[1], dx = Math.abs(c) > .25 ? (X - p0[0]) / c : 0, dy = (Y - p0[1] - dx * e) / Math.cos(TILT), n = D.body.n;
  n.forEach((q, j) => { q[0] = from[j][0]; q[1] = from[j][1]; }); n[i][0] = clamp(n[i][0] + dx, -26 + i, 26 + i); n[i][1] = clamp(n[i][1] + dy, -26, 9); for (let j = i + 1; j < 5; j++) n[j][0] = Math.max(n[j][0], n[j - 1][0] + .8); for (let j = i - 1; j >= 0; j--) n[j][0] = Math.min(n[j][0], n[j + 1][0] - .8);
}
const RAD = [2, 14];
/* 1 is the body plan as it was born */
const girth = d => { const P = PLANS[d.parts.body].n; return d.body.n.reduce((s, q) => s + q[2], 0) / P.reduce((s, q) => s + q[2], 0); };
/* the animal as big as it will stand in the world, beside the shadows of the first hunter and the worst one there */
const SHADE = new Map(), biomeOf = () => BIOMES[globalThis.GAME?.scene?.biome] || BIOMES.forest;
function shadow(s, col, z0) { const k = s.name + col + (z0 || ''); if (!SHADE.has(k)) { const G = ART.wildLook({ ...s, muts: [] }), z = z0 || ART.bodyScale(s.t.size) * 1.08, c = copy(creature(G, { a: 'idle', p: 0 }, z, { dir: 1 }).lit()), e = creature(G, { a: 'idle', p: 0, blink: 1 }, z, { dir: 1 }).lit(), g = c.getContext('2d'), A = g.getImageData(0, 0, c.width, c.height).data, same = e.width === c.width && e.height === c.height, B = same && e.getContext('2d').getImageData(0, 0, c.width, c.height).data; g.globalCompositeOperation = 'source-in'; g.fillStyle = col; g.fillRect(0, 0, c.width, c.height); g.globalCompositeOperation = 'source-over'; g.fillStyle = '#ffe04a'; if (B) for (let i = 0; i < A.length; i += 4) if (Math.abs(A[i] - B[i]) + Math.abs(A[i + 1] - B[i + 1]) + Math.abs(A[i + 2] - B[i + 2]) > 60 && A[i] + A[i + 1] > 160) g.fillRect(i / 4 % c.width, i / 4 / c.width | 0, 1, 1); SHADE.set(k, c); } return SHADE.get(k); }
function lineup() { const el = $('#side'); if (!el) return; const { t: T } = traits(), [first, worst] = rivals(); for (const h of [first, worst]) if (!SHADE.has(h.name + '#0a1716')) { shadow(h, '#0a1716'); todo.unshift(lineup); return; } /* one body a frame */
  const G = ART.preview(D.parts, {}, {}, T, { body: D.body, at: D.at, c: D.c, pat: D.pat, wear: D.wear }); G.fit = T.size; const me = creature(G, { a: 'idle', p: 0 }, ART.bodyScale(T.size) * 1.08, { dir: 1 }).lit(), L = [me, shadow(first, '#0a1716'), shadow(worst, '#0a1716')], W = 88, H = Math.max(36, ...L.map(c => c.height)) + 2, c = canvas(W, H), g = c.getContext('2d'), gap = Math.min(2, (W - L.reduce((s, c) => s + c.width, 0)) / 2), X = [0, me.width + gap, me.width + gap * 2 + L[1].width];
  g.fillStyle = '#28524b'; g.fillRect(0, 0, W, H); g.fillStyle = '#1c3b37'; g.fillRect(0, H - 4, W, 4); for (const i of [2, 1, 0]) g.drawImage(L[i], Math.round(X[i]), H - 1 - L[i].height); el.querySelector('canvas').replaceWith(c);
}
const rivals = () => { const B = biomeOf(), hunt = B.start.concat(...B.arrive.map(a => a.slice(1))).filter(s => s.kind === 'carn' && !s.look.bug); return [hunt[0], hunt.reduce((m, s) => s.t.size > m.t.size ? s : m, hunt[0]), hunt]; };
function beside() {
  const el = $('#side'); if (!el) return; const { t: T, sh } = traits(), hunt = rivals()[2], s = T.size, under = hunt.filter(h => h.t.size < s).length, own = sh.t.size || 0;
  todo = todo.filter(f => f !== lineup); todo.unshift(lineup);
  el.querySelector('p').innerHTML = `<b class="gold">Size ${s}.</b> Eats ${s > 0 ? `${Math.round(s * 4.9)}% more` : 'least'}. Outgrows ${under} of ${hunt.length} hunters. ${s <= 4 ? 'Can hide in treetops if it climbs.' : s <= 6 ? 'Too heavy for treetops, light enough to fly.' : 'Too heavy to fly. Reaches high leaves.'}${own === 3 || own === -2 ? ' <span class="dim">Shape can do no more.</span>' : ''}`;
}
function swell(f, d0) { /* the whole animal, or the chosen part */
  if (tab === 'body') { const n = d0.body.n, lo = Math.min(...n.map(q => q[2])), hi = Math.max(...n.map(q => q[2])), far = n[4][0] - n[0][0]; f = clamp(f, RAD[0] / lo, Math.min(RAD[1] / hi, 46 / far)); D.body.n = n.map(q => q.map(v => v * f)); D.body.leg = clamp(d0.body.leg * f, d0.body.leg ? 2 : 0, 20); }
  else if (tab in AT && tab !== 'skin') D.at[tab] = { ...D.at[tab], s: clamp((d0.at[tab]?.s ?? 1) * f, .6, 1.9) };
}

const touch = new Map(); let pinch = null, wheel = 0, tab0 = 'body';
const spot = e => { const r = $('#stage').getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
function watch(e) { const [X, Y] = spot(e), h = onStage(rig().at('n4')), f = flipped() ? -1 : 1, x = (X - h[0]) / view.w * 2.4 * f, y = (Y - h[1]) / view.h * 2; gaze = [clamp(x, -1, 1), clamp(y, -1, 1), clamp(-x * .5, -.3, .5)]; gaze.at = t; }
function begin(key, X, Y) {
  const R = rig(), size = key === 'size' || key === 'fat', q = onStage(R.at(size ? key === 'fat' ? 'n' + sel : tab : key)); act = null;
  drag = { key, rig: R, X, Y, q, head: HEAD.test(tab), from: clone(D.body.n), d0: clone(D), r: Math.max(12, Math.hypot(X - q[0], Y - q[1])) };
}
function pull(X, Y) {
  const { key, q, from, d0 } = drag, [x, y] = offStage(q[0] + X - drag.X, q[1] + Y - drag.Y); if (!drag.moved) { drag.moved = 1; const k = /size|fat/.test(key) ? 'size' : /^n|legs|hips/.test(key) ? 'joint' : 'part'; if (!told(k)) { (meta.told ||= {})[k] = 1; marksFor = ''; } } drag.at = [clamp(X, 14, view.w - 14), clamp(Y, 14, view.h - 14)];
  if (key === 'fat') D.body.n[sel][2] = clamp(from[sel][2] + (Math.hypot(X - q[0], Y - q[1]) - drag.r) / view.k, ...RAD);
  else if (key === 'size') swell(Math.hypot(X - q[0], Y - q[1]) / drag.r, d0);
  else if (key[0] === 'n') bend(+key[1], from, x, y);
  else { D.at = clone(d0.at); D.body.leg = d0.body.leg; place(key, x, y); }
}
function end() { if (pinch) { cam.z = view.zoom / view.full; pinch = drag = null; return draw(); } const m = drag?.moved; drag = pinch = null; if (m) { commit(); fit(); play('hop', .4); panel(); } draw(); }
function down(e) {
  if (!on || e.button || e.target.closest('#tools,#name')) return; e.preventDefault(); if (ghost || TRIES.on) { unghost(); hush(); draw(); } bored = 0; if (document.activeElement?.blur) document.activeElement.blur(); const [X, Y] = spot(e); $('#stage').setPointerCapture?.(e.pointerId); touch.set(e.pointerId, [X, Y]); watch(e);
  if (touch.size === 2) { const [a, b] = [...touch.values()]; if (drag?.d0) become(clone(drag.d0)); if (tab !== tab0) turnTo(tab0); drag = null; act = null; pinch = { l: Math.max(20, Math.hypot(a[0] - b[0], a[1] - b[1])), z: view.zoom / view.full, q: offStage((a[0] + b[0]) / 2, (a[1] + b[1]) / 2) }; return; } if (touch.size > 2) return; tab0 = tab;
  /* a square under the finger wins, then the part under it, then empty air, which turns the animal */
  let key = null, best = 27; for (const p of pins) if (p.kind !== 'frame') { const d = Math.hypot(p.x - X, p.y - Y) + (p.kind === 'size' ? 3 : 0); if (d < best) { best = d; key = p.key; } }
  /* the squares can cover a part: a touch well off the square, or one near its rim that never moves, means the part */
  const over = tab !== 'paint' && key && !/size|fat/.test(key) ? under(X, Y, 0)?.slot : null, other = over && !/body|skin/.test(over) && over !== tab && best > 8 ? over : null; if (other && best > 13) key = null;
  if (key) { const again = key === 'n' + sel; if (key[0] === 'n') sel = +key[1]; begin(key, X, Y); drag.other = other; drag.poke = /size|fat/.test(key) ? null : key[0] === 'n' ? again && 'body' : tab; if (key[0] === 'n' && page === 'fine') panel(); draw(); return; }
  const hit = under(X, Y); if (!hit) { drag = view.zoom > view.full ? { key: 'pan', X, Y, cx: cam.x, cy: cam.y } : { key: 'turn', X, dir }; return; }
  if (tab === 'paint') { const [r, g, b] = view.col.slice(hit.px, hit.px + 3), far = c => { const k = ART.C(c); return Math.hypot(k[0] - r, k[1] - g, k[2] - b); }; if (r + g + b > 90) chan = [0, 1, 2].reduce((m, i) => far(D.c[i]) < far(D.c[m]) ? i : m, 0); dye = 'col'; AUDIO.play('tap'); play('hop', .3); panel(); return; }
  const to = hit.slot, fresh = to !== tab; if (fresh) { AUDIO.play('tap'); turnTo(to); }
  if (to === 'body') { const R = rig(), d = i => { const p = onStage(R.at('n' + i)); return Math.hypot(p[0] - X, p[1] - Y); }; sel = [0, 1, 2, 3, 4].reduce((m, i) => d(i) < d(m) ? i : m, 0); begin('n' + sel, X, Y); if (page === 'fine') panel(); } else if (to !== 'skin' && REACH[to] || to === 'legs' && D.body.leg) begin(to, X, Y); drag ||= { key: 'still' }; drag.poke = to; draw();
}
function moved(e) {
  if (!on) return; watch(e); if (!touch.has(e.pointerId)) return; const p = spot(e); touch.set(e.pointerId, p);
  if (pinch && touch.size === 2) { const [a, b] = [...touch.values()]; zoomTo(pinch.z * Math.hypot(a[0] - b[0], a[1] - b[1]) / pinch.l, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, pinch.q); return draw(); } if (!drag) return;
  if (drag.key === 'still') return; if (drag.key === 'turn') { const n = Math.round((p[0] - drag.X) / 44), d = ((drag.dir - n) % 8 + 8) % 8; if (d !== dir) { dir = d; fit(); draw(); } return; }
  if (drag.key === 'pan') { cam.x = drag.cx + p[0] - drag.X; cam.y = drag.cy + p[1] - drag.Y; fit(); return draw(); }
  if (!drag.moved && Math.hypot(p[0] - drag.X, p[1] - drag.Y) < 5) return; pull(...p); draw();
}
function up(e) { if (!touch.delete(e.pointerId) || !on) return; if (pinch || drag) { if (/turn|pan/.test(drag?.key)) drag = null; else if (drag?.other && !drag.moved) { const o = drag.other; drag = null; turnTo(o); poke(o); } else if (drag?.poke && !drag.moved) { const k = drag.poke; drag = null; poke(k); } end(); } }
{ const st = $('#stage'); st.addEventListener('pointerdown', down); addEventListener('pointermove', moved); addEventListener('pointerup', up); addEventListener('pointercancel', up);
  st.addEventListener('wheel', e => { if (!on) return; e.preventDefault(); wheel += e.deltaY; if (Math.abs(wheel) < 60) return; zoomTo((view.zoom + (wheel < 0 ? 1 : -1)) / view.full, ...spot(e)); wheel = 0; draw(); }, { passive: false });
  /* arrow keys move the focused square by one big pixel */
  $('#handles').addEventListener('keydown', e => { const m = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key], key = e.target.dataset?.key; if (!m || !key) return; e.preventDefault(); const p = pins.find(q => q.key === key); if (key[0] === 'n') sel = +key[1]; begin(key, p.x, p.y); pull(p.x + m[0] * view.zoom, p.y + m[1] * view.zoom); drag = null; commit(); fit(); draw(); panel(); $(`#handles [data-key=${key}]`)?.focus(); }); }
/* if the part is round the far side, turn until it shows */
function fitTab() { if (tab === 'body' ? dir === 2 || dir === 6 : HEAD.test(tab) && dir > 4 || tab === 'tail' && dir === 2) { dir = 0; fit(); } }
function turnTo(k) { unghost(); hush(); tab = k; peek = null; if (k === 'paint') page = 'parts'; if (cam.held) home(); fitTab(); draw(); panel(); for (const q of ['.tabs .on', '.parts .on']) { const e = $('#panel ' + q), w = e?.parentNode; if (e) w.scrollLeft = e.offsetLeft - w.offsetLeft - (w.clientWidth - e.offsetWidth) / 2; } }

const diff = t => Object.entries(t).map(([k, v]) => `<span>${TRAITS[k][0]} <b class="${v < 0 ? 'neg' : ''}">${v > 0 ? '+' : '−'}${Math.abs(v)}</b></span>`).join('');
const pips = (n, c = '') => `<i class="pip ${c}"></i>`.repeat(Math.max(0, n));
/* the two numbers that say most: the best, and the price if there is one */
const two = t => { const l = Object.entries(t).sort((a, b) => b[1] - a[1]), low = l.at(-1); return (l.length > 2 && low[1] < 0 ? [l[0], low] : l.slice(0, 2)).map(([k, v]) => `<span class="${v < 0 ? 'bad' : 'good'}">${icon(k)}${v > 0 ? '+' : '−'}${Math.abs(v)}</span>`).join(''); };
const pics = {}; /* the last picture of every card stands in until the new one is drawn, one a frame */
function panel() {
  const el = $('#panel'), { t: T, sh } = traits(), x = q => el.querySelector(q)?.scrollLeft || 0, keep = x('.parts'), tk = x('.tabs'), slot = tab === 'paint' ? null : tab, purse = budget(meta.lv), now = spent(D.parts), e = edge(D), diet = PARTS.mouth[D.parts.mouth].diet;
  const slider = (id, name, v, a, b, st) => `<label class="sl"><span>${name}</span><input type="range" id="${id}" min="${a}" max="${b}" step="${st}" value="${v}"></label>`, why = id => D.parts[slot] === id ? '' : clash(D.parts, slot, id) || (n => n > 0 ? `${n} over budget` : '')(spent({ ...D.parts, [slot]: id }) - purse);
  let mid = '', said = '';
  if (page === 'sums') { mid = `<div class="bars">${Object.entries(T).map(([k, v]) => `<div title="${TRAITS[k][1]}"><span>${TRAITS[k][0]}</span><span class="bar"><i style="width:${clamp(v * 9, 0, 100)}%;${sh.t[k] ? '--c:var(--rare)' : ''}"></i></span><span class="num ${v < 0 ? 'bad' : ''}">${String(v).replace('-', '−')}</span></div>`).join('')}</div>`; said = `<b class="gold">${DIETS[diet].name}.</b> ${DIETS[diet].line} Blue bars are changed by its shape. Costly bodies need more food.`; }
  else if (page === 'fine') { mid = `<div class="fine">${tab === 'body' ? `${slider('all', 'Size', girth(D), .5, 1.8, .02)}<div id="side"><canvas></canvas><p></p></div>${slider('rad', ['Rump', 'Belly', 'Chest', 'Neck', 'Head'][sel] + ' width', D.body.n[sel][2], ...RAD, .1)}` : tab !== 'skin' && AT[tab] ? slider('psz', TABS[tab].replace(/s$/, '') + ' size', D.at[tab]?.s ?? 1, .6, 1.9, .05) : ''}${/body|legs/.test(tab) && D.body.leg ? slider('leg', 'Leg length', D.body.leg, 2, 20, .2) : ''}${D.at[tab] || tab === 'body' ? `<button class="b" id="plain">${tab === 'body' ? 'Plain shape again' : 'Put it back'}</button>` : ''}</div>`; said = tab === 'body' ? 'Tap a bead to choose which part of the spine to widen.' : tab === 'skin' ? 'Skin follows the shape. Pull the body about instead.' : 'Drag the part itself to move it, or pull the blue corner.'; }
  else if (slot) {
    mid = `<div class="parts">${Object.entries(PARTS[slot]).sort((a, b) => owned(slot, b[0]) - owned(slot, a[0]) || (a[1].lv || 99) - (b[1].lv || 99)).map(([id, p]) => { const own = owned(slot, id), no = own && why(id); return `<button class="card pt ${D.parts[slot] === id ? 'on' : ''} ${own ? '' : p.from ? 'lock wild' : 'lock'} ${no ? 'no' : ''} ${peek === id ? 'peek' : ''}" data-id="${id}" aria-label="${own || !p.from ? p.name : 'Unknown part'}${own ? `, costs ${p.cost}` : ''}" aria-pressed="${D.parts[slot] === id}" ${own && !no ? '' : 'aria-disabled="true"'}><i data-th="${id}"></i><h3>${own || !p.from ? p.name : '???'}</h3><div class="st">${own || !p.from ? two(p.t) : ''}</div><div class="pips">${!own ? p.from ? 'From the wild' : 'Level ' + p.lv : p.cost ? pips(p.cost, no ? 'over' : 'full') : 'Free'}</div></button>`; }).join('')}</div>`;
    const id = peek || D.parts[slot], p = PARTS[slot][id], own = owned(slot, id), no = own && why(id); said = !own && p.from ? `<b class="bad">Not yours yet.</b> Survive a run alongside ${p.from === 'The Visitor' ? 'something not from here' : 'a ' + p.from}.` : `${own ? no ? `<b class="bad">${no}.</b> ` : '' : `<b class="bad">Lineage level ${p.lv}.</b> `}${Object.keys(p.t).length > 2 ? `<span class="tr">${diff(p.t).replace(/n></g, 'n> <')}</span> ` : ''}${p.note}. ${p.diet ? `<b class="gold">${DIETS[p.diet].name}.</b> ${DIETS[p.diet].line}` : ''}`;
  } else {
    const ch = ['Coat', 'Belly', 'Marks'], mine = Object.keys(WEARS).filter(k => meta.wears?.[k]); if (dye === 'wear' && !mine.length) dye = 'coat';
    mid = `<div class="seg">${Object.entries({ coat: 'Coats', pat: 'Markings', col: 'Colours', ...(mine.length ? { wear: 'Won looks' } : {}) }).map(([k, n]) => `<button class="b" data-dye="${k}" aria-pressed="${dye === k}">${n}</button>`).join('')}</div>` + (dye === 'coat' ? `<div class="sws">${COATS.map((c, i) => `<button class="sw ${c.c.join() === D.c.join() ? 'on' : ''}" data-coat="${i}" aria-label="${c.name}" style="--c:linear-gradient(135deg,${c.c[0]} 50%,${c.c[1]} 50% 76%,${c.c[2]} 76%)"></button>`).join('')}</div>${(l => l.length ? `<div class="won3"><span>From levels and stages</span></div><div class="sws">${l.map((a, i) => `<button class="sw ${a.c.join() === D.c.join() ? 'on' : ''}" data-won="${RULES.ALBUM.length + RULES.BOUNTY.coats.length + i}" aria-label="${a.name}" style="--c:linear-gradient(135deg,${a.c[0]} 50%,${a.c[1]} 50% 76%,${a.c[2]} 76%)"></button>`).join('')}</div>` : '')(SIM.levelCoats(meta))}<div class="earned">${[['From fusions', RULES.ALBUM, SIM.fusions(meta).have, 'fusions', 0], ['From bounties', RULES.BOUNTY.coats, meta.marks || 0, 'marks', RULES.ALBUM.length]].map(([say, l, have, unit, n0]) => `<div class="won3"><span>${say}</span>${l.map((a, i) => a.at <= have ? `<button class="sw ${a.c.join() === D.c.join() ? 'on' : ''}" data-won="${n0 + i}" aria-label="${a.name}" style="--c:linear-gradient(135deg,${a.c[0]} 50%,${a.c[1]} 50% 76%,${a.c[2]} 76%)"></button>` : `<i class="sw" role="img" aria-label="Comes with ${a.at} ${unit}">${a.at}</i>`).join('')}</div>`).join('')}</div>`
      : dye === 'pat' ? `<div class="pats">${PATS.map(p => `<button class="b" data-pat="${p}" aria-pressed="${D.pat === p}"><span>${{ none: 'Plain', stripe: 'Stripes', spot: 'Spots', mask: 'Mask', back: 'Saddle', patch: 'Patches', belt: 'Belt', bandit: 'Bandit', socks: 'Socks' }[p]}</span></button>`).join('')}</div>`
      : dye === 'col' ? `<div class="seg">${ch.map((c, i) => `<button class="b" data-ch="${i}" aria-pressed="${i === chan}"><i style="background:${D.c[i]}"></i>${c}</button>`).join('')}</div><div class="sws">${PAL.map(c => `<button class="sw ${D.c[chan] === c ? 'on' : ''}" data-col="${c}" aria-label="Colour ${c}" style="--c:${c}"></button>`).join('')}</div>`
      : `<div class="pats">${['', ...mine].map(k => `<button class="b" data-wear="${k}" aria-label="${k ? WEARS[k].name : 'Nothing extra'}" aria-pressed="${(D.wear || '') === k}"></button>`).join('')}</div>`);
    said = dye === 'wear' ? D.wear && WEARS[D.wear] ? `<b class="gold">${WEARS[D.wear].name}.</b> ${WEARS[D.wear].line}` : 'Won in challenges. For show only.' : dye === 'col' ? 'Or tap a colour on the animal.' : dye === 'coat' ? [...COATS, ...RULES.ALBUM, ...RULES.BOUNTY.coats].find(c => c.c.join() === D.c.join())?.name || 'Your own mix.' : '';
  }
  const want = peek && slot && owned(slot, peek) ? spent({ ...D.parts, [slot]: peek }) : now, tag = (k, c, t) => `<span class="${c}">${icon(k)}${t}</span>`;
  el.innerHTML = `<div class="tabs">${Object.entries(TABS).map(([k, n]) => `<button class="${k === tab ? 'on' : ''}" data-tab="${k}">${n}</button>`).join('')}</div>${slot && page === 'parts' ? `<div class="purse" role="img" aria-label="${now} of ${purse} spent"><span>Budget</span><div>${pips(Math.min(now, purse), 'full')}${want > purse ? pips(purse - now, 'over') + pips(want - purse, 'over out') : pips(purse - now)}</div><b class="num">${now} of ${purse}</b></div>` : ''}<div class="body">${mid}${said ? `<p class="said">${said}</p>` : ''}</div>
    <div class="foot"><button class="sums" ${slot ? '' : 'hidden'} id="sums" aria-expanded="${page === 'sums'}" aria-label="All numbers. ${DIETS[diet].name}. Strong: ${e.up.map(k => TRAITS[k][0]).join(', ')}. Weak: ${TRAITS[e.down][0]}">${GAME.ico({ herb: 'leaf', omni: 'both', carn: 'meat' }[diet], 2)}${e.up.map(k => tag(k, 'good', { heat: 'Bears heat', cold: 'Bears cold' }[k] || TRAITS[k][0])).join('')}${tag(e.down, 'bad', 'Low ' + TRAITS[e.down][0].toLowerCase())}</button>
    <div class="row end"><button class="b" id="back">Back</button><button class="b" id="lucky">Surprise me</button><button class="b main" id="go">Choose a biome</button></div></div>`;
  { const f = $('#fine'), o = page === 'fine'; f.textContent = o ? 'Done' : 'Fine shape'; f.setAttribute('aria-expanded', o); f.classList.toggle('on', o); }
  el.querySelector('.tabs').scrollLeft = tk; const P = el.querySelector('.parts'); if (P) P.scrollLeft = keep;
  todo = [...el.querySelectorAll('[data-th]')].map(i => { const id = i.dataset.th, k = slot + id; if (pics[k]) i.append(copy(pics[k])); return () => { if (i.isConnected) i.replaceChildren(copy(pics[k] = crop(slot, id, D))); }; });
  const mini = (b, o) => { const c = shot(genome({ ...D, ...o })), z = Math.min(2, 60 / c.width, 56 / c.height); c.style.width = z * c.width + 'px'; b.prepend(c); }; el.querySelectorAll('[data-wear]').forEach(b => todo.push(() => b.isConnected && mini(b, { wear: b.dataset.wear }))); el.querySelectorAll('[data-pat]').forEach(b => todo.push(() => b.isConnected && mini(b, { pat: b.dataset.pat })));
  const live = (id, f, h) => { const r = $('#' + id); if (r) { r.oninput = () => { act = null; f(+r.value); if (h) fit(h); draw(); beside(); }; r.onchange = () => { commit(); fit(h); draw(); panel(); }; } };
  beside(); { const d0 = clone(D), g0 = girth(D); live('all', v => swell(v / g0, d0), 1); } live('rad', v => D.body.n[sel][2] = v); live('leg', v => D.body.leg = v); live('psz', v => D.at[tab] = { ...D.at[tab], s: v });
  { const P9 = el.querySelector('.parts'); if (P9) { P9.onpointerdown = lift; P9.addEventListener('touchmove', e => { if (carry && e.cancelable) e.preventDefault(); }, { passive: false }); } } /* what is in the hand does not slide the shelf */ el.onclick = ev => { const b = ev.target.closest('button'); if (!b || !on || roll || performance.now() - dropped < 80) return; const q = b.dataset; bored = 0;
    if (!q.id) { unghost(); hush(); } if (b.id === 'back') { AUDIO.play('tap'); return back(); } if (b.id === 'go') { D.name = D.name.trim() || christen(D); AUDIO.play('level'); return done(D); } if (b.id === 'lucky') return lucky();
    if (q.tab) { AUDIO.play('tap'); if (page === 'sums') page = 'parts'; return turnTo(q.tab); }
    if (b.id === 'sums') page = page === 'sums' ? 'parts' : 'sums'; else if (b.id === 'plain') { if (tab === 'body') D.body = clone(PLANS[D.parts.body]); else delete D.at[tab]; play('hop'); }
    else if (q.id) { if (b.getAttribute('aria-disabled')) { const own = owned(tab, q.id); if (!own) return haunt(tab, q.id, PARTS[tab][q.id]); unghost(); hush(); peek = q.id; refuse(); return panel(); } unghost(); peek = null; if (D.parts[tab] === q.id) { show(tab); return panel(); } wear(tab, q.id); commit(); fit(); panel(); return show(tab); }
    else if (q.dye) dye = q.dye; else if (q.coat) { D.c = [...COATS[q.coat].c]; play('hop', .35); } else if (q.won) { D.c = [...[...RULES.ALBUM, ...RULES.BOUNTY.coats, ...SIM.levelCoats(meta)][q.won].c]; play('hop', .35); } else if (q.ch) chan = +q.ch; else if (q.col) D.c[chan] = q.col; else if (q.pat) { D.pat = q.pat; play('hop', .35); } else if (q.wear !== undefined) { if (q.wear) D.wear = q.wear; else delete D.wear; play('hop', .35); } else return;
    if (!q.id) AUDIO.play('tap'); commit(); fit(); draw(); panel(); };
}
let chan = 0, acc = 0, carry = null, dropped = 0;
/* a part not yours yet, or one too dear, is still worn for a moment */
function unghost() { if (!ghost) return; const d = ghost.d; ghost = null; $('#handles').classList.remove('off'); become(d); fit(); const e = $('#pop'); if (e) e.hidden = true; if (peek) { peek = null; panel(); } }
function wear(slot, id) { if (slot === 'body') D.body = clone(PLANS[id]); else delete D.at[slot]; D.parts[slot] = id; }
function haunt(slot, id, p) { unghost(); hush(); const d = clone(D); peek = id; wear(slot, id); fit(); panel(); ghost = { slot, d, t: 0 }; play('proud', 2.6); AUDIO.play('near'); draw(); $('#handles').classList.add('off'); const e = $('#pop'); e.innerHTML = p.from ? `${GAME.ico('roam', 2)}Outlive ${p.from === 'The Visitor' ? 'a visitor' : 'a ' + p.from}` : `${GAME.ico('land', 2)}Level ${p.lv}`; e.className = 'want'; e.hidden = false; const w = e.offsetWidth / 2 + 8; e.style.left = clamp(onStage(rig().at(slot in AT && slot !== 'skin' ? slot : 'n2'))[0], w, view.w - w) + 'px'; e.style.top = Math.max(roofOf(), view.top - 36) + 'px'; }
/* a part pulled off the shelf: it hangs on the finger, and over the animal it is on the animal, just where the finger holds it */
function lift(e) {
  const b = e.target.closest?.('.pt'); if (!on || e.button || !b || b.getAttribute('aria-disabled') || roll) return; const x0 = e.clientX, y0 = e.clientY, id = b.dataset.id, slot = tab, wide = getComputedStyle(b.parentNode).flexWrap === 'wrap', st = $('#stage').getBoundingClientRect(); let c = null, worn = null, far = 0; const aside = st.right < x0 && st.height > innerHeight * .8;
  const take = () => { unghost(); hush(); act = null; bored = 0; c = document.createElement('i'); c.id = 'carry'; { const q = cut(slot, id); q.style.width = q.width * view.zoom + 'px'; c.append(q); } document.body.append(c); carry = c; b.classList.add('gone'); AUDIO.play('pip'); c.style.left = x0 + 'px'; c.style.top = y0 + 'px'; };
  /* held still for a moment it comes along in any direction; at once only across the way the shelf itself slides, or aslant to an animal that stands beside it */ const wait = e.pointerType === 'mouse' ? 0 : setTimeout(() => { if (!c && on && b.isConnected) take(); }, 280);
  const mv = ev => { if (ev.pointerId !== e.pointerId) return; const dx = ev.clientX - x0, dy = ev.clientY - y0; far = Math.max(far, Math.hypot(dx, dy));
    if (!c) { if (e.pointerType === 'mouse' ? Math.hypot(dx, dy) < 8 : wide ? !(dx < -12 && -dx > Math.abs(dy)) : !(Math.abs(dy) > 12 && Math.abs(dy) > Math.abs(dx) || aside && dx < -12 && Math.abs(dy) > -dx * .4)) { if (Math.hypot(dx, dy) > 16) off(); return; } take(); }
    ev.preventDefault(); c.style.left = ev.clientX + 'px'; c.style.top = ev.clientY + 'px'; const X = ev.clientX - st.left, Y = ev.clientY - st.top, over = X > 0 && Y > 0 && X < st.width && Y < st.height - 6;
    if (over && !worn) { worn = clone(D); wear(slot, id); if (HEAD.test(slot) && dir > 1 || slot === 'tail' && dir === 2) dir = 0; fit(); drag = { key: slot, d0: clone(D), moved: 1, shelf: 1 }; AUDIO.play('step'); $('#handles').classList.add('off'); } else if (!over && worn) { $('#handles').classList.remove('off'); become(worn); worn = null; drag = null; fit(); }
    c.classList.toggle('on', !!worn); if (worn) { if (REACH[slot] || slot === 'legs' && D.body.leg) { D.at = clone(drag.d0.at); D.body.leg = drag.d0.body.leg; const [x, y] = offStage(X, Y), a = onStage(rig().at(slot)); if (slot === 'legs' ? 0 : Math.hypot(X - a[0], Y - a[1]) < view.w * .3) place(slot, x, y); } } watch(ev); draw(); };
  const off = () => { clearTimeout(wait); removeEventListener('pointermove', mv); removeEventListener('pointerup', fin); removeEventListener('pointercancel', fin); }, fin = ev => { if (ev.pointerId !== e.pointerId) return; off(); b.classList.remove('gone'); if (!c) return; if (far > 8) dropped = performance.now(); /* a slow tap is still a tap */ c.remove(); carry = null; const w = worn; drag = null; $('#handles').classList.remove('off'); if (w && ev.type === 'pointerup') { peek = null; commit(); fit(); panel(); show(slot); } else { if (w) become(w); fit(); draw(); AUDIO.play('tap'); } };
  addEventListener('pointermove', mv, { passive: false }); addEventListener('pointerup', fin); addEventListener('pointercancel', fin);
}
let waited = 0; function tick(dt, drew) { if (!on) return; t += dt; acc += dt; if (roll) { roll.t += dt; if (roll.t > .1) { roll.t = 0; if (--roll.n > 0) { become({ ...surprise(meta), name: D.name }); fit(); draw(); AUDIO.play('tap'); } else { const d = roll.d; roll = null; become(d); commit(); fit(); title(); panel(); AUDIO.play('mutate'); AUDIO.voice({ herb: 'herb', omni: 'herb', carn: 'carn' }[PARTS.mouth[D.parts.mouth].diet], traits().t.size, 'glad'); play('hop'); } } return; }
  if (TRIES.on) { TRIES.step(dt); if (!TRIES.on) { hush(); draw(); } else if (acc > .045) { acc = 0; draw(); } return; } if (ghost && (ghost.t += dt) > 2.6) { unghost(); draw(); } if (todo.length && drew && !act && waited++ < 2) return; waited = 0; /* the land behind was just drawn: the next card waits for a frame of its own */ if (todo.length && acc < .1 && (act ? act.wait9 = !act.wait9 : !drag && !pinch)) { bored = 0; todo.shift()(); if (act) act.t += dt; return; } /* one body a frame: a card's picture, or the animal itself */
  /* left alone it finds something to do */ bored += dt; if (!act && !drag && !pinch && !ghost && !carry && page === 'parts' && !scene().calm && bored > idleAt) { bored = 0; idleAt = 4 + Math.random() * 5; const l = [['sniff', 1.4, 2], ['shake', .6, 1], ['call', 1, 1], ['scratch', 1.4, 2], ['blink', .9, 1], ['beg', .8, 2]], q = l[Math.floor(Math.random() * l.length)]; play(q[0], q[1]); act.n = q[2]; } if (act) { act.t += dt; if (act.t >= act.d) act = null; draw(); return; } if (gaze && t - gaze.at > 2.4) gaze = null; if (acc > .14 && !drag && !pinch) { acc = 0; if (tab !== 'body' || gaze || t % 4 > 3.7 || t % 4 < .3) draw(); } }
function turn() { unghost(); hush(); AUDIO.play('tap'); dir = (dir + 1) % 8; fit(); draw(); }
/* one part on another animal, without opening the bench: why it will not go on, the animal with it, and the one part owned that makes a climate bearable, the least change first */
const has9 = (m, slot, id) => { const p = PARTS[slot][id]; return p.from ? !!m.claimed[slot + '.' + id] : p.lv <= m.lv; }, put = (d, slot, id) => { const e = clone(d); if (slot === 'body') e.body = clone(PLANS[id]); else if (e.at) delete e.at[slot]; e.parts[slot] = id; return e; };
const hitch = (m, d, slot, id) => { const why = clash(d.parts, slot, id), n = spent({ ...d.parts, [slot]: id }) - budget(m.lv); return why || (n > 0 ? `${n} over budget. Lighten it in the creator` : ''); };
const remedy = (m, d, B) => { const t0 = traitsOf(d), lack = t => Math.max(0, Math.max(...B.temp) - 2 - t.heat) + Math.max(0, -Math.min(...B.temp) - 2 - t.cold), L = []; if (!lack(t0)) return null; for (const slot of ['ears', 'tail', 'skin']) for (const id in PARTS[slot]) { if (d.parts[slot] === id || !has9(m, slot, id) || hitch(m, d, slot, id)) continue; const e = put(d, slot, id), t = traitsOf(e); if (lack(t)) continue; L.push({ slot, id, n: Object.keys(t).reduce((n, k) => n + Math.max(0, t0[k] - t[k]), 0) }); } return L.sort((a, b) => a.n - b.n)[0] || null; };
globalThis.CREATOR = { put, hitch, remedy, poke, traitsOf, edge, phrase, icon, TIC, open, close, tick, turn, surprise, christen, draw: () => { if (on) { fit(); draw(); } }, fresh, genome, shapeTraits, thumb, crop, shot, traitsHTML: diff, get design() { return D; }, get still() { return !on || !(act || drag || pinch || carry || ghost || roll || todo.length || TRIES.on); }, get acting() { return TRIES.on ? TRIES.on.l[TRIES.on.i].k : act?.a; }, get view() { return view; } };
})();
