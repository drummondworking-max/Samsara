// Rules check: node tools/check.mjs [runs]. Invariants on random runs, then every habit, form, wager, event and weather is switched on and must do what its text says.
import { play, BUILDS, BOTS, suit } from './bots.mjs';
const N = +process.argv[2] || 60, { PARTS, PERKS, ACTIONS, WEATHER, BIOMES, ORDER, EVENTS, FOUNDERS, TRAITS } = DATA, { FORMS, WAGERS } = RULES, A = Object.keys(ACTIONS); let bad = 0, n = 0;
const ok = (c, m) => { n++; if (!c) { bad++; if (bad < 40) console.log('FAIL', m); } }, near = (a, b, e = .02) => Math.abs(a - b) <= e * Math.max(1, Math.abs(b));
const R = Math.random, mk = (b = 'breeder', x = {}) => SIM.newRun({ biome: 'forest', tier: 0, parts: { ...BUILDS[b] }, name: 'X', coat: 0, seed: 7, ...x });
const finite = o => o === null || typeof o !== 'object' ? typeof o !== 'number' || Number.isFinite(o) : Object.values(o).every(finite);
/* ---- whole runs with random choices ---- */
let off = 0, cnt = 0;
for (let i = 0; i < N; i++) {
  const S = SIM.newRun({ biome: ORDER[i % 4], tier: i % 3, parts: { ...Object.values(BUILDS)[i % 9] }, name: 'X', coat: 0, seed: i * 99991 }); let T = null;
  while (!S.over) {
    const a = A[R() * 4 | 0], before = JSON.stringify(S), f = SIM.forecast(S, a); ok(JSON.stringify(S) === before, 'forecast changed the game');
    const C = JSON.parse(before), r = SIM.step(S, a), q = SIM.step(C, a); ok(JSON.stringify(C) === JSON.stringify(S) && JSON.stringify(q) === JSON.stringify(r), 'a reloaded save plays differently');
    cnt++; off += Math.abs(r.to - f.to) > Math.max(1, r.from * .13); ok(finite(S), 'NaN in state ' + S.turn); ok(S.sp.every(s => s.pop >= 0) && S.food >= 0 && S.cache >= 0, `negative amount food ${S.food} cache ${S.cache} ${S.sp.filter(s => s.pop < 0).map(s => s.name + s.pop)}`);
    ok(r.hunted + r.parasites <= r.from * (r.hunt ? a === 'hide' ? .12 : .65 : .55) + 1e-6, `lost ${r.hunted + r.parasites} of ${r.from}`); ok(near(r.to, Math.max(0, r.from + r.born * (SIM.abil(C, SIM.me(C)).fly ? .92 : 1) - r.hunted - r.parasites - r.hunger - r.exposure), .03) , `books do not balance ${r.from} ${r.to}`);
    while (!S.over && S.queue.length) { const q = S.queue.shift();
      if (q.q === 'level') { const os = SIM.offers(S, q); ok(os.length === 3, 'offers ' + os.length); for (const o of os) if (o.type === 'perk' && !S.perks[o.id]) ok(Object.entries(PERKS[o.id].use || {}).every(([k, v]) => S.sp[0].t[k] >= v), 'hollow card ' + o.id); ok(new Set(os.map(o => o.type + (o.slot || o.id))).size === 3, 'twin offers'); SIM.take(S, os[R() * 3 | 0]); ok(SIM.slots(S).parts <= 4 && SIM.slots(S).perks <= 4 && S.forms.length <= 2, 'over a limit'); }
      else if (q.q === 'arrive') { const l = SIM.invaders(S, q.n), l2 = SIM.invaders(JSON.parse(JSON.stringify(S)), q.n); ok(l.length === 2 && JSON.stringify(l) === JSON.stringify(l2), 'arrivals ' + l.length); SIM.invade(S, l[R() * 2 | 0]); }
      else if (q.q === 'wager' && R() < .5) SIM.accept(S, q.id); }
  }
}
ok(off / cnt < .12, `forecast misses its noise band ${(off / cnt * 100).toFixed(0)}% of turns`); console.log(`forecast more than 13% of the herd out: ${(off / cnt * 100).toFixed(1)}% of ${cnt} turns`);
/* ---- habits: the measured change against the number in the text ---- */
const num = id => +PERKS[id].text((x, d = 0) => (+x).toFixed(d)).match(/[\d.]+/)[0], on = (S, id) => { const C = SIM.clone(S); C.perks[id] = { n: 1, v: 1 }; return C; };
const herd = (S, p) => { S.sp[0].pop = p; S.food = p; S.turn ||= 8; return S; }, H = herd(mk(), 20), Z = S => { for (const s of S.sp) if (s.kind === 'carn' || s.kind === 'para') s.pop = 0; return S; };
const hunt = S => SIM.forecast(S, 'feed').hunted, ratio = (id, S, get, want, e = .03) => { const a = get(S), b = get(on(S, id)); ok(near(b / a, want, e), `${id}: text says ${want.toFixed(3)}, rules do ${(b / a).toFixed(3)}`); };
const gain = a => S => SIM.forecast(S, a).gained, night = SIM.clone(H); night.turn = 3;
ratio('chew', H, gain('feed'), 1 + num('chew') / 100); ratio('gorge', H, gain('feed'), 1 + num('gorge') / 100); ratio('ambush', H, gain('hide'), 1 + num('ambush') / 100); ratio('night', night, gain('feed'), 1 + num('night') / 100);
ratio('kin', H, S => SIM.forecast(S, 'feed').xp, 1 + num('kin') / 100); ratio('thrift', H, S => SIM.forecast(S, 'feed').need, 1 - num('thrift') / 100); ratio('litters', Z(SIM.clone(H)), S => { S.food = 60; return SIM.forecast(S, 'feed').born; }, 1 + num('litters') / 100);
ratio('alarm', H, hunt, 1 - num('alarm') / 100); ratio('herd', H, hunt, 1 - .16); ok(near(hunt(on(herd(mk(), 12), 'herd')), hunt(herd(mk(), 12)), .001), 'herd works under 15'); ok(num('herd') === 16, 'herd text');
ratio('groom', H, S => SIM.forecast(S, 'feed').parasites, 1 - num('groom') / 100); ratio('store', H, SIM.foodCap, 1.4);
const cold = mk('fortress', { biome: 'mountain', tier: 2 }); cold.turn = 3; ratio('burrow', cold, S => SIM.forecast(S, 'feed').exposure, 1 - num('burrow') / 100); ratio('decoy', H, SIM.attention, 1 - num('decoy') / 100);
{ const Q = Z(SIM.clone(H)); ratio('web', Q, gain('feed'), 1 + num('web') / 100 * Q.sp.filter(s => s.pop > 1).length); const V = Z(mk('flyer', {})); herd(V, 14); V.turn = 3; const pr = r => r.ate.filter(e => e.kind !== 'plant').reduce((n, e) => n + e.food, 0); ratio('pack', V, S => pr(SIM.forecast(S, 'feed')), 1 + num('pack') / 100); }
{ const f = S => { const r = SIM.forecast(S, 'breed'), g = SIM.forecast(S, 'breed'); return r.born ? (S.food + r.gained - r.need - g.food) / r.born : 0; }, s = Z(herd(mk(), 14)); s.food = 20; ratio('nursery', s, f, 1 - num('nursery') / 100, .06); }
{ const b = SIM.forecast(H, 'roam').xp - SIM.forecast(H, 'hide').xp, c = on(H, 'wander'), d = SIM.forecast(c, 'roam').xp - SIM.forecast(c, 'hide').xp; ok(d > b * 1.2, 'wander'); }
{ const g = S => { const C = SIM.clone(S); SIM.step(C, 'hide'); return C.sp.filter(s => s.kind === 'plant').reduce((n, s) => n + s.pop, 0); }; ok(g(on(H, 'seeds')) > g(H), 'seeds'); }
{ const V = herd(mk('venom'), 20); ok(hunt(on(V, 'warn')) < hunt(V), 'warn'); const F = herd(mk('cracker'), 20); F.sp[0].t.size = 9; F.bonus.size = 5; ok(hunt(on(F, 'bloodt')) < hunt(F), 'bloodt'); const O = herd(mk('flyer'), 14); O.sp.push({ ...SIM.clone(O.sp.find(s => s.kind === 'carn')), id: 99 }); ok(gain('hide')(on(O, 'scav')) > gain('hide')(O), 'scav'); }
ok(Object.keys(PERKS).length === 22, 'a habit has no test');
/* a hunter with nothing else to eat, on a night you cannot be hunted */
{ const C = herd(mk(), 20); C.turn = 11; C.forms = ['court', 'jugger']; for (const s of C.sp) if (s.kind !== 'you' && s.kind !== 'carn') s.pop = 0; SIM.step(C, 'feed'); ok(finite(C) && C.sp.every(s => s.pop === s.pop), 'NaN when hunters have no prey'); }
/* ---- forms ---- */
const fm = (S, id) => { const C = SIM.clone(S); C.forms = [id]; return C; }, dusk = herd(mk('breeder'), 20), carnPop = S => { const C = SIM.clone(S); SIM.step(C, 'feed'); return C.sp.filter(s => s.kind === 'carn').reduce((n, s) => n + s.pop, 0); };
ok(carnPop(fm(dusk, 'jugger')) < carnPop(dusk), 'jugger'); ok(carnPop(fm(dusk, 'venom')) < carnPop(dusk), 'venom'); ok(carnPop(fm(dusk, 'symb')) < carnPop(dusk) && SIM.forecast(fm(dusk, 'symb'), 'feed').parasites === 0, 'symb');
{ const C = fm(dusk, 'swarm'), r = SIM.forecast(C, 'breed'); ok(r.born > 0 && near(r.food, Math.min(SIM.foodCap(C) * 2, C.food + r.gained - r.need), .2), 'swarm'); }
ok(near(gain('hide')(fm(H, 'ghost')), gain('feed')(H), .02), 'ghost feeds'); ok(near(gain('roam')(fm(H, 'wind')) / gain('feed')(H), 1, .12), 'wind feeds'); ok(hunt(H) > 0 && SIM.forecast(fm(H, 'wind'), 'roam').hunted < SIM.forecast(H, 'roam').hunted * .6, 'wind hunts');
{ const h = SIM.clone(H), id = h.sp.find(s => s.kind === 'carn').id; h.hunt = { id, at: h.turn }; ok(!SIM.forecast(fm(h, 'ghost'), 'hide').eatenBy.some(e => e.id === id), 'ghost hunt'); ok(SIM.forecast(h, 'feed').hunted > hunt(H) * 2, 'pack hunt bites'); ok(SIM.forecast(h, 'hide').hunt.foiled, 'hiding foils a pack hunt'); }
{ const C = fm(mk('flyer'), 'apex'); C.nextHunt = 0; while (C.turn < 12 && !C.over) { SIM.step(C, A[C.turn % 4]); ok(!C.hunt, 'apex is hunted by packs'); } }
{ const g = fm(H, 'garden'); ok(near(gain('feed')(g) / gain('feed')(H), 1.6), 'garden food'); for (const s of g.sp) if (s.kind === 'plant') s.pop = 1; SIM.step(g, 'feed'); ok(g.sp.every(s => s.kind !== 'plant' || s.pop >= s.base * .4), 'garden floor'); }
{ const c = fm(night, 'court'); ok(hunt(night) > 0 && hunt(c) === 0, 'court'); const w = fm(cold, 'weather'); ok(SIM.forecast(w, 'feed').exposure === 0 && near(SIM.forecast(w, 'feed').born / SIM.forecast(cold, 'feed').born, 2, .1), 'weather'); }
/* ---- wagers, weather, events, parts ---- */
const dt = (S, id) => { const C = SIM.clone(S); SIM.accept(C, id); return C; }, W = herd(mk('fortress'), 20), W0 = W.sp[0].t;
{ let C = dt(W, 'carcass'); ok(near(C.food, W.food + 40), 'carcass'); C = dt(W, 'fever'); ok(near(C.sp[0].pop, 16) && C.sp[0].t.immune === W0.immune + 3 && C.sp[0].t.detox === W0.detox + 1, 'fever'); C = dt(W, 'warren'); ok(C.sp[0].pop === 24 && C.sp.find(s => s.kind === 'para').pop === W.sp.find(s => s.kind === 'para').pop * 2, 'warren'); C = dt(W, 'fallow'); ok(C.fallow === 4 && C.queue[0].rar === 1, 'fallow'); C = dt(W, 'shed'); ok(C.sp[0].t.speed === W0.speed + 3 && C.sp[0].t.armor === W0.armor - 2 && C.sp[0].t.fert === W0.fert + 1, 'shed'); C = dt(W, 'wake'); ok(C.arrivals[0] === W.arrivals[0] - 5 && C.queue[0].rar === 2, 'wake'); C = dt(W, 'exiles'); ok(C.sp[0].pop === 22 && C.food === 0 && C.sp[0].t.armor === W0.armor + 2, 'exiles'); C = dt(W, 'teach'); ok(C.queue[0].rar === 1 && C.sp.filter(s => s.kind === 'carn').every(s => s.t.speed === W.sp.find(q => q.id === s.id).t.speed + 1), 'teach'); C = dt(W, 'contest'); ok(hunt(C) > hunt(W) * 1.2, 'contest'); for (let i = 0; i < 3; i++) { C.sp[0].pop = 20; SIM.step(C, 'hide'); } ok(C.queue.some(q => q.rar === 2 && /contested/.test(q.why)), 'contest pays'); ok(WAGERS.length === 9, 'a wager has no test'); }
for (const id in WEATHER) { const C = SIM.clone(H); C.weather = { id, left: 2 }; const a = SIM.envOf(H, 'feed'), b = SIM.envOf(C, 'feed'); ok(JSON.stringify(a) !== JSON.stringify(b) && near(b.temp - a.temp, WEATHER[id].temp || 0), 'weather ' + id); }
for (const k in EVENTS) { const S = mk('breeder', { tier: 0 }); S.events = [[4, k]]; let seen = 0, warn = 0; for (let i = 0; i < 5; i++) { S.sp[0].pop = 20; const r = SIM.step(S, 'hide'); warn += r.events.some(e => e.type === 'omen'); seen += S.queue.some(q => q.q === 'event' && q.key === k); S.queue = []; } ok(warn === 1 && seen === 1 && S.sp.some(s => s.name === EVENTS[k].sp.name), 'event ' + k); }
for (const s in PARTS) for (const id in PARTS[s]) { const p = PARTS[s][id]; ok(Object.keys({ ...p.t, ...p.up }).every(k => TRAITS[k]) && p.cost >= 0 && p.note && p.upName, `part ${s}.${id}`); if (p.from) ok([...Object.values(DATA.CHIMERAS), ...Object.values(EVENTS).map(e => e.sp)].some(c => c.name === p.from), `${id} comes from nobody`); }
{ const old = mk('breeder'); delete old.nextHunt; delete old.brink; delete old.hunt; for (const s of old.sp) if (s.kind === 'plant') delete s.when; const L = JSON.parse(JSON.stringify(old)); for (let i = 0; i < 8 && !L.over; i++) { SIM.step(L, A[i % 4]); L.queue = []; } ok(finite(L) && L.turn === 8, 'an old save breaks'); }
console.log(`${n - bad} of ${n} checks passed`); process.exit(bad ? 1 : 0);
