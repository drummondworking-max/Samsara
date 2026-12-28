/* Darwin's Room: the ecosystem. Pure state in, state out; no DOM. State is plain JSON so it can be cloned and saved. */
(() => {
const { TRAITS, PARTS, PERKS, RARITY, ACTIONS, BIOMES, ORDER, WEATHER, TIERS, EVENTS, FOUNDERS, WEARS } = DATA;
const { FORMS, WAGERS, MUTS, FUSE, ALBUM, BOUNTY, CHANCES, TRIALS, GREATS, DUETS, HARD, DEEDS, DEED_COATS, DARES, COMMISSION } = RULES;
const TK = Object.keys(TRAITS);
const clamp = (x, a, b) => x < a ? a : x > b ? b : x;
const clone = o => { if (!o || typeof o !== 'object') return o; if (Array.isArray(o)) { const n = o.length, c = new Array(n); for (let i = 0; i < n; i++) c[i] = clone(o[i]); return c; } const c = {}; for (const k in o) { const v = o[k]; if (v !== undefined) c[k] = v && typeof v === 'object' ? clone(v) : v; } return c; }; // plain data only; several times as fast as going through JSON
function rnd(S) { // mulberry32 on the state, so runs replay exactly
  let t = S.rng = (S.rng + 0x6D2B79F5) | 0;
  t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61);
  return ((t ^ t >>> 14) >>> 0) / 4294967296;
}
const pick = (S, a) => a[Math.floor(rnd(S) * a.length)];
const L = x => 1 / (1 + Math.exp(-.36 * x));
const blank = () => Object.fromEntries(TK.map(k => [k, 0]));
const add = (a, b, m = 1) => { for (const k in b) a[k] = (a[k] || 0) + b[k] * m; return a; };

/* ---------- player ---------- */
function buildTraits(S) {
  const t = add(blank(), S.bonus);
  for (const s in S.parts) { const p = PARTS[s][S.parts[s]]; add(t, p.t); add(t, p.up, S.lvl[s] || 0); }
  for (const k in t) t[k] = Math.round(t[k] * 10) / 10;
  return t;
}
const upkeep = S => Math.max(0, Object.keys(S.parts).reduce((n, s) => n + PARTS[s][S.parts[s]].cost, S.upAdj || 0));
/* Who is up? Dawn and dusk belong to everyone; day and night each have their own cast. */
const awake = (s, turn) => { const p = turn % 4; return !s.when || p === 0 || p === 2 || (s.when === 'day') === (p === 1); };
/* ---------- niches ----------
   Abilities come from anatomy and thresholds. Without the right one, whole food groups are nearly shut. */
const grounded = S => has(S, 'snail') || has(S, 'kraken'); // no wings lift a shell or six arms, and neither climbs
function abil(S, s) {
  const you = s.kind === 'you', low = you && grounded(S), L = you ? S.parts : s.look, t = s.t, wings = L.arms === 'wing' || L.arms === 'moth' || L.body === 'disc' || L.bug === 'moth' || (L.bug === 'gnat' && !/tick|louse|mite|mattress/.test(L.kin || ''));
  return { den: you && t.stealth >= 7, fly: wings && !low && (!you || (t.size <= 6 && t.armor <= 6)), wings, leap: !low && L.legs === 'spring', climb: !low && (L.arms === 'claw' || L.legs === 'tent'), dig: L.arms === 'spade', hoard: you && (L.arms === 'spade' || !!S.perks.store),
    crack: t.bite >= 6 ? 1 : t.bite >= 4 && (L.arms === 'pincer' || L.mouth === 'beak') ? 1 : t.bite >= 5 ? .6 : 0 };
}
/* The Beach: the tide is out at dawn and by day, in at dusk and at night. Swimmers do not mind it */
const swims = S => /web|tent/.test(S.parts.legs) || S.parts.tail === 'paddle' || S.parts.body === 'octo', tide = S => S.biome !== 'beach' ? 0 : S.turn % 4 < 2 && S.weather?.id !== 'tide' ? 1 : -1;
const LIGHT = 4; // heaviest animal the thin branches will hold
const KN = { sc: 0, scar: .12, few: 12, horn: 2, ash: .6, smoke: 2, price: 5, bark: .85, gaze: 1.5, roast: 2, arms: 1.8, shut: .75, tomb: 4, graze: 1, itch: .12, ageT: 1.5, ageF: .85, ageH: .5, ageB: .93, top: 1.6, tree: .47, twig: .57, twig2: .85, shell: .7, lice: .65, past: .85, eat: 0, pack: 1.6, steep: .5, loud: 1.5, cover: .3, air: .9, up: 2, veil: .25, veilF: .85, lvc: .05, bin: 3, sculpt: .03, crowd: .5, first: 1, first9: .1, learn: 12, learn1: 40, learn2: 48, open0: 1.2, open1: 1.2, open2: 1.2, pk0: .65, pk1: .65, run: .25, tire: 3.5, tire0: 2.5, rut: .4, ebb: .1, luck: .42, luckL1: .75, luckL2: .55, shy: 1, keen: 3.5, ledB: 1.8, ledH: 1.8, ledF: 1.6, ledX: 2, scout: .9, keep: 5, slow: 1.25, wild: 25, oddW: .8, again: .25, pace: .45, tick: .3, meat: 1.6, wing: 1.3, path: 2.5, great: .67, gold: .8, lull: 5, haste: 2, some: 6, halfS: .7, half1: .5, half2: .59, many: 12, starved: 2, score: 2, hardK: .7, hardN: 2, kinJ: .2, bless: .45, surge: 1, swarmT: 0.18, dusk1: .2, dusk2: .62, reign: 30, reignLow: 12, reignX: 3, wise1: .6, wise2: .75, tenth0: .32, low1: .12, late1: .06, low2: .17, late2: .08, wrong1: .5, wrong2: .6, ease: .8, miss: 1.2, sweat: 1.5, deep: .05, deepest: .55, sure: 12, leaf: .8, frame: .5, graze0: 1.3, gapH: 8, drown: .1, duet: 4, spell: 1.65, dull: .8, nutF: .12, last: 4, nut: .24, nut0: .8, crowdB: 1, long: 1.5, longB: 3, longY: .4, guest: 1, moist: 1.07, thirst: .12, slip: .2, bury: .25, vigil: 1.5, bare: .06, shoal: 1.25, flood: .5, dune: .9, bin0: .05, odd: .5, vamp: 2, starve: .1, lean: .5, lard: .6, xp0: 4.8, xpr: 2.8, mate: .4, toll0: 1.45, toll1: 8, toll2: 6.7, calm: 0.1, jaw: .2, fert: .09, den: 2, feed: 1.65, breed: .7, hide: .55, roam: .68, para: .7, gap: .7, gap2: 1.1, room: 50, roomL: 3, draw: .025, birth: 0.094, brd: 1.75, idle: .7, brink: 2, need: 1.7, rare: .4, rmax: 1, rmin: .3, lvb: .03, cap: 0.88, cap0: .5, r0: .05, r1: 5, tox: 4.3, ptox: .25, follow: .07, evo: 1.4, floor: .08, rest: .4, catch: 10, ...globalThis.KN };
const SHELL = 5; // armour at which an animal counts as shelled
/* 0..1: can a physically get at b? */
function access(S, a, b, A = a.t, B = b.t) {
  const p = A === a.t ? abil(S, a) : abil(S, { ...a, t: A });
  if (b.kind === 'plant') return b.t.size >= 3 && !(p.fly || p.climb || A.size >= 7 || (a.kind === 'you' && mul(S, 'reach') > 1)) ? .45 : b.t.size >= 3 && a.kind === 'you' && p.climb ? KN.top * (form(S, 'canopy') ? 1.5 : 1) : 1;
  if (a.kind === 'para') return b.kind === 'you' && B.size <= LIGHT && abil(S, b).climb ? KN.lice : 1; // ticks wait on the ground
  let k = 1; if (!(p.fly || p.leap || (a.kind === 'you' && has(S, 'kraken'))) && abil(S, B === b.t ? b : { ...b, t: B }).fly) k *= b.kind === 'you' ? KN.air : .2; // you still have to land
  else if (b.kind === 'you' && B.size <= LIGHT && abil(S, b).climb && !p.fly) k *= (p.climb && A.size <= LIGHT ? S.tier ? KN.twig2 : KN.twig : KN.tree) * (BIOMES[S.biome].trees || 1) * (form(S, 'canopy') ? S.tier ? KN.leaf : .4 : 1); // up a tree, on branches a heavier hunter cannot use
  if (B.armor >= SHELL) k *= b.kind === 'you' ? A.bite < B.armor ? KN.shell : 1 : a.kind === 'you' && has(S, 'dragon') ? 1 : Math.max(a.kind === 'you' ? .3 : .5, p.crack); return k; // your shell holds until a bite outgrows it
}
/* what an upgrade would open for you, and which hunters it would shut out */
function opens(S, o) {
  const C = clone(S); take(C, o); const a = [], z = [];
  for (const s of S.sp) { if (s.kind === 'you' || s.pop < 1) continue; const c = C.sp.find(q => q.id === s.id);
    if (eats(S, me(S), s) && access(S, me(S), s) < .5 && access(C, me(C), c) >= .5) a.push(s.name);
    if (eats(S, s, me(S)) && s.kind !== 'para') { const p = access(S, s, me(S)), n = access(C, c, me(C)); if (p >= .5 && n < .5 + (p > .9 ? .11 : 0)) z.push(s.name); } }
  const p = abil(S, me(S)), n = abil(C, me(C)); return { open: a, shut: z, ground: p.fly && !n.fly, fall: p.climb && !n.climb };
}
/* Getting very good at one thing costs you its opposite. */
const OPP = { armor: 'speed', speed: 'armor', size: 'stealth', stealth: 'size', fert: 'bite', bite: 'fert', toxin: 'gut', gut: 'toxin' };
function tax(S, tr) { const t = me(S).t, o = {}; for (const k in tr) { const q = OPP[k]; if (!q) continue; const over = Math.max(0, t[k] + tr[k] - 6) - Math.max(0, t[k] - 6), n = Math.min(Math.ceil(over / 2), Math.max(0, t[q])); if (n > 0) o[q] = (o[q] || 0) - n; } return o; }
const LIMIT = { parts: 4, perks: 4 };
const habits = S => dare(S, 'habit') ? 2 : LIMIT.perks;
const slots = S => ({ parts: Object.keys(S.dev || {}).length, perks: Object.keys(S.perks).length });
const pk = (S, id) => S.perks[id] ? S.perks[id].v : 0;
const form = (S, id) => S.forms.includes(id);
/* a master of one trade: on II and III each point past KN.sure in EVERY trait one of your Forms asks for takes KN.deep off the least a pack takes and off the most it can take from the right answer, down to KN.deepest */
const depth = S => !S.tier || S.tut ? 1 : Math.max(KN.deepest, 1 - KN.deep * Math.max(0, Math.max(0, ...(S.forms || []).map(f => FORMS[f] ? Math.min(...Object.keys(FORMS[f].need).map(k => me(S).t[k] || 0)) : 0)) - KN.sure));
const me = S => S.sp[0];
const has = (S, id) => !!S.mut?.includes(id), mul = (S, k) => (S.mut || []).reduce((n, id) => n * (MUTS[id]?.[k] || 1), 1); // what mutations multiply
const heads = S => Math.round(me(S).pop);

function newRun({ biome, tier, parts, coat, name, seed, rerolls = 1, mod = {}, upAdj = 0, body = null, deep = 0, daily = '', cards = [], scars = 0, bounty = null, heirs = null, nem = null, dares = [] }) {
  const B = BIOMES[biome], T = TIERS[tier];
  const S = { v: 1, seed, rng: seed | 0, biome, tier, turn: 0, max: T.turns, parts, coat, name, diet: PARTS.mouth[parts.mouth].diet,
    lvl: {}, bonus: { ...mod }, upAdj, sculpt: Math.max(0, upAdj) + Math.max(0, mod.speed || 0), body, perks: {}, forms: [], sp: [], id: 0, xp: 0, level: 1, queue: [], food: 0, cache: 0, dev: {}, act: null, streak: 0,
    ema: { feed: .25, breed: .25, hide: .25, roam: .25 }, weather: null, next: null, fallow: 0, contest: 0, arrivals: [], rerolls0: rerolls,
    deaths: { hunted: 0, exposure: 0, parasites: 0, hunger: 0, wager: 0 }, by: {}, peak: 0, peakPop: 0, born: 0, kills: 0, miles: [], adapted: 0, over: null, seen: [] };
  if (tier && !heirs && !deep) { const g = { rng: seed * 17 + 3 | 0 }, G = GREATS[biome]; rnd(g); if (rnd(g) < KN.great) { let at = 9 + Math.floor(rnd(g) * (T.turns - 19)); if (G.phase !== undefined) at += (G.phase - at % 4 + 4) % 4; S.great = { at }; } } // by its own dice
  S.did = { feed: 0, breed: 0, hide: 0, roam: 0, sun: 0, ran: 0, deal: 0 }; S.first = FOUNDERS.find(f => Object.keys(f.parts).every(k => f.parts[k] === parts[k]))?.name || ''; S.cards = [...cards]; if (deep) S.deep = 1; if (daily) S.daily = daily; if (scars && !deep && !daily) S.scars = Math.min(5, scars); // what the challenges count
  if (bounty && !deep && !daily) S.bounty = { ...bounty };
  { const l = deep || daily || heirs ? [] : dares.filter(k => daresAt().includes(k)).slice(0, 3); if (l.length) { S.dares = l; S.owed = l.length; } }
  if (nem && tier && !deep && !daily && !heirs) S.nem = { ...nem };
  addSp(S, { name, kind: 'you', pop: T.start, t: blank(), look: { ...parts } });
  S.alt = []; { const g = { rng: seed * 31 + 7 | 0 }, used = new Set(); for (const d of B.alt || []) if (!used.has(d.kind) && (r => S.nem?.name === d.name || (r && S.nem?.name !== d.for))(rnd(g) < .5)) { S.alt.push(d.name); used.add(d.kind); } } // one of each role at most is swapped, by its own dice
  if (heirs) { S.grand = 1; S.heirs = clone(heirs); }
  for (const d of B.start) addSp(S, settler(S, B.alt?.find(a => a.for === d.name && S.alt.includes(a.name)) || d), T.boost);
  S.arrivals = B.arrive.map(a => Math.round(a[0] * T.turns));
  S.food = T.start * 1.6;
  sync(S);
  S.nextWeather = 4 + Math.floor(rnd(S) * 2);
  S.nextWager = 3;
  const inv = () => rnd(S) < .5 ? 'rabbage' : 'bindweasel', ali = () => rnd(S) < .55 ? 'visitor' : 'glimmer', at = f => Math.round(f * T.turns);
  S.events = tier === 0 ? (rnd(S) < .5 ? [[at(.5), inv()]] : []) : tier === 1 ? [[at(.34), inv()], ...(rnd(S) < .6 ? [[at(.7), ali()]] : [])] : [[at(.26), inv()], [at(.52), ali()], [at(.78), inv()]];
  for (const s of S.sp) if (s.kind !== 'you') s.evo = rnd(S) * .6;
  S.tale = []; S.kin = []; S.root = { ...S.parts }; S.t0 = TK.map(k => Math.round(me(S).t[k] * 10) / 10);
  return S;
}
/* the dares a stage offers */
const daresAt = () => Object.keys(DARES);
/* a hunter that remembers: M.nem[stage] = { name, by: your species, vs: the defence it learned against }. In the run S.nem, and the animal itself has grudge: 1 */
const COUNTER = { speed: 'speed', stealth: 'sense', armor: 'bite' };
function addSp(S, d, boost = 0) {
  const s = { id: S.id++, name: d.name, kind: d.kind, pop: d.pop, base: d.pop, t: add(blank(), d.t), look: clone(d.look), helps: d.helps || 0, apex: d.apex || 0, mix: d.mix || '', when: d.when || '', alien: d.alien || 0, invasive: d.invasive || 0, evo: 0, plan: null, muts: [], hist: [d.pop], born: S.turn }; if (d.refill) s.refill = 1; if (d.raid) s.raid = 1;
  if (boost) for (const k of d.kind === 'plant' ? ['armor'] : d.kind === 'carn' ? ['bite', 'speed', 'sense'] : ['speed', 'bite']) s.t[k] += boost;
  if (S.nem && S.nem.name === d.name && !S.sp.some(q => q.grudge)) { s.grudge = 1; s.t[COUNTER[S.nem.vs]] += 2; }
  if (d.kind !== 'plant' && d.kind !== 'you') { // locals are born acclimatised
    const T = BIOMES[S.biome].temp;
    s.t.heat = Math.max(s.t.heat, Math.max(...T) - 1); s.t.cold = Math.max(s.t.cold, -Math.min(...T) - 1);
  }
  S.sp.push(s); return s;
}
function sync(S) { me(S).t = buildTraits(S); S.up = upkeep(S); }

/* ---------- who eats whom ---------- */
function eats(S, a, b) {
  if (a === b) return 0;
  const d = a.kind === 'you' ? S.diet : a.kind;
  const animal = b.kind !== 'plant' && b.kind !== 'bug' && b.kind !== 'para';
  switch (d) {
    case 'bug': case 'herb': return b.kind === 'plant' ? 1 : 0;
    case 'omni': return b.kind === 'plant' ? (a.kind === 'you' ? .85 : .5) : b.kind === 'bug' ? 1 : animal ? .55 : 0;
    case 'carn': return animal ? 1 : b.kind === 'bug' ? (a.kind === 'you' ? .6 : .3) : b.kind === 'para' && a.kind === 'you' ? .5 : 0;
    case 'para': return animal ? 1 : 0;
  }
  return 0;
}
/* Edge of a over b: 1 means an even match. Every factor is a visible trait contest. */
function edge(S, a, b, env, A = a.t, B = b.t) {
  if (has(S, 'kraken')) { if (a.kind === 'you') A = { ...A, speed: 1 }; if (b.kind === 'you') B = { ...B, speed: 1 }; }
  let w = eats(S, a, b); if (!w) return 0; w *= access(S, a, b, A, B);
  const you = a.kind === 'you', yb = b.kind === 'you';
  let mastery = 1, As = A.sense + env.sense, Bt = B.stealth;
  if (you || yb) { const Y = you ? A : B; const top = Math.max(Y.speed, Y.stealth, Y.bite, yb ? Y.armor : 0, Y.toxin); mastery = top >= 8 ? 1.18 : top >= 6 ? 1.06 : .88; }
  if (you) { As += env.my.sense || 0; } else if (env.phase === 3 && a.kind === 'carn') As += 1;
  if (yb && !(has(S, 'medusa') && env.act === 'hide')) Bt += env.my.stealth || 0;
  const Av = A.speed + (you ? env.my.speed || 0 : 0), Bv = B.speed + (yb ? env.my.speed || 0 : 0);
  const tox = Math.max(0, B.toxin * (yb ? 1 + .4 * pk(S, 'warn') : 1) + (b.kind === 'plant' ? env.toxin : 0) - A.detox);
  const poison = 1 / (1 + tox * .13);
  if (b.kind === 'plant') return w * 4 * L(A.bite - B.armor + 1) * L(A.gut - 1 + As * .15) * poison * (you ? A.gut >= 6 || mastery > 1 ? 1.08 : .96 : 1);
  if (a.kind === 'para') return w * 4 * L(A.bite + A.stealth * .3 - B.immune - B.armor * .15) * L(1 - (yb ? B.immune * .3 : 0)) * (yb ? 1 - (1 - poison) * KN.ptox : poison);
  let size = 1;
  if (b.kind !== 'bug' && b.kind !== 'para') {
    const gap = B.size - A.size; // hunters prefer prey a little smaller than themselves
    size = gap > 0 ? Math.exp(-(gap * gap) / 7) : Math.exp(-((gap + 1.5) ** 2) / 45);
    if (you && form(S, 'apex')) size = 1;
    if (yb && gap >= 0) size *= Math.max(.25, 1 - .25 * pk(S, 'bloodt'));
  } else size = Math.exp(-Math.max(0, A.size - 5) * .1);
  if (b.invasive && !you) size *= .35;
  const hide = (yb && B.armor > 6 ? 6 + (B.armor - 6) * KN.past : B.armor) + (yb ? Math.max(0, B.bite - 5) * KN.jaw : 0); // plates on plates add less and less; strong jaws fight back
  if (yb) { // four ways not to be eaten: the best counts in full, the rest for much less, and none is ever perfect
    const q = [L(As - Bt), L(Av - Bv), L(A.bite - hide + (A.size - B.size) * (B.armor >= SHELL ? 0 : .25)), Math.min(1, 1.5 * L(KN.tox - tox))].map(x => KN.floor + (1 - KN.floor) * x).sort((x, y) => x - y);
    return w * KN.catch * q[0] * (q[1] * q[2] * q[3]) ** KN.rest * size / mastery;
  }
  return w * 8 * L(As - Bt) * (you && has(S, 'kraken') ? 1 : L(Av - Bv)) * L(A.bite - hide + (A.size - B.size) * .25) * poison * size * (you ? mastery : 1);
}
const worth = b => b.kind === 'plant' ? 1 : b.kind === 'bug' || b.kind === 'para' ? .45 : 1.1 + b.t.size * .16;
const YOU = { herb: { half: 6.7, eff: globalThis.KN?.herb ?? 1.35 }, omni: { half: 7, eff: globalThis.KN?.omni ?? 1.12 }, carn: { half: 6.2, eff: globalThis.KN?.carn ?? 1.3 } };
const NEED = { bug: .13, herb: .5, omni: .5, carn: .62, para: .1 };
const RATE = { bug: .3, herb: .15, omni: .12, carn: .1, para: .2 };
const HALF = { bug: 9, herb: 8, omni: 6, carn: 3.4, para: 1.2 };

function envOf(S, action) {
  const w = S.weather ? WEATHER[S.weather.id] : {}, B = BIOMES[S.biome], phase = S.turn % 4;
  const my = {};
  if (action) add(my, ACTIONS[action].t); else for (const k in ACTIONS) add(my, ACTIONS[k].t, S.ema[k]);
  if (phase >= 2 && S.parts.eyes === 'wide') my.sense = (my.sense || 0) + me(S).t.sense * .5;
  const bright = B.bright && phase === 3 && S.weather?.id !== 'blackout' ? 1 : 0; if (bright && action === 'hide') my.stealth -= 2; // street lamps
  const loud = action === 'feed' && abil(S, me(S)).crack >= 1 && S.diet !== 'herb' && S.sp.some(s => s.kind !== 'you' && s.pop > 1 && s.t.armor >= SHELL && eats(S, me(S), s)) ? KN.loud : 1;
  const harsh = TIERS[S.tier].harsh, base = B.temp[phase];
  return { phase, my, loud, bright, act: action, sense: w.sense || 0, toxin: w.toxin || 0, grow: (w.grow ?? 1) * B.wet * (S.fallow > 0 ? .5 : 1), para: w.para || 1,
    burn: w.burn || 0, hurt: w.hurt || 0, temp: base + Math.sign(base) * harsh * .5 + (w.temp || 0) };
}
/* How closely the biome watches you: 0..1. Time raises it, and so does success. */
function attention(S) {
  const a = .1 + .4 * S.turn / S.max + .75 * Math.max(0, dominion(S) - .12) + S.tier * .06;
  return clamp(a * (1 - .16 * pk(S, 'decoy')) * (me(S).t.stealth >= 7 ? .55 : 1), 0, 1);
}
const mass = s => s.pop * (1 + s.t.size * .18);
function dominion(S) {
  let all = 0; for (const s of S.sp) if (s.pop > 0 && s.kind !== 'plant' && s.kind !== 'bug' && s.kind !== 'para') all += mass(s);
  return all ? mass(me(S)) / all : 0;
}
/* Extra interest hunters take in you. */
/* the last stage's last third. strangers: the heirs who hunt and do not know you yet. Every fourth turn from 33 on one of them can be called; the last four turns are the longest night, when all others press at once */
const strangers = S => S.grand ? S.sp.filter(s => s.look?.heir && s.kind !== 'herb' && !s.friend && s.pop > 1) : [], longest = S => !!S.grand && S.turn >= S.max - 4;
const callers = S => { const F = Object.fromEntries(forecast(S, 'feed').eatenBy.map(e => [e.id, e.n])); return strangers(S).sort((a, b) => (F[b.id] || 0) - (F[a.id] || 0) || b.t.bite * b.pop - a.t.bite * a.pop).slice(0, 3); };
function call(S, id) { const s = S.sp.find(s => s.id === id); if (!s?.look?.heir || s.friend) return; s.friend = 1; s.plan = null; S.food = Math.max(0, S.food - me(S).pop * KN.guest); if (S.hunt?.id === id) S.hunt = null; tell(S, 8, 'call' + id, `${s.name} remembered, and stopped hunting`); }
const lure = (S) => (1 + (1 + .5 * S.tier) * attention(S)) * (S.contest > 0 ? 1.6 : 1) * (S.vigil > S.turn ? KN.vigil : 1) * (longest(S) ? KN.longB + KN.long * strangers(S).length : 1);

function exposure(t, temp) { return Math.max(0, temp - t.heat - 2) + Math.max(0, -temp - t.cold - 2); }

/* Food web for one species: what it can reach, and how sated that leaves it. */
function forage(S, a, env, A) {
  const parts = [], digs = abil(S, a).dig, all = a.kind === 'you' && has(S, 'dragon'); let F = 0;
  for (const b of S.sp) {
    if (b.pop <= .5 || b === a) continue;
    let e = edge(S, a, b, env, A); if (!e) continue;
    let v = e * b.pop * worth(b) * (all || awake(b, S.turn) ? 1 : digs ? .85 : .35); // sleepers are denned and harder to reach
    if (b.kind === 'you') { v *= lure(S) * env.loud * clamp(b.pop / 14, KN.rmin, KN.rmax) ** KN.rare * (KN['p' + S.tier] ?? TIERS[S.tier].press) * (KN.r0 + KN.r1 * S.turn / S.max); if (env.phase === 3 && form(S, 'court')) v = 0; }
    parts.push([b, v]); F += v;
  }
  return { parts, F };
}

/* A pack hunt is a contest you choose: each action answers with a different trait. Returns the share of the herd it would take.
   Hide: your Stealth against their Senses. Roam: Speed against Speed. Feed is standing your ground: Armour, Toxin or Bite against their Bite. Breed only has numbers. */
/* the answers that suit you best against this pack: with one of them a strike never takes more than half of 12 or more, on II and III */
const suits = (S, id, env) => { const h = S.sp.find(s => s.id === id), q = Object.keys(ACTIONS).filter(a => !banned(S, a)).map(a => [a, h ? strike(S, h, a, env) : 0]), m = Math.min(...q.map(e => e[1])); return q.filter(e => e[1] <= m + .02).map(e => e[0]); };
/* the hard time: what it asks, and how you stand. left 0: it comes this turn */
/* hunters learn from whoever does well: met by a pack at KN.reign heads or more you gain evolution, and the packs remember the answer, the last two of them. Either costs more the next time, as long as you are KN.reignLow or more; fewer, and all is forgotten. S.wise = the answers they remember, the newest last, R.wise 1: it was the one you gave, R.reign: evolution gained */
const dare = (S, id) => !!S.dares?.includes(id), learns = S => S.tier && !S.tut && !S.grand && !S.deep, wise = (S, a) => learns(S) && (S.wise || []).includes(a) && heads(S) >= KN.reignLow;
const nigh = S => S.hard && (S.hard.at === S.turn + 1 || S.hard.at === S.turn + 2); // no pack sets out for the day itself, nor for the one before
const hard = S => { const q = S.hard, H = q && HARD[S.biome]; if (!H || q.at < S.turn) return null; const got = Math.round(me(S).t[H.k]), n = heads(S), need = H.need, store = Math.min(n, HARD.few) * HARD.each + Math.max(0, n - HARD.few) * HARD.more, have = Math.floor(S.food + S.cache); return { left: q.at - S.turn, name: H.name, k: H.k, need, got, store, have, by: got >= need ? 'trait' : have >= store ? 'larder' : '' }; };
/* between strikes hunters and ticks rest; from the middle of the run on they rest less and less */
const rest = (S, k) => k + KN['dusk' + S.tier] * Math.max(0, S.turn / S.max - .5) * 2;
/* the Form you are nearest to mastering: how far each trait it asks for still has to go, and what packs already take less, in % */
const mastery = S => { if (!S.tier || S.tut || !S.forms.length) return null; const t = me(S).t, L = S.forms.filter(f => FORMS[f]).map(f => { const lack = Object.keys(FORMS[f].need).filter(k => t[k] <= KN.sure); return { form: f, lack, gap: lack.reduce((n, k) => n + KN.sure - t[k], 0) }; }).sort((a, b) => a.gap - b.gap)[0]; return L ? { ...L, sure: KN.sure, off: Math.round((1 - depth(S)) * 100), spared: Math.round(S.did?.spared || 0) } : null; };
/* one thing leads to the next, on II and III: fed parents Breed better, a litter grows up in Hiding, the rested Roam further, and ground found is ground to Feed on. leads: the button that gains now */
const AFTER = { feed: 'breed', breed: 'hide', hide: 'roam', roam: 'feed' }, leads = S => S.tier && !S.tut && S.turn && !banned(S, AFTER[S.act]) ? AFTER[S.act] : null;
/* what a beaten pack still takes, as a share of the herd: the slowest. It grows through the run */
const least = S => KN['low' + S.tier] + KN['late' + S.tier] * S.turn / S.max;
function strike(S, h, action, env) {
  const Y = me(S), t = has(S, 'kraken') ? { ...Y.t, speed: 1 } : Y.t, a = h.t, ab = abil(S, Y), ha = abil(S, h), out = !ha.fly && (ab.fly || (ab.climb && t.size <= LIGHT && !(ha.climb && a.size <= LIGHT)));
  const gap = { hide: a.sense + env.sense + 2 * env.bright - t.stealth - (ab.dig ? 3 : 1), roam: a.speed - t.speed - (out ? ab.fly ? KN.up : 3 : 0), feed: a.bite + (a.size - t.size) * .2 - Math.max(t.armor + 1, t.bite - 1, t.toxin * (1 + .4 * pk(S, 'warn')) - a.detox + 1), breed: 2 - t.fert * .5 }[action === 'hide' && has(S, 'medusa') ? 'breed' : action];
  if ((action === 'hide' && form(S, 'ghost')) || has(S, 'stubbed')) return 0;
  return (S.tier ? KN.pack : .6) * (KN.pk0 + KN.pk1 * S.turn / S.max) * (.9 + .1 * S.tier) / (1 + Math.exp(-KN.steep * gap)) * clamp(h.pop * 2.2 / Math.max(1, Y.pop), .5, 1) * Math.max(.5, 1 - .04 * Math.max(0, t.sense));
}
/* how much of the plant life is left, 0..1 and over */
function grazed(S) { let a = 0, b = 0; for (const s of S.sp) if (s.kind === 'plant') { a += s.pop; b += s.base; } return a / Math.max(1, b); }
/* how worn an action is, 0 fresh; worn() asks it for the coming turn */
const taught = S => !S.known || Object.keys(ACTIONS).every(a => S.known.includes(a)); // a first run learns its actions one by one
const tired = (S, a) => 1 - (1 - .15 * S.streak) * (taught(S) ? 1 - Math.min(.6, Math.min(1, S.turn / 12) * (S.tier ? KN.tire : KN.tire0) * Math.max(0, S.ema[a] - KN.rut)) : 1);
function worn(S, a) { return a === 'hide' && S.perks.ambush ? 0 : tired({ turn: S.turn, known: S.known, tier: S.tier, streak: S.act === a ? Math.min(3, S.streak + 1) : 0, ema: { [a]: S.ema[a] + (1 - S.ema[a]) * KN.ebb } }, a); }
/* what a fusion forbids this turn, and why; '' if nothing does. Hide or Breed is always left */
function banned(S, a) {
  return shut(S, a) || (a === S.act && dare(S, 'turn') && Object.keys(ACTIONS).some(q => q !== a && !shut(S, q)) ? DARES.turn.no : '');
}
function shut(S, a) {
  if (a === 'roam' && has(S, 'snail')) return 'A house stays put';
  if (a === 'hide' && dare(S, 'bare')) return DARES.bare.no;
  if (a === 'hide' && has(S, 'snail') && S.act === 'hide') return 'Out for a breath';
  if ((a === 'feed' || a === 'roam') && has(S, 'treant') && S.turn % 4 >= 2) return 'Rooted after dark';
  return '';
}
/* ---------- one turn ---------- */
/* what the challenges and bounties count */
const tally = (d, a, sun, hunt) => { d[a]++; if (sun && (a === 'feed' || a === 'roam')) d.sun++; if (hunt && a !== 'feed') d.ran = (d.ran || 0) + 1; if (sun && a === 'breed') d.early = (d.early || 0) + 1; };
/* the Mountain's slope: a layer of snow a turn, two in a blizzard. From SNOW[0] layers Roam brings it down on everybody else; with SNOW[1] it comes by itself, on you too.
   slope(S, action): 0 it holds, 1 you set it off, 2 it falls by itself */
/* the Desert's water: WATER swallows at most. Each turn at dawn or by day drinks one unless you Hide, Roam fills up, and whoever cannot Roam drinks the dew at dawn */
const WATER = 4, water = S => S.biome !== 'desert' ? -1 : S.water ?? WATER, drink = (S, action) => action === 'roam' || (S.turn % 4 === 0 && !!banned(S, 'roam')) ? WATER : Math.max(0, water(S) - (S.turn % 4 < 2 && action !== 'hide' ? 1 : 0));
/* the City's bins fill for six turns and are emptied after the sixth. bins: 0 just emptied .. 5 full, collected tonight, and everybody knows it */
const BINS = [.4, .7, 1, 1.3, 1.7, 2.2], bins = S => S.biome === 'city' ? S.turn % 6 : -1;
/* the Forest's nuts, from stage II: one ripens a turn. Breed uses them up for young, Feed for food; five left lying are stolen */
/* the duets that play now, and what one of them multiplies; the one a card would complete */
const duets = S => S.forms?.length ? DUETS.filter(d => form(S, d.form) && S.perks[d.perk]) : [], duetOf = (S, o) => DUETS.find(d => o.type === 'form' ? o.id === d.form && !form(S, d.form) && S.perks[d.perk] : o.type === 'perk' && o.id === d.perk && !S.perks[d.perk] && form(S, d.form));
const NUTS = 5, nutty = (n, a = 'breed') => KN.nut0 + (a === 'feed' ? KN.nutF : KN.nut) * n, nuts = S => S.biome === 'forest' && S.tier && !S.grand ? S.nuts || 0 : -1;
/* the land's own moment for young: the City with its bins just emptied, the Desert with every swallow left (it costs one, even at night), the Beach at the dusk tide, the Mountain once the slope is down. The Forest has its nuts */
const spell = S => S.grand || S.tut || !S.turn ? 0 : { city: () => bins(S) === 0, desert: () => water(S) === WATER, beach: () => S.turn % 4 === 2, mountain: () => S.snow === 0 }[S.biome]?.() ? 1 : 0;
const GUARD = globalThis.process?.env?.GD ? JSON.parse(process.env.GD) : { garden: .4, weather: .55, apex: .7, symb: .75 }; // Forms that hunters learn to leave alone: what they still catch
/* the great animal: 1 the turn before, 0 here now, -1 just gone, null otherwise */
const great = S => { const n = S.great ? S.great.at - S.turn : 9; return n <= 1 && n >= -1 ? n : null; };
const boon = (S, action) => { const n = great(S), G = GREATS[S.biome]; return n === 0 ? G.on?.[action] || G.all || {} : n === -1 ? G.after || {} : {}; };
/* it waits while a pack or the slope is due, so that no turn asks two large questions */
const wait = S => { const G = S.great; if (!G || G.at - S.turn !== 1 || !(S.hunt || (S.biome === 'mountain' && S.snow >= 3))) return; G.at += GREATS[S.biome].phase === undefined ? 1 : 4; if (G.at > S.max - 5) S.great = null; };
const SNOW = [3, 5], slope = (S, action) => S.biome !== 'mountain' ? 0 : (S.snow || 0) >= SNOW[1] ? 2 : action === 'roam' && S.snow >= SNOW[0] ? 1 : 0;
function step(S, action, dry) {
  const slid = slope(S, banned(S, action) ? 'breed' : action), pack = slid && S.hunt?.at <= S.turn + 1 && S.sp.find(s => s.id === S.hunt.id); if (slid) { for (const s of S.sp) if (s.kind !== 'you' && s.kind !== 'plant' && s.kind !== 'bug') s.pop *= 1 - KN.slip; S.hunt = null; S.snow = -1; }
  /* a strike lands now: would another answer have beaten it? The end screen may ask */
  const eve = !dry && S.did && me(S).pop < 20 ? clone(S) : 0; // few are left: if this turn ends them, the end page may ask what else could have been done
  const beat = !dry && S.did && S.hunt?.at === S.turn ? Object.keys(ACTIONS).filter(a => a !== action && !banned(S, a) && forecast(S, a).hunt?.how === 'beaten') : 0;
  const no = banned(S, action); if (no) action = 'breed'; // the buttons never let it come to this
  const Y = me(S), env = envOf(S, action), ev = [], R = { action, from: Y.pop, born: 0, eatenBy: [], ate: [], exposure: 0, parasites: 0, hunger: 0, events: ev, temp: env.temp, phase: env.phase }, house = action === 'hide' && has(S, 'snail'), trial = S.hard?.at === S.turn && hard(S); if (no) R.no = no;
  const cover = action !== 'hide' && S.act === 'hide' && Y.t.stealth >= 7 ? form(S, 'ghost') ? KN.veil : KN.cover : 1, few = (KN['toll' + S.tier] - Math.max(0, KN['toll' + S.tier] - KN['open' + S.tier]) * Math.max(0, 1 - S.turn / (KN['learn' + S.tier] || KN.learn))) / (1 + KN.lvc * (S.level - 1)) * KN.ageT ** (S.age || 0) * (1 - KN.scar * Math.min(5, S.scars || KN.sc)), ch = S.chance && CHANCES[S.chance.id], took = !!ch && ch.act.includes(action), cx = (took ? ch : ch?.other) || {}; // out of hiding unseen; and every evolution makes you harder to hunt
  const du = duets(S).flatMap(d => [d.on?.[action], d.all, env.phase >= 2 ? d.dark : d.light].filter(Boolean)), dx = k => du.reduce((n, d) => n * (d[k] ?? 1), 1);
  const gx = boon(S, action), here = great(S) === 0; if (here) { R.great = S.biome; R.nuts = Math.max(0, nuts(S)); }
  const led = leads(S) === action, scout = S.act === 'hide' || S.act === 'roam', fed = S.act === 'feed'; S.streak = S.act === action ? Math.min(3, S.streak + 1) : 0; S.act = action;
  for (const k in S.ema) S.ema[k] += ((k === action ? 1 : 0) - S.ema[k]) * KN.ebb;
  const stale = action === 'hide' && S.perks.ambush ? 1 : 1 - tired(S, action); // the same thing again, or most of the time, works less well
  const itch = {}, loss = new Map(), take = (s, n) => loss.set(s, (loss.get(s) || 0) + n);
  const noise = () => dry ? 1 : .88 + rnd(S) * .24;
  const grown = new Map();
  let carrion = 0; 
  let bare9 = 1; const big = S.hunt && S.hunt.at === S.turn ? S.hunt.id : -1, right = big >= 0 && !!S.tier && !S.tut && suits(S, big, env).includes(action); // a pack hunt announced last turn lands now

  /* everyone else feeds */
  for (const a of S.sp) {
    if (a.kind === 'you' || a.kind === 'plant' || a.pop <= 0) continue;
    const { parts, F } = forage(S, a, env, a.t), still = S.stone?.includes(a.id);
    const up = awake(a, S.turn), need = a.pop * NEED[a.kind] * (a.kind === 'carn' ? KN.need : 1) * (a.kind === 'para' ? env.para * KN.para : 1 + a.t.size * .05) * (a.when ? up ? 1.33 : .08 : 1);
    const sat = F / (F + HALF[a.kind] * need);
    grown.set(a, sat);
    for (const [b, v] of parts) {
      let n = need * 1.5 * sat * (v / F) / worth(b);
      if (still) continue; // stone does not bite
      if (b.kind === 'you') {
        if (house) continue;
        if (a.kind === 'para') {
          n *= (S.tier ? rest(S, KN.swarmT) : 1) * few * Math.max(.15, 1 - .22 * pk(S, 'groom')) * (action === 'roam' || (action === 'breed' && S.perks.groom) ? .4 : 1) * (cx.ticks || 1) * clamp(Y.pop / 14, KN.crowd, 1); // ticks need a crowd
          if (form(S, 'symb')) n = 0;
          if (!n) continue;
          n *= noise(); R.parasites += n; take(b, n); continue;
        }
        if (a.id === big) n = Y.pop * strike(S, a, action, env);
        const herd = Y.pop >= 15 ? Math.max(.4, 1 - .16 * pk(S, 'herd')) : 1;
        n *= herd * Math.max(.4, 1 - .12 * pk(S, 'alarm')) * Math.max(.4, 1 - .1 * pk(S, 'seeds')) * (a.id === big ? 1 : (!S.tier ? .75 : big >= 0 ? KN.surge : S.turn - Math.max(S.struck || 0, S.quiet || 0) > KN.gapH ? KN.graze0 : rest(S, KN.calm)) * (action === 'hide' ? has(S, 'medusa') ? KN.gaze : .7 : 1)) * cover * few * (cx.hunt || 1) * (gx.hunt ?? 1) * dx('hunt');
        if (form(S, 'wind') && action === 'roam') n *= .5;
        for (const f in GUARD) if (form(S, f) && !(f === 'garden' && action === 'roam')) n *= GUARD[f];
        if (has(S, 'unicorn') && Y.pop > KN.few) n *= KN.horn;
        if (has(S, 'dragon') && fed) n *= KN.smoke;
        if (has(S, 'treant') && env.phase >= 2) n *= KN.bark;
        if ((action === 'hide' || action === 'breed') && tide(S) < 0) n *= KN.dune;
        if (action === 'feed' && bins(S) > 3) n *= KN.crowdB;
        if (has(S, 'stampede') && action === 'roam' && Y.pop >= 15) n *= .5;
        if (a.friend || S.away > S.turn || S.truce?.id === a.id || (a.id === big && has(S, 'unicorn') && Y.pop <= KN.few) || (S.perks.alarm && S.hunt?.at === S.turn + 1)) n = 0; // the alarm is out: all are under cover before the strike
        if (trial && a.id !== big && a.kind !== 'para' && b.kind === 'you') n = 0; else if (S.starved === S.turn && a.id !== big && a.kind !== 'para' && b.kind === 'you') n *= KN.starved; // nobody hunts you on the day of the hard time itself, and all are hungry the turn after
        if (a.id === big && n > 0) { if (!S.tier || S.tut) n = Math.max(n, Y.pop * KN.tenth0); else if (!right) n = Math.max(n * KN.miss, Y.pop * KN['wrong' + S.tier]); else { const w = wise(S, action) ? Y.pop * KN['wise' + S.tier] : 0, m = Math.max(n * KN.ease, Y.pop * least(S)); n = Math.max(m * depth(S) * (scout ? KN.scout : 1), w); bare9 = Math.max(m, w) / n; } } // the right answer costs the slowest, a wrong one half of you or more. bare9: what it would be without mastery
        n *= noise();
        if (n > .02) R.eatenBy.push({ id: a.id, name: a.name, n });
        if (form(S, 'jugger')) take(a, a.pop * .25 * Math.min(1, n * 3));
        if (form(S, 'venom')) take(a, n);
      } else if (a.kind !== 'herb' && a.kind !== 'bug' && b.kind !== 'plant') carrion += n * worth(b);
      if (a.kind === 'para') itch[b.id] = (itch[b.id] || 0) + n;
      take(b, n);
    }
  }
  for (const id in itch) if (itch[id] < KN.itch * S.sp.find(s => s.id === +id).pop) delete itch[id]; Object.defineProperty(R, 'itch', { value: itch }); // whom the parasites bit hard, { id: how many }: only for the screen, so it is not saved
  /* fairness: hunters and parasites together can never take more than 50% in a turn, or 65% when a pack hunt lands */
  { const most = Y.pop * KN.tick; if (R.parasites > most) { loss.set(Y, loss.get(Y) - R.parasites + most); R.parasites = most; } } // ticks weaken a herd, they do not wipe it out
  if (S.turn < 6) { const h = R.eatenBy.reduce((n, e) => n + e.n, 0), most = Y.pop * (action === 'hide' ? .2 : 1 / 3); if (h > most) { loss.set(Y, loss.get(Y) - h + most); for (const e of R.eatenBy) e.n *= most / h; } } // the first strikes teach, they do not end the run
  const suited = right && Math.round(Y.pop) >= KN.some, hunted = R.eatenBy.reduce((n, e) => n + e.n, 0), cap = Y.pop * (big < 0 ? KN.cap0 : !S.tier ? .65 : suited ? wise(S, action) ? KN['wise' + S.tier] : Y.pop >= KN.many ? KN['half' + S.tier] : KN.halfS : KN.cap) * (suited ? depth(S) : 1), tot = hunted + R.parasites;
  if (tot > cap) { const k = cap / tot; for (const e of R.eatenBy) e.n *= k; R.parasites *= k; loss.set(Y, cap); }
  { const e = R.eatenBy.find(e => e.id === big), d = depth(S); if (e && d < 1 && S.struck) { const f = tot > cap ? cap / tot : 1, raw = e.n / f, most = cap / (suited ? d : 1), t9 = tot + raw * (bare9 - 1); R.spared = Math.max(0, raw * bare9 * Math.min(1, most / t9) - e.n); } } // heads mastery saved in this strike

  /* the first pack of a run can be met: the best answer costs a tenth of you at most */
  if (big >= 0 && !S.struck && !S.tut && suits(S, big, env).includes(action)) { const e = R.eatenBy.find(e => e.id === big), top = Math.max(1, Y.pop * KN.first9); if (e && e.n > top) { loss.set(Y, loss.get(Y) - e.n + top); e.n = top; } }

  /* you feed */
  const t = Y.t, ab = abil(S, Y), f = forage(S, Y, env, t);
  let rate = { feed: KN.feed * (1 + .22 * pk(S, 'gorge')), breed: KN.breed, hide: KN.hide * (1 + .3 * pk(S, 'ambush')), roam: KN.roam }[action];
  if (action === 'hide' && form(S, 'ghost')) rate = KN.veilF;
  if (action === 'roam' && form(S, 'wind')) rate = 1.65;
  const thin = S.diet !== 'carn' && grazed(S) < .5, fresh = thin && action === 'roam'; if (fresh) { rate = Math.max(rate, KN.feed); for (const p of f.parts) if (p[0].kind === 'plant') { f.F += p[1]; p[1] *= 2; } } // eaten bare here, green over there
  rate *= stale * mul(S, env.phase >= 2 ? 'dusk' : 'day') * (action === 'feed' ? mul(S, 'feed') : 1);
  rate *= dx('food') * (led && action === 'feed' ? KN.ledF : 1);
  if (env.phase >= 2) rate *= 1 + .3 * pk(S, 'night');
  { const w = action === 'feed' || action === 'roam' ? tide(S) : 0; if (w > 0) rate *= KN.shoal; else if (w && !swims(S)) rate *= KN.flood; }
  if (action === 'feed') { if (bins(S) >= 0) rate *= BINS[bins(S)]; if (nuts(S) >= 0) rate *= nutty(nuts(S), 'feed'); }
  if (pk(S, 'web')) rate *= 1 + .015 * pk(S, 'web') * S.sp.filter(s => s.pop > 1).length;
  const wants = Y.pop * 1.35, sat = f.F / (f.F + wants * YOU[S.diet].half);
  let gained = 0, kills = 0;
  for (const [b, v] of f.parts) {
    let n = wants * rate * sat * YOU[S.diet].eff * v / f.F, k = 1;
    if (b.kind === 'plant') { k *= 1 + .16 * pk(S, 'chew'); if (form(S, 'garden') && action !== 'roam') k *= 1.6; }
    else { if (Y.pop >= 10) k *= 1 + .22 * pk(S, 'pack'); if (form(S, 'apex')) k *= 2; if (has(S, 'dragon')) k *= KN.roast; if (has(S, 'kraken')) k *= KN.arms; if (ab.crack >= 1 && b.t.armor >= SHELL) k *= KN.meat; }
    const got = n * k; gained += got;
    const eaten = b.kind === 'plant' ? Math.min(n / worth(b) * KN.graze, b.pop * .5) : Math.min(n / worth(b), b.pop * .35);
    if (b.kind !== 'plant') kills += eaten * (b.kind === 'bug' ? .3 : 1);
    if (eaten > .05) R.ate.push({ id: b.id, name: b.name, kind: b.kind, n: eaten, food: got });
    if (!fresh || b.kind !== 'plant') take(b, eaten);
  }
  if (pk(S, 'scav')) gained += Math.min(carrion * .2 * pk(S, 'scav'), Y.pop * .5);
  if (house) gained = 0;
  gained *= noise() * KN.ageF ** (S.age || 0); gained += Y.pop * ((cx.food || 0) + (gx.food || 0) + (gx.nut || 0) * Math.max(0, nuts(S)));
  const eatPer = (abil(S, Y).fly ? KN.wing : 1) * (.72 + S.up * .013 + t.size * .035 + Math.max(0, t.armor - 4) * KN.eat + (S.sculpt || 0) * KN.sculpt) * mul(S, 'eat') * dx('eat') * Math.max(.5, 1 - .09 * pk(S, 'thrift'));
  if (action === 'feed' && bins(S) === 5) S.feast = Math.max(S.feast || 0, S.turn + 5); // a feast keeps
  R.gained = gained; R.need = has(S, 'treant') && env.phase < 2 ? 0 : Y.pop * eatPer * (house ? KN.shut : 1) * (big >= 0 && S.tier && S.struck && !S.tut ? KN.sweat : 1); // fear and flight cost strength
  if (action === 'hide' && S.perks.store && S.cache > R.need * .5) { S.cache -= R.need * .5; R.need = 0; } // below ground with the stores: half a turn of them is enough
  if (gx.keep) { R.left = S.food * (1 - gx.keep); S.food -= R.left; }
  S.food += gained - R.need;
  R.stash = 0;
  if (env.phase >= 2 && S.food > 0) { const th = S.sp.filter(s => s.raid && s.pop > 1); if (th.length) { const n = S.food * .15; S.food -= n; R.raid = n; if (n >= 3 && !dry) ev.push({ type: 'bad', text: `<b>${th[0].name}</b> stole ${Math.round(n)} of your food. Buried food is safe.` }); } }
  if (S.food < 0 && S.cache > 0) { const n = Math.min(S.cache, -S.food); S.cache -= n; S.food += n; R.stash = -n; }
  if (S.food < 0) { R.hunger = house ? 0 : Math.min(Y.pop * KN.starve * (1 + KN.ageH * (S.age || 0)), -S.food * .55 / (1 + .5 * pk(S, 'store'))); S.food = 0; }

  /* weather on you */
  const ex = form(S, 'weather') ? 0 : exposure(t, env.temp), rawEx = exposure(blank(), env.temp);
  const wet = water(S) < 0 ? -1 : gx.wet ? WATER : action === 'breed' && spell(S) ? WATER - 1 : drink(S, action); if (wet >= 0) { R.water = wet; R.thirst = wet || house ? 0 : Y.pop * KN.thirst; if (R.thirst >= .5) ev.push({ type: 'bad', text: `<b>No water.</b> ${Math.round(R.thirst)} lost to thirst. <b>Roam</b> finds the waterhole.` }); }
  if (slid) { R.slide = slid; R.buried = slid > 1 && action !== 'hide' && !ab.fly ? Y.pop * KN.bury : 0; ev.push({ type: R.buried ? 'bad' : 'good', slide: slid, text: `<b>${slid > 1 ? 'The slope gave way' : 'You set the slope off'}.</b> ${pack ? `${pack.name} was under it: no strike.` : `One in ${Math.round(1 / KN.slip)} of the others is under it.`}` }); }
  const bare = Math.min(Y.pop * .3, Y.pop * (.026 * ex + env.hurt) * Math.max(.2, 1 - .45 * pk(S, 'burrow')) * (action === 'hide' ? .4 : 1)) * noise();
  R.storm = env.hurt && !house ? bare * env.hurt / (.026 * ex + env.hurt) : 0; R.flood = house ? 0 : Y.pop * ((cx.lose || 0) + ((action === 'feed' || action === 'roam') && tide(S) < 0 && !swims(S) && !ab.fly && !S.tut ? KN.drown : 0)); R.crush = Y.pop * (gx.crush || 0); if (R.storm) R.sky = S.weather?.id || ''; // counted in exposure, and by name
  R.exposure = bare + R.flood + R.crush + (R.buried || 0) + (R.thirst || 0); if (house) R.exposure = 0;

  /* young */
  const brood = action === 'breed' || du.some(d => d.brood) || (action === 'hide' && has(S, 'pouch')), costPer = form(S, 'swarm') ? 0 : (has(S, 'pharaoh') && action === 'breed' ? KN.price : 1) * (1.15 + t.size * .05) * (action === 'breed' ? Math.max(.2, 1 - .3 * pk(S, 'nursery')) : 1);
  const room = clamp(1.15 - Y.pop / (KN.room + KN.roomL * S.level), .1, 1);
  let births = Y.pop * (S.tier ? KN.birth : .118) * (1 + KN.lvb * S.level) * Math.max(.3, 1 + KN.fert * t.fert) * (1 + .1 * pk(S, 'litters')) * (1 + .06 * pk(S, 'groom')) * (form(S, 'symb') ? 1 + KN.bless : 1) * (brood ? KN.brd * (has(S, 'siren') ? 1.2 : stale) * (action === 'breed' ? 1 + .14 * pk(S, 'nursery') : 1) : action === 'hide' ? (ab.den ? KN.den * stale : .75) : KN.idle) * room;
  births *= KN.lard + (1.56 - KN.lard) / 3 * Math.min(3, S.food / Math.max(1, Y.pop)); // full larders, big litters
  if (longest(S)) births *= KN.longY;
  if (action === 'breed' && nuts(S) >= 0) births *= nutty(nuts(S));
  if (wet > 2) births *= KN.moist;
  if (action === 'breed' && S.biome !== 'forest' && !S.grand && !S.tut) births *= spell(S) ? KN.spell : KN.dull;
  if (form(S, 'weather') && rawEx > 1) births *= 2;
  if (Y.pop < 4.5) births *= KN.mate; // too few to find a mate: a lost run ends soon
  if (led) births *= { breed: KN.ledB, hide: KN.ledH }[action] || 1;
  births = Math.max(0, births) * KN.ageB ** (S.age || 0) * mul(S, 'young') * (has(S, 'phoenix') && !S.ash && !fed ? KN.ash : 1) * (cx.young || 1) * (gx.young || 1) * (house ? 0 : 1) * noise();
  if (costPer) births = Math.min(births, Math.max(S.food / costPer, births * KN.lean));
  S.food = Math.max(0, S.food - births * costPer); R.born = births;
  if (cx.join) { births += Y.pop * cx.join; R.born += Y.pop * cx.join; }
  if (ab.fly) { births *= .92; } // eggs have to be light
  for (const d of du) if (d.join) { const n = Y.pop * d.join * room; births += n; R.born += n; }
  if (du.some(d => d.prey)) { const n = Math.min(kills * 3, Y.pop * .25); births += n; R.born += n / (ab.fly ? .92 : 1); }
  if (has(S, 'vampire') && env.phase >= 2) { const n = Math.min(kills * KN.vamp, Y.pop * .15); births += n; R.born += n / (ab.fly ? .92 : 1); }
  if (ab.hoard) { S.cache *= has(S, 'granary') ? 1.08 : .96; const spare = Math.max(0, S.food - foodCap(S)) + (action === 'feed' ? gained * .2 : 0), n = Math.min(spare, Math.max(0, Y.pop * (has(S, 'granary') ? 5 : 2.5) - S.cache)); if (n > 0) { S.cache += n; R.stash += n; } }
  if (!house && !S.tut && S.turn && S.food + S.cache < Y.pop * .25) { R.bare = Y.pop * KN.bare; R.hunger += R.bare; if (!dry && R.bare >= .5) ev.push({ type: 'bad', text: `<b>The larder is bare.</b> ${Math.round(R.bare)} left to look for food.` }); } // a bare larder: some leave to look for food
  if (trial) { const h = trial.by ? trial : hard(S), n = Math.round(Y.pop) * HARD.eat; /* ready as the turn began, or made ready by it */ R.hard = { won: !!h.by, by: h.by, lost: 0, joined: 0 };
    if (h.by) { R.hard.joined = Y.pop * KN.kinJ; births += R.hard.joined; R.born += R.hard.joined / (ab.fly ? .92 : 1); if (h.by === 'larder') { const e = Math.min(S.food, n); S.food -= e; S.cache = Math.max(0, S.cache - (n - e)); } }
    else { R.hard.lost = Math.min(Y.pop, Y.pop * KN.hardK + KN.hardN); R.exposure += R.hard.lost; } }
  if (has(S, 'pharaoh')) { R.tomb = KN.tomb * (R.eatenBy.reduce((n, e) => n + e.n, 0) + R.parasites + R.hunger + R.exposure); S.food += R.tomb; }
  if (has(S, 'dragon') && action === 'feed') for (const s of S.sp) if (s.kind === 'plant') take(s, s.pop * .2);
  S.food = Math.min(S.food, foodCap(S)); if (S.tier && !S.tut) { const more = S.food - R.need / (big >= 0 && S.struck ? KN.sweat : 1) * KN.keep; if (more > 0 && R.need) { R.rot = more / 2; S.food -= R.rot; if (!dry && R.rot >= 3) ev.push({ type: 'bad', text: `<b>Too much to keep.</b> ${Math.round(R.rot)} food spoiled.` }); } } /* more than KN.keep turns of it do not keep */ R.food = S.food; R.cache = S.cache;

  /* apply */
  for (const s of S.sp) {
    if (s.kind === 'you' || s.pop <= 0) continue;
    const l = loss.get(s) || 0;
    if (s.kind === 'plant') {
      const was = s.pop - l, K = s.base * 2.1, seeds = 1 + .25 * pk(S, 'seeds'), help = 1 + .12 * S.sp.filter(x => x.helps && x.pop > 10).length;
      s.pop += (.46 * (1 + .05 * s.t.fert) * s.pop * (1 - s.pop / K) + 1.2) * env.grow * seeds * help - l - s.pop * env.burn;
      if (s.refill) s.pop = env.phase === 3 ? Math.max(s.pop, s.base * KN.bin) : Math.min(s.pop, was + s.base * KN.bin0); // the bins are filled by dawn
      s.pop = Math.max(form(S, 'garden') ? s.base * .4 : s.base * .1, s.pop);
    } else {
      const crowd = s.pop / (s.base * (s.kind === 'carn' ? 1.7 * (1 + Math.max(0, Y.pop - 14) * KN.follow) : 2)), hurt = exposure(s.t, env.temp) * .02 + env.hurt * .5 + env.burn * .4;
      let d = RATE[s.kind] * (1 + .05 * s.t.fert) * ((grown.get(s) || 0) / .5 - .75 - .6 * crowd);
      if (s.kind === 'carn' && form(S, 'symb')) d -= .12;
      s.pop += s.pop * (clamp(d, -.22, .24) - hurt) - Math.min(l, s.pop * .4);
      const floor = s.alien || s.invasive ? 0 : s.base * (s.kind === 'carn' ? .35 + .5 * S.turn / S.max + KN.draw * Math.max(0, Y.pop - 14) : .2);
      if (s.pop < floor) s.pop += (floor - s.pop) * .35; // stragglers wander in from beyond the frame
      if ((s.alien || s.invasive) && !dry && S.turn - s.born > 2 && s.pop < s.base * .3) { s.pop = 0; s.gone = S.turn; ev.push({ type: 'repelled', id: s.id, name: s.name }); S.queue.push({ q: 'level', why: `${s.name} is gone for good`, rar: 2 }); (S.beaten ||= []).push(s.name); }
      else if (s.pop < s.base * .06 && !dry) { s.pop = 0; s.gone = S.turn; ev.push({ type: 'extinct', id: s.id, name: s.name, by: kills && R.ate.some(x => x.id === s.id) }); }
    }
  }
  const huntedFinal = R.eatenBy.reduce((n, e) => n + e.n, 0);
  if (suited) { const own = R.hunger + R.exposure, k = own && clamp((cap - huntedFinal - R.parasites) / own, 0, 1); if (k < 1) { R.hunger *= k; R.exposure *= k; } } // for the best answer the cap holds for everything, hunger and weather too
  Y.pop = Math.max(0, Y.pop + births - huntedFinal - R.parasites - R.hunger - R.exposure);
  if (heads(S) < 2 && has(S, 'phoenix') && !S.ash) { S.ash = 1; Y.pop = 8; S.food = Math.max(S.food, 16); S.quiet = S.turn + 5; S.hunt = big < 0 ? null : S.hunt; R.rise = 1; R.food = S.food; ev.push({ type: 'good', rise: 1, text: '<b>Out of the ashes, eight of you.</b> Once is all there is.' }); }
  if (dare(S, 'small') && Y.pop > DARES.small.most) { const n = Math.round(Y.pop) - DARES.small.most; Y.pop = DARES.small.most; if (n) ev.push({ type: 'calm', text: `<b>${n}</b> ${n > 1 ? 'move' : 'moves'} on: ${DARES.small.most} is all you dared.` }); }
  R.to = Y.pop; R.hunted = huntedFinal; R.kills = kills;

  /* evolution points */
  let xp = KN.xp0 + Math.min(3, Y.pop * .045) + dominion(S) * 4 + (cx.xp || 0) + (gx.xp || 0);
  if (S.diet === 'carn') xp += Math.min(2.4, kills * .3);
  if (action === 'roam' && !du.some(d => d.slow)) xp += KN.xpr * (led ? KN.ledX : 1) * stale * (1 + .35 * pk(S, 'wander'));
  if (big >= 0 && learns(S)) { if (wise(S, action)) R.wise = 1; if (Math.round(R.from) >= KN.reign) { xp += R.reign = KN.reignX; S.wise = [...(S.wise || []).filter(a => a !== action), action].slice(-2); } else if (Math.round(R.from) < KN.reignLow) S.wise = []; }
  if (big >= 0) { const h = S.sp.find(s => s.id === big), n = R.eatenBy.find(e => e.id === big)?.n || 0; R.hunt = { id: big, name: h.name, n, foiled: n <= Math.max(1, R.from * .13, right ? R.from * least(S) * 1.15 : 0) }; { const p = n / Math.max(1, R.from); R.hunt.how = R.hunt.foiled && p <= .42 ? 'beaten' : p <= .5 ? 'softened' : 'hit'; } /* foiled is what the rules reward; how is what words and picture say, by the share really lost */
    if (has(S, 'hedgehog')) h.pop *= .5;
    if (has(S, 'stubbed')) { S.mut = S.mut.filter(m => m !== 'stubbed'); S.lost = 'tail'; S.parts = { ...S.parts, tail: 'stub' }; sync(S); R.hunt.tail = 1; }
    if (R.hunt.foiled) { if (action === 'feed') h.pop *= .65; else if (action !== 'breed') xp += 5; } }
  if (has(S, 'medusa')) { S.stone = R.eatenBy.filter(e => e.n >= .5).sort((a, b) => b.n - a.n).slice(0, 1).map(e => e.id); if (S.stone.length) R.stone = S.stone; }
  xp *= 1 + .16 * pk(S, 'kin'); R.xp = xp; S.xp += xp;
  R.dom = dominion(S);
  if (dry) return R;

  /* bookkeeping only for real turns */
  if (R.spared >= .5 && S.did) { if (!S.did.spared) R.saved9 = Math.max(1, Math.round(R.spared)); S.did.spared = (S.did.spared || 0) + R.spared; }
  S.deaths.hunted += huntedFinal; S.deaths.parasites += R.parasites; S.deaths.exposure += R.exposure; S.deaths.hunger += R.hunger;
  for (const e of R.eatenBy) S.by[e.name] = (S.by[e.name] || 0) + e.n;
  if (R.hunt?.how === 'beaten') { if (S.did) S.did.beat = (S.did.beat || 0) + 1; if (S.nem && !S.nem.done && S.sp.find(s => s.id === R.hunt.id)?.grudge && (S.nem.beat = (S.nem.beat || 0) + 1) < KN.score) { R.half = 1; ev.push({ type: 'good', text: `<b>Half a score settled.</b> Beat ${S.nem.name} once more, and it is done.` }); }
    else if (S.nem && !S.nem.done && S.nem.beat >= KN.score) { S.nem.done = R.settled = 1; S.queue.push({ q: 'level', why: `${S.nem.name} will not forget this`, rar: 1 }); ev.push({ type: 'good', text: `<b>An old score is settled.</b> ${S.nem.name} remembered ${S.nem.by}, and lost.` }); } }
  if (S.did) { tally(S.did, action, env.phase < 2, R.hunt); if (S.food < Y.pop * .5) S.did.lean = (S.did.lean || 0) + 1; if (beat?.length && !R.hunt.foiled && R.hunt.n > (S.did.miss?.n || 1.5)) S.did.miss = { name: R.hunt.name, n: R.hunt.n, act: beat.sort((a, b) => a === 'breed' ? 1 : b === 'breed' ? -1 : 0)[0] }; }
  S.born += births; S.kills += kills; S.peak = Math.max(S.peak, R.dom); S.peakPop = Math.max(S.peakPop, Y.pop);
  { const n = nuts(S); if (n >= 0) { S.nuts = action === 'breed' || action === 'feed' || gx.nut ? 0 : n >= NUTS ? 0 : n + 1; if (n >= NUTS && !S.nuts && action !== 'breed' && action !== 'feed' && !gx.nut) ev.push({ type: 'bad', text: '<b>Thieves in the night:</b> the nuts are gone.' }); } }
  S.turn++; if (wet >= 0) S.water = wet; if (S.biome === 'mountain') S.snow = slid ? 0 : Math.min(SNOW[1], (S.snow || 0) + (S.weather?.id === 'blizzard' ? 2 : 1));
  if (R.hunt) { const name9 = R.hunt.name.replace(/^The /, ''), pack9 = Math.round(R.hunt.n), rest9 = Math.round(R.hunted) - pack9, took9 = `<b>${pack9}</b>${rest9 > 0 ? ` (others took <b>${rest9}</b>)` : ''}`; S.struck = S.turn; S.hunt = null; ev.unshift(R.hunt.tail ? { type: 'good', text: `The <b>${R.hunt.name.replace(/^The /, '')}</b> pack got your tail and nothing else.` } : R.hunt.foiled && R.hunt.how !== 'beaten' ? { type: R.hunt.how === 'hit' ? 'bad' : 'good', text: `The <b>${R.hunt.name.replace(/^The /, '')}</b> pack took ${took9}${R.hunt.how === 'hit' ? ', most of you' : ', and it could have been worse'}.${{ feed: ' A third of them are gone too.', roam: ' +5 evolution.', hide: ' +5 evolution.' }[action] || ''}` } : R.hunt.foiled ? { type: 'good', text: pack9 ? { feed: `You stood your ground: the <b>${name9}</b> pack got only the slowest, ${took9}, and a third of it is gone.`, roam: `You outran the <b>${name9}</b> pack: it caught only the slowest, ${took9}. +5 evolution.`, hide: `The <b>${name9}</b> pack found only the slowest, ${took9}. +5 evolution.`, breed: `The <b>${name9}</b> pack got only the slowest, ${took9}.` }[action] : { feed: `You stood your ground and broke the <b>${name9}</b> pack. A third of them are gone.`, roam: `You left the <b>${name9}</b> pack behind. +5 evolution.`, hide: `The <b>${name9}</b> pack never found you. +5 evolution.`, breed: `The <b>${name9}</b> pack went home hungry.` }[action] } : { type: 'bad', text: `The <b>${R.hunt.name.replace(/^The /, '')}</b> hunt took ${took9} of you.` }); if (rest9 > 0 && !pack9 && !R.hunt.tail) ev[0].text += ` Other hunters took <b>${rest9}</b>.`; if (R.reign) ev[0].text += ` Many of you, so <b>+${R.reign} evolution</b>, and they remember your ${ACTIONS[action]?.name || action[0].toUpperCase() + action.slice(1)}.`; }
  if (took && ch.plants) for (const p of S.sp) if (p.kind === 'plant') p.pop *= ch.plants;
  if (here && gx.prize && heads(S) > 1) S.queue.push({ q: 'level', why: 'You stood your ground against Old Galleon', rar: gx.prize });
  dues(S, ev);
  stalk(S, ev);
  wait(S); luck(S, took, ev);
  if (S.diet !== 'carn') { const g = grazed(S), low = g < .5; if (low && !S.bare) ev.unshift({ type: 'bad', text: '<b>The plants are eaten thin.</b> Food will run short.' + (has(S, 'snail') ? '' : ' Roam finds fresh ground.') }); S.bare = low || (!!S.bare && g < .6); }
  if (S.fallow > 0) S.fallow--;
  if (S.contest > 0 && --S.contest === 0) {
    if (heads(S) >= 10) { S.queue.push({ q: 'level', why: 'You held the contested ground', rar: 2 }); ev.push({ type: 'good', text: 'You held the contested ground. An Epic upgrade is yours.' }); }
    else ev.push({ type: 'bad', text: 'Too few of you were left to hold the contested ground.' });
  }
  if (S.weather && --S.weather.left <= 0) S.weather = null;
  if (S.next && S.turn >= S.next.at) { S.weather = { id: S.next.id, left: S.next.len }; S.next = null; S.nextWeather = S.turn + S.weather.left + Math.max(0, 3 - (S.age || 0)) + Math.floor(rnd(S) * 3); ev.push({ type: 'weather', id: S.weather.id }); }
  if (!S.next && !S.weather && S.turn >= S.nextWeather - 2) {
    const ids = BIOMES[S.biome].weather.filter(x => x !== S.lastW); const id = pick(S, ids); S.lastW = id;
    S.next = { id, at: S.turn + 3, len: 2 + (rnd(S) < .4 ? 1 : 0) };
  }
  for (const s of S.sp) { s.hist.push(Math.round(s.pop * 10) / 10); if (s.hist.length > 60) s.hist.shift(); }

  chronicle(S, R, ev);
  if (heads(S) < 2) { S.over = 'extinct'; if (eve) { const to = a => forecast(eve, a).to, k = Object.keys(ACTIONS).filter(a => a !== action && !banned(eve, a)).map(a => [a, to(a)]).sort((a, b) => b[1] - a[1])[0]; if (k && k[1] >= 2 && k[1] >= to(action) + 1) S.did.end = { act: k[0], to: Math.floor(k[1]), of: heads(eve) }; } return R; }
  if (S.turn >= S.max) { if (!S.deep) { S.over = 'won'; return R; } age(S, ev); }

  S.low = heads(S) < 10 ? (S.low || 0) + 1 : 0;
  if (S.band && S.turn >= S.band.at) { const n = S.band.n, won = heads(S) >= n; S.band = null; if (won) { S.queue.push({ q: 'level', why: 'The lost ones stayed', rar: 2 }); ev.push({ type: 'good', text: '<b>They stayed.</b> You are one herd again. An Epic upgrade is yours.' }); (R.marks ||= []).push(['They stayed', `${heads(S)} alive`]); tell(S, 8, 'band', 'Took in the lost ones, and became one herd'); }
    else { const l = Y.pop / 2; Y.pop -= l; S.deaths.wager += l; ev.push({ type: 'bad', text: `<b>Too few.</b> The lost ones move on, and take some of yours: <b>−${Math.round(l)}</b>.` }); tell(S, 8, 'band', 'Took in the lost ones, and could not keep them'); if (heads(S) < 2) { S.over = 'extinct'; return R; } } }
  if (R.hard) { S.starved = S.turn; const H = HARD[S.biome]; ev.push(R.hard.won ? { type: 'good', hard: 1, text: `<b>${H.won}</b> ${R.hard.by === 'larder' ? 'The larder fed you all' : `Your ${TRAITS[H.k][0]} carried you`}: <b>+${Math.round(R.hard.joined)}</b> join you.` } : { type: 'bad', hard: 1, text: `<b>${H.lost}</b> <b>−${Math.round(R.hard.lost)}</b>.` }); if (R.hard.won) S.queue.push({ q: 'level', why: `${H.name} is behind you`, rar: 2 }); (R.marks ||= []).push([H.name, R.hard.won ? 'You were ready' : `${heads(S)} left`]); tell(S, 8.5, R.hard.won ? 'stand' : 'hard', R.hard.won ? `${H.name}, and they were ready` : `${H.name} took most of them`); S.hard = S.tier > 1 && S.hard.n < 2 ? { at: S.turn + 7, n: S.hard.n + 1 } : null; }
  if (S.tier && !S.tut && !S.grand && !S.deep && S.hard === undefined && S.turn === Math.round(S.max * .65)) { S.hard = { at: S.turn + 7, n: 1 }; if (S.great && S.great.at >= S.hard.at - 1 && S.great.at <= S.hard.at + 1) S.hard.at = S.great.at + 2; ev.push({ type: 'omen', hard: 1, at: S.hard.at, text: HARD[S.biome].name }); }
  if (S.vigil && S.turn >= S.vigil) { S.vigil = 0; Y.pop += 5; const h = S.sp.filter(s => s.kind === 'carn' && s.pop > 1).sort((a, b) => b.pop * b.t.bite - a.pop * a.t.bite)[0]; if (h) h.pop /= 2; ev.push({ type: 'good', text: `<b>They held.</b> Strangers join those who would not run: <b>+5</b>.${h ? ` <b>${h.name}</b> loses half its numbers.` : ''}` }); (R.marks ||= []).push(['They held', `${heads(S)} alive`]); tell(S, 9, 'stand', 'Stood their ground when only a few were left, and held'); }
  if (S.grand && S.turn >= S.max - 16 && S.turn < S.max - 4 && S.turn % 4 === 0 && strangers(S).length) S.queue.push({ q: 'kin' });
  if (heads(S) <= KN.last && !S.stand && !S.tut && S.turn < S.max - 4) { S.stand = S.turn; S.queue.push({ q: 'stand' }); }
  if (heads(S) <= 6 && !S.brink) { S.brink = S.turn; S.queue.push({ q: 'level', why: 'Down to a handful, and changed by it', rar: KN.brink }); ev.push({ type: 'good', text: 'So few are left that every survivor counts. <b>An Epic upgrade, once a run.</b>' }); }
  evolve(S, ev);
  if (S.events.length) { const [t0, key] = S.events[0]; if (S.turn === t0 - 3) ev.push({ type: 'omen', text: EVENTS[key].warn, at: t0 }); if (S.turn >= t0) { S.events.shift(); if (!S.sp.some(s => s.name === EVENTS[key].sp.name && s.pop > 0)) { const s = addSp(S, clone(EVENTS[key].sp), TIERS[S.tier].boost); S.queue.push({ q: 'event', key, id: s.id }); } } }
  for (const m of [.25, .4, .55]) if (R.dom >= m && !S.miles.includes(m)) { S.miles.push(m); S.queue.push({ q: 'level', why: `You hold ${Math.round(m * 100)}% of the biome`, rar: m > .5 ? 2 : 1 }); }
  while (S.xp >= need(S)) { S.xp -= need(S); S.level++; S.queue.push(S.owed > 0 ? { q: 'level', why: `Your dare pays: ${S.owed > 2 ? 'Epic' : 'Rare or better'}`, rar: S.owed-- > 2 ? 2 : 1 } : { q: 'level' }); }
  if (S.arrivals.length && S.turn >= S.arrivals[0]) { S.arrivals.shift(); S.queue.push({ q: 'arrive', n: 2 - S.arrivals.length }); }
  else if (S.tier && !S.tut && S.low >= 5 && S.turn >= 12 && S.turn < S.max - 8 && !S.seen.includes('band') && !S.vigil && !(S.away > S.turn)) { S.seen.push('band'); S.nextWager = S.turn + 6; S.queue.push({ q: 'wager', id: 'band' }); }
  else if (S.turn >= Math.max(S.nextWager, S.known ? 8 : 0) /* a first run learns its actions first */ && S.turn < S.max - 4) { S.nextWager = S.turn + 6; const w = drawWager(S); if (w) S.queue.push({ q: 'wager', id: w }); }
  return R;
}
/* What a thoughtful player weighs up, on a scale where 1 is about a tenth of the herd */
const value = (S, a) => { if (banned(S, a)) return -99; const r = forecast(S, a); return Math.log(Math.max(.5, r.to)) * 10 + Math.min(r.food / Math.max(1, r.to), 1.5) * 3.2 + r.xp * .22; };
/* Chances come and go. A new one is only laid out if taking it is a close call against the best of the other actions */
/* Deep time: past the last stage every 8 turns are an age, and each is worse than the one before */
const LEARN = [['bite', 'Bite'], ['speed', 'Speed'], ['sense', 'Senses']], LATE = ['kraquila', 'bindweasel', 'mantoth', 'visitor', 'pavobear', 'glimmer', 'scorvulture', 'rabbage', 'taxigator', 'coralligator'];
function age(S, ev) {
  S.age = (S.age || 0) + 1; S.max += 8; const [k, n] = LEARN[(S.age - 1) % 3]; for (const s of S.sp) if (s.kind === 'carn') s.t[k]++;
  S.events.push([S.turn + 3, LATE[(S.seed % 10 + S.age) % 10]]); S.events.sort((a, b) => a[0] - b[0]);
  ev.unshift({ type: 'bad', age: S.age, text: `<b>Age ${S.age} of deep time.</b> Every hunter gains 1 ${n}, and they take half as much again. Food is 15% scarcer, litters 7% smaller.` });
}
/* How a challenge stands: { have, need, most, lost, done }. lost: it cannot be won any more in this run. done only once the run is won. */
/* a goal that a dare of this run gives away, or that they make impossible, is not one */
const freed = (S, q) => !!S.dares && ((!!q.is && S.dares.some(k => DARES[k]?.frees === q.is)) || (!!q.not && q.not.every(k => dare(S, k))));
/* Darwin's commission: the one he waits for, or null; and whether this run's animal is it */
const asked = M => Object.keys(M.medals || {}).filter(k => M.medals[k]).length < COMMISSION.from ? null : COMMISSION.list.find(q => !M.asked?.[q.id]) || null;
const isIt = (S, q) => { const Y = me(S), a = abil(S, Y); return !!S.did && S.turn >= COMMISSION.turns && !freed(S, q) && (!q.can || !!a[q.can]) && (!q.cannot || !a[q.cannot]) && (!q.diet || S.diet === q.diet) && !!q.v(S, Y.t); };
function trial(S, id) {
  const q = TRIALS[id]; if (!S.did || S.first !== q.of || freed(S, q)) return null;
  const have = q.v(S), cap = q.most !== undefined, lost = S.deep || S.tier < q.tier || (q.in && S.biome !== q.in) || (cap && have > q.most) || S.over === 'extinct';
  return { have, need: cap ? q.most : q.least, most: cap, lost: !!lost, done: !lost && S.over === 'won' && (cap || have >= q.least) };
}
/* the fusions a lineage has been: { have, of, coats: earned, next: { at, name, c } or null } */
const fusions = M => { const have = Object.keys(M.fused || {}).filter(id => FUSE[id]).length; return { have, of: Object.keys(FUSE).length, coats: ALBUM.filter(a => a.at <= have), next: ALBUM.find(a => a.at > have) || null }; };
/* the one thing that would have helped most in a run that was lost: { id, text }. The largest toll decides, as in the headline, then the best answer to exactly that; null: the page has a word for the cause itself */
function lesson(S) {
  if (S.over === 'extinct' && S.stood === 'walk' && me(S).pop <= 0 && !(S.turn > S.stand)) return { id: 'walk', text: 'You bet everything on the long walk, and lost. It was your last card: the turns before it, when you fell from many to few, are where the run went.' };
  const d = S.did, n = d?.lean || 0; if (!d || S.over !== 'extinct') return null; const q = d.miss, D = S.deaths, most = Math.max(...Object.values(D)), larder = { id: 'larder', text: `Your larder was nearly empty on ${n} of ${S.turn} turns, and hungry parents have half as many young. ${S.act === 'feed' ? 'Fill it early, while the herd is small.' : 'Feed before it runs dry.'}` };
  if (most > 0 && D.hunted < most) return D.hunger === most && n >= 5 ? larder : null;
  const top = Object.entries(S.by || {}).sort((a, b) => b[1] - a[1])[0], h = most > 0 && top && S.sp.find(s => s.name === top[0] && s.kind !== 'para');
  if (q && q.n >= 4 && q.act !== S.act && (!top || q.name === top[0])) return { id: 'strike', text: `One strike took ${Math.round(q.n)}. ${ACTIONS[q.act].name} would have cost you far less. When a pack strikes, read what holds it.` };
  if (h) { const t = me(S).t, a = ['hide', 'roam', 'feed'].filter(k => !shut(S, k)).map(k => [k, strike(S, h, k, envOf(S, k))]).sort((a, b) => a[1] - b[1])[0]?.[0], k = a === 'feed' ? ['armor', 'bite', 'toxin'].sort((x, y) => t[y] - t[x])[0] : { hide: 'stealth', roam: 'speed' }[a], v = { hide: 'sense', roam: 'speed', feed: 'bite' }[a], N = k => TRAITS[k][0], mine = Math.round(t[k]), its = Math.round(h.t[v]); if (a === S.act) /* they died doing just that: it is no advice */ return { id: 'strike', text: d.end ? `This time <b>${ACTIONS[d.end.act].name}</b> would have kept about ${d.end.to} of your last ${d.end.of}. ${ACTIONS[a].name} could not.` : mine > its ? `No button could save the last few: even ${N(k)} ${mine} against its ${N(v)} ${its} loses some each time. Be many before it comes.` : `No button could save the last few. ${N(k)} ${mine} was too little against its ${N(v)} ${its}: take cards that raise ${N(k)}, early.` }; if (a) return { id: 'strike', text: mine > its ? `Your ${N(k)} ${mine} was above its ${N(v)} ${its}: <b>${ACTIONS[a].name}</b> is the answer when it comes.` : `Your best answer was <b>${ACTIONS[a].name}</b>: ${N(k)} ${mine} against its ${N(v)} ${its}. Raise ${N(k)} above that and it goes hungry.` }; }
  if (S.level >= 4 && !S.forms.length && !fused(S)) return { id: 'plan', text: 'You changed often, but never into a Form. Choose one to grow towards, and take the cards with the flag.' };
  return n >= 5 && n > S.turn * .3 ? larder : null;
}
/* and a word on the cause, where there is no lesson. Never the button they died on */
const tip = (S, cause) => ({ Hunters: 'Be faster than it, or harder to see than its Senses, and it goes hungry.', Parasites: S.act === 'roam' ? 'Immunity keeps them off, and so does a herd that is not crowded.' : 'Immunity, or a turn of Roam, shakes them off.', Weather: 'Fur for cold, scales for heat. You are warned three turns ahead.', Hunger: S.act === 'breed' ? 'Keep a turn of food in store before you have young.' : 'Keep a turn of food in store before you Breed.' })[cause];
/* Today's bounties, drawn once a day into M.board: { key, list: [{ n: marks, biome, tier, how, who, done }] }. Null until a stage II is won */
const opens2 = M => ORDER.flatMap(b => [1, 2].filter(t => M.medals?.[b + (t - 1)]).map(t => [b, t]));
function bounties(M, key) {
  if (!ORDER.some(b => M.medals?.[b + 1])) return null; if (M.board?.key === key) return M.board;
  let h = 2166136261; for (const c of key + 'b') h = Math.imul(h ^ c.charCodeAt(0), 16777619); const g = { rng: h | 0 }; rnd(g);
  const all = opens2(M), hows = Object.keys(BOUNTY.how), whos = Object.keys(BOUNTY.who), used = new Set(), list = [];
  for (const n of [1, 2, 3]) {
    let l = all.filter(([b, t]) => t === (n === 3 ? 2 : 1)); if (!l.length) l = all; const f = l.filter(([b]) => !list.some(q => q.biome === b)), [biome, tier] = pick(g, f.length ? f : l);
    const how = pick(g, hows.filter(k => !used.has(k))); used.add(how); const who = n > 1 ? pick(g, whos.filter(k => !used.has(k))) : ''; used.add(who); list.push({ n, biome, tier, how, who, done: 0 });
  }
  return M.board = { key, list };
}
const bountyFor = (M, key, biome, tier) => { const B = bounties(M, key), i = B ? B.list.findIndex(q => q.biome === biome && q.tier === tier && !q.done) : -1; return i < 0 ? null : { key, i, n: B.list[i].n, how: B.list[i].how, who: B.list[i].who }; };
const bountyText = q => `${BOUNTY.how[q.how].text}${q.who ? `, as ${BOUNTY.who[q.who].name}` : ''}`;
/* How the bounty of this run stands: as trial(), and who: are you the animal it asks for? */
function bounty(S) {
  const b = S.bounty, q = b && BOUNTY.how[b.how], w = b && BOUNTY.who[b.who]; if (!q || freed(S, q)) return null; if (!S.mut) S.mut = [];
  const have = q.v(S), cap = q.most !== undefined, who = !w || !!w.test(S, abil(S, me(S))), lost = (cap && have > q.most) || S.over === 'extinct';
  return { have, need: cap ? q.most : q.least, most: cap, end: !!q.end, unit: q.unit, who, as: w ? w.name : '', text: bountyText(b), n: b.n, lost, done: !lost && who && S.over === 'won' && (cap || have >= q.least) };
}
/* would this action end the bounty or the founder's challenge right now? { bounty, trial } */
function breaks(S, a) {
  const id = Object.keys(TRIALS).find(k => TRIALS[k].of === S.first), b = bounty(S), t = id && trial(S, id), out = { bounty: false, trial: false }; if (!(b?.most && !b.lost) && !(t?.most && !t.lost)) return out;
  const C = clone(S), R = step(C, a, true); if (R.to < 2) return out; tally(C.did, a, S.turn % 4 < 2, R.hunt); C.peakPop = Math.max(C.peakPop, me(C).pop); out.bounty = !!b?.most && !b.lost && bounty(C).lost; out.trial = !!t?.most && !t.lost && trial(C, id).lost; return out;
}
/* every coat a player has earned: challenges, fusions, marks */
const coatsOf = M => [...Object.keys(M.trials || {}).filter(id => TRIALS[id]).map(id => TRIALS[id].coat), ...fusions(M).coats, ...BOUNTY.coats.filter(c => c.at <= (M.marks || 0)), ...levelCoats(M)];
/* the coats of the lineage levels and of the stages won */
const levelCoats = M => [...DATA.GIFTS.slice(0, Math.max(0, (M.lv || 1) - 1)).flat().filter(k => k[0] === '+').map(k => ({ name: k.slice(1), c: DATA.GIFT_COATS[k.slice(1)] })), ...Object.keys(RULES.PRIZES).filter(k => RULES.PRIZES[k].coat && M.medals?.[k]).map(k => RULES.PRIZES[k].coat), ...(M.crown ? [RULES.CROWN] : []), ...DEED_COATS.slice(0, (M.deeds?.got || 0) >> 1)], lookAt = id => DATA.GIFTS.findIndex(l => l[0] === '=' + id) + 2;
/* the parts of met animals that are still to be had, and the deed whose next step is nearest: { id, more, unit, coat (null: a part), have, at } */
const toKeep = (M, also = []) => { const met = [...(M.room?.m || []), ...also]; return Object.entries(PARTS).flatMap(([s, o]) => Object.entries(o).map(([id, p]) => [s, id, p])).filter(([s, id, p]) => p.from && met.includes(p.from) && !M.claimed?.[s + '.' + id]); };
const deedOf = (M, id) => { const v = M.deeds?.[id] || 0; return id === 'forms' ? Object.keys(v).length : Math.round(v); };
const deeds = M => Object.keys(DEEDS).map(id => { const D = DEEDS[id], have = deedOf(M, id), at = D.at.find(n => n > have) || 0; return { id, have, at, was: D.at.filter(n => n <= have).pop() || 0, more: Math.max(0, at - have), unit: D.unit[at - have > 1 ? 1 : 0], runs: at ? (at - have) / D.per : 99 }; });
const nextDeed = M => { const q = deeds(M).filter(q => q.at).sort((a, b) => a.runs - b.runs)[0], got = M.deeds?.got || 0; return q ? { ...q, coat: got % 2 ? DEED_COATS[got >> 1] : null } : null; };
function count(M, S, out) {
  const d = M.deeds ||= { got: 0, owed: 0 }, ids = Object.keys(DEEDS), a = ids.map(id => deedOf(M, id)), put = (k, n) => d[k] = (d[k] || 0) + (n || 0);
  put('packs', S.did?.beat); put('born', S.born); put('deal', S.did?.deal); put('up', S.level - 1); for (const f of S.forms) (d.forms ||= {})[f] = 1;
  out.deeds = []; ids.forEach((id, i) => { for (const at of DEEDS[id].at) if (at > a[i] && at <= deedOf(M, id)) { const coat = d.got % 2 ? DEED_COATS[d.got >> 1] : null; d.got++; out.deeds.push({ id, at, why: id === 'forms' ? `${at} different Forms` : `${at} ${DEEDS[id].unit[1]}`, coat }); if (!coat) d.owed++; } });
}
const wild = M => { const n = Object.keys(M.trials || {}).length; return Object.keys(MUTS).filter(k => MUTS[k].wild && MUTS[k].wild <= n); }; // the cards a player has earned
const score = S => S.turn * 10 + heads(S) * 2 + Math.round(dominion(S) * 100) + (S.over === 'won' ? 100 : 0);
/* The run of the day, from its date alone: hand it to newRun. Wild cards stay out, so it is the same for everybody. */
function daily(key) {
  let h = 2166136261; for (const c of key) h = Math.imul(h ^ c.charCodeAt(0), 16777619); const g = { rng: h | 0 }; rnd(g);
  return { key, biome: pick(g, ORDER), founder: pick(g, FOUNDERS).name, tier: 1, seed: rnd(g) * 2 ** 31 | 0 };
}
/* What a finished run adds to the player's memory M: trials { id: 1 }, deep { biome: turns }, daily { key, best, runs }, dailies, wears { id: 1 }, fused { id: 1 }, falls { stage: losses since the last win }, marks, board. Returns what is new. */
/* what a lineage level brings: [{ slot, id, name } | { coat } | { look }]. Past the last one there is nothing more */
const gifts = lv => (DATA.GIFTS[lv - 2] || []).map(k => k[0] === '+' ? { coat: { name: k.slice(1), c: DATA.GIFT_COATS[k.slice(1)], ...DATA.GIFT_MORE[k.slice(1)] } } : k[0] === '=' ? { look: k.slice(1) } : { slot: k.split('.')[0], id: k.split('.')[1], name: PARTS[k.split('.')[0]][k.split('.')[1]].name });
const isle = M => { const all = Object.keys(RULES.PRIZES), won = all.filter(k => M.medals?.[k]); return { have: won.length, of: all.length, won }; };
const friend = (M, name) => { const f = FOUNDERS.find(f => f.name === name); return !f?.unlock || !!M.friends?.[name] || Object.keys(RULES.PRIZES).some(k => RULES.PRIZES[k].founder === name && M.medals?.[k]); };
const home = name => { const k = Object.keys(RULES.PRIZES).find(k => RULES.PRIZES[k].founder === name); return k ? { biome: k.slice(0, -1), tier: +k.at(-1) } : null; }; // the stage a founder waits on
/* a save from before the gifts: the same parts under new level numbers, and every founder already met stays */
function renew(M) {
  if (!M.heirs) for (const r of (M.room?.r || []).slice().reverse()) if (r.w && r.g?.parts && BIOMES[r.b]) (M.heirs ||= {})[r.b + r.i] = { name: r.n, diet: PARTS.mouth[r.g.parts.mouth]?.diet || 'omni', parts: r.g.parts, t: TK.map(k => r.g.traits?.[k] || 0), c: r.g.c, pat: r.g.pat || 0, big: r.f || '', at: r.b + r.i };
  if (M.pace) return M; M.pace = 1; if (!(M.runs || M.lv > 1)) return M;
  for (const f of FOUNDERS) if (f.unlock && f.unlock <= M.lv) (M.friends ||= {})[f.name] = 1;
  const top = 50; let lv = M.lv > 24 ? top : 1; for (const k in DATA.WAS) if (DATA.WAS[k] <= M.lv) { const [s, id] = k.split('.'); lv = Math.max(lv, PARTS[s][id].lv); } M.lv = Math.max(M.lv, lv, Math.min(36, Math.floor(M.lv / 3) * 4)); return M;
}
/* Who won each stage last, one line each: M.heirs[stage] = { name, diet, parts, t, c, pat, at }. They live on there, and meet you on the last stage once all fifteen are won */
const heir = S => ({ name: S.name, diet: S.diet, parts: { ...S.parts }, t: TK.map(k => Math.round(me(S).t[k] * 10) / 10), c: S.coat, pat: S.pat || 0, big: S.big || '', at: S.biome + S.tier });
/* a stage won before winners were remembered is held by a descendant of a founder */
const heirs = M => { const keys = Object.keys(RULES.PRIZES), used = new Set(keys.map(k => M.heirs?.[k]?.name)), free = [...FOUNDERS.filter(f => !used.has(f.name)), ...FOUNDERS]; return keys.map(k => { if (M.heirs?.[k]) return M.heirs[k]; const f = free.shift(), at = [k.slice(0, -1), +k.at(-1)]; return { ...heir(newRun({ biome: at[0], tier: at[1], parts: { ...f.parts }, coat: [...(f.c || DATA.COATS[f.hue].c)], name: f.name, seed: 1 })), pat: f.pat || 0, old: 1 }; }); };
const grand = M => isle(M).have < isle(M).of ? null : { biome: 'forest', tier: 2, heirs: heirs(M).sort((a, b) => +b.at.at(-1) - +a.at.at(-1)) };
/* The end of a run, booked once: experience, levels, medals, what is new. gain: 100 for any run of 16 turns, less for a shorter one that was lost; a win brings more */
function earn(M, S) {
  const wish = asked(M), found = wish && isIt(S, wish) ? wish : null; if (found) (M.asked ||= {})[found.id] = 1; /* Darwin's commission: judged before this run counts, paid once */
  const won = S.over === 'won', m = won ? 1 | (dominion(S) >= .4 ? 2 : 0) | (S.forms.length ? 4 : 0) : 0, k = S.grand ? 'grand' : S.biome + S.tier, first = won && !S.grand && !M.medals[k], P = first && RULES.PRIZES[k] || {}, bits = S.grand ? 0 : [1, 2, 4].filter(q => m & ~(M.medals[k] || 0) & q).length, lv0 = M.lv, had = FOUNDERS.filter(f => friend(M, f.name)), landed = (P.opens || []).filter(b => !M.medals[b + 0]);
  const ground = won || S.deep || S.daily || S.grand ? 0 : 2 * Math.max(0, S.turn - Math.max(16, M.far?.[k] || 0)), /* a lost run that got further than any before it on that stage: 2 a turn, each turn once */ gain = (won ? 100 + S.tier * 20 + bits * 15 + (bounty(S)?.done ? S.bounty.n * 40 : 0) + (S.dares?.length || 0) * RULES.DAREXP : Math.round(100 * Math.min(1, (S.turn + (S.let ? 3 : 0)) / 16))) + ground + (found ? COMMISSION.xp : 0);
  M.runs++; if (won) { M.wins++; if (S.grand) M.crown = (M.crown || 0) + 1; else { M.medals[k] = (M.medals[k] || 0) | m; if (S.dares && S.dares.length > (M.dared?.[k] || 0)) (M.dared ||= {})[k] = S.dares.length; if (!S.daily) (M.heirs ||= {})[k] = heir(S); } } M.xp += gain; while (M.xp >= 100) { M.xp -= 100; M.lv++; }
  const news = [], paints = []; for (let l = lv0 + 1; l <= M.lv; l++) for (const g of gifts(l)) if (g.slot) news.push([g.slot, g.id, PARTS[g.slot][g.id]]); else if (g.coat) paints.push({ ...g.coat, why: `Lineage level ${l}` });
  if (S.grand && won && M.crown === 1) paints.push({ ...RULES.CROWN, why: 'For the whole island' });
  if (P.coat) paints.push({ ...P.coat, why: `The first win on ${BIOMES[S.biome].name} ${TIERS[S.tier].name}` });
  const met = S.sp.filter(s => (s.mix || s.alien) && (won || s.pop <= 0)).map(s => s.name), claim = Object.entries(PARTS).flatMap(([s, o]) => Object.entries(o).map(([id, p]) => [s, id, p])).filter(([s, id, p]) => p.from && met.includes(p.from) && !M.claimed[s + '.' + id]);
  const book = {}; count(M, S, book); for (const q of book.deeds) if (q.coat) paints.push({ ...q.coat, why: q.why });
  let owed = 0; if (M.deeds.owed && !claim.length) { const l = toKeep(M, S.sp.map(s => s.name)); M.deeds.owed--; if (l.length) { owed = 1; claim.push(...l.slice(-3)); } }
  if (!S.deep && !S.daily && !S.grand) { const h = !won && S.tier && S.sp.filter(s => (s.kind === 'carn' || s.kind === 'omni') && S.by[s.name] >= 3 && !s.alien && !s.invasive).sort((a, b) => S.by[b.name] - S.by[a.name])[0]; if (h) { const t = me(S).t; (M.nem ||= {})[k] = book.nem = { name: h.name, by: S.name, vs: Object.keys(COUNTER).sort((a, b) => t[b] - t[a])[0] }; } else if (M.nem && (won || S.nem?.done)) delete M.nem[k]; }
  return { won, m, gain, ground, wish: found, news, paints, claim, owed, ...book, lands: landed, friends: FOUNDERS.filter(f => friend(M, f.name) && !had.includes(f)).map(f => f.name), ...record(M, S) };
}
function record(M, S) {
  const had = wild(M), out = { trials: [], cards: [], wears: [], fused: [], coats: [], deep: 0, daily: 0, marks: 0, badges: [] }, wear = id => { if (WEARS[id] && !M.wears?.[id]) { (M.wears ||= {})[id] = 1; out.wears.push(id); } }, of = n => wear(Object.keys(WEARS).find(k => WEARS[k].of === n));
  for (const id in TRIALS) if (!M.trials?.[id] && trial(S, id)?.done) { (M.trials ||= {})[id] = 1; out.trials.push(id); }
  if (!S.deep && !S.daily && !S.grand) { const k = S.biome + S.tier; if (S.over === 'won') { if (M.falls) delete M.falls[k]; } else if (S.over) { (M.falls ||= {})[k] = Math.min(5, (M.falls[k] || 0) + 1); out.falls = M.falls[k]; } }
  const coats = fusions(M).coats.length; for (const id of S.mut || []) if (FUSE[id] && !M.fused?.[id]) { (M.fused ||= {})[id] = 1; out.fused.push(id); } out.coats = fusions(M).coats.slice(coats);
  out.cards = wild(M).filter(k => !had.includes(k));
  if (bounty(S)?.done) { const b = S.bounty, q = M.board?.key === b.key && M.board.list[b.i], m0 = M.marks || 0; if (!q || !q.done) { if (q) q.done = 1; out.marks = b.n; M.marks = m0 + b.n; out.badges.push(...BOUNTY.coats.filter(c => c.at > m0 && c.at <= M.marks)); } }
  if (S.deep && S.turn > ((M.deep ||= {})[S.biome] || 0)) out.deep = M.deep[S.biome] = S.turn;
  if (S.daily) { if (M.daily?.key !== S.daily) M.daily = { key: S.daily, best: 0, runs: 0 }; M.daily.runs++; const n = score(S); if (n > M.daily.best) out.daily = M.daily.best = n; M.dailies = (M.dailies || 0) + 1; }
  for (const id in M.trials) of(TRIALS[id]?.of); if (M.dailies >= 3) of('daily'); if (S.deep && S.age >= 2) of('deep'); if (M.lv >= lookAt('picnic') && !M.wears?.picnic) wear('picnic'); else if (M.lv >= lookAt('plan')) wear('plan'); // looks, never power; one free look a run
  return out;
}
function luck(S, took, ev) {
  const c = S.chance, C = c && CHANCES[c.id]; let next = null; S.chance = null;
  if (C) { if (took) { next = C.then; ev.push({ type: C.bad ? 'bad' : 'good', chance: c.id, text: C.won }); }
    else if (c.left > 1) { S.chance = { ...c, left: c.left - 1 }; return; }
    else { next = C.after; const r = C.rival && S.sp.filter(s => s.kind === C.rival && s.pop > 1).sort((a, b) => b.pop - a.pop)[0]; if (r && C.gone) { r.pop *= 1.15; ev.push({ type: 'bad', chance: c.id, text: `<b>${r.name}</b> ${C.gone}: 15% more of them now.` }); } } }
  if (!taught(S)) return;
  const late = S.tier && S.turn >= S.max * .6; // the last stretch of II and III was the dullest: more happens there
  if (great(S) === 0) return;
  if (S.turn < 2 || S.turn >= S.max || me(S).pop < 2 || (S.hunt && S.hunt.at === S.turn) || rnd(S) > (next ? .85 : late ? KN['luckL' + S.tier] : KN.luck)) return;
  const fits = id => { const q = CHANCES[id]; return id !== c?.id && (!q.in || q.in === S.biome) && (!q.diet || q.diet.includes(S.diet)) && (!q.if || q.if(S)) && (q.phase === undefined || q.phase === S.turn % 4); };
  const pool = (next && fits(next) ? [next] : Object.keys(CHANCES).filter(id => !CHANCES[id].chain && fits(id))).map(id => [id, (CHANCES[id].in ? 2 : 1) * (.45 - Math.min(.4, Math.max(...CHANCES[id].act.map(a => S.ema[a])))) + (S.lately?.includes(id) ? 0 : .05)]);
  const g = { rng: rnd(S) * 2 ** 31 | 0 };
  for (let i = 0; i < (late ? 12 : 5) && pool.length; i++) { let r = rnd(g) * pool.reduce((n, p) => n + p[1], 0), k = 0; while (k < pool.length - 1 && (r -= pool[k][1]) > 0) k++; const id = pool.splice(k, 1)[0][0], q = CHANCES[id];
    S.chance = { id, left: q.left }; const v = Object.fromEntries(Object.keys(ACTIONS).map(a => [a, value(S, a)])), inn = Math.max(...q.act.map(a => v[a])), out = Math.max(...Object.keys(v).filter(a => !q.act.includes(a)).map(a => v[a]));
    if (q.bad ? inn > out - 3 && inn < out + 1 : inn > out - KN.shy && inn < out + KN.keen) { S.lately = [...(S.lately || []), id].slice(-4); return; } S.chance = null; }
}
/* what you agreed to earlier comes due */
/* what will come due when this turn ends, said a turn ahead because no button counts it: [{ id, good, text }] */
function promises(S) {
  const of = id => S.sp.find(s => s.id === id && s.pop > 0), out = [], add = (id, good, text) => out.push({ id, good, text });
  for (const d of (S.due || []).filter(d => d.at === S.turn + 1)) { const s = of(d.sp);
    if (d.id === 'spare') add(d.id, 1, 'The family you fed returns next turn: <b class="good">+7</b>.');
    if (d.id === 'sow') add(d.id, 1, 'The seeds you buried come up next turn: <b class="good">twice the plants</b>.');
    if (d.id === 'rob' && s) add(d.id, 0, `<b>${s.name}</b> knows who robbed it. Next turn it gathers a pack: <b class="bad">+2 Bite</b>.`);
    if (d.id === 'orphans') add(d.id, 0, `Three foundlings go home next turn: <b class="bad">−3</b>.${s ? ` <b>${s.name}</b> gains +2 Senses.` : ''}`);
  }
  if (S.band) { const n = S.band.at - S.turn; add('band', heads(S) >= S.band.n, `<b>Be ${S.band.n} or more ${n > 1 ? `in ${n} turns` : 'after this turn'}</b>, or half of you leave.`); }
  if (S.vigil > S.turn) { const n = S.vigil - S.turn; add('vigil', 1, `<b>Hold out${n > 1 ? ` ${n} more turns` : ' this one turn'}</b>, and 5 strangers join you.`); }
  if (S.grand && S.turn === S.max - 5) { const n = strangers(S).length; add('night', 0, `<b>The longest night</b> begins next turn: 4 turns, few young, and ${n ? `<b class="bad">${n} who do not know you yet</b>, all at once` : 'nobody left who does not know you'}.`); }
  if (S.away === S.turn + 1) add('away', 0, 'Hunters find the valley next turn.');
  if (S.truce?.until === S.turn + 1 && of(S.truce.id)) add('truce', 0, `The truce with <b>${of(S.truce.id).name}</b> ends next turn: <b class="bad">half again as many</b>.`);
  return out;
}
function dues(S, ev) {
  if (S.truce && S.turn >= S.truce.until) { const s = S.sp.find(s => s.id === S.truce.id); S.truce = null; if (s?.pop > 0) { s.pop *= 1.5; ev.push({ type: 'bad', text: `The truce is over. <b>${s.name}</b> is back, half again as many.` }); } }
  for (const d of (S.due || []).filter(d => S.turn >= d.at)) { const s = S.sp.find(s => s.id === d.sp), live = s?.pop > 0;
    if (d.id === 'spare') { me(S).pop += 7; ev.push({ type: 'good', text: 'The family you fed is back, and grown. <b>+7 population.</b>' }); }
    if (d.id === 'sow') { for (const p of S.sp) if (p.kind === 'plant') p.pop = Math.min(p.base * 2, p.pop * 2); ev.push({ type: 'good', text: 'The seeds you buried are up. <b>The plants have doubled.</b>' }); }
    if (d.id === 'rob' && live) { S.hunt = { id: s.id, at: S.turn + 1 }; s.t.bite += 2; ev.push({ type: 'bad', hunt: s.id, text: `<b>${s.name}</b> remembers who robbed it. Its pack strikes <b>the turn after this one</b>.` }); }
    if (d.id === 'orphans') { me(S).pop = Math.max(1, me(S).pop - 3); if (live) s.t.sense += 2; ev.push({ type: 'bad', text: `Three foundlings went home to ${live ? `<b>${s.name}</b>. Now it knows your ways: +2 Senses.` : 'the wild.'}` }); }
  }
  if (S.due) S.due = S.due.filter(d => S.turn < d.at);
}
/* Pack hunts: one hunter commits a turn ahead, so there is always a turn to get ready. */
function stalk(S, ev) {
  S.nextHunt ??= S.turn + KN.first; if (S.hunt || nigh(S) || (S.great && S.great.at - S.turn >= 0 && S.great.at - S.turn < 2) || form(S, 'apex') || S.turn < (S.quiet || 0) || (has(S, 'owl') && S.turn % 4 >= 1 && S.turn % 4 < 3) || (has(S, 'unicorn') && me(S).pop <= KN.few) || (S.turn < S.nextHunt && !S.echo) || S.turn >= S.max - 1) return;
  const C = clone(S); C.turn++; const L = forecast(C, 'feed').eatenBy.filter(e => { const s = S.sp.find(q => q.id === e.id); return s.kind !== 'para' && S.truce?.id !== s.id && awake(s, S.turn + 1); }).sort((a, b) => b.n - a.n).slice(0, 2);
  if (!L.length) { S.nextHunt = S.turn + 1; return; }
  const two = S.echo, h = two ? L.find(e => e.id !== two) || L[0] : L[rnd(S) < .7 ? 0 : L.length - 1]; if (dare(S, 'twin')) S.echo = two ? 0 : h.id; S.hunt = { id: h.id, at: S.turn + 1 };
  if (two) S.nextHunt = Math.max(S.nextHunt, S.turn + 2); else S.nextHunt = S.turn + (S.tier ? Math.round(KN.lull - KN.haste * Math.max(0, S.turn / S.max - .5) * 2) : 6) + Math.floor(rnd(S) * 3) - S.tier - (attention(S) > .5 ? 1 : 0);
  ev.unshift({ type: 'bad', hunt: h.id, text: `<b>${h.name}</b> ${h.apex ? 'is close. It strikes' : 'are gathering. They strike'} <b>the turn after this one</b>.` });
}
const need = S => (13 + S.level * 1.5) * (S.tier && !S.tut ? KN.slow : 1);
const foodCap = S => (6 + me(S).pop * (S.turn < (S.feast || 0) || S.hard?.at >= S.turn ? 5.2 : 2.2)) * (1 + .6 * pk(S, 'store'));

/* ---------- the biome answers ---------- */
/* Fitness of species s with trait set A: food gained, minus hunting, weather and parasites.
   Interactions with you weigh more as attention rises; that is the whole "it is learning" rule. */
function fitness(S, s, A, env, temps) {
  const w = 1 + 2.4 * attention(S), out = { total: 0, by: {} }, note = (id, v) => { out.by[id] = (out.by[id] || 0) + v; out.total += v; };
  if (s.kind !== 'plant') {
    let F = 0; const parts = [];
    for (const b of S.sp) { if (b.pop <= .5 || b === s) continue; const e = edge(S, s, b, env, A); if (e) { const v = e * b.pop * worth(b) * (b.kind === 'you' ? w : 1); parts.push([b, v]); F += v; } }
    const H = HALF[s.kind] * s.pop * NEED[s.kind], sat = F / (F + H);
    for (const [b, v] of parts) note(b.id, sat * v / F * (s.kind === 'carn' || s.kind === 'para' ? 1.6 : 1));
    for (const T of temps) note('climate', -.05 * exposure(A, T));
  }
  for (const a of S.sp) {
    if (a === s || a.pop <= .5) continue; const e = edge(S, a, s, env, a.t, A); if (!e) continue;
    const press = a.kind === 'you' ? a.pop * .16 * w : a.pop * NEED[a.kind] * .12;
    note(a.id, -e * press / Math.max(6, s.pop) * (s.kind === 'plant' ? 2.2 : 1));
  }
  out.total -= .012 * TK.reduce((n, k) => n + Math.max(0, A[k]) ** 1.25, 0) * .5;
  return out;
}
const CAN = {
  plant: ['armor', 'toxin', 'fert'], bug: ['speed', 'armor', 'toxin', 'fert', 'detox', 'bite'], para: ['bite', 'stealth', 'fert'],
  herb: ['size', 'speed', 'sense', 'stealth', 'bite', 'armor', 'toxin', 'detox', 'gut', 'heat', 'cold', 'immune'],
};
CAN.omni = CAN.herb; CAN.carn = ['size', 'speed', 'sense', 'stealth', 'bite', 'armor', 'detox', 'heat', 'cold', 'immune'];

function planFor(S, s) {
  const env = envOf(S, null), temps = BIOMES[S.biome].temp, base = fitness(S, s, s.t, env, temps);
  let best = null, sharp = .35 + .65 * S.turn / S.max; // early mutations are half blind, late ones are not
  for (const k of CAN[s.kind]) {
    const A = { ...s.t, [k]: s.t[k] + 1 }, f = fitness(S, s, A, env, temps);
    let gain = (f.total - base.total) * (sharp + (1 - sharp) * 2 * rnd(S));
    if (gain > 0) gain *= .5 ** s.muts.slice(-3).filter(m => m.trait === k).length; // no species is a one-trick answer
    if (!best || gain > best.gain) { // who made this worth doing?
      let vs = null, m = 0; const ids = new Set([...Object.keys(f.by), ...Object.keys(base.by)]);
      for (const id of ids) { const d = (f.by[id] || 0) - (base.by[id] || 0); if (d > m) { m = d; vs = id; } }
      best = { trait: k, gain, vs };
    }
  }
  /* the more you matter, the more often a hunter goes straight for whatever keeps you safe */
  if (s.kind === 'carn' && !s.alien && rnd(S) < (attention(S) - .25) * 2 * (S.tier > 1 ? KN.gap2 : KN.gap) / .4) {
    const Y = me(S).t, G = { sense: Y.stealth - s.t.sense, speed: Y.speed - s.t.speed, bite: Y.armor - s.t.bite, detox: Y.toxin - s.t.detox }, k = Object.keys(G).sort((a, b) => G[b] - G[a])[0];
    if (G[k] > 0) best = { trait: k, gain: 1, vs: 0, amt: G[k] > 5 ? 1 : 0 };
  }
  /* specialising costs something: the least useful trait slips */
  let drop = null, least = 1e9;
  for (const k of CAN[s.kind]) { if (k === best.trait || s.t[k] < 2) continue; const c = base.total - fitness(S, s, { ...s.t, [k]: s.t[k] - 1 }, env, temps).total; if (c < least) { least = c; drop = k; } }
  const inn = s.kind === 'carn' && attention(S) > .5 ? 2 : 1;
  return { trait: best.trait, amt: inn + (best.amt || 0), drop: s.muts.length % 2 ? drop : null, vs: best.vs === null ? null : best.vs === 'climate' ? 'climate' : +best.vs, left: 2 };
}
const EVO = { bug: .13, para: .16, plant: .1, herb: .13, omni: .14, carn: .17 };
/* what a change in s means for you, in two short pieces: [what it grew, what follows], or null when it is not about you */
function answer(S, s, k) {
  const Y = me(S), y = Y.t, hunts = eats(S, s, Y), tick = s.kind === 'para';
  if (s.kind === 'plant') return { armor: ['thorns', 'it feeds you less'], toxin: ['bitter leaves', 'only a strong Gut digests them'] }[k] || null;
  if (hunts) return { speed: ['longer legs', 'your Speed saves fewer'], bite: tick ? ['sharper mouthparts', 'it drains more of you'] : ['longer teeth', y.armor >= 4 ? 'your armour protects less' : 'it kills more of you'], sense: ['keener ears', 'hiding saves fewer'], detox: ['a stronger stomach', 'your Toxin puts it off less'], stealth: tick ? ['smaller', 'it is harder to find and shake off'] : ['softer paws', 'you notice it later'], size: ['larger', 'it is harder to fight off'], armor: ['a thicker hide', 'fighting back hurts it less'], immune: ['tougher', 'it is ill less often'], cold: ['a winter coat', 'cold no longer keeps it away'], heat: ['a summer coat', 'heat no longer keeps it away'] }[k] || null;
  if (eats(S, Y, s)) return { speed: ['longer legs', 'you catch fewer'], armor: ['a thicker shell', 'your Bite opens fewer'], stealth: ['better camouflage', 'you find fewer'], toxin: ['poisonous', 'only a strong Gut digests it'], sense: ['keener ears', 'you surprise fewer'], size: ['larger', 'you bring down fewer'], bite: ['a nasty bite', 'you catch fewer'] }[k] || null;
  return null;
}
function evolve(S, ev) {
  const T = TIERS[S.tier];
  for (const s of S.sp) {
    if (s.kind === 'you' || s.pop <= 0) continue;
    if (s.alien && (S.turn - s.born) % 4 === 3) { const t = me(S).t, k = CAN.carn.filter(k => t[k] > s.t[k]).sort((a, b) => t[b] - t[a])[0]; if (k) { s.t[k] = Math.min(t[k], s.t[k] + 3); s.muts.push({ turn: S.turn, trait: k, amt: 3, vs: 0, copy: 1 }); ev.push({ type: 'mut', id: s.id, name: s.name, trait: k, amt: 3, vs: 0, copy: 1 }); continue; } }
    if (s.plan) {
      if (--s.plan.left > 0) continue;
      const p = s.plan; s.t[p.trait] += p.amt; if (p.drop) s.t[p.drop] -= 1;
      s.muts.push({ turn: S.turn, ...p }); s.plan = null; S.adapted++;
      ev.push({ type: 'mut', id: s.id, name: s.name, ...p });
      if (p.vs === 0 && pk(S, 'queen')) S.xp += 2 * pk(S, 'queen');
      continue;
    }
    s.evo += EVO[s.kind] * T.evo * (.55 + 1.1 * S.turn / S.max) * (1 + KN.evo * Math.max(0, attention(S) - .3)) * (s.apex ? 1.15 : 1);
    if (s.evo >= 1) { s.evo -= 1; s.plan = planFor(S, s); }
  }
}

/* ---------- choices ---------- */
function formState(S, id) {
  const f = FORMS[id], t = me(S).t; let got = 0, n = 0;
  for (const k in f.need) { n++; got += clamp(t[k] / f.need[k], 0, 1); }
  const trait = got / n, perk = pk(S, f.perk) > 0;
  return { trait, perk, ready: trait >= 1 && perk, score: trait * .6 + (perk ? .4 : 0) };
}
const perkOk = (S, id) => { const p = PERKS[id]; return !p.diet || p.diet.includes(S.diet); };
function formOk(S, id) { return perkOk(S, FORMS[id].perk) && !(id === 'wind' && has(S, 'snail')) && (!FORMS[id].can || abil(S, me(S))[FORMS[id].can]); }

/* does the whole promise on the card still fit under what the habit can do? */
const fits = (S, o) => (S.perks[o.id]?.v || 0) + RARITY[o.rar].m / (PERKS[o.id].min ? RARITY[PERKS[o.id].min].m : 1) <= PERKS[o.id].cap;
/* rough worth of a card right now: the better of Feed and Breed over the next four turns of the day */
/* what a card is worth is slow to find out, so it is remembered. think: one more answer for the hand about to be dealt, on a copy; true once all are known */
const known = new Map(); let thin = Infinity;
const gauge = (S, o) => { const key = JSON.stringify([S, o]); if (known.has(key)) return known.get(key); if (thin-- <= 0) throw known; if (known.size > 40) known.clear(); const n = measure(S, o); known.set(key, n); return n; };
const think = (S, q) => { thin = 1; try { offers(clone(S), clone(q)); return true; } catch (e) { if (e !== known) throw e; return false; } finally { thin = Infinity; } };
const measure = (S, o) => { let n = 0; const C = clone(S); C.chance = null; C.hunt = null; take(C, o); for (let k = 0; k < 4; k++) { n += Math.max(value(C, 'feed'), value(C, 'breed'), value(C, 'hide')); C.turn++; } return n / 4; };
const fitsAt = (S, o, rar) => o.type !== 'perk' || !PERKS[o.id].cap || fits(S, { ...o, rar });
const mutOk = (S, id) => { const m = MUTS[id]; return (!m.wild || !!S.cards?.includes(id)) && !has(S, id) && !(m.swap && S.parts[m.swap[0]] === m.swap[1]) && !(id === 'giant' && has(S, 'dwarf')) && !(id === 'dwarf' && has(S, 'giant')) && !(id === 'stubbed' && S.lost) && !(grounded(S) && /^(wings|hooks|springs|sixlegs)$/.test(id)) && (!m.if || !!m.if(me(S).t, abil(S, me(S)), S.diet, S.parts)); };
/* a fusion: the part, taken twice, and the habit. One a run */
const fused = S => (S.mut || []).find(id => FUSE[id]);
function fuseState(S, id) { const f = FUSE[id], fits = f.part[1].includes(S.parts[f.part[0]]), n = fits ? Math.min(2, S.dev[f.part[0]] || 0) : 0, perk = !!(S.perks[f.perk] || S.perks[f.alt]); return { fits: fits && (fused(S) || id) === id && (!f.diet || f.diet.includes(S.diet)) && (perkOk(S, f.perk) || (f.alt && perkOk(S, f.alt))), n, perk, ready: n >= 2 && perk && (fused(S) || id) === id && (!f.diet || f.diet.includes(S.diet)) }; }
/* the fusion a card would bring closer, if any */
function nearFuse(S, o) { return fused(S) ? undefined : Object.keys(FUSE).find(id => { const f = FUSE[id], s = fuseState(S, id); return s.fits && !has(S, id) && (o.type === 'part' ? o.slot === f.part[0] && s.n < 2 && (s.n || s.perk) : o.type === 'perk' && (o.id === f.perk || o.id === f.alt) && !s.perk && s.n); }); }

/* THE PLAN. S.plan is the Form the player has chosen to grow towards, '' for none, undefined while they have not been asked.
   toward: does this card bring that Form nearer. steps: how many ordinary cards it still takes, at the best this body can do */
const toward = (S, o, f = S.plan) => { const F = FORMS[f]; if (!F || form(S, f)) return false; if (o.type === 'form') return o.id === f; if (o.type === 'perk') return o.id === F.perk && !S.perks[o.id]; if (FUSE[o.id]) return false; const t = me(S).t, tr = offerTraits(S, o); return Object.entries(F.need).some(([k, v]) => t[k] < v && (tr[k] || 0) > 0); };
function steps(S, f = S.plan) {
  const F = FORMS[f], t = me(S).t, use = slots(S); if (!F) return 0; let n = S.perks[F.perk] ? 0 : 1;
  for (const k in F.need) if (t[k] < F.need[k]) { let g = .8; for (const s in S.parts) if (S.dev[s] || use.parts < LIMIT.parts) g = Math.max(g, offerTraits(S, { type: 'part', slot: s, id: S.parts[s], rar: 0 })[k] || 0); n += Math.ceil((F.need[k] - t[k]) / g - .01); }
  return n;
}
/* the two or three directions to choose from: Forms this body can reach, unlike each other, not always the nearest. The same ones for the same run */
function paths(S) {
  if (S.forms.length > 1) return []; const g = { rng: S.seed * 13 + S.forms.length * 101 + 5 | 0 }, L = Object.keys(FORMS).filter(f => formOk(S, f) && !form(S, f) && reach(S, f)).map(f => ({ id: f, steps: steps(S, f) })).filter(q => q.steps && q.steps < 7).map(q => ({ ...q, w: q.steps + rnd(g) * 2 })).sort((a, b) => a.w - b.w), out = [];
  for (const q of L) if (out.length < 3 && !out.some(o => FORMS[o.id].perk === FORMS[q.id].perk || Object.keys(FORMS[o.id].need).some(k => FORMS[q.id].need[k]))) out.push(q); return out.map(({ id, steps }) => ({ id, steps }));
}
/* an aim is lost when no part, habit or growth can still bring what it lacks, or when more is missing than the turns left can give */
const reach = (S, f) => { const F = FORMS[f], t = me(S).t, use = slots(S); return (S.perks[F.perk] || use.perks < habits(S)) && Object.keys(F.need).every(k => t[k] >= F.need[k] || /^(size|bite|armor|heat|cold)$/.test(k) || Object.keys(S.parts).some(s => (S.dev[s] || use.parts < LIMIT.parts) && PARTS[s][S.parts[s]].up[k] > 0)) && (S.deep || steps(S, f) <= 1 + (S.max - S.turn) * KN.pace); };
const lost9 = S => !!FORMS[S.plan] && !form(S, S.plan) && !reach(S, S.plan);
const asks = S => { if (S.tut || S.level < 2) return false; if (lost9(S)) { S.gone = S.plan; delete S.plan; if (!paths(S).length) S.plan = ''; } return S.plan === undefined && paths(S).length > (S.gone ? 0 : 1); }, aim = (S, id) => { S.plan = id || ''; delete S.gone; };
/* wilder, not weaker: from turn KN.wild of II and III every card is Rare or better, mutations come oftener and one more is allowed */
const wilder = S => S.tier > 0 && !S.tut && S.turn >= KN.wild, card = o => o.type + (o.slot || o.id || '');
function offers(S, q) {
  const wild = wilder(S); if (wild) q = { ...q, rar: Math.max(1, q.rar || 0) };
  const t = me(S).t, out = [], pool = [];
  const lead = Object.keys(FORMS).filter(f => formOk(S, f) && !form(S, f)).sort((a, b) => (b === S.plan) - (a === S.plan) || formState(S, b).score - formState(S, a).score).slice(0, 2), plan = !!FORMS[S.plan] && lead[0] === S.plan;
  if (S.forms.length < 2) for (const f in FORMS) if (!form(S, f) && formState(S, f).ready) out.push({ type: 'form', id: f });
  out.splice(1);
  if (!out.length && !fused(S)) for (const id of Object.keys(FUSE).filter(id => fuseState(S, id).ready).slice(0, 2)) out.push({ type: 'mut', id, rar: 2 }); // two ready: choose one
  const can = (S.mutN || 0) < (wild ? 4 : 3) && S.level > 1 ? Object.keys(MUTS).filter(id => mutOk(S, id)) : [], odd = can.length && !out.length && rnd(S) < (wild ? KN.oddW : KN.odd) ? { type: 'mut', id: pick(S, can), rar: 1 } : null;
  const due = !out.length && !S.forms.length && lead.find(f => !S.perks[FORMS[f].perk] && Object.entries(FORMS[f].need).every(([k, v]) => t[k] >= v)); // traits in place: the missing ability is always on offer
  const use = slots(S);
  for (const s in S.parts) if (S.dev[s] || use.parts < LIMIT.parts) pool.push([{ type: 'part', slot: s, id: S.parts[s] }, 1 + lead.reduce((n, f) => n + (Object.keys(FORMS[f].need).some(k => (PARTS[s][S.parts[s]].up[k] || 0) > 0) ? .5 : 0), 0)]);
  for (const id in PERKS) {
    const p = PERKS[id]; if (!perkOk(S, id) || (p.use && !S.perks[id] && Object.keys(p.use).some(k => t[k] < p.use[k])) || (S.perks[id]?.n || 0) >= p.max || (p.act === 'roam' && has(S, 'snail')) || S.level < (p.min || 0) * 4 || (!S.perks[id] && use.perks >= habits(S))) continue;
    pool.push([{ type: 'perk', id }, (.34 + (lead.some(f => FORMS[f].perk === id && !S.perks[id]) ? .65 : 0) + (S.perks[id] ? .2 : 0))]);
  }
  pool.push([{ type: 'grow' }, .7], [{ type: 'acclim' }, .5]);
  for (const p of pool) if (duetOf(S, p[0])) p[1] *= KN.duet;
  if (plan) for (const p of pool) if (p[0].type !== 'acclim' && toward(S, { rar: 0, ...p[0] })) p[1] *= KN.path;
  const seen9 = (S.dealt || []).flat(), way = plan ? pool.map(p => p[0]).flatMap(o => o.type === 'acclim' ? [{ ...o, k: 'heat' }, { ...o, k: 'cold' }] : [o]).filter(o => toward(S, { rar: 0, ...o })) : []; for (const p of pool) if (seen9.includes(card(p[0])) && !toward(S, { rar: 0, ...p[0] })) p[1] *= KN.again; // what lay there a moment ago stays away for two hands
  let haveP = 0;
  if (due) { const i = pool.findIndex(p => p[0].type === 'perk' && p[0].id === FORMS[due].perk); if (i >= 0) out.push({ ...pool.splice(i, 1)[0][0], rar: Math.max(q.rar || 0, PERKS[FORMS[due].perk].min || 0) }); }
  const draw = () => {
    let W = pool.reduce((n, p) => n + p[1], 0) * rnd(S), i = 0;
    while (i < pool.length - 1 && (W -= pool[i][1]) > 0) i++;
    const o = pool.splice(i, 1)[0][0];
    if (o.type === 'part' && ++haveP > 2) return;
    const r = rnd(S), luck = S.level * .006;
    const min = PERKS[o.id] && o.type === 'perk' ? PERKS[o.id].min || 0 : 0;
    o.rar = Math.max(q.rar || 0, min, r < .06 + luck ? 2 : r < .3 + luck * 2 ? 1 : 0);
    if (duetOf(S, o)) o.rar = 2;
    if (o.type === 'acclim') { const T = BIOMES[S.biome].temp; o.k = Math.max(...T) - t.heat > -Math.min(...T) - t.cold ? 'heat' : 'cold'; }
    if (o.type === 'perk' && PERKS[o.id].cap) { while (o.rar > min && !fits(S, o)) o.rar--; if (!fits(S, o)) return; }
    return o;
  }, deal = () => { let o; while (!o && pool.length) o = draw(); if (o) out.push(o); };
  while (out.length < (odd ? 2 : 3) && pool.length) deal();
  const morph = id => ({ type: 'mut', id, rar: 1, ...(MUTS[id].swap ? { slot: MUTS[id].swap[0], to: MUTS[id].swap[1] } : {}) }); if (odd) out.push(morph(odd.id));
  /* a frame is a promise: a mutation is the one of three that suits this body best, and the rarest frame of the hand goes to the card that gains most by it */
  if (odd && !q.quick) { let best = out[out.length - 1], at = gauge(S, best); for (let i = 0; i < 2 && can.length > 1; i++) { const m = morph(pick(S, can)), n = gauge(S, m); if (n > at) { out[out.length - 1] = best = m; at = n; } } }
  if (!q.quick && out.length === 3) { const L = out.filter(o => o.type !== 'form' && o.type !== 'mut' && !duetOf(S, o) && !(o.type === 'perk' && PERKS[o.id].min)), top = Math.max(0, ...L.map(o => o.rar)), was = L.find(o => o.rar === top), /* on II and III the rarest frame goes to the card for your aim or your Form, not to whatever is worth most; without either, that is only so for KN.frame of the hands */ own = S.tier && !(!plan && !S.forms.length && rnd(S) < KN.frame), line = new Set(own ? S.forms.flatMap(f => Object.keys(FORMS[f]?.need || {})) : []), gain = o => { if (own) return (plan ? toward(S, o) : Object.keys(offerTraits(S, o)).some(k => line.has(k))) ? 50 + Math.max(0, ...Object.values(offerTraits(S, o))) : +(o.rar === top); const A = { ...o, rar: top }; return o.type === 'perk' && PERKS[o.id].cap && !fits(S, A) ? -99 : gauge(S, A) - gauge(S, { ...o, rar: Math.min(...L.map(o => o.rar)) }); };
    if (top && L.length > 1 && L.some(o => o.rar < top)) { const to = L.map(o => [o, gain(o)]).sort((a, b) => b[1] - a[1])[0][0]; if (to !== was && to.rar < top && fitsAt(S, was, to.rar)) { was.rar = to.rar; to.rar = top; } } }
  /* no card may dwarf the other two: the weakest is drawn again, then the strongest comes down a rarity */
  const seen = new Map(); if (!q.quick && !out.some(o => o.type === 'form' || FUSE[o.id])) for (let i = 0; i < 7 && out.length === 3; i++) { const v = out.map(o => [o, seen.get(o) ?? (seen.set(o, gauge(S, o)), seen.get(o))]).sort((a, b) => b[1] - a[1]); if (v[0][1] - v[1][1] < (v[0][0].rar ? KN.gold : KN.run) || duetOf(S, v[0][0])) break; // but a gold frame may lead by more
    if (v[0][0].type === 'mut') { can.splice(can.indexOf(v[0][0].id), 1); if (!can.length) break; out[out.indexOf(v[0][0])] = morph(pick(S, can)); }
    else if (i < 5 && pool.length) { const keep = o => o.type === 'mut' || (due && o.id === FORMS[due].perk) || (plan && toward(S, o) && out.filter(o => toward(S, o)).length < 2), w = keep(v[2][0]) ? v[1][0] : v[2][0]; if (w.type === 'part') haveP--; out.splice(out.indexOf(w), 1); deal(); if (out.length < 3) { out.push(w); break; } } else if (v[0][0].rar > (q.rar || 0) && !(PERKS[v[0][0].id]?.min && v[0][0].type === 'perk') && v[0][0].type !== 'mut') { v[0][0].rar--; seen.delete(v[0][0]); } else break; }
  /* an aim is never left without a card for two hands in a row */
  if (plan && S.dry && !q.quick && way.length && !out.some(o => o.type === 'form' || FUSE[o.id] || toward(S, o))) { const o = pick(S, way), i = Math.max(0, out.findLastIndex(o => o.type !== 'mut')); out[i] = { ...o, rar: Math.max(1, q.rar || 0, o.type === 'perk' && PERKS[o.id].min || 0) }; }
  { const fit = o => o.type === 'form' || FUSE[o.id] ? 99 : plan && toward(S, o) ? 50 + o.rar : o.type === 'mut' ? -1 : lead.reduce((n, f, i) => n + (o.type === 'perk' ? (FORMS[f].perk === o.id && !S.perks[o.id] ? 3 : 0) : Object.entries(offerTraits(S, o)).reduce((m, [k, v]) => m + (FORMS[f].need[k] > t[k] ? v : 0), 0)) / (i + 1), 0) + o.rar; out.sort((a, b) => fit(b) - fit(a)); } // the card that leads somewhere comes first
  /* while a hard time is coming and the body is not ready, one card of the three always raises the trait it names, if the body can */
  { const h = hard(S), w = out[out.length - 1]; if (h && h.got < h.need && !q.quick && w && w.type !== 'form' && !FUSE[w.id] && !out.some(o => (offerTraits(S, o)[h.k] || 0) > 0)) { const rar = Math.max(1, q.rar || 0), l = h.k === 'heat' || h.k === 'cold' ? [{ type: 'acclim', k: h.k, rar }] : Object.keys(S.parts).filter(s => (S.dev[s] || use.parts < LIMIT.parts) && PARTS[s][S.parts[s]].up[h.k] > 0).map(s => ({ type: 'part', slot: s, id: S.parts[s], rar })).sort((a, b) => offerTraits(S, b)[h.k] - offerTraits(S, a)[h.k]); if (l.length) { const i = out.findIndex(o => o.type === 'acclim' && l[0].type === 'acclim'); out[i < 0 ? out.length - 1 : i] = l[0]; } } }
  if (!q.quick) { S.dry = plan && !out.some(o => o.type === 'form' || toward(S, o)) ? (S.dry || 0) + 1 : 0; S.dealt = [out.map(card), ...(S.dealt || [])].slice(0, 2); }
  return out;
}
const scale = (t, r) => Object.fromEntries(Object.entries(t).map(([k, v]) => [k, Math.max(1, Math.round(v * RARITY[r].m))]));
function offerTraits(S, o) {
  if (o.type === 'mut') { const m = MUTS[o.id], t = { ...m?.t }; if (m?.swap) { const [slot, id] = m.swap, was = PARTS[slot][S.parts[slot]]; add(t, PARTS[slot][id].t); add(t, was.t, -1); } for (const k in t) if (!t[k]) delete t[k]; return t; }
  if (o.type === 'part') return scale(PARTS[o.slot][o.id].up, o.rar);
  if (o.type === 'grow') return { size: [1, 1, 2][o.rar], bite: [1, 2, 2][o.rar], armor: [1, 1, 2][o.rar] };
  if (o.type === 'acclim') return { [o.k]: [3, 4, 6][o.rar] };
  return {};
}
function take(S, o) {
  if (o.type === 'form') { S.forms.push(o.id); if (S.plan === o.id) delete S.plan; } // grown into: the next one is a new question
  else if (o.type === 'mut') { const m = MUTS[o.id]; (S.mut ||= []).push(o.id);
    if (m) { S.mutN = (S.mutN || 0) + 1; if (m.t) add(S.bonus, m.t); if (m.lose) S.food *= 1 - m.lose;
      if (m.swap) { S.parts = { ...S.parts, [m.swap[0]]: m.swap[1] }; me(S).look[m.swap[0]] = m.swap[1]; if (S.show) delete S.show[m.swap[0]]; S.diet = PARTS.mouth[S.parts.mouth].diet; } } }
  else if (o.type === 'perk') { const p = S.perks[o.id] ||= { n: 0, v: 0 }; p.n++; p.v += RARITY[o.rar].m / (PERKS[o.id].min ? RARITY[PERKS[o.id].min].m : 1); }
  else { const tr = offerTraits(S, o), tx = tax(S, tr); add(S.bonus, tr); add(S.bonus, tx); if (o.type === 'part') { S.dev[o.slot] = (S.dev[o.slot] || 0) + 1; S.lvl[o.slot] = S.lvl[o.slot] || 0; S.show ||= {}; S.show[o.slot] = (S.show[o.slot] || 0) + 1 + o.rar * .5; } }
  if (o.type === 'form' || (o.type === 'mut' && FUSE[o.id])) S.big = o.id; // the newest Form or fusion leads the drawing; a plain mutation leaves that as it is
  S.last = o.type === 'part' ? o.slot : o.type === 'perk' ? 'perk:' + o.id : o.type === 'mut' ? 'mut:' + o.id : o.type === 'acclim' ? o.k : S.last; // what the eye should go to
  sync(S); if (S.kin) S.kin.push([S.turn, o.type, o.type === 'part' ? o.slot : o.id || o.trait || '', o.rar || 0, TK.map(k => Math.round(me(S).t[k] * 10) / 10)]);
  if (o.type === 'form') tell(S, 9, 'form' + o.id, `Became ${FORMS[o.id].name}`); else if (o.type === 'mut') tell(S, ...FUSE[o.id] ? [8.5, 'fuse', `Fused into something new: ${FUSE[o.id].name}`] : [5, 'mut', `Changed for good: ${MUTS[o.id].name}`]); else if (o.type === 'perk') { if (S.perks[o.id].n === 1) tell(S, 3 + o.rar * .5, 'perk', `Learned ${PERKS[o.id].name}`); } else if (o.type === 'part' && o.slot !== 'body') tell(S, 2.5 + o.rar * .5, 'part', `Grew finer ${PARTS[o.slot][S.parts[o.slot]].name.toLowerCase()}`);
}
/* The story of a run, kept as it happens: S.tale = [[turn, weight, key, text]]. One line a key: the weightiest, the first of equals */
function tell(S, w, k, text) { if (!S.tale) return; const o = S.tale.find(q => q[2] === k); if (o && o[1] >= w) return; if (o) S.tale.splice(S.tale.indexOf(o), 1); S.tale.push([S.turn, Math.round(w * 10) / 10, k, text]); }
const the = n => 'the ' + n.replace(/^The /, ''), start = S => TIERS[S.tier].start;
/* what a turn adds to it. Four things are also said on the stage, once a run: R.marks = [[title, line]] */
function chronicle(S, R, ev) {
  if (!S.tale) return; const n = heads(S), mark = (k, t, s) => { if (!(S.marked ||= {})[k]) { S.marked[k] = S.turn; (R.marks ||= []).push([t, s]); return true; } }, big = R.eatenBy.slice().sort((a, b) => b.n - a.n)[0], nameOf = e => e.name || S.sp.find(s => s.id === e.id)?.name || 'something';
  if (R.hunt?.how === 'beaten') { if (mark('foil', 'First pack beaten', `${R.hunt.name} got only the slowest`)) tell(S, 6, 'foil', `Beat a pack for the first time: ${the(R.hunt.name)}`); }
  for (const e of ev) if (e.type === 'repelled') { tell(S, 7, 'rep' + e.id, `Drove out ${the(e.name)} for good`); mark('rep', 'Driven out', `${e.name} will not be back`); } else if (e.type === 'extinct') { const s = S.sp.find(s => s.id === e.id); if (e.by) tell(S, 5, 'ate', `Ate the last of ${the(e.name)}`); else if (s?.kind === 'carn') tell(S, 6.5, 'out', `Outlasted ${the(e.name)}`); }
  if (n >= start(S) * 2 && mark('two', 'Twice as many', `${n} alive`)) tell(S, 5.5, 'two', `Twice as many as at the start: ${n}`);
  if (n >= start(S) * 3 && mark('three', 'Three times as many', `${n} alive`)) tell(S, 6.2, 'two', `Three times as many as at the start: ${n}`);
  if (R.dom >= .5 && mark('land', 'Most of the land is yours', '')) tell(S, 7.2, 'land', `Held more than half of the land`);
  for (const l of [9, 5]) if (S.level >= l) { mark('hard' + l, l > 5 ? 'Hardened again' : 'Hardened', `Your changes spare you ${Math.round((1 - 1 / (1 + KN.lvc * (S.level - 1))) * 100)}% of the losses`); break; }
  if (big && big.n >= 3) tell(S, 3.5 + big.n / Math.max(6, R.from) * 6, 'loss', `Lost ${Math.round(big.n)} in one turn to ${the(nameOf(big))}`);
  if (n > 1 && n <= 6 && n < (S.least || 99)) { S.least = n; tell(S, 7.5 - n * .01, 'low', `Only ${n} were left`); } else if (S.least && n >= start(S) && !S.marked?.back) { mark('back', 'Back in numbers', `From ${S.least} to ${n}`); tell(S, 7.4, 'back', `Back from ${S.least} to ${n}`); }
  if (n < 2) { const d = [[R.hunted, `The last fell to ${big ? the(nameOf(big)) : 'the hunters'}`], [R.parasites, 'The last fell to parasites'], [R.hunger, 'The last of them starved'], [R.exposure, R.temp < 0 ? 'The last of them froze' : 'The heat took the last of them']].sort((a, b) => b[0] - a[0])[0]; tell(S, 10, 'end', d[0] > 0 ? d[1] : 'The last of them died out'); }
  else if (S.turn >= S.max && !S.deep) tell(S, 10, 'end', `${n} of them saw the end`);
}
/* the three to five lines worth telling, in order: [{ t, w, text }]. Null for a run from before there were stories */
const tale = (S, n = 5) => S.tale ? S.tale.slice().sort((a, b) => b[1] - a[1]).slice(0, n).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map(([t, w, , text]) => ({ t, w, text })) : null;
/* The family line: S.root = the parts it began with, S.kin = [[turn, type, slot or id, rarity, traits]], one a pick. bodyAt(S, i) is the run as it looked after pick i (0: the ancestor), ready for ART.now */
function bodyAt(S, i) {
  if (!S.kin) return null; const L = S.kin.slice(0, i), C = { ...S, seed: S.seed + '#' + i, parts: { ...S.root }, show: {}, perks: {}, forms: [], mut: [], last: undefined, big: undefined, lost: undefined, picks: i, turn: L.at(-1)?.[0] || 0 }, t = (L.at(-1) || [, , , , S.t0])[4];
  for (const [, type, id, rar] of L) { if (type === 'form') C.forms.push(id); else if (type === 'mut') { C.mut.push(id); const w = MUTS[id]?.swap; if (w) { C.parts[w[0]] = w[1]; delete C.show[w[0]]; } } else if (type === 'perk') { const p = C.perks[id] ||= { n: 0, v: 0 }; p.n++; p.v += RARITY[rar].m / (PERKS[id].min ? RARITY[PERKS[id].min].m : 1); } else if (type === 'part') C.show[id] = (C.show[id] || 0) + 1 + rar * .5; if (type === 'form' || FUSE[id]) C.big = id; if (/part|perk|mut/.test(type)) C.last = type === 'part' ? id : type + ':' + id; }
  C.sp = [{ ...S.sp[0], t: Object.fromEntries(TK.map((k, j) => [k, t[j]])) }]; return C;
}
function skip(S) { S.food = Math.min(foodCap(S), S.food + me(S).pop * .8); }

/* Invaders: the native and one chimera, one enters. Each teaches you the thing it is best at. */
/* The last stage: your own past winners live there. An heir takes the place of a native that eats what it eats, with its own body and habits but no more strength than that native had */
function settler(S, d) {
  if (!S.heirs || !/herb|carn|omni/.test(d.kind)) return d; const free = S.heirs.filter(h => !S.sp.some(s => s.name === h.name)), i = S.heirs.indexOf(free.find(h => h.diet === d.kind) || free.find(h => h.diet === 'omni' || d.kind === 'omni')); if (i < 0) return d;
  const h = S.heirs.splice(i, 1)[0], T = Object.fromEntries(TK.map((k, j) => [k, Math.max(0, h.t[j] || 0)])), sum = o => TK.reduce((n, k) => n + Math.max(0, o[k] || 0), 0), f = sum(d.t) / Math.max(1, sum(T)), t = {}; for (const k of TK) if (T[k] * f >= .5) t[k] = Math.round(T[k] * f); t.size = Math.max(1, d.t.size || 1); if (d.kind !== 'herb') t.bite = Math.max(t.bite || 0, Math.min(d.t.bite || 0, 3));
  return { name: h.name, kind: d.kind, pop: d.pop, t, look: { ...h.parts, c: h.c, pat: h.pat || 0, heir: h.at, was: h.big || '' }, apex: d.apex, gift: d.gift, heir: h.at };
}
function invaders(S, n) {
  const here = new Set(S.sp.map(s => s.name)), [nat, ...mix] = BIOMES[S.biome].arrive[n].slice(1).map(d => BIOMES[S.biome].alt?.find(a => a.for === d.name && S.alt?.includes(a.name)) || d).filter(d => !here.has(d.name)), list = [nat, mix.length && pick({ rng: S.seed + n * 7919 | 0 }, mix)].filter(Boolean); // from the seed, so a reloaded save offers the same pair
  let had; return list.map(d => { // two newcomers never bring the same gift
    d = clone(d); { const h = S.heirs && settler({ ...S, heirs: S.heirs.slice() }, d); if (h && h !== d) d = h; } const best = had = Object.entries(d.t).filter(([k]) => k !== had && !['heat', 'cold', 'size', 'immune', 'gut', 'fert'].includes(k)).sort((a, b) => b[1] - a[1])[0][0];
    d.gift = { [best]: 2 }; if (n === 2) d.gift = { [best]: 3, [S.diet === 'herb' ? 'fert' : 'bite']: 1 };
    return d;
  });
}
function invade(S, d) { const s = addSp(S, d, TIERS[S.tier].boost); s.t.speed += 0; s.base = d.pop; add(S.bonus, d.gift); sync(S); return s; }

function drawWager(S) {
  const Y = me(S), ok = WAGERS.filter(w => !w.band && !S.seen.includes(w.id) && (!w.min || Y.pop >= w.min) && (!w.apex || (S.arrivals.length === 1 && S.arrivals[0] - S.turn > 6)) && (!w.herb || S.diet !== 'carn') && (!w.hunter || (!S.truce && S.sp.some(s => s.kind === 'carn' && s.pop > 1))) && (!w.rival || S.sp.some(s => s.kind === 'omni' && s.pop > 1)) && (!w.need || Object.entries(w.need).every(([k, v]) => Y.t[k] >= v)));
  if (!ok.length) return null; const w = pick(S, ok); S.seen.push(w.id); return w.id;
}
/* the last stand. false: nobody arrived */
function stand(S, id) {
  const Y = me(S); S.stood = id; if (S.did) S.did.stand = id;
  if (id === 'hold') { S.vigil = S.turn + 3; return true; }
  if (rnd(S) < .5) { S.over = 'extinct'; Y.pop = 0; tell(S, 10, 'end', 'The last of them went over the hills, and were never heard of again'); return false; }
  Y.pop += 3; S.away = S.quiet = S.turn + 3; S.hunt = null; tell(S, 9, 'stand', 'Walked away from everything, and found a valley without hunters'); return true;
}
/* spent: the last stand is behind them, three or fewer are left, and the flag is five turns off or more. One run in 78 measured came back from there, so the player may close the book: the same reward as playing the last three turns out */
const spent = S => !!S.stand && !S.tut && !(S.vigil > S.turn) && !(S.away > S.turn) && heads(S) <= 3 && S.max - S.turn >= 5 && !S.over;
function release(S) { if (!spent(S)) return; S.let = 1; tell(S, 10, 'end', `The last ${heads(S)} lay down together, and were not alone`); me(S).pop = 0; S.over = 'extinct'; }
function accept(S, id) {
  const Y = me(S), hunters = S.sp.filter(s => s.kind === 'carn' && s.pop > 0);
  const top = hunters.sort((a, b) => b.t.bite * b.pop - a.t.bite * a.pop)[0];
  if (S.did) S.did.deal++;
  switch (id) {
    case 'carcass': S.food += Y.pop * 2; S.feast = S.turn + 5; if (top) top.t.sense += 2; break;
    case 'contest': S.contest = 3; break;
    case 'band': { const [j, n, t] = WAGERS.find(w => w.id === id).band; Y.pop += j; S.food *= .5; S.cache *= .5; S.band = { n, at: S.turn + t }; break; }
    case 'fever': { const n = Y.pop * .2; Y.pop -= n; S.deaths.wager += n; add(S.bonus, { immune: 3, detox: 1 }); break; }
    case 'warren': Y.pop += 4; for (const s of S.sp) if (s.kind === 'para') s.pop *= 2; break;
    case 'fallow': S.fallow = 4; S.queue.push({ q: 'level', why: 'Lean seasons', rar: 1 }); break;
    case 'spare': S.food = Math.max(0, S.food - Y.pop); (S.due ||= []).push({ id, at: S.turn + 7 }); break;
    case 'sow': S.food = Math.max(0, S.food - Y.pop); (S.due ||= []).push({ id, at: S.turn + 5 }); break;
    case 'rob': { const o = S.sp.filter(s => s.kind === 'omni' && s.pop > 0).sort((a, b) => b.pop - a.pop)[0]; S.food += Y.pop * 3; S.feast = S.turn + 5; (S.due ||= []).push({ id, at: S.turn + 2, sp: o.id }); break; }
    case 'move': { const n = Y.pop / 7; Y.pop -= n; S.deaths.wager += n; S.food = 0; S.cache = 0; for (const s of S.sp) if (s.kind === 'plant') s.pop = Math.max(s.pop, s.base * 1.3); S.hunt = null; S.quiet = S.turn + 6; break; }
    case 'truce': S.truce = { id: top.id, until: S.turn + 6 }; if (S.hunt?.id === top.id) S.hunt = null; break;
    case 'orphans': Y.pop += 5; (S.due ||= []).push({ id, at: S.turn + 6, sp: top.id }); break;
    case 'shed': add(S.bonus, { speed: 3, fert: 1, armor: -2 }); break;
    case 'wake': S.arrivals[0] -= 5; S.queue.push({ q: 'level', why: 'Something wakes', rar: 2 }); break;
    case 'exiles': Y.pop += 2; S.food = 0; add(S.bonus, { armor: 2 }); break;
    case 'teach': for (const s of hunters) s.t.speed += 1; S.queue.push({ q: 'level', why: 'A lesson in teeth', rar: 1 }); break;
  }
  sync(S);
}
/* Honest preview: the real rules on a copy, minus the ±12% noise. */
/* a dry step changes numbers only, so the long records and the looks are lent, not copied */
const lend = S => { const { tale, kin, sp, ...o } = S, C = clone(o); C.tale = tale; C.kin = kin; C.sp = sp.map(s => { const { hist, muts, look, ...q } = s, c = clone(q); c.hist = hist; c.muts = muts; c.look = s.kind === 'you' ? clone(look) : look; return c; }); return C; };
function forecast(S, action) { return step(lend(S), action, true); }
/* a strike is one turn off: what meets it best then, and what to do with the turn before. Guesses with other dice than fate will use */
function ahead(S) {
  const acts = C => Object.keys(ACTIONS).filter(a => !banned(C, a)), v = r => Math.log(Math.max(.1, r.to)) - (r.food < r.to * .5 ? .3 : 0); let top;
  for (const now of acts(S)) { const C = clone(S); C.rng = C.rng * 31 + 77 | 0; step(C, now); if (C.over) continue; for (const then of acts(C)) { const n = v(forecast(C, then)); if (!top || n > top.n) top = { now, then, n }; } } return top;
}
/* Hunting pressure on you right now, for intent display. */
function threats(S, action) { return forecast(S, action || 'feed').eatenBy.filter(e => e.n > .08).sort((a, b) => b.n - a.n); }

globalThis.SIM = { tip, mastery, leads, fear: KN.sweat, freed, asked, isIt, dare, daresAt, COUNTER, deeds, nextDeed, toKeep, wise, hard, think, duets, duetOf, spell, great, spent, release, nutty, BINS, bins, NUTS, nuts, strangers, longest, callers, call, water, WATER, slope, SNOW, stand, stands: () => RULES.STANDS.map(w => w.id), ahead, toward, steps, paths, asks, aim, tide, swims, grand, heir, tale, bodyAt, earn, renew, gifts, isle, friend, home, levelCoats, promises, answer, breaks, bounties, bountyFor, bountyText, bounty, coatsOf, lesson, banned, fused, fusions, trial, wild, score, daily, record, worn, value, gauge, has, mutOk, fuseState, nearFuse, awake, abil, access, opens, tax, slots, LIMIT, SHELL, strike, newRun, step, offers, take, skip, invaders, invade, accept, forecast, threats, grazed, attention, dominion, need, foodCap, heads, me, edge, envOf, exposure, formState, formOk, offerTraits, eats, clone, rnd, TK, buildTraits };
})();
