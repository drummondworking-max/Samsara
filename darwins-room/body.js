/* Darwin's Room: anatomy. One 3D model per genome, seen from eight headings.
   Axes: x forward, y down, z to the animal's side. Every paired part is built twice, at +z and −z. */
(() => {
const { Forge, cel, skinFn, C, PLANS, AT, spine, surf, mixc, clamp, } = ART;
const TAU = Math.PI * 2, sin = Math.sin, cos = Math.cos, TILT = .4;
const BONE = [250, 240, 214], INK = [22, 12, 44], WHITE = [255, 255, 255], E = { eye: 1 };
/* headings, clockwise on screen: 0 right, 1 down-right, 2 toward us, 3 down-left, 4 left, 5 up-left, 6 away, 7 up-right */
const YAW = { 0: .3, 1: .86, 2: Math.PI / 2, 6: -Math.PI / 2, 7: -.72 };
/* the head looks a little toward the viewer, and depth climbs the screen less when seen end-on */
const LOOK = { 0: .3, 1: .34, 2: 0, 6: 0, 7: .72 }, RISE = { 0: 1, 1: .55, 2: .4, 6: .3, 7: .3 };
const heading = d => d === 3 ? [1, true] : d === 4 ? [0, true] : d === 5 ? [7, true] : [d, false];

/* eye pictures from small to large, looking right. W white, K ink, others per kind */
const EYE = {
  spark: [['WK', 'BK'], ['WWK', 'WKK', 'WBB'], ['WWWK', 'WWKK', 'WKKB', 'WWBB'], ['.WWW.', 'WWWKK', 'WWKKK', 'WWKBB', '.WBB.'], ['.WWWW.', 'WWWWKK', 'WWWKKK', 'WWWKKK', 'WWWKBB', '.WWBB.']],
  bead: [['WK', 'WK'], ['WWK', 'WKK', 'WKK'], ['WWWK', 'WWKK', 'WKKK', 'WWKK'], ['.WWW.', 'WWWKK', 'WWKKK', 'WWKKK', '.WWW.'], ['.WWWW.', 'WWWWKK', 'WWWKKK', 'WWWKKK', 'WWWKKK', '.WWWW.']],
  round: [['YK', 'YK'], ['YYY', 'YKK', 'YKK'], ['.YY.', 'YWKY', 'YKKY', '.YY.'], ['.YYY.', 'YYWKY', 'YYKKY', 'YYKKY', '.YYY.'], ['.YYYY.', 'YYYKKY', 'YYWKKY', 'YYKKKY', 'YYKKKY', '.YYYY.']],
  slant: [['LL', 'YK'], ['LL.', 'YLL', 'YYK'], ['LL..', 'YLLL', 'YYKK', '.YKK'], ['LLL..', 'YYLLL', 'YYYKK', 'YYYKK', '.YYY.'], ['LLL...', 'YYLLL.', 'YYYLLL', 'YYYKKK', 'YYYKKK', '.YYYY.']],
  comp: [['RP', 'RR'], ['RRR', 'RPR', 'RRR'], ['.RR.', 'RPRR', 'RRPR', '.RR.'], ['.RRR.', 'RPRPR', 'RRRRR', 'RPRPR', '.RRR.']],
  human: [['WK', 'WK'], ['LLL', 'WIK', 'WIK'], ['LLLL', 'WIII', 'WIKI', 'WIII'], ['LLLLL', 'WWIIW', 'WIWKI', 'WIKKI', '.WII.']],
};

/* Motion. Key poses: [lift, squash (+ flat, − tall), lean (+ nose down), lunge, head x, head y, mouth open]. BOUND also has [hind foot x, fore foot x] */
const BOUND = [[0, .16, .05, 0, 0, 1, 0, 2, -1], [2.6, -.13, -.14, 0, 1, -1, 0, -4, 3], [5.6, -.07, -.03, 0, .5, 0, 0, -4.5, 4], [3.4, -.04, .12, 0, 0, .5, 0, 0, 3], [0, .2, .1, 0, .5, 1.6, 0, 2, 0], [0, .06, 0, 0, 0, .3, 0, 3, -2]];
const BITE = [[0, .2, -.1, -3, -1.5, -1.5, 1.2], [1.5, -.16, .06, 6, 3.5, 0, 2.6], [0, .08, .12, 6.5, 2.5, 1.6, 0], [0, .08, .03, 2, 0, .5, 0], [0, 0, 0, 0, 0, 0, 0]];
const HURT = [[1, .24, -.08, -3, -2, 1, 1.6], [3.2, -.14, -.12, -4.5, -1, -1.5, 1.2], [0, .16, .04, -3, 0, 1, 0], [0, 0, 0, 0, 0, 0, 0]];
const HOP = [[0, .26, 0, 0, 0, 1, 0], [4.5, -.2, -.06, 0, 0, -1, .8], [6, -.1, 0, 0, 0, 0, 0], [0, .24, .03, 0, 0, 1.2, 0], [0, -.08, 0, 0, 0, -.4, 0], [0, 0, 0, 0, 0, 0, 0]];
/* Signature moves. Each gives [motion as above, extras]; `as` borrows the legs and wings of an ordinary pose.
   Extras: pitch the whole body and hp the head (− nose up), tp the tail (+ up), hs a head turn, curl, sc sizes per slot, fore and hind foot shifts, shut or wide eyes, water, fx props */
const tw = (p, ...k) => tween(k.map(v => [v]), p)[0], hump = p => sin(clamp(p, 0, 1) * Math.PI);
const ACT = {
  climb: { n: 4, t: .5, loop: 1, as: 'walk', f: (p, P, leg) => [[Math.abs(sin(p * TAU)) * 1, 0, 0, 0, -1, 1.5, 0], { pitch: -1.12, hp: .4, tp: -.5, stride: .4 }] },
  dig: { n: 4, t: .4, loop: 1, as: 'idle', f: (p, P, leg) => { const s = sin(p * TAU); return [[0, .04, .2, 0, 1, 3 + s, 0], { tp: .9, hp: .3, fore: sd => [3 + sd * s * 3.4, Math.max(0, cos(p * TAU) * sd) * -2.6], fx: 'dirt' }]; } },
  carry: { n: 6, t: .6, loop: 1, as: 'walk', f: (p, P, leg) => [motion('walk', p, P, leg).map((v, i) => i === 5 ? v - 1.6 : i === 2 ? v - .06 : v), { hp: -.14, tp: .35, item: 'nut' }] },
  flap: { n: 6, t: .55, as: 'air', f: (p, P, leg) => [[tw(p, -leg * .4, -leg * .5, 4, 8, 10, 11), tw(p, .22, .26, -.2, -.12, 0, 0), 0, 0, 0, tw(p, 1, 1.5, -2, -1, 0, 0), 0], { pitch: tw(p, .1, .15, -.6, -.5, -.3, -.15), beat: p * 2 }] },
  dive: { n: 4, t: .45, as: 'air', f: p => [[6, -.12, 0, tw(p, -2, 2, 4, 4), 2, 0, tw(p, 0, 0, 1.4, 2)], { pitch: tw(p, .2, .7, .85, .6), beat: .3, tp: .2 }] },
  block: { n: 4, t: .5, hold: 1, as: 'idle', f: (p, P, leg) => { const k = tw(p, 0, 1, .92, 1), hard = P.tail === 'shell' || /plate|cone|coral/.test(P.skin); return hard ? [[-leg * .78 * k, .2 * k, 0, 0, -9 * k, 4 * k, 0], { shut: k > .8, hp: .35 * k, tp: P.tail === 'sting' ? 0 : -.9 * k, earR: -.6 * k, sc: { skin: 1 + .35 * k, tail: P.tail === 'shell' ? 1 + .1 * k : 1 - .3 * k, ears: 1 - .2 * k, mouth: 1 - .25 * k } }]
    : [[-leg * .35 * k, .14 * k, -.2 * k, -2.5 * k, -5 * k, 2.6 * k, 0], { shut: k > .8, hp: .3 * k, tp: P.tail === 'sting' ? 0 : .7 * k, earR: -.8 * k, puff: k, fore: sd => [(4 + sd) * k, -(7 + leg * .3) * k] }]; } },
  spit: { n: 5, t: .5, as: 'idle', f: p => [[0, 0, tw(p, -.1, -.16, .12, .06, 0), tw(p, -1, -2, 3, 1.5, 0), tw(p, -2.4, -3, 4.4, 2, 0), tw(p, -2, -3, 1.4, .4, 0), tw(p, 0, .4, 2.6, 1.4, 0)], { sc: { mouth: tw(p, 1, 1.1, 1.2, 1, 1) }, fx: 'spit' }] },
  sting: { n: 5, t: .5, as: 'idle', f: (p, P) => [[tw(p, 0, -1, 1.5, 0, 0), 0, tw(p, 0, -.05, .16, .08, 0), tw(p, 0, -3, 2, 1, 0), 0, 0, 0], { tp: P.tail === 'sting' ? tw(p, 0, -.3, .5, .3, 0) : tw(p, 0, .5, 1.05, -.75, 0), pitch: tw(p, 0, -.08, .3, .1, 0), sc: { tail: tw(p, 1, .95, 1.35, 1.2, 1) } }] },
  call: { n: 6, t: 1, as: 'idle', f: (p, P) => { const k = tw(p, 0, .6, 1, 1, .9, 0), fan = /fan|train/.test(P.tail); return [[0, -.08 * k, -.13 * k, 0, -1.6 * k, -2.2 * k, 2.4 * k * (p > .15 && p < .95)], { hp: -.55 * k, tp: fan ? .35 * k : .3 * k, sc: fan ? { tail: tw(p, .55, .8, 1.25, 1.3, 1.25, 1) } : { ears: 1 + .12 * k }, shut: !fan && k > .8 }]; } },
  sleep: { n: 4, t: 2.4, loop: 1, as: 'idle', f: (p, P, leg) => [[-leg * .8, .1 + sin(p * TAU) * .06, 0, 0, 0, 3.4, 0], { curl: 1, shut: 1, tp: -.3, hp: .2 }] },
  swim: { n: 6, t: .8, loop: 1, as: 'walk', f: (p, P, leg) => [[-leg * .5 + sin(p * TAU) * .8, 0, sin(p * TAU) * .04, 0, .5, -1.5, 0], { water: 1, wave: Math.floor(p * 6), tp: .35 + sin(p * TAU) * .2, hp: -.1 }] },
};
/* one habit per chimera and apex, by name: [frames, seconds, motion and extras over 0..1] */
const M0 = [0, 0, 0, 0, 0, 0, 0], QUIRK = {
  Toadstool: [8, 1.3, p => { const k = hump(p); return [[0, .2 * k * Math.abs(cos(p * TAU * 1.5)), 0, 0, 0, 0, 0], { sc: { ears: 1 + .22 * k }, fx: 'spore' }]; }],
  Crabapple: [6, .9, p => { const k = Math.abs(sin(p * TAU)); return [[k * 1.6, -.04 * k, 0, 0, 0, 0, 0], { snap: k * 5, sc: { arms: 1 + .16 * k } }]; }],
  Lunawolf: [8, 1.6, p => { const k = hump(p); return [[0, 0, -.1 * k, 0, -1.4 * k, -2 * k, 2 * k], { hp: -.6 * k, shut: k > .6, spread: k }]; }],
  Pavobear: [8, 1.7, p => { const k = hump(p); return [[0, -.05 * k, -.08 * k, 0, 0, -1.5 * k, 0], { sc: { tail: 1 + .42 * k }, tp: .25 * k + sin(p * TAU * 4) * .06 * k, hs: .25 * k }]; }],
  Cactupine: [8, 1.2, p => { const k = hump(p); return [[0, .16 * k, 0, sin(p * TAU * 4) * 1 * k, 0, 0, 0], { shut: k > .7, sc: { skin: 1 + .4 * k }, fx: 'bloom' }]; }],
  Sunflowl: [8, 1.8, p => [[0, 0, 0, 0, 0, -.6 * hump(p), 0], { hs: sin(p * TAU) * 1.15 }]],
  Scorvulture: [6, 1.1, p => { const k = Math.abs(sin(p * TAU)); return [[0, 0, 0, 0, 0, 0, 0], { tp: -.28 * k, snap: 4 * k, fx: 'drip' }]; }],
  Jellyhart: [8, 1.5, p => { const s = sin(p * TAU); return [[3.4 + 2.6 * s, -.18 * cos(p * TAU), 0, 0, 0, 0, 0], { fx: 'glow' }]; }],
  Lobstrich: [6, 1, p => { const k = Math.abs(sin(p * TAU)); return [[0, 0, 0, 0, 3 * k, 2.2 * k, 0], { snap: 5 * (1 - k), tp: .25 * k }]; }],
  Kraquila: [8, 1.5, p => { const k = hump(p); return [[1.5 * k, -.1 * k, 0, 0, -1 * k, -2 * k, 2 * k], { hp: -.3 * k, spread: k, beat: .22 + sin(p * TAU * 2) * .1 }]; }],
  Ramshell: [8, 2, p => { const k = tw(p, 0, .5, 1, 1, .7, .45, .8, 0); return [[-2.4 * k, .1 * k, 0, 0, -8 * k, 1.6 * k, 0], { sc: { ears: 1 - .35 * k, tail: 1 + .06 * k }, shut: k > .85 }]; }],
  Pinegolin: [8, 1.8, p => { const k = tw(p, 0, .5, 1, 1, 1, .5, 0, 0); return [[-4 * k, .2 * k, 0, 0, -9 * k, 5 * k, 0], { shut: k > .5, tp: -1.1 * k, sc: { skin: 1 + .35 * k, tail: 1 - .3 * k } }]; }],
  Mantoth: [8, 1.7, p => { const s = sin(p * TAU); return [[0, 0, s * .05, s * 2, s * 1.4, 0, 0], { armR: -.75 * hump(p) + s * .2, hs: s * .3 }]; }],
  Watermelephant: [8, 1.5, p => { const k = hump(p); return [[0, 0, -.05 * k, 0, 0, -1.4 * k, 1.8 * k], { hp: -.75 * k, fx: 'seeds', sc: { ears: 1 + .12 * Math.abs(sin(p * TAU * 2)) } }]; }],
  Dandelion: [8, 1.8, p => { const k = hump(p); return [[0, .05 * k, 0, sin(p * TAU * 3) * .8 * k, 0, 0, 0], { hs: sin(p * TAU * 3) * .3 * k, shut: k > .6, fx: 'seed' }]; }],
  Corncobra: [8, 1.6, p => { const k = hump(p); return [[0, -.1 * k, 0, 0, sin(p * TAU) * 2, -2.4 * k, 1.4 * k], { sc: { ears: .8 + .62 * k } }]; }],
  Coralligator: [8, 2, p => { const k = hump(p); return [[0, 0, -.03 * k, 0, 0, -1.2 * k, 5.4 * k], { hp: -.3 * k, shut: k > .45, tp: .2 * k }]; }],
  Strawbeary: [8, 1.4, p => { const k = hump(p); return [[0, .08 * k, 0, 0, 0, 0, 0], { pitch: -1.05 * k, hs: .3 * k, hp: .5 * k, shut: k > .5, fore: sd => sd > 0 ? [-2 * k, -(3 + sin(p * TAU * 4) * 3) * k] : [-1 * k, 0] }]; }],
  'Briar King': [8, 1.7, p => { const k = hump(p); return [[0, 0, .12 * k, 1.5 * k, 1, 4 * k + sin(p * TAU * 3) * k, 0], { hp: .35 * k, hs: sin(p * TAU * 3) * .3 * k, fore: sd => sd > 0 ? [sin(p * TAU * 3) * 4 * k, -1.5 * k] : [0, 0] }]; }],
  'Mirage wyrm': [8, 1.8, p => { const s = sin(p * TAU); return [[1.5 + s, 0, s * .1, s * 1.5, 1, -2 - 2 * s, 0], { tp: .4 * s, fx: 'shimmer' }]; }],
  'Drowned queen': [8, 1.8, p => { const k = hump(p); return [[0, -.04 * k, -.1 * k, 0, -1 * k, -2 * k, 0], { sc: { tail: 1 + .4 * k }, armR: -.6 * k, fx: 'bubble' }]; }],
  Avalanche: [6, 1.2, p => { const s = sin(p * TAU * 2), k = hump(p); return [[0, .06 * k, 0, s * 2 * k, 0, 1.5 * k, 1.4 * k], { hs: s * .3 * k, shut: k > .4, fx: 'snow' }]; }],
  Rabbage: [6, .8, p => [[Math.abs(sin(p * TAU)) * 3, .1 * cos(p * TAU * 2), 0, 0, 0, 0, Math.abs(sin(p * TAU * 2)) * 1.6], { sc: { ears: 1 + .15 * hump(p) } }]],
  Bindweasel: [8, 1.6, p => { const k = hump(p); return [M0, { sc: { mouth: 1 - .45 * k }, hs: sin(p * TAU) * .4, tp: .4 * k }]; }],
  'The Visitor': [8, 1.6, p => [[2 + sin(p * TAU) * 2, 0, sin(p * TAU * 2) * .12, 0, 0, 0, 0], { fx: 'glow' }]],
  Glimmerling: [6, 1, p => [[Math.abs(sin(p * TAU)) * 4, -.16 * sin(p * TAU * 2), 0, 0, 0, 0, 0], { fx: 'glow' }]],
};
const POSES = { walk: { n: 6, t: .6, loop: 1 }, idle: { n: 6, t: 1, loop: 1 }, eat: { n: 4, t: .6, loop: 1 }, air: { n: 6, t: .5, loop: 1 }, rest: { n: 4, t: 1.6, loop: 1 }, bite: { n: 5, t: .45 }, hurt: { n: 4, t: .4 }, hop: { n: 6, t: .4 }, ...Object.fromEntries(Object.entries(ACT).map(([k, { n, t, loop, hold }]) => [k, { n, t, loop, hold }])) };
const quirkOf = name => QUIRK[name] && { n: QUIRK[name][0], t: QUIRK[name][1] };
const tween = (T, p, loop) => { const n = loop ? T.length : T.length - 1, u = loop ? (p % 1 + 1) % 1 * n : clamp(p, 0, 1) * n, i = Math.min(Math.floor(u), n - 1), a = T[i], b = T[(i + 1) % T.length]; return a.map((v, k) => v + (b[k] - v) * (u - i)); };
function motion(a, p, P, leg) {
  const S = sin(p * TAU);
  if (a === 'walk' && P.legs === 'crab') return [Math.abs(S) * 2.4, .07 - Math.abs(S) * .12, S * .16, S * 1.2, 0, 0, 0];
  if (a === 'walk') return P.body === 'puff' && P.legs !== 'tent' && P.legs !== 'crab' || P.legs === 'spring' ? tween(BOUND, p, 1) : [(1 - cos(p * TAU * 2)) * .8, cos(p * TAU * 2) * .05, S * .035, 0, 0, sin(p * TAU * 2 - 1.2) * .9, 0];
  if (a === 'hop') return tween(HOP, p); if (a === 'bite') return tween(BITE, p); if (a === 'hurt') return tween(HURT, p);
  if (a === 'air') return [-S * 1.5, 0, -.05, 0, 0, S * .5, 0];
  if (a === 'rest') return [-leg * .75, .1 + S * .05, .02, 0, 0, 0, 0];
  if (a === 'eat') return [0, .05, .1, 0, 0, 0, tween([[1.6], [0], [.9], [0]], p, 1)[0]];
  return [0, S * .075, 0, 0, 0, S * .5, 0];
}

const hypot2 = (a, b) => Math.sqrt(a * a + b * b), vivid = c => { const m = (c[0] + c[1] + c[2]) / 3; return c.map(v => clamp(m + (v - m) * 1.14 + 10, 0, 255)); };
/* how an animal is doing, told by its body: */
function feel(mood, B, E) {
  const n = B.n, fat = (...k) => k.forEach((v, i) => n[i][2] *= v); E.sc = { ...E.sc };
  if (mood === 'hungry') { fat(.8, .66, .8, .82, .96); E.dip = 3.4; E.earR = -.75; E.tp = (E.tp || 0) - .8; E.mood = mood; }
  if (mood === 'thriving') { fat(1.16, 1.3, 1.2, 1.1, 1.04); E.dip = -1.6; E.tp = (E.tp || 0) + .35; E.sc.ears = (E.sc.ears || 1) * 1.12; E.mood = mood; }
  if (mood === 'wounded') { E.dip = 1.8; E.earR = -.5; E.tp = (E.tp || 0) - .5; E.wink = 1; E.cuts = [214, 30, 50]; const o = E.fore; E.fore = sd => sd > 0 ? [2.6, -Math.min(4.5, B.leg * .55)] : o ? o(sd) : [0, 0]; }
}
/* things held, thrown and shed. Returns the colours they need besides the coat's own */
const ITEM = { nut: [[244, 184, 100], [150, 92, 56]], meat: [[214, 62, 66], [255, 244, 224]], berry: [[222, 44, 92], [84, 168, 72]], leaf: [[104, 190, 80], [52, 122, 62]] };
function props(f, E, pose, G, { B, P, p, root, sides, hx, hy, hr, ground, big, acc }, head) { /* head: things that move with it; otherwise the body's */
  const out = [], use = (...c) => { out.push(...c.map(C)); }, item = head && (pose.item || E.item), k = hump(p), [mx, my] = P.mouth === 'none' ? [hx + hr * .8, hy + hr * .4] : root('mouth'), far = { jaws: 10, trunk: 9.5, trumpet: 4, sieve: 5, beak: 3.6, tusk: 3.4, saber: 3.6 }[P.mouth] ?? 3, l = mx + far * big('mouth') * clamp(hr / 4.6, .75, 1.5);
  if (item && ITEM[item]) { const [a, b] = ITEM[item], s = clamp(hr / 5, .9, 1.35), x = l + s, y = my + 1.6 * s; use(a, b, INK);
    const rim = (a, b) => f.rod([a[0] - 1.1, a[1], (a[2] || 0) - .6, a[3] + .3], [b[0] - 1.1, b[1], (b[2] || 0) - .6, b[3] + .3], INK, { eye: 1, flat: .3 }), put = (a, b, c, o) => { rim(a, b); f.rod(a, b, c, o); };
    if (item === 'nut') { put([x + .4, y + .8 * s, 0, 3 * s], [x + .4, y + 2.8 * s, 0, 1.9 * s], a); f.rod([x - 1 * s, y - 2.4 * s, .6, 1.8 * s], [x + 1.8 * s, y - 2.4 * s, .6, 1.8 * s], b).rod([x + .4, y - 4 * s, 0, .9], [x + 1, y - 5.6 * s, 0, .9], b); }
    if (item === 'meat') { put([x + 3.4 * s, y - .4 * s, 0, 1 * s], [x + 6.6 * s, y - 2.8 * s, 0, 1 * s], b); f.ball([x + 6.4 * s, y - 4 * s, 0, 1.5 * s], b).ball([x + 7.8 * s, y - 2.2 * s, 0, 1.5 * s], b); put([x - 1, y + .4 * s, 0, 2.7 * s], [x + 1.6 * s, y + .6 * s, 0, 3.1 * s], a); }
    if (item === 'berry') { put([x + 1 * s, y - 2.6 * s, 0, 1.2 * s], [x + 3.6 * s, y - 4 * s, 0, 1], b); put([x + .4 * s, y, 0, 2.2 * s], [x + 3 * s, y + .4 * s, 0, 2.2 * s], a); put([x + 1.6 * s, y + 2.8 * s, .6, 2.1 * s], [x + 1.6 * s, y + 2.8 * s, .6, 2.1 * s], a); f.line([x, y - 1 * s, 3 * s], [x, y - 1 * s, 3 * s], WHITE, { tol: 9 }); }
    if (item === 'leaf') { put([x - 1, y, 0, .8], [x + 3 * s, y - 1 * s, 0, 2.8 * s], a, { flat: .5 }); f.rod([x + 3 * s, y - 1 * s, 0, 2.6 * s], [x + 6.4 * s, y - 2.6 * s, 0, .8], a, { flat: .5 }).line([x, y, 3], [x + 5 * s, y - 2 * s, 3], b, { tol: 9 }); } }
  const fx = /spit|seed|spore|bubble/.test(E.fx) || E.fx === 'bloom' ? head && E.fx : !head && E.fx, bit = (x, y, z, r, c, o) => { use(c); f.ball([x, y, z, Math.max(r, 1.95)], c, o); }, top = Math.min(...B.n.map(n => n[1] - n[2]));
  if (fx === 'dirt') for (let i = 0; i < 3; i++) { const t = (p + i / 3) % 1; bit(B.n[0][0] - B.n[0][2] - 2 - t * 9, ground - 1.5 - sin(t * Math.PI) * 7 - i, (i - 1) * 4, 2.1, [186, 132, 80]); }
  if (fx === 'spit' && p > .4) { const t = (p - .4) / .6; bit(l + 3 + t * 13, my + 1 + t * t * 4, 0, 2.2, [150, 236, 80], { glow: 1 }); if (t > .2) bit(l - 1 + t * 10, my + t * t * 3, 0, 1.4, [150, 236, 80], { glow: 1 }); }
  if (fx === 'seed' || E.fx === 'spore') { const w = E.fx === 'seed' ? [255, 255, 255] : [232, 232, 150]; for (let i = 0; i < (E.fx === 'seed' ? 2 : 3); i++) { const t = clamp(p * 1.35 - i * (E.fx === 'seed' ? .16 : .1), 0, 1); if (t <= .05 || t >= 1) continue; const x = hx - hr * (1 + t * 1.6) + sin(t * 9 + i) * 1.6 + (E.fx === 'spore' ? i * 8 : 0), y = hy - hr * (1.5 + t * 1.7) - i * 2; bit(x, y, (i - .5) * 5, E.fx === 'seed' ? 1.7 : 1.3, w); if (fx === 'seed') f.line([x, y + 1, 0], [x + .6, y + 4.4, 0], [120, 84, 50], { tol: 99 }); } }
  if (fx === 'bloom') for (let i = 0; i < 6; i++) { const q = i / 6 * TAU, c = i < 5 ? acc : [255, 226, 110], r = i < 5 ? 3.6 * k : 0; if (k > .2) bit(hx - hr * .3 + cos(q) * r, hy - hr * 1.15 - 1, sin(q) * r, i < 5 ? 1.2 + k * 1.4 : 1.2, c); }
  if (fx === 'seeds') for (let i = 0; i < 3; i++) { const t = clamp(p * 2 - .5 - i * .3, 0, 1); if (t > 0 && t < 1) bit(l + 3 + t * 12, my - 6 - sin(t * Math.PI) * 10 + t * 6, (i - 1) * 2, 1.2, [40, 24, 34]); }
  if (fx === 'drip') { const t = p * 2 % 1; bit(B.n[0][0] + 6, top - 12 + t * 12, 0, 1.4, [180, 255, 90], { glow: 1 }); }
  if (fx === 'bubble') for (let i = 0; i < 3; i++) { const t = clamp(p * 1.7 - i * .32, 0, 1); if (t > .05 && t < 1) bit(l + 3 + sin(t * 8 + i) * 2, my - t * 22, (i - 1) * 3, 1.3 + i * .4, [214, 255, 250], { glow: .5 }); }
  if (fx === 'snow') for (let i = 0; i < 5; i++) { const t = clamp(p * 1.4 - i * .06, 0, 1); if (t > .1 && t < 1) bit(B.n[i % 4][0] + (i - 2) * t * 6, top - 3 - sin(t * Math.PI) * 7 + t * 10, (i % 2 ? 1 : -1) * (4 + t * 6), 1.6, [255, 255, 255]); }
  if (fx === 'glow' || E.fx === 'shimmer') for (let i = 0; i < 4; i++) { const q = (p + i / 4) * TAU, r = 6 + B.n[2][2]; bit(B.n[2][0] + cos(q) * r * 1.2, B.n[2][1] - 3 + sin(q * 2) * 4, sin(q) * r, 1.2, i % 2 ? acc : WHITE, { glow: 1 }); }
  if (head) return out;
  const flank = Math.max(1, B.n[2][0] - B.n[1][0]);
  if (E.mood === 'hungry') for (const sd of sides) for (const d of [-3.4, 0, 3.4]) { const u = 1.5 + d / flank, a = surf(B, u, -.4, sd, 1), b = surf(B, u + .1, .2, sd, 1); f.line(a, b, mixc(C(G.c[0]), [16, 8, 40], .5), { on: 1, tol: 1.6 }); }
  if (E.mood === 'thriving') { for (const sd of sides) { const u = 1.1, a = surf(B, u, -.66, sd, 1), b = surf(B, u + 3.4 / flank, -.72, sd, 1), c = surf(B, u + 5.6 / flank, -.72, sd, 1); f.line(a, b, WHITE, { on: 1, tol: 2.4 }).line(c, c, WHITE, { on: 1, tol: 2.4 }); }
    const s = 1 + .5 * Math.abs(sin(p * TAU)), x = B.n[0][0] - 1, y = top - 5; use([255, 244, 170]); f.line([x, y - 2.6 * s, 0], [x, y + 2.6 * s, 0], [255, 244, 170], { tol: 99, glow: 1 }).line([x - 2.6 * s, y, 0], [x + 2.6 * s, y, 0], [255, 244, 170], { tol: 99, glow: 1 }); }
  if (G.cuts) use(G.cuts);
  if (G.grow?.pc) use(G.grow.pc, BONE); if (G.grow?.toxin > 0) use([214, 255, 74]); if (G.grow?.bite > 2) use([255, 252, 238]);
  return out;
}

const SLOTK = ['mouth', 'ears', 'legs', 'arms', 'skin', 'tail'], GOLD = [255, 204, 64], PALS = new Map(); /* gold trim marks a part raised three times */
function creature(G, pose = { a: 'idle', p: 0 }, scale = 1, opt = {}) {
  const dir = pose.a === 'sleep' ? +((opt.dir ?? 0) === 1 || opt.dir === 2) : opt.dir ?? 0, G0 = G; /* a sleeper always shows its face */
  const f = new Forge(), forms = formList(G); if (forms.includes('ghost')) G = { ...G, c: [mixc(C(G.c[0]), [44, 40, 104], .86), mixc(C(G.c[1]), [120, 130, 210], .55), mixc(C(G.c[2]), [24, 18, 60], .85)] };
  const B = { n: G.body.n.map(n => [...n]), leg: G.body.leg, us: G.body.us || PLANS[G.parts.body]?.us }, P = G.parts, show = G.show || {};
  const { p } = pose, spec = ACT[pose.a], own = pose.a === 'quirk' && QUIRK[G.name], mood = opt.mood || G.mood, sig = spec ? spec.f(p, P, B.leg) : own ? own[2](p) : null, E = { ...sig?.[1] }, a = spec ? spec.as : pose.a === 'quirk' ? 'idle' : pose.a;
  if (mood) { feel(mood, B, E); G = { ...G, c: G.c.map((c, i) => mood === 'hungry' ? mixc(C(c), [122, 112, 116], .26) : mood === 'thriving' && i < 2 ? vivid(C(c)) : C(c)) }; }
  if (E.cuts) G = { ...G, cuts: E.cuts };
  const yg = opt.young || 0, at = s => ({ ...AT[s], ...(G.at?.[s] || {}) }), lv = s => show[s] || 0, big = s => (1 + .6 * (1 - Math.exp(-.3 * lv(s)))) * at(s).s * (E.sc?.[s] ?? 1) * (yg ? 1 - yg * (s === 'eyes' ? -.2 : /antler|ram/.test(P[s]) || /tusk|saber/.test(P[s]) ? .55 : s === 'ears' ? .15 : .35) : 1);
  if (yg) { /* hatchling: the body shrinks, the head hardly does */ B.leg *= 1 - yg * .5; const solid = /apple|disc/.test(P.body); B.n.forEach((n, i) => { n[0] *= 1 - yg * .42; n[1] *= 1 - yg * .42; n[2] *= 1 - yg * (i === 4 && !solid ? .08 : .4); }); }
  const [base, belly, acc] = G.c.map(C), light0 = mixc(belly, WHITE, .4), deep = mixc(base, [16, 8, 40], .42), horn = mixc(BONE, acc, .35), horn0 = horn, skin = { m: 'skin', k: 'x' }, trim = (s, c) => lv(s) >= 3 ? GOLD : c, back = dir > 4 && dir < 8, S = sin(p * TAU);
  const low = Math.max(B.n[0][1] + B.n[0][2] * .8, B.n[2][1] + B.n[2][2] * .72), ground = low + B.leg + ({ stilt: 5 + Math.min(5, lv('legs') * 1.3), spring: 1.4 }[P.legs] || 0), octo = P.body === 'octo', apple = P.body === 'apple', disc = P.body === 'disc', biped = P.body === 'strut';
  const [up, sq, lean, lunge, hX, hY, open, hindX, foreX] = sig?.[0] || motion(a, p, P, B.leg), mid = B.n[1][0], was = [B.n[2][0], B.n[2][1]];
  B.n.forEach((n, i) => { n[1] = ground - (ground - n[1]) * (1 - sq) - up + (n[0] - mid) * lean; n[0] = mid + (n[0] - mid) * (1 + sq * .45) + lunge; n[2] *= 1 + sq * .4; if (i > 2 && !apple && !disc) { n[0] += hX * (i - 2) / 2; n[1] += hY * (i - 2) / 2; } if (E.dip && i > 2) n[1] += E.dip * (i - 2) / 2; });
  if (E.curl && !apple && !disc && !octo) { /* asleep: every build tucks into one round loaf, face on top */ const R = Math.max(5.4, B.n[1][2] * 1.12, B.n[2][2] * 1.12), L = B.n[4][0] - B.n[0][0], k = Math.min(1, R * 4.4 / L), x1 = B.n[1][0]; B.n.forEach((n, i) => { n[0] = x1 + (n[0] - x1) * k; n[2] = i < 4 ? Math.max(n[2], R * [.8, 1, 1, .86][i]) : n[2] * 1.04; n[1] = ground - n[2] * (i === 4 ? .95 : .86); }); }
  if ((a === 'eat' || a === 'rest') && !apple && !disc) { const chew = a === 'eat' ? tween([[1.2], [0], [3.4], [2.2]], p, 1)[0] : 1.5 - S * .5, d = Math.min(ground - B.n[4][2] * (octo ? 1.2 : .8) - B.n[4][1] - chew, octo ? 4 : 99) * (a === 'rest' ? .7 : 1); B.n[4][1] += d; B.n[4][0] += 1.5 + Math.max(0, d) * .2; B.n[3][1] += d * .5; B.n[3][0] += 1 + Math.max(0, d) * .1; }
  if (opt.gaze && !apple && !disc) { B.n[4][0] += opt.gaze[0] * 1.1; B.n[4][1] += opt.gaze[1] * 1.6; }
  G = { ...G, body: B, off: [B.n[2][0] - was[0], B.n[2][1] - was[1]] };
  if (!apple && !disc) { B.n[4][2] *= 1.36 + clamp(6 - B.n[4][2], 0, 2.4) * .16; B.n[4][1] -= 1.6; }
  const post = (dir === 2 || dir === 6) && !apple && !disc && !biped && B.n[2][2] < 6; if ((dir === 2 || dir === 6) && !apple && !disc) { B.n.forEach((n, i) => n[2] *= post && i < 3 ? 1.32 : 1.1); if (dir === 2) B.n[4][1] += 1.4; }
  const [hx, hy, hr] = B.n[4], sides = [1, -1], add = (q, n, l, r, dx = 0, dy = 0, dz = 0) => [q[0] + n[0] * l + dx, q[1] + n[1] * l + dy, q[2] + n[2] * l + dz, r];

  const face = [cos(YAW[dir]), -sin(YAW[dir])];

  /* the drawn head is bigger than its spine node, so points under it are lifted to its surface */
  const lift = (q, sd) => { const d = hr * hr * .9 - (q[0] - hx) ** 2 - (q[1] - hy) ** 2; return d > q[2] * q[2] ? [q[0], q[1], sd * Math.sqrt(d), ...q.slice(3)] : q; };

  /* Where each part is rooted. The drawing and the workbench both read this, so a handle is never off its part.
     u along the spine, v around it, w round the head, x and y a pull away from the body on a stub of flesh */
  const bk = P.legs, look = apple || disc || octo ? 0 : clamp((P.mouth === 'trumpet' && dir === 7 ? -.25 : LOOK[dir]) + (opt.gaze ? opt.gaze[2] : 0) + (E.hs || 0), -1.3, 1.6), hipX = hx - hr * .2;
  const ruff = /^(petal|fluff|hood)$/.test(P.ears), lone = /^(cap|crest)$/.test(P.ears), third = P.eyes === 'third';
  const hipsOf = L => B.us ? B.us.map(u => B.us[0] + (u - B.us[0]) * (L.u2 - L.u) / 1.8) : bk === 'crab' || bk === 'tent' ? (biped ? [L.u + .5, L.u + 1.2] : [L.u, (L.u + L.u2) / 2, L.u2]) : null;
  const eyeAt = (t, sd) => { const q = surf(B, t.u, t.v + (third ? .34 : .12), sd * (apple ? .72 : 1), .92, t.w || 0); return apple || t.u > 3.9 ? q : lift(q, sd); };
  const skin0 = (slot, t, sd) => { /* the point on the skin */
    if (slot === 'tail' && P.tail === 'shell') { const [cx, cy, cr] = spine(B, t.u + 1.1); return [cx, cy + (t.v + .3) * cr * .8, 0]; }
    if (slot === 'ears' && P.ears === 'stem') { const [cx, cy, cr] = spine(B, t.u - 1.85); return [cx, cy - cr + (t.v + 1) * cr * .8, 0]; }
    if (slot === 'tail') { const [cx, cy, cr] = spine(B, t.u); return [cx - cr * .7, cy + sin(t.v * 1.5) * cr * .7, 0]; }
    if (slot === 'mouth') return [hx + hr * (.82 + (t.w || 0)), hy + t.v * hr * .9, 0];
    if (slot === 'eyes') return eyeAt(t, sd);
    if (slot === 'arms') return surf(B, t.u, t.v, sd, .8);
    if (slot === 'ears') { if (ruff) { const q = spine(B, t.u), o = spine(B, AT.ears.u); return [hx + q[0] - o[0], hy + q[1] - o[1] + (t.v + 1) * hr * .9, 0]; } const q = surf(B, t.u, lone ? t.v : Math.max(-1, t.v + .28), sd, .9, t.w || 0); return lone ? [q[0], q[1], 0] : [q[0] - clamp(t.u - 3, 0, .5) * hr * .7, q[1], q[2]]; } };
  const root = (slot, sd = 1, t = at(slot)) => { const q = skin0(slot, t, sd); q[0] += t.x || 0; q[1] += t.y || 0; if (q[2]) q[2] += sd * (t.z || 0); return q; };
  const sight = (opt.yaw ?? (apple && !dir ? .8 : YAW[dir])) + look, seer = [sin(sight), cos(sight)];
  const pull = (slot, r, c = base, o = skin) => { const t = at(slot); if (Math.hypot(t.x || 0, t.y || 0, t.z || 0) < .7) return; for (const sd of slot === 'mouth' || slot === 'tail' || lone || ruff ? [1] : sides) { const q = skin0(slot, t, sd), e = root(slot, sd); const b = slot === 'eyes' ? r * 1.2 : 0; /* an eye sits on the front of its stalk */ f.rod([q[0] - seer[0] * b, q[1], q[2] * .8 - seer[1] * b, r * 1.25], [e[0] - seer[0] * b, e[1], e[2] - seer[1] * b, r], c, o); } };
  const hip = u => { const q = spine(B, u); if (u < 0) q[0] += u * q[2]; else if (u > 4) q[0] += (u - 4) * q[2]; return q; }; /* hips may sit a little past either end */
  const foot = (hind, t = at('legs')) => { const h = hipsOf(t) || (biped ? [t.u + .75] : [t.u, t.u2]), u = h[hind ? 0 : h.length - 1], [x, , r] = hip(u); return [x, low + (t.leg ?? B.leg) + (ground - low - B.leg) - 1.5, r * (post ? .85 : .62)]; };
  if (opt.rig) { /* only the anchors: (slot, placement) → drawn position */
    const Y = opt.yaw ?? (apple && !dir ? .8 : YAW[dir]), c = cos(Y), s = sin(Y), ct = cos(TILT), sr = sin(TILT) * RISE[dir] * (post ? .55 : 1), cl = cos(look), sl = sin(look);
    const put = ([x, y, z], head) => { if (head) { const X = x - hipX; x = hipX + X * cl - z * sl; z = X * sl + z * cl; } return [x * c - z * s, y * ct + (x * s + z * c) * sr]; };
    return { at: (slot, t) => slot === 'legs' ? put(foot(0, t)) : slot === 'hips' ? put(foot(1, t)) : slot[0] === 'n' && B.n[slot[1]] ? put([B.n[slot[1]][0], B.n[slot[1]][1], 0]) : put(root(slot, 1, t), /mouth|eyes|ears/.test(slot)), biped, us: !!B.us, lone, ruff, pt: put, hr };
  }
  let m0, m1; const cut = [], tag = s => cut.push([s, f.p.length, f.q.length]); tag(1);

  /* trunk */
  for (let i = 0; i < 4; i++) { const m = B.n[i], q = B.n[i + 1]; f.rod([m[0], m[1], 0, m[2]], [q[0], q[1], 0, q[2]], base, { m: 'skin', k: 'body', g: 1 }); }

  /* legs */
  const L = at('legs'), ls = big('legs'), kind = P.legs, many = hipsOf(L); tag(2);
  const hips = many || (biped ? [L.u + .75] : [L.u, L.u2]);
  hips.forEach((u, i) => sides.forEach(sd => {
    const front = i > 0, [x, y0, r] = hip(u), y = y0 + r * .35, z = sd * r * (post ? .85 : .62), floor = ground - Math.max(0, hindX === undefined ? up * (a === 'walk' || a === 'air' ? 0 : 1) : up), len = Math.max(1.5, ground - y - Math.max(0, up)), ph = many ? i * .33 + (sd > 0 ? 0 : .5) : (sd > 0) === front ? .5 : 0, q = (p + ph) * TAU, g = 10 + i * 2 + (sd > 0 ? 1 : 0);
    const far = sd < 0 && (dir < 2 || dir === 7);
    if (kind === 'none') return;
    if (kind === 'tent') { const ox = (i - (hips.length - 1) / 2) * 2.6, tc = octo || disc || P.skin === 'jelly' ? acc : base, r0 = clamp(r * .5, 1.4, 3) * ls, pts = []; const w = a === 'walk' ? 2 : 1;
      for (let k = 0; k <= 6; k++) { const t = k / 6, curl = Math.max(0, t - .66) * 3; pts.push([x + ox * t * 1.4 + sin(q + t * 4.5) * w * t + ox * curl * .7, Math.min(ground - r0 * .3, y + len * 1.05 * t) - curl * 1.3 - (a === 'air' ? len * .3 * t : 0), z * (1 + t * .5) + sd * curl * 2.6 + cos(q + t * 4) * w * t * .6, Math.max(.9, r0 * (1 - t * .68))]); }
      f.path(pts, tc, { g }); if (lv('legs') >= 1) f.ball([...pts[6].slice(0, 3), Math.max(1.2, r0 * .62)], trim('legs', acc));  for (let k = 1; k < 6; k += 2) f.ball([pts[k][0] + .5, pts[k][1], pts[k][2] + sd * pts[k][3] * .8, 1], belly); return; }
    if (kind === 'crab') { const c = apple ? mixc(base, deep, .4) : acc, out = r * .4, ox = (i - (hips.length - 1) / 2) * 3.4, st = a === 'walk' ? sin(q) * 4 : 0, up = a === 'walk' ? Math.max(0, cos(q)) * 4.5 : 0, k = [x + ox * .7, y - len * .15 - 1, z + sd * (out + 3.4), 1.6 * ls]; f.rod([x, y, z, 1.7 * ls], k, c).rod(k, [x + ox + st, ground - .5 - up, z + sd * (out + 5.6), .7], c, { tip: trim('legs', BONE) }); if (lv('legs') >= 1) f.ball([k[0], k[1] - .8, k[2], 1.5 * ls], trim('legs', belly)); return; }
    let fx = x + (front ? .6 : -.4), fy = ground - 1; const stride = Math.min(6, 2 + len * .32) * (E.stride || 1);
    fy = floor - 1; if (hindX !== undefined) fx += (front ? foreX : hindX) * (.6 + len * .05) + (sd > 0 ? .7 : -.7); else if (a === 'walk') { fx += cos(q) * stride; fy -= Math.max(0, sin(q)) * (1.6 + len * .16); } else if (lunge) fx -= lunge * (lunge > 0 && !front ? .9 : .5); if (a === 'air') { fx -= 3; fy = y + len * .55; } if (a === 'rest') fx += front ? 3 : -2;
    const spring = kind === 'spring', stilt = kind === 'stilt', kx = (x + fx) / 2 + (front ? 1 : -1) * len * (spring ? .3 : .16) * (stilt ? -.6 : 1), ky = (y + fy) / 2 - (spring ? 1 : 0), th = (stilt ? .75 : spring && !front ? 1.5 : kind === 'hoof' ? .9 : 1.1) * ls, r0 = clamp(r * .42, 1.5, 3.6) * th, o = { m: 'skin', k: 'limb', g, far }, fz = z * 1.08;
    { const m = i === hips.length - 1 ? E.fore : E.hind, q = m && m(sd); if (q) { fx += q[0]; fy += q[1]; } }
    f.rod([x, y, z, r0], [kx, ky, z * 1.08, Math.max(1, r0 * .7)], base, o).rod([kx, ky, z * 1.08, Math.max(1, r0 * .7)], [fx, fy - .6, fz, Math.max(.95, r0 * .5)], base, o);
    if (kind === 'paw' && lv('legs') >= 1) f.ball([fx + .8, fy - .6, fz, 1.75 * ls], trim('legs', belly), { far }); if (P.feat === 'boots') f.rod([fx, fy - len * .38, fz, 2.4], [fx + .8, fy - .8, fz, 2.9], WHITE, { far });
    if (kind === 'hoof') { f.rod([fx, fy - 1, fz, 1.9 * ls], [fx + .8, fy - .2, fz, 1.9 * ls], acc, { far }); if (lv('legs') >= 1) f.ball([fx - .4, fy - 2.6 * ls, fz, 1.7 * ls], trim('legs', belly), { far }); }
    else if (kind === 'web') for (const w of [-1.8, 0, 1.8]) f.rod([fx - 1, fy - .4, fz, 1.2 * ls], [fx + 3.8 * ls, fy + .1, fz + w * ls, 1.2 * ls], trim('legs', [250, 160, 52]), { far });
    else if (stilt) for (const w of [-1.2, 1.2]) f.rod([fx, fy, fz, .8], [fx + 2.6, fy + .4, fz + w, .7], acc);
    else if (spring) { f.rod([fx - 1.2, fy - .3, fz, 1.5 * ls], [fx + 3.4 * ls, fy, fz, 1.3], trim('legs', belly), { far }); if (!front) f.ball([x + .4, y - r * .1, z * 1.05, r0 * 1.35], base, o); }
    else f.rod([fx, fy - .5, fz, 1.9 * ls], [fx + 1.6 * ls, fy - .2, fz, 1.7 * ls], belly, { far });
  }));

  /* tail */
  { const t = at('tail'), s = big('tail'), [x, y] = root('tail'), w = S * (a === 'walk' ? 1.4 : .8); tag(3); if (P.tail !== 'shell') pull('tail', 2.2 * s);
    const T = { none: () => {},
      stub: () => f.ball([x - 1.6 * s, y - 1.4, 0, (P.skin === 'fur' ? 3.3 : 2.5) * s * (dir === 6 ? 1.35 : 1)], P.feat === 'thistle' ? base : belly, skin),
      brush: () => f.path([[x, y, 0, 1.6 * s], [x - 5 * s, y - 2, w, 3 * s], [x - 10 * s, y - 6 * s, w * 1.6, 3.8 * s], [x - 12 * s, y - 10 * s, w * 2, 2 * s]], base, skin).ball([x - 12 * s, y - 11 * s, w * 2, 2.4 * s], trim('tail', belly)),
      whip: () => f.path([[x, y, 0, 1.9 * s], [x - 6 * s, y + 1, w, 1.4 * s], [x - 12 * s, y - 2, w * 2.4, 1.1 * s], [x - 17 * s, y - 7, w * 4, .9 * s]], base, { ...skin, tip: acc }).ball([x - 17 * s, y - 7.6, w * 4, P.feat === 'pom' ? 4.2 : lv('tail') >= 1 ? 1.9 * s : 1], P.feat === 'pom' ? WHITE : trim('tail', acc)),
      club: () => { f.path([[x, y, 0, 2.6 * s], [x - 6 * s, y + 1, w, 2 * s], [x - 11 * s, y, w * 2, 1.8 * s]], base, skin).ball([x - 13 * s, y, w * 2, 4 * s], trim('tail', horn)); for (let i = 0; i < 6; i++) { const q = i / 6 * TAU; f.rod([x - 13 * s, y, w * 2, 1.6], [x - 13 * s, y + sin(q) * 6 * s, w * 2 + cos(q) * 6 * s, .6], BONE); } },
      fan: () => { for (let i = 0; i < 7; i++) { const q = -1.25 + i / 6 * 2.5, l = (11 + i % 2) * s, e = [x - l * .55, y - cos(q) * l * .8 + 1, sin(q) * l, 2.1 * s]; f.rod([x, y, 0, 1], e, i % 2 ? base : deep, { tip: trim('tail', acc) }).ball([e[0] + .8, e[1], e[2], 1.5 * s], i % 2 ? belly : acc); } },
      train: () => { const n = 11; for (let i = 0; i < n; i++) { const q = -1.65 + i / (n - 1) * 3.3, l = (i % 2 ? 24 : 19) * s, e = [x - l * .42 - 2, y - cos(q) * l * .88, sin(q) * l + w * .4]; f.rod([x, y, 0, 1.2], [...e, 3 * s], i % 2 ? [28, 128, 104] : [24, 98, 118], { tip: [70, 190, 110] }).ball([e[0], e[1], e[2], 3.4 * s], [236, 180, 60]); for (const d of [.9, -.9]) f.ball([e[0] + d * 1.6 * s, e[1], e[2], 2.5 * s], [30, 150, 200]).ball([e[0] + d * 3 * s, e[1], e[2], 1.4 * s], [26, 20, 90]); } },
      sting: () => { const P6 = [[x, y, 0, 2.8 * s], [x - 6 * s, y - 2, 0, 2.7 * s], [x - 10 * s, y - 8 * s, w * .4, 2.5 * s], [x - 9.5 * s, y - 15 * s, w * .7, 2.3 * s], [x - 4.5 * s, y - 20 * s, w, 2.2 * s], [x + 1 * s, y - 20.5 * s, w, 2.4 * s]]; P6.slice(1).forEach((q, i) => f.rod(P6[i], q, base).ball([q[0], q[1], q[2], q[3] * 1.16], i % 2 ? acc : mixc(base, belly, .4))); f.path([[x + 2 * s, y - 20 * s, w, 1.7 * s], [x + 5.4 * s, y - 18.6 * s, w, 1.1 * s], [x + 6.6 * s, y - 15 * s, w, .7]], [40, 20, 40], { tip: [180, 255, 90] }); },
      shell: () => { const [, , mr] = spine(B, at('tail').u + 1.1), mx = x, my = y, R = clamp(mr * 1.1 + 4.2, 7.5, apple ? 9 : 13) * s, sy = my - mr * .5 - R * .62, zz = mr * .55; f.rod([mx, sy, -zz, R], [mx, sy, zz, R], acc, { flat: .5 }).rod([mx + R * .5, sy + R * .75, -zz, R * .42], [mx + R * .5, sy + R * .75, zz, R * .42], acc, { flat: .5 }); let o = null; for (let i = 0; i <= 26; i++) { const q = .9 - i * .42, d = R * (.8 - i * .028); const e = [mx + cos(q) * d, sy + sin(q) * d]; if (o) for (const sd of sides) f.line([...o, sd * (zz + R * .45)], [...e, sd * (zz + R * .45)], [255, 232, 190], { on: 1, tol: 3 }); o = e; } } };
    const t0 = f.p.length, t1 = f.q.length; (T[P.tail] || T.stub)(); if (P.tail !== 'shell') f.tip([t0, t1], [f.p.length, f.q.length], E.tp || 0, x, y); }

  tag(4);
  /* coats change the outline too: a ruff, a ridge, a plume */
  if (!apple && !disc && !octo) { const [nx, ny, nr] = spine(B, 3), k = 1 + .5 * (1 - Math.exp(-.35 * lv('skin')));
    if (P.skin === 'fur') { const n = 3 + Math.min(2, lv('skin') | 0), l = 1 + .16 * lv('skin'); f.rod([nx + nr * .1, ny + nr * .35, 0, nr * 1.12 * k], [nx + nr * .3, ny + nr * .5, 0, nr * .9 * k], lv('skin') >= 3 ? mixc(belly, GOLD, .35) : belly).path([[hx - hr * .2, hy - hr * .8, 0, 1.6], [hx + hr * .25, hy - hr * (1.1 + .2 * l), 0, 1]], base, skin);
      if (!P.feat && !G.mix) for (const e of [-1, 0, 1]) f.rod([hx - hr * .1, hy - hr * .78, e * .8, 1.7], [hx + hr * (.12 + e * .1), hy - hr * (1.3 + .14 * l - Math.abs(e) * .16), e * 3.2 * l, 1.05], belly);
      if (!/moth/.test(P.arms)) for (let i = 0; i < n; i++) { const q = surf(B, .1 + i * 2.7 / (n - 1), -.95); f.rod([q[0] + .6, q[1] + .8, 0, q[3] * .34], [q[0] - 4 * l, q[1] - 2 * l, 0, .8], base, skin); }
      for (let i = 0; i < 3; i++) for (const sd of sides) { const [x, y, r] = spine(B, .5 + i * .85); f.rod([x + .8, y + r * .55, sd * r * .5, r * .4], [x - 1.6 * l, y + r * .95 + 2 * l, sd * r * .6, .8], i % 2 ? belly : mixc(base, belly, .5)); } }
    if (P.skin === 'hide' && lv('skin') >= 1) for (let i = 0, n = 2 + Math.min(3, lv('skin') | 0); i < n; i++) { const q = surf(B, .3 + i * 2.4 / (n - 1), -1); f.ball([q[0], q[1] + .3, 0, 2.5 * k], trim('skin', deep)); }
    if (P.skin === 'scale' && P.feat !== 'kettle') for (let i = 0; i < 4; i++) { const q = surf(B, .15 + i * .9, -1), l = (3.2 + (i === 1 || i === 2 ? 1 : 0)) * k; f.rod([q[0] + .8, q[1] + .6, 0, 1.9 * k], [q[0] - 1.6, q[1] - l, 0, .7], acc, { tip: trim('skin', acc) }); }
    if (P.skin === 'feather') { for (const [i, l] of [[0, 5], [1, 7], [2, 5]]) f.rod([hx - hr * .3, hy - hr * .7, 0, 1.4], [hx - hr * .5 - i * 2.4, hy - hr * .75 - l * k + i * 2, 0, 1.3], acc, { tip: trim('skin', acc) }); f.ball([nx + nr * .2, ny + nr * .45, 0, nr * .9], belly);
      for (const sd of sides) for (let i = 0; i < 3; i++) { const q = surf(B, 2.1 - i * .75, -.3 + i * .08, sd, 1); f.rod([q[0], q[1], q[2], q[3] * .3], [q[0] - q[3] * 1.05 * k, q[1] + q[3] * .42, q[2] + sd * .8, q[3] * .16], i % 2 ? base : mixc(base, acc, .5), { tip: trim('skin', belly), flat: .6 }); } }
    if (P.skin === 'plate') for (let i = 0; i < 3; i++) { const u = .25 + i * 1.15, [x, y, r] = spine(B, u), R = r * .84 * (1 + (k - 1) * .4), c = mixc(BONE, base, .28); f.rod([x, y - r * .5, -r * .34, R], [x, y - r * .5, r * .34, R], i % 2 ? mixc(c, base, .4) : c, { flat: .8 }); if (lv('skin') >= 1) f.rod([x, y - r * 1.1, 0, 1.6], [x - 1.2, y - r * 1.2 - 2.4 * k, 0, .8], trim('skin', BONE)); } }

  for (const k of forms) formBody(f, k, B, G, face, p);

  /* one big feature that only this animal has */
  if (P.feat === 'thistle') { const q = surf(B, .1, -.7), X = q[0] - 2.4, Y = q[1] - 1.6; f.ball([X, Y, 0, 3.5], [96, 150, 84]); for (let i = 0; i < 9; i++) { const k = i / 8 * TAU, m = i === 8 ? 0 : 5.4; f.rod([X - 1, Y - 2, 0, 1.5], [X - 4.4 + cos(k) * m * .9, Y - 7.4 - cos(k) * m * .55, sin(k) * m, 1.2], i % 2 ? [246, 120, 214] : [184, 62, 184]); } }
  if (P.feat === 'hay') { const [x, y, r] = spine(B, 1.2), Y = y - r * .95; for (const [a, z] of [[-1, 0], [1, 0], [0, 1], [0, -1], [0, 0]]) f.rod([x, Y + 2, 0, 1.6], [x + a * 5, Y - 3.6 - (a || z ? 0 : 1.6), z * 5, 2], a || z ? [96, 176, 72] : [150, 210, 90]); for (const [a, b, z, c] of [[-3.4, -5.6, 1, [255, 214, 64]], [1.6, -7, 1.5, [240, 96, 150]], [1.6, -6, -3.4, [255, 214, 64]]]) f.ball([x + a, Y + b, z, 2.5], c); }
  if (P.feat === 'cabbage') for (const [u, n, l] of [[.7, 5, 1], [2.4, 5, 1.1]]) { const [x, y, r] = spine(B, u); for (let i = 0; i < n; i++) { const q = i / n * TAU + u, R = r * 1.3 * l; f.rod([x + 1, y - sin(q) * r * .7, cos(q) * r * .7, r * .62], [x - r * .75, y - sin(q) * R - 1, cos(q) * R, r * .46], i % 2 ? base : mixc(base, WHITE, .28), { flat: .7 }); } }
  if (P.feat === 'orbit') { const [x, y, r] = B.n[2]; for (let i = 0; i < 4; i++) { const q = (i / 4 + p / 4) * TAU, X = x + cos(q) * r * 1.75, Z = sin(q) * r * 1.75, Y = y + sin(q * 2) * 2; f.rod([X, Y - 3.4, Z, .8], [X, Y, Z, 2.5], acc, { glow: 1 }).rod([X, Y, Z, 2.5], [X, Y + 3.4, Z, .8], acc, { glow: 1 }); } for (let i = 0; i < 5; i++) { const q = i / 5 * TAU; f.path([[x + cos(q) * r * .6, y + r * .6, sin(q) * r * .6, 1.5], [x + cos(q) * r * .7 + S, y + r * 1.3, sin(q) * r * .7, 1.1], [x + cos(q) * r * .5 - S, y + r * 1.9, sin(q) * r * .5, .8]], belly); } }
  if (P.feat === 'crag') for (const [u, r, h] of [[.7, .5, .8], [1.7, .72, 1.25], [2.7, .5, .8]]) { const q = surf(B, u, -.9), R = q[3] * r; f.rod([q[0] + R * .3, q[1] + R * .3, 0, R], [q[0] - R * .3, q[1] - R * h, 0, R * .5], [150, 152, 166], { tip: [226, 230, 240] }); }
  if (P.feat === 'kettle') { const [x, y, r] = spine(B, 1.6), R = r * 1.5, c = [226, 122, 58]; f.ball([x, y - r * .7, 0, R], c).rod([x - R * .8, y - r * .5, 0, R * .5], [x + R * .8, y - r * .5, 0, R * .5], [150, 66, 44]).ball([x, y - r * .7 - R, 0, 1.8], [255, 216, 110]).ball([x + R * .2, y - r - R * .3, R * .8, 1.7], [255, 200, 130]); }

  /* skin that grows: ridge spikes with armour, needles, bells */
  const W = G.grow || {}; /* what a wild one has evolved */
  if (W.armor > 0) { const n = 2 + Math.min(3, W.armor), h = 2 + W.armor * 1.25, pale = base[0] + base[1] + base[2] > 480, pc = pale ? mixc(acc, [40, 24, 50], .25) : mixc(horn, acc, .25); W.pc = pc; for (let i = 0; i < n; i++) { const round = apple || disc, w = -.95 + i * (1.3 / (n - 1)), [cx, cy, cr] = round ? B.n[2] : [], q = round ? [cx + sin(w) * cr, cy - cos(w) * cr] : surf(B, .2 + i * (2.7 / (n - 1)), -1), l = (h + (/plate|cone|coral/.test(P.skin) ? 2.4 : 0)) * (1 - .28 * Math.abs(i / (n - 1) * 2 - 1)); f.rod([q[0], q[1] + 1, 0, 1.5 + W.armor * .3], [q[0] - 1 + (round ? sin(w) * l : 0), q[1] - l, 0, .8], pc, pale ? {} : { tip: BONE }); } }
  if (E.puff > .3) for (let i = 0; i < 6; i++) { /* hackles */ const round = apple || disc, w = -1 + i * .36, [cx, cy, cr] = round ? B.n[2] : [], q = round ? [cx + sin(w) * cr, cy - cos(w) * cr] : surf(B, i * .56, -1); f.rod([q[0], q[1] + 1, 0, 1.7], [q[0] - 1.6, q[1] - 3.4 * E.puff, 0, .8], deep); }
  if (W.cold > 1) for (const sd of sides) for (const v of [-.2, .5]) { const q = surf(B, 2.7, v, sd, .9), r = 1.4 + Math.min(5, W.cold) * .34; f.rod([q[0], q[1], q[2], r * 1.2], [q[0] - .6, q[1] + r * 1.6, q[2] * 1.12, r * .6], light0); }
  const spikes = Math.floor(clamp((G.armor || 0) / 2.4 - (P.skin === 'plate' ? -1 : 1), 0, 6));
  if (!apple && P.skin !== 'cactus') for (let i = 0; i < spikes; i++) { const q = surf(B, .3 + i * (2.7 / Math.max(1, spikes - 1)), -1), l = 2.6 + (G.armor || 0) * .17; f.rod([q[0], q[1], 0, 1.7], [q[0] - 1.6, q[1] - l, 0, .6], horn, { tip: BONE }); }
  if (P.skin === 'cactus') { for (let i = 0; i < 4; i++) { const q = surf(B, i * .62 + .1, -1), l = 4.6 + i % 2 * 1.4; f.line([q[0] + q[4][0] * 1.5, q[1] + q[4][1] * 1.5, q[2] + q[4][2] * 1.5], [q[0] + q[4][0] * l - 1.6, q[1] + q[4][1] * l, q[2] + q[4][2] * l], [255, 246, 214]); } for (const sd of sides) { const q = surf(B, sd > 0 ? 1.7 : .7, -.55, sd), h = sd > 0 ? 10.5 : 8.5, X = q[0], Z = q[2]; f.path([[X, q[1], Z, 2], [X, q[1] - 1.5, Z + sd * 3.4, 2.1], [X, q[1] - h, Z + sd * 3.6, 2.1]], base, { g: 5 }).line([X + 1, q[1] - 2, Z + sd * 5.4], [X + 1, q[1] - h + 1, Z + sd * 5.4], belly).ball([X, q[1] - h - 2, Z + sd * 3.6, 1.9], acc); } const q = surf(B, 3.9, -1); f.ball([hx - 1.4, hy - hr - .4, 0, 2.3], acc).ball([hx + 1.4, hy - hr - .4, 0, 2.3], acc).ball([hx, hy - hr - 1.6, 0, 1.6], [255, 226, 110]); }
  if (P.leaf || P.skin === 'berry') { for (let i = 0; i < 8; i++) for (const sd of sides) { const q = surf(B, .25 + i * .42, [-.8, -.25, .1][i % 3], sd, 1); f.line(q, q, acc, { on: 1, tol: 1.5 }); }
    for (let i = 0; i < 6; i++) { const k = i / 6 * TAU, R = hr * 1.05; f.path([[hx - 1, hy - hr * .98, 0, 1.5], [hx - 1 + cos(k) * R * .6, hy - hr * 1.2, sin(k) * R * .6, 1.9], [hx - 1 + cos(k) * R, hy - hr * .75, sin(k) * R, .9]], [84, 176, 72], { tip: [150, 214, 96] }); } f.rod([hx - 1, hy - hr, 0, 1.1], [hx - 2, hy - hr * 1.6, 0, 1], [84, 130, 60]); }
  if (P.skin === 'berry' && lv('skin') >= 1) { const n = Math.min(3, Math.floor(lv('skin'))); for (let i = 0; i < n; i++) { const q = surf(B, 2.7 - i * 1.1, -1); for (let k = 0; k < 5; k++) { const a = k / 5 * TAU; f.ball([q[0] + cos(a) * 2.7, q[1] - 1.4, sin(a) * 2.7, 1.8], WHITE); } f.ball([q[0], q[1] - 2.6, 0, 1.9], GOLD); } }
  if (P.skin === 'coral') { const pk = [255, 96, 140], or = [255, 170, 84], h = 1 + .12 * Math.min(5, lv('skin')); [[.35, 1], [1.35, 1.45], [2.35, 1.15]].forEach(([u, l], i) => { const [x, y, r] = spine(B, u), R = clamp(r, 5, 10) * l * h, Y = y - r * .8, c = i % 2 ? pk : or; f.rod([x, Y + 1.5, 0, R * .24], [x, Y - R * .75, 0, R * .2], c); for (const [a, b, z] of [[-.5, 1.25, .1], [.45, 1.15, -.1], [0, .95, .62], [0, .95, -.62]]) f.path([[x, Y - R * .4, 0, R * .17], [x + a * R * .8, Y - R * .6, z * R * .8, R * .16], [x + a * R, Y - R * b, z * R, R * .19]], c, { tip: trim('skin', mixc(c, WHITE, .45)) }); }); }
  if (P.skin === 'star') for (let i = 0; i < Math.min(4, Math.floor(lv('skin') + .5)); i++) for (const sd of sides) { const q = surf(B, .6 + i * .75, [-.5, -.2][i % 2], sd, 1), e = 1.9; f.line([q[0] - e, q[1], q[2]], [q[0] + e, q[1], q[2]], trim('skin', WHITE), { on: 1, tol: 2.5, glow: 1 }).line([q[0], q[1] - e, q[2]], [q[0], q[1] + e, q[2]], trim('skin', WHITE), { on: 1, tol: 2.5, glow: 1 }); }
  if (P.skin === 'star') for (let i = 0; i < 9 + 3 * Math.min(4, lv('skin')); i++) for (const sd of sides) { const q = surf(B, .2 + i * .42, [-.75, -.1, -.5, .15, -.85][i % 5], sd, 1); f.line(q, q, i % 3 ? WHITE : acc, { on: 1, tol: 1.5, glow: 1 }); }
  if (P.skin === 'cone') { for (let row = 0; row < 3; row++) for (const sd of row === 1 ? sides : [0]) { const q = surf(B, .3 + row * 1.15, sd ? -.3 : -1, sd || 1), r = q[3] * .62, n = q[4], l = 1 + .4 * Math.min(4, lv('skin')); f.rod([q[0] + r * .7, q[1] + r * .3, q[2], r], [q[0] - r * 1.1 + n[0], q[1] + n[1] * 2.6 * l, q[2] + n[2] * 2.6 * l, r * .55], base, { tip: trim('skin', belly) }); }
    for (const k of [-.7, 0, .7]) f.rod([hx - hr * .4, hy - hr * .8, 0, 1.2], [hx - hr * .4 - 3 + k * 3, hy - hr * 1.7 + Math.abs(k) * 1.5, k * 3, .9], acc); }
  if (P.skin === 'jelly') { const [cx, cy, cr] = spine(B, 1.4); if (!disc) { const R = cr * .55 + 3.6; f.rod([cx - cr, cy - cr * .8, 0, R], [cx + cr * .8, cy - cr * .8, 0, R], mixc(belly, base, .3), { g: 8 }).ball([cx, cy - cr * 1.2, 0, R * .95], mixc(belly, WHITE, .3), { g: 8 }); } for (let i = 0; i < 10; i++) { const k = i / 10 * TAU, X = cx + cos(k) * cr * 1.9, Z = sin(k) * cr * 1.15, l = 6 + (i % 3) * 3; f.ball([X, cy, Z, 1.1], acc, { glow: .7 }).path([[X, cy, Z, .9], [X + sin(p * TAU + i) * 1.4, cy + l * .5, Z, .8], [X - sin(p * TAU + i) * 1.4, cy + l, Z, .65]], mixc(acc, WHITE, .3), { glow: .35 }); } }
  if (P.skin === 'jelly' && lv('skin') >= 1) for (let i = 0; i < 1 + Math.min(4, lv('skin')); i++) for (const sd of sides) { const q = surf(B, .3 + i * .6, [-.55, -.2][i % 2], sd, 1.1); f.ball([q[0], q[1], q[2] + sd * 1.4, 1.7], trim('skin', acc), { glow: .6 }); }
  if (P.skin === 'cactus' && lv('skin') >= 1) for (let i = 0; i < 1 + Math.min(3, lv('skin')); i++) { const q = surf(B, 2.6 - i * .8, -1); for (const d of [-1.7, 0, 1.7]) f.rod([q[0], q[1], 0, 1], [q[0] + d * 1.3, q[1] - 3.4 + Math.abs(d) * .6, 0, 1.4], trim('skin', acc)); }
  if (disc) { const [cx, cy, cr] = spine(B, 2); for (let i = 0; i < 12; i++) { const k = i / 12 * TAU, on = (i + Math.floor(p * 6)) % 3 === 0; f.rod([cx + cos(k) * cr * .9, cy + 1.5, sin(k) * cr * .9, 2.4], [cx + cos(k) * cr * 1.75, cy + 2.4, sin(k) * cr * 1.75, 1.7], mixc(base, belly, .4), { g: 9 }).ball([cx + cos(k) * cr * 1.95, cy + 2, sin(k) * cr * 1.95, 1.2], on ? [255, 255, 220] : acc, { glow: on ? 1 : .5 }); } }

  /* ears and headgear */
  const h0 = f.p.length, h1 = f.q.length; tag(5);
  { const t = at('ears'), s = big('ears'), w = S * .5, pair = fn => sides.forEach(sd => { const q = root('ears', sd); fn(sd, q[0], q[1], q[2]); }), [X, Y] = root('ears'); if (!/none|stem/.test(P.ears)) pull('ears', ruff ? hr * .7 : 1.7 * s); const [hx, hy] = ruff ? [X, Y] : B.n[4];
    const H = { none: () => {},
      nub: () => pair((sd, x, y, z) => { const Y = y - (1.6 + hr * .32) * s; f.ball([x - 1, Y, z * 1.08, 2.5 * s], base, skin); if (/fur|hide/.test(P.skin)) f.ball([x + .8, Y + .2, z * 1.08 + sd * .5, 1.6 * s], belly); if (lv('ears') >= 1) f.rod([x - 1, Y - 1.4 * s, z * 1.08, 1.2 * s], [x - 2, Y - 4.6 * s, z * 1.2, .7], trim('ears', acc)); }),
      tall: () => pair((sd, x, y, z) => f.rod([x, y, z, 1.8 * s], [x - 2 * s, y - 9.5 * s + w, z + sd * 2 * s, 1.3 * s], base, skin).rod([x + .9, y - 1.5, z, .9 * s], [x - .9 * s, y - 8.4 * s + w, z + sd * 1.9 * s, .8], belly).ball([x - 2.2 * s, y - 9.8 * s + w, z + sd * 2 * s, lv('ears') >= 1 ? 1.7 * s : .5], lv('ears') >= 1 ? trim('ears', acc) : base)),
      fan: () => pair((sd, x, y, z) => f.rod([x, y, z, 1.7 * s], [x - 2 * s, y - 3.4 * s + w, z + sd * 4.6 * s, 4 * s], base, { ...skin, flat: .6 }).rod([x + 1.4, y, z, .9], [x - .4 * s, y - 3.2 * s + w, z + sd * 4.6 * s, 2.7 * s], mixc(belly, acc, .25), { flat: .6 }).line([x, y, z + sd * 2], [x - .6 * s, y - 5 * s + w, z + sd * 6 * s], lv('ears') >= 1 ? trim('ears', acc) : belly, { tol: 2 })),
      antler: () => pair((sd, x, y, z) => { const at2 = (dx, dy, dz, r) => [x + dx * s, y + dy * s, z + sd * dz * s, r]; const horn = P.feat === 'bramble' ? [86, 158, 62] : horn0, tn = Math.min(3, Math.floor(lv('ears'))); if (P.feat === 'bramble') for (const e of [at2(-6, -8.8, 6.6, 1.75), at2(1.6, -13.8, 5, 1.75), at2(4, -9.8, 1.4, 1.75)]) f.ball(e, [214, 40, 84]); for (let i = 0; i < tn; i++) f.rod(at2(-1.4, -9 - i, 4.6, 1), at2(-6 + i * 4, -13 - i * 1.6, 8 - i * 2, .9), horn, { tip: trim('ears', BONE) });
        f.path([at2(0, 0, 0, 1.3 * s), at2(-2, -5, 3, 1.15 * s), at2(-1, -10, 5, 1 * s), at2(1.4, -13, 5, .8)], horn, { tip: P.feat === 'bramble' ? horn : trim('ears', BONE) }).rod(at2(-1.8, -4.6, 2.8, 1), at2(-5.6, -8, 6.4, .85), horn).rod(at2(-1.2, -8, 4.2, 1), at2(3.4, -9.6, 1.6, .85), horn); }),
      feeler: () => pair((sd, x, y, z) => f.path([[x, y, z, .9 * s], [x + 2 * s, y - 6 * s, z + sd * 1.6 * s, .8], [x + 6 * s, y - 8 * s + w * 2, z + sd * 3 * s, .8]], acc).ball([x + 6.6 * s, y - 8 * s + w * 2, z + sd * 3.2 * s, 1.6 * s], lv('ears') >= 1 ? trim('ears', [120, 255, 220]) : belly)),
      stem: () => { const cr = spine(B, t.u - 1.85)[2], cx = X, cy = Y + cr; f.path([[cx - 1, cy - cr * .8, 0, 1.4], [cx - .6, cy - cr - 3.6, 0, 1.1], [cx + .8, cy - cr - 6.4, w, 1.4]], [106, 66, 44]).path([[cx - .8, cy - cr - 2, 0, .8], [cx - 4, cy - cr - 5, w + 1, 2.6], [cx - 8.6, cy - cr - 3.6, w + 2, .8]], [96, 176, 72], { flat: .5, tip: [180, 226, 110] }); f.ball([cx - 1, cy - cr * .86, 0, 3], deep, { flat: .3 }); },
      cap: () => { const R = 6.4 * s, ty = Y - 3 * s + w * .4; f.rod([X, Y + 2, 0, 2 * s], [X, ty, 0, 2 * s], belly); for (let i = 0; i < 9; i++) { const k = i / 9 * TAU; f.ball([X + cos(k) * R * .72, ty + .6, sin(k) * R * .72, R * .4], acc, { g: 7 }); } f.ball([X, ty - R * .22, 0, R * .8], acc, { g: 7 }); for (let i = 0; i < 6; i++) { const k = i / 6 * TAU + .5; f.ball([X + cos(k) * R * .74, ty - R * .32, sin(k) * R * .74, 1.8 * s], [255, 246, 228]); } f.ball([X - .4, ty - R * .92, 0, 2.1 * s], [255, 246, 228]); },
      ram: () => pair((sd, x, y, z) => { const pts = [], R = (3.7 + Math.min(4, lv('ears')) * .5) * s, gold = trim('ears', [226, 170, 84]); for (let i = 0; i <= 9 + Math.min(4, lv('ears')); i++) { const q = -1.2 - i * .6; pts.push([x - R * .7 + cos(q) * R * (1 - i * .02), y + R * .7 + sin(q) * R, sd * (hr * .8 + i * .3), (2 - i * .12) * s]); } pts.slice(1).forEach((q, i) => f.rod(pts[i], q, i % 3 === 2 ? [150, 92, 60] : gold)); if (lv('ears') >= 1) f.rod(pts[pts.length - 1], [x + R * .8, y + R * 1.5, sd * (hr * .8 + 4.5), .8], BONE); }),
      petal: () => { if (lv('ears') >= 1) for (let k = 0; k < 9; k++) { const q = (k + .5) / 9 * TAU, R = hr * 2 * s; f.rod([hx - hr * .9, hy, 0, 1.8], [hx - hr * 1.1, hy - sin(q) * R, cos(q) * R, 2 * s], [240, 112, 44]); } for (let k = 0; k < 11; k++) { const q = k / 11 * TAU + w * .06, R = hr * 1.7 * s, cy = -sin(q), cz = cos(q); f.rod([hx - hr * .55, hy + cy * hr * .8, cz * hr * .8, 1.9 * s], [hx - hr * .75, hy + cy * R, cz * R, 1.9 * s], [255, 214, 58]); } },
      fluff: () => { const R = hr * 1.75 * s, X = hx - hr * .95 - (s - 1) * hr * .7, n = 12; f.ball([X, hy - hr * .1, 0, R * .6], [226, 232, 244], { g: 63 }); for (let i = 0; i < n; i++) { const q = i / n * TAU + w * .08, l = R * (1 + (i % 2) * .16); f.rod([X, hy - hr * .1, 0, 1.4], [X - hr * .2, hy - hr * .1 - sin(q) * l, cos(q) * l, R * .2], [255, 255, 255], { tip: i % 2 ? trim('ears', [255, 255, 255]) : WHITE }); } },
      hood: () => sides.forEach(sd => { const g1 = [70, 156, 58], g2 = [168, 222, 88], X = hx - hr * .5; f.path([[X, hy + hr * 1.5, sd * hr * .5, 1.6], [X - 1, hy + hr * .35, sd * hr * 1.75 * s, hr * .62 * s], [X - 1.4, hy - hr * .9 * s, sd * hr * 1.35 * s, hr * .4 * s], [X - 2, hy - hr * 1.9 * s, sd * hr * .8 * s, .8]], g1, { flat: .5, g: 64 + sd, tip: trim('ears', g2) }).rod([X + 1.2, hy + hr * .7, sd * hr * 1.3 * s, 1.3], [X + .4, hy - hr * .9 * s, sd * hr * 1.25 * s, 1], g2); }),
      plume: () => { pair((sd, x, y, z) => { const at2 = t2 => [x - 1.5 * s * sin(t2 * 3), y - 10.5 * s * t2, z + sd * 3.4 * s * t2]; f.path([[...at2(0), .9], [...at2(.5), .8], [...at2(1), .7]], acc); for (let i = 1; i < 6; i++) { const b = at2(i / 6), l = 3 * s * (1.1 - i / 6); f.rod([...b, .7], [b[0] - l, b[1] - l * .6, b[2] + sd * .6, .6], acc).rod([...b, .7], [b[0] + l, b[1] - l * .6, b[2] + sd * .6, .6], acc); } f.rod([x - 1, y + 1, z * 1.1, 1.8 * s], [x - 1.6, y - 3.4 * s, z * 1.3, .9], base, skin); }); },
      crest: () => { for (let i = 0; i < 5; i++) { const q = -Math.PI * (.42 + i * .1), l = (octo ? 6 : 9) * s, e = [X - 1 + cos(q) * l, Y + 1 + sin(q) * l + w * .3, (i - 2) * .7]; f.rod([X - 1, Y + 1, 0, .9], [...e, .8], octo ? belly : [30, 96, 210]).ball([...e, 1.7 * s], octo ? base : [60, 210, 200]); } if (!octo) sides.forEach(sd => f.ball([hx - hr * .2, hy - hr * .75, sd * hr * .65, 2.1 * s], base, skin)); } };
    (H[P.ears] || H.nub)(); }
  for (const k of forms) formHead(f, k, B, G, face, p);

  /* mouth */
  { const t = at('mouth'), s = big('mouth') * clamp(hr / 4.6, .75, 1.5), [x, y] = root('mouth'), op = open, tooth = [255, 252, 238]; tag(6); m0 = f.p.length; m1 = f.q.length; pull('mouth', 2.7 * s);
    const snout = (l, r, c = base) => f.rod([Math.min(hx + hr * .3, x - 1), y, 0, r * 1.15], [x + l, y + .2, 0, r * .85], c, { m: 'skin', k: 'x', g: 1 }); const nose = l => f.mark([x + l, y - 1.2 * s, 0], [1, -.1, .4], s * scale > 1.9 ? ['KK', 'KK'] : dir === 2 ? ['K'] : ['KK'], { min: 0, tol: 4 });
    const pair = (X, dy, z, r, l) => sides.forEach(sd => f.line([x + X * s, y + dy * s, sd * z * s], [x + X * s, y + (dy + l) * s, sd * z * s], tooth));
    if (op > .7 && !/beak|sieve|jaws|trumpet/.test(P.mouth)) f.rod([x - hr * .3, y + 1.6 * s, 0, 1.4 * s], [x + 1.6 * s, y + (1.2 + op * .5) * s, 0, (.7 + op * .35) * s], [120, 24, 48], E).rod([x - hr * .4, y + (1.8 + op) * s, 0, 1.4 * s], [x + 1.4 * s, y + (1.9 + op * 1.1) * s, 0, 1 * s], belly);
    const M = { none: () => { const n = []; for (let i = -3; i <= 3; i++) { const q = i * .21; n.push([hx + cos(q) * (hr + .4), hy + hr * (.52 - i * i * .02) + (i ? 0 : op), sin(q) * (hr + .4), .8]); } n.slice(1).forEach((q, i) => f.line(n[i], q, [70, 8, 34], { tol: 1.6, on: 1 })); },
      molar: () => { const m = lv('mouth'); snout(.6 * s, 2.5 * s, belly); nose(2.6 * s); f.line([x + 2.2 * s, y + 1.1 * s, -1.2 * s], [x + 2.2 * s, y + 1.1 * s, 1.2 * s], [150, 70, 84], { on: 1, tol: 3 }); /* a square block, so it never reads as fangs */
        if (m >= 1) for (let k = 0; k < (m >= 3 ? 2 : 1); k++) f.line([x - .2 * s, y + (2.4 + k * .8) * s + op * .5, -1.3 * s], [x + 2.1 * s, y + (2.4 + k * .8) * s + op * .5, 1.3 * s], tooth, { tol: 5 }); },
      fang: () => { snout(2.6 * s, 2 * s, belly); nose(4.2 * s); sides.forEach(sd => f.line([x - .6 * s, y + 1.3 * s, sd * 2 * s], [x + 3 * s, y + 1.3 * s, sd * 1.7 * s], [70, 8, 34], { tol: 3 })); pair(2.4, 1.9, 1.4, .9, 1.3 + Math.min(4, lv('mouth')) * .8 + op); if (lv('mouth') >= 3) pair(.4, 1.9, 1.9, .9, 1.6); },
      mixed: () => { snout(1.6 * s, 2.3 * s, belly); nose(3.3 * s); f.rod([x - .6 * s, y + 1.9 * s, 0, 1.7 * s], [x + 1.6 * s, y + 2.3 * s + op, 0, 1.4 * s], base, skin).line([x + 2.2 * s, y + 1.7 * s, -1.4 * s], [x + 2.2 * s, y + 1.7 * s, 1.4 * s], [70, 8, 34], { tol: 3 }); sides.forEach(sd => f.line([x + 2.2 * s, y + 1.9 * s + op, sd * 1.7 * s], [x + 2.2 * s, y + (.7 - Math.min(4, lv('mouth')) * .5) * s + op, sd * 1.7 * s], tooth, { tol: 4 })); },
      beak: () => { const bc = mixc([250, 176, 52], acc, .12); f.path([[x - 1, y - .4, 0, 2.4 * s], [x + 2.8 * s, y, 0, 1.7 * s], [x + 5 * s, y + 2 * s, 0, .8], ...(lv('mouth') >= 1 ? [[x + 5.2 * s, y + 4.4 * s, 0, .7]] : [])], bc, { tip: mixc(bc, [90, 40, 30], .5) }).rod([x - 1, y + 1.7 * s, 0, 1.3 * s], [x + 2.4 * s, y + 2.2 * s + op, 0, .9], mixc(bc, [80, 30, 40], .4)); },
      tusk: () => { snout(2 * s, 2.9 * s, belly); P.trunk || nose(4.4 * s); sides.forEach(sd => f.path([[x + .2 * s, y + 1.8 * s, sd * 2.4 * s, 1.1 * s], [x + 3.4 * s, y + 3 * s, sd * 3.4 * s, 1 * s], [x + 6 * s, y + .4 * s, sd * 3.4 * s, .8], ...(lv('mouth') >= 1 ? [[x + 5.4 * s, y - 2.6 * s, sd * 3.2 * s, .7]] : [])], [255, 248, 226], { tip: trim('mouth', [255, 248, 226]) })); if (P.trunk) f.path([[x + 1 * s, y - .6 * s, 0, 2.3 * s], [x + 4 * s, y + 2.4 * s, S * .5, 1.9 * s], [x + 4.4 * s, y + 6 * s, S, 1.6 * s], [x + 6.6 * s, y + 8.4 * s, S * 1.4, 1.5 * s]], base); },
      trunk: () => { snout(1.4 * s, 2.7 * s); f.path([[x + 1 * s, y - .4 * s, 0, 2.3 * s], [x + 4.6 * s, y + 1.6 * s, S * .5, 2 * s], [x + 5.6 * s, y + 5.4 * s, S, 1.7 * s], [x + 9 * s, y + 6.4 * s, S * 1.2, 1.6 * s], [x + 10.6 * s, y + 3.6 * s, S * 1.4, 1.5 * s]], base, skin).ball([x + 10.8 * s, y + 2.8 * s, S * 1.4, 1.7 * s], trim('mouth', belly)); },
      jaws: () => { const l = 11 * s; f.rod([hx, y - .6 * s, 0, 3.4 * s], [x + l, y - .4 * s, 0, 2.3 * s], base, skin).rod([hx, y + 2.4 * s + op * .7, 0, 2.8 * s], [x + l - 1.4 * s, y + 2.8 * s + op * 1.5, 0, 1.5 * s], belly).ball([x + l - .6 * s, y - 2.4 * s, 0, 1.3 * s], base); for (let i = 0; i < 4; i++) sides.forEach(sd => f.line([x + (1.5 + i * 2.8) * s, y + 1.3 * s, sd * 2 * s], [x + (1.5 + i * 2.8) * s, y + 2.2 * s, sd * 2 * s], tooth, { tol: 4 })); },
      trumpet: () => { const X = hx + hr * .5, R = hr * 1.45 * s; f.rod([hx - hr * .3, hy, 0, hr * .7], [X, hy, 0, hr * .9], [176, 60, 255]); for (let i = 0; i < 5; i++) { const q = i / 5 * TAU + .31; f.rod([X, hy, 0, hr * .5], [X + hr * .7, hy - sin(q) * R * .8, cos(q) * R * .8, R * .42], [250, 240, 255], { flat: .5, g: 66, tip: [214, 120, 255] }); } f.ball([X + hr * .75, hy, 0, hr * .62], [30, 10, 50]); for (let i = 0; i < 6; i++) { const q = i / 6 * TAU; f.line([X + hr * 1.35, hy - sin(q) * hr * .55, cos(q) * hr * .55], [X + hr * 1.35, hy - sin(q) * hr * .55, cos(q) * hr * .55], WHITE, { tol: 4 }); } },
      saber: () => { snout(2.8 * s, 2.8 * s, belly); nose(5.2 * s); sides.forEach(sd => f.path([[x + 2.4 * s, y + .8 * s, sd * 1.6 * s, 1.2 * s], [x + 2.6 * s, y + 4 * s, sd * 1.7 * s, 1 * s], [x + 1.6 * s, y + 7 * s, sd * 1.6 * s, .65]], tooth)); },
      sieve: () => { snout(1 * s, 2 * s); f.path([[x + 1, y, 0, 1.2 * s], [x + 5 * s, y + 1.4 * s, 0, .95 * s], [x + 8.5 * s, y + 4 * s, 0, .7]], acc, { tip: [150, 255, 120] }).ball([x + 8.4 * s, y + 4.8 * s, 0, 1], [150, 255, 120], { glow: .7 }); } };
    (M[P.mouth] || M.molar)();
    if (G.grow?.bite > 0 && !/none|sieve/.test(P.mouth)) { const g = G.grow.bite, l = (.9 + g * 1.05) * s, X = x + (P.mouth === 'jaws' ? 8 : P.mouth === 'beak' ? .6 : 1.5) * s, Z = 1.5 * s; for (const sd of sides) if (g < 3) f.line([X, y + 1.7 * s, sd * Z], [X, y + 1.7 * s + l, sd * Z], tooth, { tol: 5 }); else if (sd > 0 || dir === 1 || dir === 2) { const L = Math.min(l, 6 * s), Q = (dir === 1 ? 2.6 : 2) * s; f.path([[X, y + 1 * s, sd * Q, 1.05 * s], [X + .6 * s, y + 1.4 * s + L * .6, sd * Q * 1.1, .8 * s], [X - .4 * s, y + 1.4 * s + L, sd * Q, .6]], tooth, { eye: 1 }); } }
    if (P.feat === 'snoot') f.rod([x + 2.4 * s, y - .8 * s, 0, 3 * s], [x + 4.6 * s, y - 1 * s, 0, 3.5 * s], [255, 138, 160], { flat: .5 }).mark([x + 6.4 * s, y - 1 * s, 0], [1, 0, .3], ['K.K', 'K.K'], { min: 0, tol: 6 }); }

  const shut = pose.blink || E.shut || a === 'rest' || a === 'hurt' && p > .6, pain = a === 'hurt' && !shut, look1 = { 0: -.75, 1: -.3, 7: -1.3 }[dir] || 0;
  /* eyes: small pictures, always crisp, placed on the head and turned with it */
  if (P.eyes !== 'none') { const t = at('eyes'), eye = sd => { const q = eyeAt(t, sd); q[0] += t.x || 0; q[1] += t.y || 0; q[2] += sd * (t.z || 0); return q; }; tag(7); if (G.at?.eyes && 'u' in G.at.eyes && !back) { /* an eye that was moved brings its socket along, always straight behind it as we look */ const r = 1.7 * big('eyes'); pull('eyes', r * .9); for (const sd of sides) { const q = eye(sd); f.ball([q[0] - seer[0] * r * 1.1, q[1] + r * .3, q[2] - seer[1] * r * 1.1, r], base, { ...skin, s: 1 }); } } const s = big('eyes') * clamp(hr / 6, .85, 1.5) * scale, lid = mixc(base, [40, 10, 30], .55);
    const [k, r0, inks, o] = { bead: lv('eyes') >= 1 ? ['spark', 1.95, { B: lv('eyes') >= 3 ? GOLD : [96, 208, 255] }] : ['bead', 1.7], wide: ['round', 2.3, { Y: [255, 226, 92] }, { glow: 1 }], hunter: ['slant', 1.9, { Y: [255, 206, 66], L: deep }], comp: ['comp', 2.3, { R: mixc(acc, [255, 60, 90], .6), P: [255, 200, 190] }], third: ['bead', 1.35], human: ['human', apple ? 3 : 2.2, { I: [64, 140, 220], L: lid }] }[P.eyes] || ['bead', 1.7];
    const set = EYE[k], d = clamp(Math.round(r0 * s), 2, at('eyes').s > 1.3 ? 6 : 5), map = set[Math.min(set.length - 1, d - 2)];
    if (third && (disc || apple)) { const yw = dir ? YAW[dir] : .8, [ex0, ey0, er] = apple ? B.n[2] : B.n[4], e1 = eye(1), e2 = eyeAt(AT.eyes, 1), ex = ex0 + e1[0] - e2[0], ey = ey0 + e1[1] - e2[1], n = apple ? [sin(yw) * .8 + .45, -.2, cos(yw) * .8] : [cos(look1), -.25, -sin(look1)]; if (dir < 3) f.mark([ex + n[0] * er * .7, ey - 2.6, n[2] * er * .7], n, shut ? ['KKKKK'] : pain ? ['KK...', '..KK.', 'KK...'] : ['.CCC.', 'CCWKC', 'CCKKC', 'CCKKC', '.CCC.'], { ink: { C: [120, 255, 230] }, glow: 1, min: .1 }); }
    else sides.forEach(sd => { const q = eye(sd), m = shut || E.wink === sd ? ['K'.repeat(map[0].length)] : pain ? (d < 4 ? ['K..', '.KK', 'K..'] : ['KK..', '..KK', 'KK..']) : map; f.mark(q, q[4], m, { min: G.at?.eyes && 'u' in G.at.eyes ? back ? .6 : -.35 : .12, ink: inks || {}, flip: dir === 2 && sd < 0, pair: dir === 2 && t.u > 3 ? sd : 0, gap: Math.max(1, Math.round((t.u > 3 ? hr : 5) * scale * .13 + (G.at?.eyes && t.u > 3 ? (q[2] - eyeAt(AT.eyes, 1)[2]) * scale * .5 : 0))), put: !!(G.at?.eyes && 'u' in G.at.eyes), tol: G.at?.eyes && 'u' in G.at.eyes ? dir === 2 ? 99 : sd > 0 ? 7 : 2.5 : 2.5, dx: dir === 2 ? [0, 0] : dir === 1 ? (sd > 0 ? [-1, 1] : [-1, 0]) : [-3, 1], ...(shut || pain ? {} : o) }); });
    if (third && !disc && !apple) f.mark([hx + hr * .45, hy - hr * .95, 0], [.6, -.6, .3], d > 3 ? ['.CC.', 'CWKC', 'CKKC', '.CC.'] : ['CC', 'CC'], { ink: { C: [120, 255, 230] }, glow: 1, min: -.2 }); }
  if (E.earR) f.tip([h0, h1], [m0, m1], E.earR, hx - hr * .3, hy - hr * .7);
  const ctx = { B, P, p, root, sides, hx, hy, hr, ground, big, acc }, plus = props(f, E, pose, G, ctx, 1);
  if (E.hp && !disc) f.tip([h0, h1], [f.p.length, f.q.length], E.hp, hx, hy);
  if (look) f.spin(h0, h1, look, hx - hr * .2);
  if (sig || E.mood || G.cuts || G.grow) plus.push(...props(f, E, pose, G, ctx, 0));

  /* arms */
  tag(8); const wa = a === 'air' || E.spread > .25, r0 = [f.p.length, f.q.length], Sw = E.beat === undefined ? E.spread ? .25 : S : sin(E.beat * TAU);
  if (P.arms !== 'none' && P.arms !== 'fore') pull('arms', 1.9 * big('arms'));
  if (!(P.arms === 'fore' && !biped && lv('arms') < 1) && P.arms !== 'none') sides.forEach(sd => {
    const t = at('arms'), s = big('arms'), q = root('arms', sd), [x, y, z, r] = q, sw = sin(p * TAU + (sd > 0 ? 0 : 2)) * .6, g = 20 + (sd > 0 ? 1 : 0);
    if (P.arms === 'claw') { const e = [x + 5 * s, y + 3.4 * s + sw, z + sd * .8, 1.6 * s]; f.rod([x, y, z, 2 * s], e, base, { ...skin, g }); for (const d of [-1.1, 1.1]) if (s * scale > 1.5) f.rod([e[0] + 1.6 * s, e[1] + .3 * s, e[2] + d * 1.3, 1.1 * s], [e[0] + 3.4 * s, e[1] + 2.6 * s, e[2] + d * 1.3, .7], trim('arms', [255, 250, 236])); else f.line([e[0] + 1.8 * s, e[1] + .4 * s + d * .5, e[2] + d], [e[0] + 3 * s, e[1] + 2.6 * s + d * .5, e[2] + d], trim('arms', [255, 250, 236]), { tol: 3 }); }
    else if (P.arms === 'spade') { const e = [x + 4 * s, y + 3.6 * s + sw, z + sd * 1.2, 1.7 * s]; f.rod([x, y, z, 2 * s], e, base, { ...skin, g }).rod([e[0], e[1], e[2], 1.6 * s], [e[0] + 3.4 * s, e[1] + 2 * s, e[2] + sd, 2.6 * s], horn, { tip: trim('arms', horn) }); }
    else if (P.arms === 'wing') { const air = wa, fl = air ? .32 + Sw * .68 : 0, ty = y - r * .5, l = (air ? 19 : 13) * s; for (let i = 0; i < 7; i++) { const u = i / 6, L2 = l * (1 - u * .3), e = air ? [x - (5 + u * 12) * s, ty - sin(fl + .15) * L2 * (1 - u * .5), z + sd * cos(fl) * L2 * (1 - u * .55)] : [x - (9 - u * 1.5) * s - 3, ty + (u * 7 - 1) * s, z + sd * (1.8 + u * .8)]; f.rod([x + 1 - u * 5 * s, ty + (air ? 0 : u * 2), z + sd * .6, 1.9 * s], [...e, 1.5 * s], i % 2 ? base : mixc(base, acc, .28), { tip: i % 2 ? acc : trim('arms', acc) }); } if (air) f.rod([x + 1, ty, z, 2.2 * s], [x - 1 * s, ty - sin(fl + .15) * l * .7, z + sd * cos(fl) * l * .7, 1.5 * s], base); }
    else if (P.arms === 'moth' && !wa) { const [bx0, by0, br] = spine(B, t.u - .8), bx = bx0 + (t.x || 0), by = by0 + (t.v - .45) * br * .8 + (t.y || 0), luna = [160, 236, 190], o = { g: 50 + g }, W = (u, v, d) => [bx + br * .7 - u * 12 * s, by - br * .75 + v * 6 * s + S * .3, sd * (br * (.66 + v * .3) + d)]; f.rod([...W(0, 0, 0), 2.4 * s], [...W(.6, .3, 1), 4.6 * s], luna, o).rod([...W(.6, .3, 1), 4.6 * s], [...W(1.05, .6, 1.4), 2.2 * s], luna, o).rod([...W(1.05, .6, 1.4), 1.8 * s], [...W(1.4, 1.2, 1.4), 1 * s], trim('arms', [214, 130, 190])); const e = W(.58, .3, 1); f.ball([e[0], e[1], e[2] + sd * 3.6 * s, 2.5 * s], [255, 226, 120]).ball([e[0], e[1], e[2] + sd * 5.6 * s, 1.3 * s], [70, 30, 90]); }
    else if (P.arms === 'moth') { const air = wa, fl = air ? .5 + Sw * .7 : 1.12 + S * .06, ty = y - r * .6, luna = [160, 236, 190], rim = [214, 130, 190], pt = (fx, l) => [x - 2 + fx * s, ty - sin(fl) * l * s, z * .5 + sd * cos(fl) * l * s], A1 = pt(1.5, 13), A2 = pt(-7, 12), o = { g: 24 + g }; f.rod([x - 1, ty, z * .5, 2 * s], [...A1, 4.2 * s], luna, o).rod([x - 3, ty, z * .5, 2 * s], [...A2, 4.2 * s], luna, o).path([[...pt(-7, 7), 3.4 * s], [...pt(-13, 3), 2.2 * s], [...pt(-18, -1), 1]], luna, { tip: trim('arms', rim) }); for (const e of [A1, A2]) for (const d of sides) f.ball([e[0], e[1] + d * sin(fl) * .1, e[2] + d * 3.2 * s, 2 * s], [255, 226, 120]).ball([e[0], e[1], e[2] + d * 4.6 * s, 1.1 * s], [70, 30, 90]); f.rod([x + 1, ty - 1, z * .5, 1.1], [A1[0] + 3.6 * s, A1[1] - 1 * s, A1[2], 1.1], rim); }
    else if (P.arms === 'scythe') { const o = { g: 30 + g }, zz = z + sd * 3 * s, k = hy > y - 2 && !apple && !disc ? clamp((hx - hr * .6 - x) / (13 * s), .3, 1) : 1 /* folded short beside a low head */, h = [x + 4 * s * k, y - 2.6 * s + sw, zz]; f.rod([x, y, z, 1.8 * s], [x + 1.4 * s, y + 2.2 * s, zz, 1.6 * s], base, { ...skin, g }).rod([x + 1.4 * s, y + 2.2 * s, zz, 1.6 * s], [...h, 1.6 * s], base, { ...skin, g }).path([[...h, 1.5 * s], [h[0] + 4 * s * k, h[1] - 1.4 * s, zz, 2 * s], [h[0] + 7.6 * s * k, h[1] + 1.2 * s, zz, 1.7 * s], [h[0] + 9 * s * k, h[1] + 5.6 * s, zz, .8]], acc, { ...o, tip: trim('arms', mixc(acc, WHITE, .55)) }); }
    else if (P.arms === 'pincer') { const c = apple ? mixc(base, [255, 150, 120], .3) : P.skin === 'plate' ? mixc(base, [255, 170, 90], .4) : acc, o = { g }, op = 1 + S + (E.snap || 0);
      if (apple) { const el = [x + 1, y, z + sd * 6 * s, 2.2 * s], h = [x + 2 * s, y - 8 * s + sw, z + sd * 8.5 * s, 4.2 * s], F = (dx, dy, r2) => [h[0], h[1] - dx * 1.25 * s, h[2] - sd * dy * 1.25 * s, r2 * 1.2]; f.rod([x, y, z, 1.9 * s], el, c, o).rod(el, [h[0], h[1], h[2], 1.9 * s], c, o).ball(h, c, o).path([F(1.4, -2, 2.2 * s), F(5, -3.4 - op * .5, 1.7 * s), F(7.6, -1.2 - op * .4, .8)], c, { tip: BONE }).path([F(1.4, 1.4, 1.8 * s), F(4.8, 1.9 + op * .2, 1.4 * s), F(7, .6, .8)], c, { tip: BONE }); }
      /* a fist low in front of the chest, and two fat fingers with daylight between */
      else { const h = [x + 7.5 * s, y + 4 * s + sw, z + sd * 3.4 * s, 2.7 * s]; f.rod([x, y, z, 1.6 * s], [x + 3 * s, y + 4.4 * s, z + sd * 2.6 * s, 1.5 * s], base, { ...skin, g }).rod([x + 3 * s, y + 4.4 * s, z + sd * 2.6 * s, 1.5 * s], [h[0], h[1], h[2], 1.6 * s], base, { ...skin, g }).ball(h, c, o).path([[h[0] + 1 * s, h[1] - 2.2 * s, h[2], 1.8 * s], [h[0] + 4.4 * s, h[1] - (3.6 + op * .5) * s, h[2], 1.7 * s], [h[0] + 7 * s, h[1] - (2 + op * .5) * s, h[2], 1]], c, { ...o, tip: trim('arms', c) }).path([[h[0] + 1.4 * s, h[1] + 1.6 * s, h[2], 1.4 * s], [h[0] + 4.6 * s, h[1] + 2.2 * s, h[2], 1.2 * s], [h[0] + 6.4 * s, h[1] + 1.4 * s, h[2], .9]], c, o); } }
    else { const e = [x + 3 * s, y + 3 * s + sw, z + sd * .6, 1.35 * s]; f.rod([x, y, z, 1.8 * s], e, base, { ...skin, g }).ball([e[0] + .6, e[1] + .5, e[2], (lv('arms') >= 1 ? 2.1 : 1.5) * s], trim('arms', belly)); }
  });

  if (E.armR) { const q = root('arms'); f.tip(r0, [f.p.length, f.q.length], E.armR, q[0], q[1]); }
  /* whole-body turns come last, and the coat pattern is asked for in the pose before them */
  if (E.curl && !apple && !disc && !octo) { const r = Math.max((B.n[4][0] - B.n[1][0]) / 2.5, Math.max(...B.n.map(n => n[2]))), X = B.n[1][0]; f.curl(r, X); f.undo = (x, y, z) => { const t = Math.atan2(x - X, r - z); return [X + t * r, y, r - hypot2(x - X, r - z)]; }; }
  if (E.pitch) { const X = B.n[0][0], Y = ground, c = cos(E.pitch), s = sin(E.pitch), lift = E.pitch > 0 ? sin(E.pitch) * (B.n[4][0] - X) : 0; f.tip([0, 0], [f.p.length, f.q.length], E.pitch, X, Y); for (const q of [...f.p, ...f.q]) { q.y1 -= lift; q.y2 -= lift; } f.undo = (x, y, z) => { x -= X; y += lift - Y; return [X + x * c + y * s, Y - x * s + y * c, z]; }; }
  if (E.water) { f.water = (B.n[1][1] + B.n[1][2] * .3) * cos(TILT); f.wave = E.wave; }
  if (opt.who) cut.forEach(([s, i, j], k) => { for (const p of f.p.slice(i, cut[k + 1]?.[1])) p.s ??= s; for (const q of f.q.slice(j, cut[k + 1]?.[2])) q.s = s; });
  const yaw = opt.yaw ?? (apple && !dir ? .8 : YAW[dir]); /* crabs go sideways, so the face stays with us */
  f.turn(yaw, TILT, RISE[dir] * (post ? .55 : 1));
  /* the palette is chosen once per species, so it never flickers as the animal turns */
  const aura = forms.length ? forms.flatMap(k => [FORM[k].ring, FORM[k].ring2].filter(Boolean)) : null, must = forms.flatMap(k => FORM[k].c), tox = Math.max(0, (G.toxin || 0) - 5), pk = [...Object.values(P).filter(v => typeof v === 'string'), G.c, G.pat, forms, tox, !!G.armor, SLOTK.map(k => lv(k) >= 3 ? 2 : lv(k) >= 1 ? 1 : 0)].join(); if (!opt.pal && !PALS.has(pk)) { if (PALS.size > 300) PALS.clear(); PALS.set(pk, creature(G0, { a: 'idle', p: 0 }, 1.6, { dir: 1, pal: 1 }).pal); }
  const s = cel(f, { who: opt.who, plus, skin: skinFn(G, back), scale, depth: opt.depth ?? .08, edge: opt.edge || (P.ink && C(P.ink)), must: forms.length ? [...G.c, ...must] : [], aura: opt.pal ? null : aura, colors: opt.colors || (forms.length ? 9 + must.length : G.mix || P.feat || P.tail === 'train' || P.arms === 'moth' || P.ears === 'ram' || SLOTK.some(k => lv(k) >= 1) ? 8 : 6), pal: opt.pal ? null : PALS.get(pk) }); s.ground = E.water ? f.water * scale : ground * scale * cos(TILT); s.geo = { B, ground, yaw }; return s;
}

/* ---------- insects ---------- */
/* Forms: one big change each, hung on the spine so it fits any body. ring is the glowing second outline */
const FORM = {
  jugger: { ring: '#ffb43c', c: ['#8e98b4', '#e4eaf6'] }, swarm: { ring: '#ff86c0', c: ['#fff2dc'] }, ghost: { ring: '#a8f0ff', c: ['#a8f0ff'] }, venom: { ring: '#a4ff3c', c: ['#c030d0', '#ff8af0', '#a4ff3c'] }, apex: { ring: '#ff3a34', c: ['#c81e2c', '#ff7a3a'] },
  garden: { ring: '#ffe45a', c: ['#46a040', '#9ade58', '#ff5a5a'] }, court: { ring: '#9a7cff', c: ['#ffeea0', '#2c2470'] }, weather: { ring: '#ff8a28', ring2: '#58ccff', c: ['#ff8a28', '#ffd84a', '#58ccff', '#e4faff'] }, wind: { ring: '#ffffff', c: ['#28b4f0', '#a4ecff'] }, symb: { ring: '#3cf0c0', c: ['#189c90', '#b4ffe4'] },
};
const formList = G => [].concat(G.form || []).filter(k => FORM[k]).slice(0, 2);
function formBody(f, id, B, G, e, p) { /* e: which way is across the screen, for flat things that should face us */
  const k = FORM[id].c.map(C), [bx, by, br] = spine(B, 1.3), [cx, cy, cr] = spine(B, 2), [nx, ny, nr] = spine(B, 3), [hx, hy, hr] = B.n[4], w = sin(p * TAU), top = (u, d = 0) => { const q = spine(B, u); return [q[0], q[1] - q[2] * .9 + d]; }, R = clamp((br + cr) / 2 * 1.15, 7, 11.5), sides = [1, -1];
  if (id === 'jugger') for (const [u, l] of [[.35, 1], [1.3, 1.45], [2.25, 1.1]]) { const [x, y] = top(u, 1.5), h = R * l; f.rod([x + R * .1, y, 0, R * .5], [x - R * .35, y - h, 0, 1.1], k[0], { tip: k[1] }); if (u === 2.25) for (const sd of sides) { const q = surf(B, 2.2, -.5, sd, .8); f.rod([q[0], q[1], q[2], R * .42], [q[0] - R * .2, q[1] - R * .75, q[2] + sd * R * .95, .9], k[0], { tip: k[1] }); } }
  if (id === 'swarm') { const c = C(G.c[0]); (B.n[2][0] - B.n[0][0] < 12 ? [[.75, 1.3]] : [[.2, 1], [1.8, 1.2]]).forEach(([u, s], i) => { const [x, y] = top(u, .5), r = R * .56 * s, Y = y - r * 1.15 - Math.max(0, sin((p + i / 2) * TAU)) * 2.4; f.ball([x, Y, 0, r], k[0], { g: 62 + i }); for (const sd of sides) f.ball([x + e[0] * sd * r * .7, Y - r * .85, e[1] * sd * r * .7, r * .38], c).mark([x + e[0] * (sd * r * .42 + r * .15), Y - r * .1, e[1] * (sd * r * .42 + r * .15)], [-e[1] || 0, 0, e[0]], ['K', 'K'], { min: -9, tol: 9, dx: [0, 0] }); }); }
  if (id === 'ghost') for (let i = 0; i < 4; i++) { const [x, y] = top(.1 + i * .75, 1), l = R * (1.5 - i * .12); f.path([[x, y + 1, 0, R * .36], [x - l * .6, y - l * .4 + w * .8, 0, R * .26], [x - l * 1.25, y - l * .55 + sin(p * TAU + i) * 1.6, 0, .8]], C(G.c[0]), { tip: k[0] }); }
  if (id === 'venom') { const [x, y] = top(1.1), r = R * 1.05, Y = y - r * 1.15; f.rod([x, y + 2, 0, 1.7], [x, Y, 0, 1.7], [60, 130, 50]); for (let i = 0; i < 6; i++) { const q = i / 6 * TAU + .52, X = cos(q) * r; f.rod([x, Y, 0, 1.8], [x + e[0] * X, Y - sin(q) * r * .95, e[1] * X, r * .44], i % 2 ? k[0] : k[1], { flat: .5 }); } f.ball([x, Y, 0, r * .55], k[2], { glow: .7 }); }
  if (id === 'garden') { const [x, y0] = top(1.2), r = R * .8, y = y0 - r * .75; f.rod([x, y0 + 2, 0, 2.1], [x, y - r, 0, 1.8], [120, 76, 44]); for (const [a, b, c, q] of [[-1, -1.1, 0, .85], [.95, -1.05, 0, .8], [0, -1.8, 0, 1], [0, -1.1, .7, .8], [0, -1.1, -.7, .8]]) f.ball([x + a * r, y + b * r, c * r, q * r], k[0], { g: 60 }); f.ball([x - r * .2, y - r * 2.15, r * .3, r * .65], k[1], { g: 60 }); for (const [a, b] of [[-1.1, -1], [.9, -1.2], [-.1, -1.45]]) for (const sd of sides) f.ball([x + a * r, y + b * r, sd * r * (a > -.2 && a < .2 ? 1.35 : .75), 2], k[2]); }
  if (id === 'weather') { for (let i = 0; i < 5; i++) { const [x, y] = top(.05 + i * .42, 1.2), l = R * (.95 + (i % 2) * .5); f.rod([x, y, 0, R * .32], [x - l * .5, y - l, 0, .8], k[2], { tip: k[3] }); } for (let i = 0; i < 4; i++) { const [x, y] = top(2.2 + i * .42, 1.5), l = R * (1.35 + .3 * sin((p + i / 4) * TAU)); f.rod([x, y, 0, R * .45], [x - l * .6, y - l, (i % 2 ? 1 : -1) * R * .5, 1.2], k[0], { tip: k[1], glow: .7 }); } }
  if (id === 'wind') { const r = Math.max(2.4, nr * .62), n = 6; for (let i = 0; i < 9; i++) { const q = i / 9 * TAU; f.ball([nx + cos(q) * .4 + .4, ny + sin(q) * nr * .78 + nr * .1, cos(q) * nr * .8, r * .62], k[0], { g: 61 }); } for (const sd of [0, 1]) { const pts = []; for (let i = 0; i <= n; i++) pts.push([nx - nr * .7 - i * R * .62, ny - nr * .75 - i * (.7 + sd * 1.3) + sin((p * 2 - i * .16 + sd * .2) * TAU / 1) * (.4 + i * .42), (sd * 2 - 1) * (1 + i * 1.5), r * (.85 - i * .06)]); f.path(pts, sd ? k[1] : k[0], { flat: .6 }); } }
  if (id === 'symb') for (const sd of sides) { const q = surf(B, 1.5, -.6, sd, .8), h = R * 2, z = q[2] + sd * R * .75; f.path([[q[0], q[1], q[2], 2.1], [q[0] - R * .7, q[1] - h * .6, z, 1.8], [q[0] - R * .1, q[1] - h * 1.05 + w, z, 1.5], [q[0] + R * .75, q[1] - h * 1.1 + w * 1.6, z, 1.3]], k[0]).ball([q[0] + R * .95, q[1] - h * 1.02 + w * 1.8, z, R * .4], k[1], { glow: 1 }); }
}
function formHead(f, id, B, G, e, p) {
  const k = FORM[id].c.map(C), [hx, hy, hr] = B.n[4], w = sin(p * TAU), sides = [1, -1];
  if (id === 'jugger') f.rod([hx + hr * .75, hy - hr * .15, 0, hr * .36], [hx + hr * 1.75, hy - hr * 1.25, 0, .8], k[1]);
  if (id === 'ghost') f.path([[hx - hr * .1, hy - hr * .7, 0, hr * .5], [hx - hr * .9, hy - hr * 1.5 + w * .5, 0, hr * .34], [hx - hr * 1.8, hy - hr * 1.7 - w, 0, .8]], C(G.c[0]), { tip: k[0] });
  if (id === 'apex') { for (let i = 0; i < 11; i++) { const q = i / 11 * TAU, r = hr * (i % 2 ? 2.35 : 1.8); f.rod([hx - hr * .75, hy - sin(q) * hr * .6, cos(q) * hr * .6, hr * .5], [hx - hr * 1.15, hy - sin(q) * r, cos(q) * r, 1], k[0], { tip: k[1] }); } for (const sd of sides) f.path([[hx + hr * .15, hy - hr * .7, sd * hr * .5, hr * .27], [hx + hr * .1, hy - hr * 1.5, sd * hr * .95, hr * .22], [hx + hr * .7, hy - hr * 2.1, sd * hr * .8, .8]], [255, 236, 190]); }
  if (id === 'court') { const R = clamp(hr * 1.1, 6, 9), Y = hy - hr * 1.25 - R * 1.1 + w * .5; for (let i = 0; i < 12; i++) { const at = j => { const q = .75 + j / 12 * 4.3; return [cos(q) * R, sin(q) * R]; }, a = at(i), b = at(i + 1), t = sin((i + .5) / 12 * Math.PI) * R * .3, X = hx - hr * .2 + R * .2 * e[0], Z = R * .2 * e[1]; f.rod([X + a[0] * e[0], Y + a[1], Z + a[0] * e[1], .8 + t], [X + b[0] * e[0], Y + b[1], Z + b[0] * e[1], .8 + t], k[0], { glow: 1 }); } }
}

/* insects are drawn straight in big pixels: side view facing right, two beats, then the view from the front.
   a coat, b light, c dark, K eye, W white, R blood, r its shine, n fang */
const BUGS = {
  moth: ['..aa.......|.abba...c.c|.abca..c.c.|.aabba.bb..|..aabbbbKb.|...cbbbbbb.|....bb.bb..', '.......c.c.|......c.c..|.......bb..|...bbbbbKb.|.aabbbbbbb.|abcaaabb...|.abba......|..aa.......', '.aa.c.c.aa.|abba.c.abba|abcabbbacba|.abbKbKbba.|..abbbbba..|....bbb....'],
  midge: ['..WW.......|.WbbW......|.WbbbW.....|..WbbWaaa..|...caaaKKa.|..caaaaKKa.|...ccaaaa..|....c..c...', '.WWWW......|WbbbbWaaa..|.WWcaaaKKa.|..caaaaKKa.|...ccaaaa..|....c..c...', '.WW.....WW.|WbbW...WbbW|.WbbaaabbW.|..aKKaKKa..|..aKKaKKa..|...aaaaa...|....c.c....'],
  locust: ['....c......|...c.c..c.c|bbcaaac.aa.|.bcbaaacaKa|..caabbaaaa|..c.ccccc..|..cc..c.c..', '....c....c.|...c.c..c..|bbcaaac.aa.|.bcbaaacaKa|..caabbaaaa|.c..ccccc..|.cc....c.c.', '...c...c...|c..caaac..c|cc.aaaaa.cc|c.caKaKac.c|c..abbba..c|...c...c...'],
  weevil: ['...aaaa....|..abbaaa...|.aabaaaacc.|.aaaaaacWcc|.aaaaaacccc|..cccccc..c|.c..c..c..c'],
  scarab: ['...bbaa...b|..bbaaaa.b.|.bbaacaaac.|.baacaaacWc|.aaacaaaccc|..ccccccc..|.c..c..c...'],
  hopper: ['....bb...c.|..babba.c..|.abababaa..|abababaaKa.|ab.babaaaa.|b.c.c.cc...|.c.c.c.....'],
  boulder: ['...aaaa....|..aabbaa...|.abaaaaba..|.aaabbaaacc|aabaaaabcWc|.ccccccccc.|.c..c..c...'],
  gnat: ['..WW......W.|.WbW..WW..c.|..WbWWbW....|...Wccca....|R..ccaKaa...|rRRcaaaa.n..|RRR.c.c...n.|.W.c.c.....n|.c..........', '........W...|........c...|.WWWWWWW....|..WbWccca...|R..ccaKaa...|rRRcaaaa.n..|RRR.c.c...n.|...c.c.....n|W...........|c...........', '.WW.....WW..|.WbW...WbW.W|..WbcccbW..c|...aKaKa....|..RaanaaR...|...RrnRR....|W..c.n.c....|c.c.....c...'],
  tick: ['...RRRRR...|..RrrRRRR..|.RRrRRRRRa.|.RRRRRRRaWK|.RRRRRRRaaa|..RRRRRRan.|.c.c.c.c.n.', 0, '...RRRRR...|..RrrRRRR..|.RRRRRRRRR.|.RWKaaaKWR.|..Raaaaa...|.c..n.n..c.|c..c...c..c'],
  louse: ['..abababa...|.bababababa.|cRRrRRRRaWKc|.RRRRRRRaaa.|c.c.c.c.c.nn', 0, '...babab...|..bababab..|.bWKbabKWb.|c.RRRRRRR.c|cc.n...n.cc'],
  mite: ['..b..b.....|.b.b..b.b..|..aaaaaa...|baaRraaWKb.|.aRRRRaaaa.|baRRRRaan..|..c.c.c.n..', 0, '..b..b..b..|...aaaaa...|.baaaaaaab.|..aWKaKWa..|.baRRRRRab.|...RnRnR...|..c..c..c..'],
};
const FRONT = '...aaaaa...|..abbaaaa..|.aabaaaaaa.|.aaWcccWaa.|..ccccccc..|.c..c.c..c.', KIN = { moth: 'moth', beetle: 'weevil', gnat: 'gnat' };
/* G is a look, plus t (its traits) if its growth should show: spikes for Armour, fangs for Bite, glowing spots for Toxin, dark for Stealth */
function insect(G, p = 0, scale = 1, dir = 0) {
  const kin = BUGS[G.kin] ? G.kin : KIN[G.bug] || 'weevil', B = BUGS[kin], beat = p >= .5, front = dir === 2 || dir === 6, was = ART.bornWith(kin, G.c), up = k => was && (G.t || k === 'armor') ? clamp(((G.t || G)[k] || 0) - (was[k] || 0), 0, 6) : 0, arm = up('armor'), bite = up('bite'), tox = up('toxin'), dark = up('stealth');
  let [a, b, c] = G.c.map(C); if (tox) { a = mixc(a, [130, 50, 190], .12 + tox * .12); b = mixc(b, [190, 255, 70], .2 + tox * .12); } if (dark) { a = mixc(a, [30, 20, 60], dark * .12); b = mixc(b, [60, 50, 100], dark * .12); }
  const map = (front ? B[2] || FRONT : beat && B[1] || B[0]).split('|'), w = map[0].length, h = map.length, q = new ART.Paint(), step = beat && !(front ? 0 : B[1]) ? 1 : 0, x0 = -(w >> 1), ink = { a, b, c, K: [18, 12, 34], W: [255, 250, 240], R: [214, 40, 62], r: [255, 150, 140], n: [255, 246, 214] };
  map.forEach((r, y) => [...r].forEach((k, x) => { if (k === '.') return; if (dir === 6 && (k === 'K' || k === 'n' || k === 'W' && !/midge|gnat/.test(kin))) k = 'a'; const last = y === h - 1; q.set(x + x0 + (last ? step : 0), y - h + 1 - (last ? 0 : step), ink[k]); if (k === 'n') for (let i = 1; i <= Math.min(2, bite); i++) q.set(x + x0 + (i > 1 || front ? 0 : 1), y - h + 1 + i - step, ink.n); }));
  if (arm) { let k = 0; for (let x = 2; x < w - 3; x++) for (let y = -h - 1; y < 0; y++) { const i = (y + q.Y) * q.w + x + x0 + q.X; if (!q.c[i]) continue; if (k++ % 2 === 0) for (let j = 1; j <= (arm > 2 ? 2 : 1); j++) q.set(x + x0, y - j, ink.n); break; } }
  if (tox > 1) for (const [x, y] of [[-3, -4], [0, -5], [-1, -2]].slice(0, tox - 1)) if (q.c[(y + q.Y) * q.w + x + q.X]) q.set(x, y, [196, 255, 80], 1);
  return q.done(.1, 1, c);
}

/* genome for any wild species, so mutations show on the animal */
/* a wild animal shows what it has evolved: every trait gained since birth changes its body, a hint at +1 and +2, plain to see from +4 */
const gained = s => { const g = {}; for (const m of s.muts || []) { g[m.trait] = (g[m.trait] || 0) + (m.amt || 0); if (m.drop) g[m.drop] = (g[m.drop] || 0) - 1; } for (const k in g) g[k] = clamp(g[k], -3, 7); return g; };
function wildLook(s) {
  const l = s.look, t = s.t, plan = PLANS[l.body], g = gained(s), u = k => Math.max(0, g[k] || 0), show = {}, at = { ...l.at };
  for (const [k, slot] of [['bite', 'mouth'], ['speed', 'legs'], ['heat', 'ears'], ['immune', 'tail']]) if (u(k)) show[k === 'bite' && l.mouth === 'none' ? 'arms' : slot] = Math.min(2.9, u(k)); /* gold trim stays the player's */
  if (u('sense')) at.eyes = { ...at.eyes, s: (at.eyes?.s || 1) * (1 + Math.min(.75, u('sense') * .14)) };
  const wide = 1 + (g.size || 0) * .045, dark = Math.min(.62, u('stealth') * .13), c = dark ? l.c.map((q, i) => mixc(C(q), [26, 20, 58], dark * (i === 1 ? .8 : 1))) : l.c;
  return { name: s.name, mix: s.mix, body: { n: plan.n.map((n, i) => [n[0], n[1], n[2] * wide * (i === 1 ? 1 + u('gut') * .05 : 1)]), leg: Math.max(1, plan.leg + (g.speed > 0 ? g.speed * 1.3 : 0)) }, at, parts: l, c, pat: l.pat, show, armor: t.armor - u('armor'), toxin: t.toxin - u('toxin'), grow: g };
}
/* choose a look's palette ahead of time (idle moments, a Form on offer), so its first frame is as cheap as the rest */
const warm = G => void creature(G, { a: 'idle', p: 0 }, .6, { dir: 1 });
Object.assign(ART, { POSES, quirkOf, warm, creature, insect, wildLook, heading, YAW, TILT });
})();
