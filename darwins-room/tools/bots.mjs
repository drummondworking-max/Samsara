// Balance harness: node tools/bots.mjs [runs] [biome]. Run one biome per process to go parallel. Plays whole runs with bots of differing skill.
import fs from 'fs'; import vm from 'vm'; import path from 'path';
if (process.env.KN) globalThis.KN = JSON.parse(process.env.KN);
const dir = path.join(path.dirname(new URL(import.meta.url).pathname), '..');
for (const f of ['data.js', 'rules.js', 'sim.js']) vm.runInThisContext(fs.readFileSync(path.join(dir, f), 'utf8'), f);
const { FOUNDERS, ORDER, PARTS } = DATA, N = +process.argv[2] || 60;
const R = Math.random;
export const util = (S, r, X = { xp: .22 }) => { // what a thoughtful player weighs up
  if (r.no) return -99; const p = r.to, low = r.food / Math.max(1, p);
  return Math.log(Math.max(.5, p)) * 10 + Math.min(low, 1.5) * 3.2 + r.xp * X.xp - (p < 6 ? 6 : 0);
};
/* A founder as the game really starts it: the sculpted shape changes traits and food, so the bare parts are not the same animal. */
export const born = f => { if (!globalThis.CREATOR) { const U = new Proxy(function () {}, { get: (t, k) => k === Symbol.toPrimitive ? () => 0 : U, apply: () => U, construct: () => U, set: () => true }), had = globalThis.document; globalThis.document = U; globalThis.addEventListener ||= () => {}; for (const q of ['art.js', 'body.js', 'creator.js']) vm.runInThisContext(fs.readFileSync(path.join(dir, q), 'utf8'), q); globalThis.document = had; }
  const D = CREATOR.fresh(typeof f === 'string' ? FOUNDERS.find(q => q.name === f) : f), sh = CREATOR.shapeTraits(D); return { parts: D.parts, name: D.name, coat: D.c, at: D.at, pat: D.pat /* looks only: the rules never read them */, mod: sh.t, upAdj: sh.up, body: D.body }; };
/* One starting body per niche, plus a jack of all trades. */
export const BUILDS = {
  climber: { body: 'lope', mouth: 'molar', eyes: 'wide', ears: 'nub', legs: 'paw', arms: 'claw', skin: 'fur', tail: 'stub' },
  flyer: { body: 'slink', mouth: 'fang', eyes: 'bead', ears: 'nub', legs: 'paw', arms: 'moth', skin: 'fur', tail: 'stub' },
  cracker: { body: 'hunch', mouth: 'beak', eyes: 'bead', ears: 'nub', legs: 'paw', arms: 'claw', skin: 'hide', tail: 'stub' },
  hoarder: { body: 'puff', mouth: 'molar', eyes: 'bead', ears: 'nub', legs: 'paw', arms: 'spade', skin: 'fur', tail: 'stub' },
  fortress: { body: 'puff', mouth: 'molar', eyes: 'bead', ears: 'nub', legs: 'paw', arms: 'fore', skin: 'plate', tail: 'whip' },
  breeder: { body: 'puff', mouth: 'molar', eyes: 'bead', ears: 'nub', legs: 'hoof', arms: 'fore', skin: 'fur', tail: 'fan' },
  venom: { body: 'puff', mouth: 'molar', eyes: 'bead', ears: 'cap', legs: 'paw', arms: 'fore', skin: 'slick', tail: 'stub' },
  stealth: { body: 'slink', mouth: 'mixed', eyes: 'wide', ears: 'nub', legs: 'paw', arms: 'fore', skin: 'fur', tail: 'brush' },
  jack: { body: 'lope', mouth: 'mixed', eyes: 'wide', ears: 'tall', legs: 'paw', arms: 'fore', skin: 'hide', tail: 'whip' }
};
/* what anyone reading the climate warning would wear */
export const suit = (p, b) => b === 'desert' ? { ...p, skin: p.skin === 'fur' ? 'hide' : p.skin, ears: p.ears === 'nub' ? 'tall' : p.ears } : b === 'mountain' && p.skin !== 'fur' ? { ...p, tail: 'brush' } : { ...p };
export const BOTS = {
  spread: { act: S => BOTS.good.act(S), wager: S => BOTS.good.wager(S), pick: (S, os) => { const t = SIM.me(S).t; return os.filter(o => o.type !== 'form').map(o => [o, Math.min(...Object.keys(SIM.offerTraits(S, o)).map(k => t[k]), 9)]).sort((a, b) => a[1] - b[1])[0]?.[0] || os[0]; } }, // always shores up its weakest trait
  random: { act: S => ['feed', 'breed', 'hide', 'roam'][R() * 4 | 0], pick: (S, o) => o[R() * o.length | 0], wager: () => R() < .5 },
  /* plays every action out for real, then the best answer to what it leads to */
  wise: { act: S => { let b, m = -1e9; for (const a of ['feed', 'breed', 'hide', 'roam']) { if (SIM.banned(S, a)) continue; const C = SIM.clone(S); C.rng = R() * 2 ** 31 | 0; SIM.step(C, a); const v = C.over === 'extinct' ? -50 : C.over ? Math.log(SIM.me(C).pop) * 10 : Math.max(...['feed', 'breed', 'hide', 'roam'].map(k => util(C, SIM.forecast(C, k)))) + (C.xp - S.xp + (C.level - S.level) * 15) * .22; if (v > m) { m = v; b = a; } } return b; }, pick: (S, o) => BOTS.good.pick(S, o), wager: S => BOTS.good.wager(S) },
  mono: { act: () => 'feed', pick: (S, o) => o[0], wager: () => false },
  greedy: { act: S => ['feed', 'breed', 'hide', 'roam'].filter(a => !SIM.banned(S, a)).map(a => [a, SIM.forecast(S, a).to]).sort((a, b) => b[1] - a[1])[0][0], pick: (S, o) => o[R() * o.length | 0], wager: () => R() < .5 },
  good: { act: S => ['feed', 'breed', 'hide', 'roam'].map(a => [a, util(S, SIM.forecast(S, a), { xp: .22 })]).sort((a, b) => b[1] - a[1])[0][0],
    pick: (S, os) => { let b, m = -1e9; for (const o of os) { let v = 0; if (o.type === 'form') v = 99; else for (let k = 0; k < 4; k++) { const C = SIM.clone(S); C.turn += k; const n0 = SIM.forecast(C, k % 2 ? 'breed' : 'feed'); SIM.take(C, o); const n = SIM.forecast(C, k % 2 ? 'breed' : 'feed'); v += (n.to - n0.to) + (n.food - n0.food) * .3; } if (v > m) { m = v; b = o; } } return b; }, wager: S => SIM.me(S).pop > 14 },
};
/* Picks a Form on turn one, the nearest its body allows, and takes whatever leads there. Otherwise plays like good. */
BOTS.careful = { ...BOTS.good, act: S => { const K = ['feed', 'breed', 'hide', 'roam'].filter(a => !SIM.banned(S, a)), P = S.hunt ? S.hunt.at - S.turn : 9, best = () => K.map(a => [a, SIM.forecast(S, a).to]).sort((a, b) => b[1] - a[1])[0][0]; if (P === 1) { const q = SIM.ahead(S); if (q) return q.now; } if (P && K.includes('feed') && (S.food < SIM.me(S).pop * .5 || (SIM.hard(S)?.left < 4 && !SIM.hard(S).by))) return 'feed'; return best(); } }; // reads what the screen says, and no further
const goal = S => S.goal ||= Object.keys(RULES.FORMS).filter(f => SIM.formOk(S, f)).sort((a, b) => SIM.formState(S, b).score - SIM.formState(S, a).score)[0];
BOTS.aim = { ...BOTS.good, pick: (S, os) => { const f = RULES.FORMS[goal(S)], t = SIM.me(S).t, v = os.map(o => { const tr = SIM.offerTraits(S, o); return [o, o.type === 'form' ? 99 : o.type === 'perk' ? (o.id === f.perk && !S.perks[o.id] ? 9 : 0) : Object.entries(f.need).reduce((n, [k, x]) => n + Math.max(0, Math.min(tr[k] || 0, x - t[k])), 0)]; }).sort((a, b) => b[1] - a[1]); if (!v[0][1] && S.rr > 0) return null; return v[0][1] ? v[0][0] : BOTS.good.pick(S, os); } };
export function play(bot, cfg) {
  const S = SIM.newRun({ ...cfg, seed: R() * 2 ** 31 | 0 }), B = BOTS[bot]; S.rr = S.diet === 'omni' ? 4 : 2; S.tag = cfg.tag; if (cfg.at) { S.at = SIM.clone(cfg.at); S.pat = cfg.pat; } let rep = {}, trace = [];
  while (!S.over) {
    const a = B.act(S); rep[a] = (rep[a] || 0) + 1; const r = SIM.step(S, a); trace.push([a, r]);
    while (!S.over && S.queue.length) { const q = S.queue.shift();
      if (q.q === 'level') { if (SIM.asks(S)) SIM.aim(S, B.plan ? B.plan(S, SIM.paths(S)) : ''); let o; while (!(o = B.pick(S, SIM.offers(S, q)))) S.rr--; SIM.take(S, o); }
      else if (q.q === 'arrive') { const l = SIM.invaders(S, q.n); SIM.invade(S, l[R() * l.length | 0]); }
      else if (q.q === 'stand') { const k = B.stand ? B.stand(S) : 'hold'; if (k) SIM.stand(S, k); }
      else if (q.q === 'kin') { const L = SIM.callers(S); if (L.length && !process.env.NOCALL) SIM.call(S, L[0].id); }
      else if (q.q === 'event') rep.ev = (rep.ev || 0) + 1;
      else { S.wid = q.id; if (B.wager(S)) SIM.accept(S, q.id); } }
  }
  return { S, rep, trace };
}
if (process.argv[1].endsWith('bots.mjs')) {
  const mode = process.argv[3];
  if (mode === 'trace') {
    const { S, trace } = play('good', { biome: process.argv[4] || 'forest', tier: +process.argv[5] || 0, parts: { ...FOUNDERS[+process.argv[6] || 0].parts }, name: 'X', coat: 0 });
    for (const [a, r] of trace) console.log(a.padEnd(6), 'pop', r.from.toFixed(1), '->', r.to.toFixed(1), 'born', r.born.toFixed(1), 'hunt', r.hunted.toFixed(1), 'para', r.parasites.toFixed(1), 'cold', r.exposure.toFixed(1), 'hungr', r.hunger.toFixed(1), 'food', r.food.toFixed(0), '+' + r.gained.toFixed(0) + '/' + r.need.toFixed(0), 'dom', r.dom.toFixed(2), r.events.filter(e => e.type === 'mut').map(e => `${e.name}:${e.trait}${e.vs === 0 ? '!' : ''}`).join(' '));
    console.log(S.over, 'lv', S.level, 'forms', S.forms, SIM.me(S).t); for (const s of S.sp) console.log(s.name, s.kind, s.hist.filter((_, i) => i % 4 == 0).map(x => Math.round(x)).join(' '), s.muts.map(m => m.trait + (m.vs === 0 ? '!' : '')).join(','));
  } else if (mode === 'niche') { // do specialists beat a jack of all trades?
    const B = BUILDS;
    const biome = process.argv[4] || 'forest', tier = +(process.argv[5] ?? 1); let line = `${biome} ${tier + 1}`.padEnd(12); for (const k in B) { if (process.argv[6] && !process.argv[6].split(',').includes(k)) continue; let w = 0, tn = 0, fm = 0; const why = {}; for (let i = 0; i < N; i++) { const { S } = play(k === 'jack' ? 'spread' : process.env.BOT || 'good', { biome, tier, parts: suit(B[k], biome), name: 'X', coat: 0 }); w += S.over === 'won'; fm += S.forms.length > 0; tn += S.turn; for (const d in S.deaths) why[d] = (why[d] || 0) + S.deaths[d]; } line += ` ${k} ${Math.round(w / N * 100)}%`; if (process.env.BOT === 'aim') line += ` f${Math.round(fm / N * 100)}`; if (process.env.WHY) { const all = Object.values(why).reduce((a, b) => a + b, 0); line += ` (t${Math.round(tn / N)} ${Object.entries(why).map(([d, n]) => d.slice(0, 4) + Math.round(n / all * 100)).join(' ')})`; } } console.log(line);
  } else for (const tier of [0, 1, 2]) for (const biome of ORDER.filter(x => !mode || x === mode)) { let line = `${biome} ${tier + 1}`.padEnd(12);
    for (const bot of ['random', 'greedy', 'good']) { line += ` | ${bot}`; for (const f of FOUNDERS) { let w = 0, lv = 0, fm = 0, tn = 0; for (let i = 0; i < N; i++) { const { S } = play(bot, { biome, tier, parts: { ...f.parts }, name: 'X', coat: 0 }); w += S.over === 'won'; lv += S.level; fm += S.forms.length; tn += S.turn; } line += ` ${f.diet[0]}${Math.round(w / N * 100)}%` + (bot === 'good' ? `(lv${(lv / N).toFixed(0)} f${(fm / N).toFixed(1)} t${(tn / N).toFixed(0)})` : ''); } }
    console.log(line); }
}
