// What is each card and wager worth? node tools/worth.mjs [runs] [tier 0-2]. Random picks among the three offered, so "taken minus passed over" is unbiased. Unit: % of the run survived.
import { play, BUILDS, BOTS, suit } from './bots.mjs';
const N = +process.argv[2] || 200, tier = +(process.argv[3] ?? 1), C = {}, names = Object.keys(BUILDS), R = Math.random;
const note = (l, k, y) => l.push([k, y]), se = a => { const m = a.reduce((x, y) => x + y, 0) / a.length; return [m, a.reduce((s, x) => s + (x - m) ** 2, 0) / a.length / a.length]; };
for (let i = 0; i < N; i++) { const L = [];
  BOTS.dice = { ...BOTS.good, pick: (S, os) => { const n = R() * os.length | 0; os.forEach((o, j) => note(L, o.type === 'part' ? `${o.slot}.${o.id}` : o.id ? `${o.type} ${o.id}` : o.type, j === n)); return os[n]; }, wager: S => { const id = S.wid, y = R() < .5; note(L, 'wager ' + id, y); return y; } };
  const biome = DATA.ORDER[i % DATA.ORDER.length], b = names[Math.floor(i / DATA.ORDER.length) % names.length], { S } = play('dice', { biome, tier, parts: suit(BUILDS[b], biome), name: 'X', coat: 0 }), v = S.turn / S.max * 100;
  for (const [k, y] of L) (C[k] ||= [[], []])[+y].push(v); }
for (const [k, [n, y]] of Object.entries(C).map(([k, c]) => [k, c, c[0].length > 9 && c[1].length > 9 ? se(c[1])[0] - se(c[0])[0] : -99]).sort((a, b) => b[2] - a[2]).map(x => [x[0], x[1]])) if (n.length > 9 && y.length > 9) { const [a, p] = se(y), [b, q] = se(n); console.log(k.padEnd(18), (a - b >= 0 ? '+' : '') + (a - b).toFixed(1), '±' + (1.96 * Math.sqrt(p + q)).toFixed(1), `taken ${y.length} passed ${n.length}`); }
