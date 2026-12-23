// How hard are the challenges? node tools/goals.mjs [runs] [ids]: one bot plays to win the challenge, one plays as usual and may win it by chance.
import { play, born, BOTS, util } from './bots.mjs';
const N = +process.argv[2] || 20, T = RULES.TRIALS, ids = process.argv[3] ? process.argv[3].split(',') : Object.keys(T), A = ['feed', 'breed', 'hide', 'roam'];
const best = (S, ok, bonus = () => 0) => { const L = A.filter(ok); return (L.length ? L : A).map(a => { const r = SIM.forecast(S, a); return [a, util(S, r) + bonus(a, r)]; }).sort((a, b) => b[1] - a[1])[0][0]; };
const WAY = {
  tufflet: { act: S => best(S, a => a !== 'hide') }, skerrit: { act: S => best(S, a => a !== 'feed') },
  vesk: { act: S => best(S, a => a !== 'breed' || S.did.breed < 3, a => a === 'breed' && S.sp[0].pop > 9 ? -6 : 0) },
  pockets: { wager: S => S.sp[0].pop > 7 }, waddock: { act: S => best(S, () => 1, a => a === 'roam' && S.did.roam < 14 ? 1.5 : 0) },
  bibbet: { pick: (S, os) => { const l = os.filter(o => { const C = SIM.clone(S); SIM.take(C, o); return SIM.abil(C, C.sp[0]).climb; }); return BOTS.good.pick(S, l.length ? l : os); } },
  grumbo: { pick: (S, os) => os.find(o => o.type === 'mut') || BOTS.good.pick(S, os) },
  nettock: { act: S => S.hunt?.at === S.turn && S.did.stood < 2 && SIM.forecast(S, 'feed').hunt.foiled ? 'feed' : BOTS.good.act(S), pick: (S, os) => os.filter(o => o.type !== 'form').map(o => [o, (SIM.offerTraits(S, o).armor || 0) + (SIM.offerTraits(S, o).toxin || 0)]).sort((a, b) => b[1] - a[1]).filter(o => o[1])[0]?.[0] || BOTS.good.pick(S, os) },
  dolmer: { act: S => S.turn > S.max - 9 ? best(S, () => 1, (a, r) => Math.min(40, r.cache) * .15) : BOTS.good.act(S), pick: (S, os) => os.find(o => o.id === 'store') || BOTS.good.pick(S, os) },
  flittern: { act: S => best(S, a => S.turn % 4 > 1 || a === 'hide' || a === 'breed') },
  wicklet: { act: S => best(S, () => 1, (a, r) => r.to > 16.5 ? -(r.to - 16.5) * 5 : 0) },
};
for (const id of ids) { const q = T[id]; BOTS.t = { ...BOTS.good, ...WAY[id] }; const line = [id.padEnd(9)]; for (const b of ['t', 'good']) { let d = 0, w = 0; const v = []; for (let i = 0; i < N; i++) { const { S } = play(b, { biome: q.in || DATA.ORDER[i % 5], tier: q.tier, ...born(q.of) }); w += S.over === 'won'; const r = SIM.trial(S, id); d += r.done; if (S.over === 'won') v.push(r.have); } v.sort((a, b) => a - b); line.push(`${b === 't' ? 'trying' : 'as usual'}: done ${Math.round(d / N * 100)}% survived ${Math.round(w / N * 100)}% ${T[id].unit} median ${v[v.length >> 1]}`); } console.log(line.join(' | ')); }
