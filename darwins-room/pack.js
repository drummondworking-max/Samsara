/* The strike as an arc: the land notices, the pack comes, and then it is quiet.
   scene.js asks: PACK.near (while you choose), PACK.raid (the turn it strikes), PACK.tick, PACK.list (what flies).
   It adds nobody who stays: whoever runs in for the strike runs out again. */
(() => {
const { min, max, sin, floor } = Math, hash = i => { const v = sin(i * 127.1) * 43758.5453; return v - floor(v); }, clamp = (v, a, b) => min(b, max(a, v));
const act = (k, T) => ({ k, t: 0, T: T || ART.POSES[k].t }), kind = { forest: '#2a2440', city: '#4a4468', desert: '#5a2c38', beach: '#ffffff', mountain: '#3c4a78' };

/* one turn off: whatever has wings leaves, away from where the eyes are; the light sinks a little; the others look up */
function near(S, n) {
  const q = S.S, k = `${q.seed}.${q.turn}`; if (n) S.quiet9 = 0; if (n !== 1) return 0; if (S.dread === k) return .34; S.dread = k; S.after(.15, () => S.onSound('lour')); if (S.calm) return .34;
  S.fled = { t: 0, n: 13, s: S.eyes === 1 ? -1 : 1, up: 1 };
  S.after(.5, () => { const l = S.agents.filter(a => S.free(a) && a.kind !== 'carn' && !a.fly).slice(0, 4); for (const a of l) { a.dir = 0; a.wait = max(a.wait, 1.6); if (a.kind === 'you') { a.one = act('startle', .3); } else a.hop = .6; } });
  return .34;
}

/* it strikes. A lone great one needs no pack; the others run in from both sides at once, and one keeps the way out shut */
function raid(S, H, R, late) {
  S.only9 = S.t + late + .6; S.lone9 = { id: H.id, a: S.t + .1, b: S.t + late + 1.2 }; const s = S.S.sp.find(q => q.id === H.id), sp = a => a.sp === H.id && !a.gone && !a.dead, lead = S.agents.find(sp); S.eyes = 0; S.moodTo = .7; S.shake = 3; S.quiet9 = 0; S.onSound('growl'); S.after(.5, () => S.onVoice(H.id, 'alarm')); if (!s) return;
  const side = lead && lead.x < .5 ? 1 : -1, one = !!s.apex || s.t?.size >= 6 && !!lead /* of the large ones there is never a second */, come = (x, d) => { const a = S.spawn(s, x, d, { guest: 1, busy: 1 }); if (a.fly) a.lift = a.liftTo = 40; return a; };
  if (!one) {
    const b = come(side > 0 ? 1.12 : -.12, .3); S.after(.5, () => { S.go(b, side > 0 ? .8 : .2, .3, .85, 'idle', () => face(S, b)); });
    if (!S.calm) { const c = come(side > 0 ? -.14 : 1.14, .1); c.stalk = 1; S.go(c, side > 0 ? .3 : .7, .08, .7, 'idle', () => { c.stalk = 0; face(S, c); }); for (let i = 0; i < 3; i++) S.after(.12 + i * .17, () => S.onSound('step')); }
  }
  S.after(late, () => after(S, H, R, sp));
}
const face = (S, a) => { const v = S.herd()[0]; if (v) a.dir = a.x > v.x ? 4 : 0; a.wait = 2; if (!S.calm) a.one = act('brace', .7); };

/* the held breath: the land goes dark but for the two it is about, everybody stands still, and the hunter draws back in its own way */
const temper = s => ({ heavy: 1, proud: 1 })[ART.airOf(s)] ? ART.airOf(s) : 'sly';
/* whoever is only passing by leaves the middle before it happens */
function room(S, a, v, late) { for (const b of S.agents) if (b.kind !== 'you' && b.sp !== a.sp && !b.gone && !b.dead && !b.prey && !b.busy && !b.perch && !b.fly && b.d > .16 && b.st !== 'chase' && !S.wades(b)) { b.busy = 1; b.nap = 0; S.go(b, b.x < v.x ? .1 : .9, .1, .75, 'idle', () => { b.wait = 2; }); S.after(late, () => { b.busy = 0; }); } }
const DRAW = { heavy: ['threat', .5], proud: ['threat', .5], sly: ['stalk', .5] };
function breath(S, a, v) {
  const s = S.S.sp.find(q => q.id === a.sp), air = s ? temper(s) : 'sly', d = DRAW[air]; a.lit9 = v.lit9 = S.t + 1.1; S.darkTo = .64; if (!S.calm) S.dark = max(S.dark, .3); S.after(.62, () => { if (S.darkTo === .64) S.darkTo = 0; });
  for (const b of S.agents) if (b !== a && b !== v && !b.gone && !b.dead && b.st === 'idle') b.wait = max(b.wait || 0, 1);
  if (a.fly || S.calm) return; if (a.st === 'go') { a.st = 'idle'; a.cb = null; } a.dir = a.x > v.x ? 4 : 0; a.wait = 1; a.one = act(...d); if (air === 'heavy') { S.shake = 2; S.onSound('step'); }
}
/* one verdict, large, where it happened: how many, and why */
const WHY = {
  beaten: { hide: n => `${n} never found you`, roam: n => `You outran ${n}`, any: () => 'You stood your ground' },
  softened: { hide: n => `${n} found only some`, any: () => 'Most of you got away' },
  hit: { hide: n => `${n} found you`, roam: n => `${n} ran you down`, any: n => `${n} caught you in the open` }
};
function tell(S, R, v) { const H = R.hunt; if (!H || H.told9) return; H.told9 = 1; const w = WHY[H.how] || WHY.hit, p = v ? S.pos(v) : [S.W / 2, S.H * .6]; S.onToll?.(p[0] * S.css, (p[1] - (v?.last?.s.h || 40)) * S.css, Math.round(H.n), H.how === 'beaten' && H.n >= .5 ? 'Only the slowest fell' : (w[R.action] || w.any)(H.name), H.how); }

/* what came of it: they had nothing, they had some, or they had too many of you. And then the land breathes out */
function after(S, H, R, sp) {
  const l = S.agents.filter(sp), h = S.herd(), lost = Math.round(H.n), part = H.n / max(1, R.from), how = H.foiled && part <= .42 ? 'beaten' : part <= .5 ? 'softened' : 'hit'; /* the rules call it foiled when it came near the least a strike can take; of a small herd that is most of it, and nobody cheers then */ S.strike9 = how; S.moodTo = 0; tell(S, R, h[0]);
  const leave = (a, i) => S.after((how === 'beaten' ? .75 : .3) + i * .12, () => { if (a.gone || a.dead) return; a.busy = a.stalk = 0; a.one = null; if (a.guest) Object.assign(a, { guest: 0, gone: 1, st: 'go', cb: null, then: null, tx: a.x > .5 ? 1.25 : -.25, td: a.d, spd: how === 'beaten' ? .5 : .3, liftTo: a.fly ? 40 : 0 }); else S.go(a, a.x < .5 ? .08 : .92, .06, how === 'beaten' ? .3 : .16, 'rest', () => { a.wait = 9; }); });
  const fool = l.find(a => a.x > .1 && a.x < .9 && a.st !== 'chase' && S.way(a)); /* one fool is enough; yours step aside to look */
  l.forEach((a, i) => { if (how === 'beaten' && !S.calm && a.st !== 'chase') { a.st = 'idle'; a.one = act(a === fool ? 'miss' : 'brace', .7); if (a === fool) S.makeway(a); } leave(a, i); });
  if (how === 'beaten') { for (const a of h) if (!a.perch) S.leap(a); S.onSound('relief'); S.blaze(.12); }
  else if (how === 'softened') { S.onSound('spared'); S.after(.35, () => S.shakeOff()); }
  else if (S.S.over !== 'extinct') { S.onSound('bereft'); if (!S.calm) { S.souls = Array.from({ length: clamp(lost, 2, 9) }, (_, i) => ({ x: clamp((h[0]?.x ?? .5) + (hash(i + 3) - .5) * .55, .1, .9), d: .25 + hash(i + 17) * .55, t0: S.t + i * .09 })); S.moodTo = .5; S.darkTo = .4; S.after(1.1, () => { if (!S.last4 && S.S?.over !== 'extinct') { S.darkTo = 0; if (S.eyes < 2) S.moodTo = 0; } }); } for (const a of h) if (!a.perch && !a.fly && a.st === 'idle') { a.wait = 2; if (!S.calm) a.one = act('bow', 1.4); } }
  /* they rest now: the birds come home, and the light with them, for as long as you think */
  S.after(how === 'hit' ? 1.5 : 1, () => { const q = S.S; if (!q || q.over || q.hunt) return; S.onSound('lull'); if (S.calm) return; S.fled = { t: 0, n: 9, s: 1, up: 0 }; S.quiet9 = 9; });
}

function tick(S, dt) { if (S.souls?.length) S.souls = S.souls.filter(q => S.t - q.t0 < 2.6); if (S.fled && (S.fled.t += dt) > 4.5) S.fled = null; if (S.quiet9 > 0) { S.quiet9 -= dt; if (S.bits.length < 60 && Math.random() < dt * 5) { const x = Math.random() * S.W, y = S.yOf(.1 + Math.random() * .8); S.bit(x, y, 6 - Math.random() * 12, -16 - Math.random() * 10, Math.random() < .5 ? '#fff0b0' : '#b8f0a0', y + 40, 1.6, 1, 2); } } }
/* birds, near enough to touch: they burst from the ground and are gone over the top, or come gliding home. And a light for each that was lost, which rises */
const FLAP = [['bb.....bb', '.bb...bb.', '..bbbbb..', '...bbbw..', '....b....'], ['.........', '....b.w..', 'bbbbbbbbb', '...bbb...', '.........'], ['....b....', '...bbbw..', '..bbbbb..', '.bb...bb.', 'bb.....bb']], art = new Map();
const pic = (k, f, m) => { const id = k + f + m; let s = art.get(id); if (!s) { const P = k === 'soul' ? ['.aa.', 'abba', 'abba', '.aa.'] : FLAP[f], w = P[0].length, h = P.length, C = k === 'soul' ? { a: '#9ad8ff', b: '#ffffff' } : { b: kind[k] || '#fff4d8', w: k === 'home' ? '#ffb050' : '#ffd060' }, at = (x, y) => C[P[y]?.[m ? w - 1 - x : x]]; art.set(id, s = ACTS.sheet(w + 2, h + 2, (X, Y) => { const x = X - 1, y = Y - 1; return at(x, y) || (k !== 'soul' && (at(x - 1, y) || at(x + 1, y) || at(x, y - 1) || at(x, y + 1)) ? '#1a1430' : 0); })); } return s; };
function list(S, L, cx, lights) {
  const K = S.fled; if (K) for (let i = 0; i < K.n; i++) { const t = K.t - hash(i + 1) * (K.up ? .4 : 1.1); if (t < 0) continue; const d = .02 + hash(i + 50) * (K.up ? .5 : .2), r = (i % 4 ? 1 : -1), x = K.up ? .2 + hash(i + 30) * .6 + r * t * (.16 + hash(i + 9) * .2) : -.1 - i * .035 + t * (.42 + hash(i + 9) * .12), up = K.up ? t * (60 + hash(i + 70) * 50) + t * t * 50 : S.hz * .3 + 26 + sin(t * 2.4 + i) * 7 + (i % 3) * 14; if (x < -.1 || x > 1.1 || up > S.H) continue; L.push({ y: S.yOf(d), x: cx(x), s: pic(K.up ? S.biome : 'home', floor(K.t * (K.up ? 12 : 6) + i * 1.7) % 3, r < 0 && K.up ? 1 : 0), up, noShadow: 1 }); }
  for (const q of S.souls || []) { const t = S.t - q.t0; if (t < 0) continue; const x = cx(q.x) + sin(t * 3 + q.x * 40) * 5, up = 8 + t * 34; L.push({ y: S.yOf(q.d) + 2, x, s: pic('soul', 0, 0), up, noShadow: 1 }); if (lights.length < 9) lights.push([x, S.yOf(q.d) - up, 20, '#a8dcff', .6]); }
}
/* a strike is about them and you: whoever else is on the stage thins out, is gone, and thins back in. 0 here, 1 half gone, 2 gone */
const lone = (S, a) => { const q = S.lone9; if (!q || S.t < q.a || S.t > q.b) return 0; if (a && (a.kind === 'you' || a.sp === q.id || a.prey || a.st === 'chase')) return 0; return S.t < q.a + .16 || S.t > q.b - .16 ? 1 : 2; };
globalThis.PACK = { lone, near, raid, room, breath, tell, tick, list };
})();
