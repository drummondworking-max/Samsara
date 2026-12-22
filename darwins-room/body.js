/* Darwin's Room: anatomy. One 3D model per genome, seen from eight headings.
   Axes: x forward, y down, z to the animal's side. Every paired part is built twice, at +z and −z. */
(() => {
const { Forge, cel, skinFn, C, PLANS, AT, spine, surf, mixc, clamp, } = ART;
const TAU = Math.PI * 2, sin = Math.sin, cos = Math.cos, TILT = .4;
const BONE = [250, 240, 214], INK = [22, 12, 44], WHITE = [255, 255, 255], E = { eye: 1 };
/* headings, clockwise on screen: 0 right, 1 down-right, 2 toward us, 3 down-left, 4 left, 5 up-left, 6 away, 7 up-right */
const YAW = { 0: .3, 1: .86, 2: Math.PI / 2, 6: -Math.PI / 2, 7: -.72 };
const heading = d => d === 3 ? [1, true] : d === 4 ? [0, true] : d === 5 ? [7, true] : [d, false];

function creature(G, pose = { a: 'idle', p: 0 }, scale = 1, opt = {}) {
  const f = new Forge(), B = { n: G.body.n.map(n => [...n]), leg: G.body.leg, us: G.body.us || PLANS[G.parts.body]?.us }, P = G.parts, show = G.show || {};
  const at = s => ({ ...AT[s], ...(G.at?.[s] || {}) }), big = s => (1 + .08 * (show[s] || 0)) * at(s).s, { a, p } = pose;
  const [base, belly, acc] = G.c.map(C), deep = mixc(base, [16, 8, 40], .42), horn = mixc(BONE, acc, .35), skin = { m: 'skin', k: 'x' }, S = sin(p * TAU);
  const low = Math.max(B.n[0][1] + B.n[0][2] * .55, B.n[2][1] + B.n[2][2] * .5), ground = low + B.leg, octo = P.body === 'octo', apple = P.body === 'apple', disc = P.body === 'disc', biped = P.body === 'strut';
  const bob = a === 'walk' ? -Math.abs(S) * .9 : a === 'idle' ? S * .35 : a === 'air' ? S : a === 'rest' ? B.leg * .8 : 0;
  B.n.forEach((n, i) => { n[1] += bob * (i === 4 ? 1.15 : 1) + (a === 'walk' ? sin(p * TAU + i) * .3 : 0); });
  if (a === 'eat' && !apple && !disc) { const d = ground - B.n[4][2] * .7 - B.n[4][1] - (S + 1) * .8; B.n[4][1] += d; B.n[4][0] += 1.5; B.n[3][1] += d * .5; B.n[3][0] += 1; }
  G = { ...G, body: B };
  if (!apple && !disc) { B.n[4][2] *= 1.34; B.n[4][1] -= 1.2; }
  const [hx, hy, hr] = B.n[4], sides = [1, -1], add = (q, n, l, r, dx = 0, dy = 0, dz = 0) => [q[0] + n[0] * l + dx, q[1] + n[1] * l + dy, q[2] + n[2] * l + dz, r];

  /* trunk */
  for (let i = 0; i < 4; i++) { const m = B.n[i], q = B.n[i + 1]; f.rod([m[0], m[1], 0, m[2]], [q[0], q[1], 0, q[2]], base, { m: 'skin', k: 'body', g: 1 }); }

  /* legs */
  const L = at('legs'), ls = big('legs'), kind = P.legs, many = B.us || (kind === 'crab' || kind === 'tent' ? (biped ? [L.u + .5, L.u + 1.2] : [L.u, (L.u + L.u2) / 2, L.u2]) : null);
  const hips = many || (biped ? [clamp(L.u + .75, 0, 4)] : [L.u, L.u2]);
  hips.forEach((u, i) => sides.forEach(sd => {
    const front = i > 0, [x, y0, r] = spine(B, u), y = y0 + r * .35, z = sd * r * .62, len = ground - y, ph = many ? i * .33 + (sd > 0 ? 0 : .5) : (sd > 0) === front ? .5 : 0, q = (p + ph) * TAU, g = 10 + i * 2 + (sd > 0 ? 1 : 0);
    if (kind === 'none') return;
    if (kind === 'tent') { const ox = (i - (hips.length - 1) / 2) * 2.6, tc = octo || disc || P.skin === 'jelly' ? acc : base, r0 = clamp(r * .5, 1.4, 3) * ls, pts = []; const w = a === 'walk' ? 2 : 1;
      for (let k = 0; k <= 6; k++) { const t = k / 6, curl = Math.max(0, t - .66) * 3; pts.push([x + ox * t * 1.4 + sin(q + t * 4.5) * w * t + ox * curl * .7, Math.min(ground - r0 * .3, y + len * 1.05 * t) - curl * 1.3 - (a === 'air' ? len * .3 * t : 0), z * (1 + t * .5) + sd * curl * 2.6 + cos(q + t * 4) * w * t * .6, Math.max(.9, r0 * (1 - t * .68))]); }
      f.path(pts, tc, { g }); for (let k = 1; k < 6; k += 2) f.ball([pts[k][0] + .5, pts[k][1], pts[k][2] + sd * pts[k][3] * .8, 1], belly); return; }
    if (kind === 'crab') { const c = apple ? base : acc, out = r * .4, ox = (i - (hips.length - 1) / 2) * 3.4, st = a === 'walk' ? sin(q) * 2 : 0, up = a === 'walk' ? Math.max(0, cos(q)) * 2 : 0, k = [x + ox * .7, y - len * .15 - 1, z + sd * (out + 3.4), 1.6 * ls]; f.rod([x, y, z, 1.7 * ls], k, c).rod(k, [x + ox + st, ground - .5 - up, z + sd * (out + 5.6), .7], c, { tip: BONE }); return; }
    let fx = x + (front ? .6 : -.4), fy = ground - 1; const stride = Math.min(6, 2 + len * .32);
    if (a === 'walk') { fx += cos(q) * stride; fy -= Math.max(0, sin(q)) * (1.4 + len * .14); } if (a === 'air') { fx -= 3; fy = y + len * .55; } if (a === 'rest') fx += front ? 3 : -2;
    const spring = kind === 'spring', stilt = kind === 'stilt', kx = (x + fx) / 2 + (front ? 1 : -1) * len * (spring ? .3 : .16) * (stilt ? -.6 : 1), ky = (y + fy) / 2 - (spring ? 1 : 0), th = (stilt ? .75 : spring && !front ? 1.5 : kind === 'hoof' ? .9 : 1.1) * ls, r0 = clamp(r * .42, 1.5, 3.6) * th, o = { m: 'skin', k: 'limb', g }, fz = z * 1.08;
    f.rod([x, y, z, r0], [kx, ky, z * 1.08, Math.max(1, r0 * .7)], base, o).rod([kx, ky, z * 1.08, Math.max(1, r0 * .7)], [fx, fy - .6, fz, Math.max(.95, r0 * .5)], base, o);
    if (kind === 'hoof') f.rod([fx, fy - 1, fz, 1.9 * ls], [fx + .8, fy - .2, fz, 1.9 * ls], acc);
    else if (kind === 'web') for (const w of [-1.6, 0, 1.6]) f.rod([fx, fy - .3, fz, .9], [fx + 3 * ls, fy + .4, fz + w * ls, 1 * ls], acc);
    else if (stilt) for (const w of [-1.2, 1.2]) f.rod([fx, fy, fz, .8], [fx + 2.6, fy + .4, fz + w, .7], acc);
    else if (spring) f.rod([fx - .6, fy, fz, 1.2 * ls], [fx + 3 * ls, fy + .2, fz, 1], belly);
    else f.rod([fx, fy - .5, fz, 1.9 * ls], [fx + 1.6 * ls, fy - .2, fz, 1.7 * ls], belly);
  }));

  /* tail */
  { const t = at('tail'), s = big('tail'), [cx, cy, cr] = spine(B, t.u), x = cx - cr * .7, y = cy + sin(t.v * 1.5) * cr * .7, w = S * (a === 'walk' ? 1.4 : .8);
    const T = { none: () => {},
      stub: () => f.ball([x - 1.6 * s, y - 1, 0, 2.5 * s], belly, skin),
      brush: () => f.path([[x, y, 0, 1.6 * s], [x - 5 * s, y - 2, w, 3 * s], [x - 10 * s, y - 6 * s, w * 1.6, 3.8 * s], [x - 12 * s, y - 10 * s, w * 2, 2 * s]], base, skin).ball([x - 12 * s, y - 11 * s, w * 2, 2.4 * s], belly),
      whip: () => f.path([[x, y, 0, 1.9 * s], [x - 6 * s, y + 1, w, 1.4 * s], [x - 12 * s, y - 2, w * 2.4, 1.1 * s], [x - 17 * s, y - 7, w * 4, .9 * s]], base, { ...skin, tip: acc }),
      club: () => { f.path([[x, y, 0, 2.6 * s], [x - 6 * s, y + 1, w, 2 * s], [x - 11 * s, y, w * 2, 1.8 * s]], base, skin).ball([x - 13 * s, y, w * 2, 4 * s], horn); for (let i = 0; i < 6; i++) { const q = i / 6 * TAU; f.rod([x - 13 * s, y, w * 2, 1.6], [x - 13 * s, y + sin(q) * 6 * s, w * 2 + cos(q) * 6 * s, .6], BONE); } },
      fan: () => { for (let i = 0; i < 7; i++) { const q = -1.25 + i / 6 * 2.5, l = (11 + i % 2) * s, e = [x - l * .55, y - cos(q) * l * .8 + 1, sin(q) * l, 2.1 * s]; f.rod([x, y, 0, 1], e, i % 2 ? base : deep, { tip: acc }).ball([e[0] + .8, e[1], e[2], 1.5 * s], i % 2 ? belly : acc); } },
      train: () => { const n = 11; for (let i = 0; i < n; i++) { const q = -1.65 + i / (n - 1) * 3.3, l = (i % 2 ? 24 : 19) * s, e = [x - l * .42 - 2, y - cos(q) * l * .88, sin(q) * l + w * .4]; f.rod([x, y, 0, 1.2], [...e, 3 * s], i % 2 ? [28, 128, 104] : [24, 98, 118], { tip: [70, 190, 110] }).ball([e[0], e[1], e[2], 3.4 * s], [236, 180, 60]); for (const d of [.9, -.9]) f.ball([e[0] + d * 1.6 * s, e[1], e[2], 2.5 * s], [30, 150, 200]).ball([e[0] + d * 3 * s, e[1], e[2], 1.4 * s], [26, 20, 90]); } },
      sting: () => { const P6 = [[x, y, 0, 2.8 * s], [x - 6 * s, y - 2, 0, 2.7 * s], [x - 10 * s, y - 8 * s, w * .4, 2.5 * s], [x - 9.5 * s, y - 15 * s, w * .7, 2.3 * s], [x - 4.5 * s, y - 20 * s, w, 2.2 * s], [x + 1 * s, y - 20.5 * s, w, 2.4 * s]]; P6.slice(1).forEach((q, i) => f.rod(P6[i], q, base).ball([q[0], q[1], q[2], q[3] * 1.16], i % 2 ? acc : mixc(base, belly, .4))); f.path([[x + 2 * s, y - 20 * s, w, 1.7 * s], [x + 5.4 * s, y - 18.6 * s, w, 1.1 * s], [x + 6.6 * s, y - 15 * s, w, .7]], [40, 20, 40], { tip: [180, 255, 90] }); },
      shell: () => { const [mx, my, mr] = spine(B, 1.2), R = mr * 2 * s, sy = my - mr * .4 - R * .6; f.rod([mx, sy, -mr * .5, R * .92], [mx, sy, mr * .5, R * .92], mixc(acc, [255, 220, 170], .25)); for (const sd of sides) for (let i = 0; i < 22; i++) { const q = i * .56, d = R * (.82 - i * .036); f.ball([mx + cos(q) * d, sy + sin(q) * d, sd * (mr * .5 + R * (.42 + i * .024)), Math.max(1, R * (.25 - i * .007))], i % 4 === 0 ? mixc(acc, [40, 20, 40], .3) : [246, 214, 164]); } } };
    (T[P.tail] || T.stub)(); }

  /* skin that grows: ridge spikes with armour, needles, bells */
  const spikes = Math.floor(clamp((G.armor || 0) / 2.4 - (P.skin === 'plate' ? -1 : 1), 0, 6));
  if (!apple && P.skin !== 'cactus') for (let i = 0; i < spikes; i++) { const q = surf(B, .3 + i * (2.7 / Math.max(1, spikes - 1)), -1), l = 2.6 + (G.armor || 0) * .17; f.rod([q[0], q[1], 0, 1.7], [q[0] - 1.6, q[1] - l, 0, .6], horn, { tip: BONE }); }
  if (P.skin === 'cactus') { for (let i = 0; i < 17; i++) { const q = surf(B, (i % 6) * .62 + .1, -1 + Math.floor(i / 6) * .3, i % 2 ? 1 : -1), l = 4.6 + i % 2 * 1.4; f.rod([q[0], q[1], q[2], .8], [q[0] + q[4][0] * l - .8, q[1] + q[4][1] * l, q[2] + q[4][2] * l, .55], [255, 246, 214]); } const q = surf(B, 1.4, -1); for (let i = 0; i < 5; i++) { const k = i / 5 * TAU; f.ball([q[0] + cos(k) * 2, q[1] - 1.2, sin(k) * 2, 1.5], acc); } f.ball([q[0], q[1] - 2, 0, 1.2], [255, 226, 110]); }
  if (P.skin === 'jelly') { const [cx, cy, cr] = spine(B, 1.4); if (!disc) f.rod([cx - cr, cy - cr * .8, 0, cr * 1.25], [cx + cr, cy - cr * .8, 0, cr * 1.25], mixc(belly, base, .3), { g: 8 }).ball([cx, cy - cr * 1.4, 0, cr * 1.15], mixc(belly, WHITE, .3), { g: 8 }); for (let i = 0; i < 10; i++) { const k = i / 10 * TAU, X = cx + cos(k) * cr * 1.9, Z = sin(k) * cr * 1.15, l = 6 + (i % 3) * 3; f.ball([X, cy, Z, 1.1], acc, { glow: .7 }).path([[X, cy, Z, .9], [X + sin(p * TAU + i) * 1.4, cy + l * .5, Z, .8], [X - sin(p * TAU + i) * 1.4, cy + l, Z, .65]], mixc(acc, WHITE, .3), { glow: .35 }); } }
  if (disc) { const [cx, cy, cr] = spine(B, 2); for (let i = 0; i < 12; i++) { const k = i / 12 * TAU, on = (i + Math.floor(p * 6)) % 3 === 0; f.rod([cx + cos(k) * cr * .9, cy + 1.5, sin(k) * cr * .9, 2.4], [cx + cos(k) * cr * 1.75, cy + 2.4, sin(k) * cr * 1.75, 1.7], mixc(base, belly, .4), { g: 9 }).ball([cx + cos(k) * cr * 1.95, cy + 2, sin(k) * cr * 1.95, 1.2], on ? [255, 255, 220] : acc, { glow: on ? 1 : .5 }); } }

  /* ears and headgear */
  { const t = at('ears'), s = big('ears'), w = S * .5, pair = fn => sides.forEach(sd => { const q = surf(B, t.u, Math.max(-1, t.v + .28), sd); fn(sd, q[0] - (t.u > 3.5 ? hr * .35 : 0), q[1], q[2]); }), top = surf(B, t.u, -1), X = top[0], Y = top[1];
    const H = { none: () => {},
      nub: () => pair((sd, x, y, z) => f.ball([x, y - .5, z, 1.9 * s], base, skin).ball([x + .9, y - .5, z + sd * .2, 1.1 * s], belly)),
      tall: () => pair((sd, x, y, z) => f.rod([x, y, z, 1.8 * s], [x - 2 * s, y - 9.5 * s + w, z + sd * 2 * s, 1.3 * s], base, skin).rod([x + .9, y - 1.5, z, .9 * s], [x - .9 * s, y - 8.4 * s + w, z + sd * 1.9 * s, .8], belly)),
      fan: () => pair((sd, x, y, z) => f.rod([x, y, z, 1.7 * s], [x - 2 * s, y - 3.4 * s + w, z + sd * 4.6 * s, 4 * s], base, { ...skin, flat: .6 }).rod([x + 1.4, y, z, .9], [x - .4 * s, y - 3.2 * s + w, z + sd * 4.6 * s, 2.7 * s], mixc(belly, acc, .25), { flat: .6 })),
      antler: () => pair((sd, x, y, z) => f.path([[x, y, z, 1.3 * s], [x - 2 * s, y - 5 * s, z + sd * 2.4 * s, 1.1 * s], [x - .6 * s, y - 10 * s, z + sd * 4 * s, .95 * s], [x + 1.4 * s, y - 13 * s, z + sd * 3.4 * s, .7]], horn, { tip: BONE }).rod([x - 2 * s, y - 5 * s, z + sd * 2.4 * s, 1], [x - 5.4 * s, y - 8 * s, z + sd * 4 * s, .7], horn).rod([x - 1.4 * s, y - 7.6 * s, z + sd * 3.2 * s, .9], [x + 2.6 * s, y - 9.4 * s, z + sd * 3 * s, .7], horn)),
      feeler: () => pair((sd, x, y, z) => f.path([[x, y, z, .9 * s], [x + 2 * s, y - 6 * s, z + sd * 1.6 * s, .8], [x + 6 * s, y - 8 * s + w * 2, z + sd * 3 * s, .8]], acc).ball([x + 6.6 * s, y - 8 * s + w * 2, z + sd * 3.2 * s, 1.6 * s], belly)),
      stem: () => { const [cx, cy, cr] = B.n[2]; f.path([[cx - 1, cy - cr * .8, 0, 1.4], [cx - .6, cy - cr - 3.6, 0, 1.1], [cx + .8, cy - cr - 6.4, w, 1.4]], [106, 66, 44]).path([[cx - .8, cy - cr - 2, 0, .8], [cx - 4, cy - cr - 5, w + 1, 2.6], [cx - 8.6, cy - cr - 3.6, w + 2, .8]], [96, 176, 72], { flat: .5, tip: [180, 226, 110] }); f.ball([cx - 1, cy - cr * .86, 0, 3], deep, { flat: .3 }); },
      cap: () => { const R = 6.4 * s, ty = Y - 3 * s + w * .4; f.rod([X, Y + 2, 0, 2 * s], [X, ty, 0, 2 * s], belly); for (let i = 0; i < 9; i++) { const k = i / 9 * TAU; f.ball([X + cos(k) * R * .72, ty + .6, sin(k) * R * .72, R * .4], acc, { g: 7 }); } f.ball([X, ty - R * .22, 0, R * .8], acc, { g: 7 }); for (let i = 0; i < 6; i++) { const k = i / 6 * TAU + .5; f.ball([X + cos(k) * R * .74, ty - R * .32, sin(k) * R * .74, 1.8 * s], [255, 246, 228]); } f.ball([X - .4, ty - R * .92, 0, 2.1 * s], [255, 246, 228]); },
      ram: () => pair((sd, x, y, z) => { const pts = []; for (let i = 0; i <= 9; i++) { const q = -1.9 - i * .62, rr = (4.6 - i * .28) * s; pts.push([x - 2.4 * s + cos(q) * rr, y + 3 * s + sin(q) * rr, z + sd * (1 + i * .42) * s, (2.1 - i * .14) * s]); } pts.slice(1).forEach((q, i) => f.rod(pts[i], q, i % 2 ? horn : mixc(horn, [60, 36, 40], .35))); }),
      petal: () => { for (let k = 0; k < 14; k++) { const q = k / 14 * TAU + w * .03, R = hr * (k % 2 ? 2 : 1.8) * s; f.rod([hx - hr * .3, hy + sin(q) * hr * .7, cos(q) * hr * .7, 1.8 * s], [hx - hr * .55, hy + sin(q) * R, cos(q) * R, 1.7 * s], k % 2 ? [255, 200, 44] : [240, 150, 30], { tip: [255, 232, 120] }); } },
      plume: () => { pair((sd, x, y, z) => { const at2 = t2 => [x - 1.5 * s * sin(t2 * 3), y - 10.5 * s * t2, z + sd * 3.4 * s * t2]; f.path([[...at2(0), .9], [...at2(.5), .8], [...at2(1), .7]], acc); for (let i = 1; i < 6; i++) { const b = at2(i / 6), l = 3 * s * (1.1 - i / 6); f.rod([...b, .7], [b[0] - l, b[1] - l * .6, b[2] + sd * .6, .6], acc).rod([...b, .7], [b[0] + l, b[1] - l * .6, b[2] + sd * .6, .6], acc); } f.rod([x - 1, y + 1, z * 1.1, 1.8 * s], [x - 1.6, y - 3.4 * s, z * 1.3, .9], base, skin); }); },
      crest: () => { for (let i = 0; i < 5; i++) { const q = -Math.PI * (.42 + i * .1), l = (octo ? 6 : 9) * s, e = [X - 1 + cos(q) * l, Y + 1 + sin(q) * l + w * .3, (i - 2) * .7]; f.rod([X - 1, Y + 1, 0, .9], [...e, .8], octo ? belly : [30, 96, 210]).ball([...e, 1.7 * s], octo ? base : [60, 210, 200]); } if (!octo) sides.forEach(sd => f.ball([hx - hr * .2, hy - hr * .75, sd * hr * .65, 2.1 * s], base, skin)); } };
    (H[P.ears] || H.nub)(); }

  /* mouth */
  { const t = at('mouth'), s = big('mouth') * clamp(hr / 4.6, .75, 1.5), x = hx + hr * .82, y = hy + t.v * hr * .9, op = a === 'eat' ? (S + 1) * .7 : 0, tooth = [255, 252, 238];
    const snout = (l, r, c = base) => f.rod([hx + hr * .3, y, 0, r * 1.15], [x + l, y + .2, 0, r * .85], c, { m: 'skin', k: 'x', g: 1 }).ball([x + l + r * .62, y - r * .42, 0, 1.15 * s], [30, 16, 40]);
    const pair = (X, dy, z, r, l) => sides.forEach(sd => f.rod([x + X * s, y + dy * s, sd * z * s, r], [x + X * s, y + (dy + l) * s, sd * z * s, .65], tooth, E));
    const M = { none: () => { const n = []; for (let i = -3; i <= 3; i++) { const q = i * .21; n.push([hx + cos(q) * (hr + .4), hy + hr * (.52 - i * i * .02) + (i ? 0 : op), sin(q) * (hr + .4), .8]); } f.path(n, [70, 8, 34]); },
      molar: () => { snout(1.4 * s, 2.5 * s, belly); f.rod([x + 2.4 * s, y + 1.4 * s, -.7 * s, 1], [x + 2.4 * s, y + (2.7) * s + op, -.7 * s, .9], tooth, E).rod([x + 2.4 * s, y + 1.4 * s, .7 * s, 1], [x + 2.4 * s, y + 2.7 * s + op, .7 * s, .9], tooth, E); },
      fang: () => { snout(3.2 * s, 2 * s); pair(3.2, 1.2, 1.3, .9, 2.6 + op); pair(1, 1.4, 1.6, .8, 1.5); },
      mixed: () => { snout(2.4 * s, 2.3 * s); pair(2.6, 1.3, 1.4, .85, 1.7 + op); },
      beak: () => { const bc = mixc([250, 176, 52], acc, .12); f.path([[x - 1, y - .4, 0, 2.4 * s], [x + 2.8 * s, y, 0, 1.7 * s], [x + 5 * s, y + 2 * s, 0, .8]], bc, { tip: mixc(bc, [90, 40, 30], .5) }).rod([x - 1, y + 1.7 * s, 0, 1.3 * s], [x + 2.4 * s, y + 2.2 * s + op, 0, .9], mixc(bc, [80, 30, 40], .4)); },
      tusk: () => { snout(2 * s, 2.9 * s, belly); sides.forEach(sd => f.path([[x + .6 * s, y + 1.6 * s, sd * 2 * s, 1.2 * s], [x + 3.2 * s, y + 2.6 * s, sd * 2.8 * s, 1.05 * s], [x + 5 * s, y - .8 * s, sd * 2.8 * s, .7]], [255, 248, 226])); },
      saber: () => { snout(2.8 * s, 2.8 * s); sides.forEach(sd => f.path([[x + 2.4 * s, y + .8 * s, sd * 1.6 * s, 1.2 * s], [x + 2.6 * s, y + 4 * s, sd * 1.7 * s, 1 * s], [x + 1.6 * s, y + 7 * s, sd * 1.6 * s, .65]], tooth)); },
      sieve: () => { snout(1 * s, 2 * s); f.path([[x + 1, y, 0, 1.2 * s], [x + 5 * s, y + 1.4 * s, 0, .95 * s], [x + 8.5 * s, y + 4 * s, 0, .7]], acc, { tip: [150, 255, 120] }).ball([x + 8.4 * s, y + 4.8 * s, 0, 1], [150, 255, 120], { glow: .7 }); } };
    (M[P.mouth] || M.molar)(); }

  /* eyes: real balls with pupils that look where the animal looks */
  { const t = at('eyes'), s = 1.25 * big('eyes') * clamp(hr / 4.6, .85, 1.5), lid = mixc(base, [40, 10, 30], .5);
    const ball = (sd, R, w, iris, pr, o) => { const q = surf(B, t.u, t.v, sd * (apple ? .72 : 1), .84), n = q[4], g = [n[0] * .7 + .5, n[1] * .6 + .1, n[2] * .8], m = 1 / Math.hypot(...g), k = g.map(v => v * m); f.ball([q[0], q[1], q[2], R], w, { ...E, ...o }); if (iris) f.ball([q[0] + k[0] * R * .62, q[1] + k[1] * R * .62, q[2] + k[2] * R * .62, R * .68], iris, E); f.ball([q[0] + k[0] * R * .95, q[1] + k[1] * R * .95, q[2] + k[2] * R * .95, pr], INK, E).ball([q[0] + k[0] * R * 1.05 + .2, q[1] + k[1] * R * 1.05 - pr * .75, q[2] + k[2] * R * 1.05, .62], WHITE, E); return [q, k, R]; };
    const Y = { bead: sd => ball(sd, 1.9 * s, [250, 246, 236], 0, 1.2 * s), wide: sd => ball(sd, 2.5 * s, [255, 236, 130], 0, 1.35 * s, { glow: .4 }),
      hunter: sd => { const [q, , R] = ball(sd, 1.8 * s, [255, 196, 60], 0, 1 * s, { glow: .3 }); f.rod([q[0] - 1.4 * s, q[1] - R * 1.1, q[2] + sd * .6, 1.1], [q[0] + 1.6 * s, q[1] - R * .62, q[2] * .8, 1.1], deep); },
      comp: sd => { const q = surf(B, t.u, t.v, sd, .84); f.ball([q[0], q[1], q[2], 2.9 * s], mixc(acc, [255, 60, 90], .5)); for (const [i, j] of [[-1.2, -1], [.8, -1.4], [-.4, .8], [1.4, .5]]) f.ball([q[0] + i * s, q[1] + j * s, q[2] + sd * 2.3 * s, .85], [255, 190, 190], E); },
      third: sd => { ball(sd, 1.8 * s, [250, 246, 236], 0, 1.2 * s); if (sd > 0) { const x = hx + hr * .5, y = hy - hr * .72; f.ball([x, y, 0, 2.7 * s], [120, 255, 230], { ...E, glow: .8 }).ball([x + 1.5 * s, y - 1 * s, 0, 1.5 * s], INK, E); } },
      human: sd => { const k = apple ? 1.7 : 1.2, [q, n, R] = ball(sd, 2.1 * s * k, [255, 252, 246], [64, 140, 206], .85 * s * k); f.rod([q[0], q[1] - R * .95, q[2] - sd * R * .5, 1.2], [q[0] - .3, q[1] - R * .8, q[2] + sd * R * .6, 1.2], lid); } };
    if (pose.blink) sides.forEach(sd => { const q = surf(B, t.u, t.v, sd); f.rod([q[0] - 1.2, q[1], q[2], .8], [q[0] + 1.2, q[1], q[2], .8], deep); }); else sides.forEach(Y[P.eyes] || Y.bead); }

  /* arms */
  if (!(P.arms === 'fore' && !biped) && P.arms !== 'none') sides.forEach(sd => {
    const t = at('arms'), s = big('arms'), q = surf(B, t.u, t.v, sd, .8), [x, y, z, r] = q, sw = sin(p * TAU + (sd > 0 ? 0 : 2)) * .6, g = 20 + (sd > 0 ? 1 : 0);
    if (P.arms === 'claw') { const e = [x + 5 * s, y + 3.4 * s + sw, z + sd * .8, 1.6 * s]; f.rod([x, y, z, 2 * s], e, base, { ...skin, g }); f.rod([e[0] + .5, e[1], e[2], 1.7 * s], [e[0] + 3.4 * s, e[1] + 2.6 * s, e[2], .8], BONE); }
    else if (P.arms === 'spade') { const e = [x + 4 * s, y + 3.6 * s + sw, z + sd * 1.2, 1.7 * s]; f.rod([x, y, z, 2 * s], e, base, { ...skin, g }).rod([e[0], e[1], e[2], 1.6 * s], [e[0] + 3.4 * s, e[1] + 2 * s, e[2] + sd, 2.6 * s], horn); }
    else if (P.arms === 'wing') { const air = a === 'air', fl = air ? S * .85 : 0, ty = y - r * .5, l = (air ? 19 : 13) * s; for (let i = 0; i < 7; i++) { const u = i / 6, L2 = l * (1 - u * .3), e = air ? [x - (2 + u * 13) * s, ty - sin(fl + .15) * L2 * (1 - u * .5), z + sd * cos(fl) * L2 * (1 - u * .55)] : [x - (9 - u * 1.5) * s - 3, ty + (u * 7 - 1) * s, z + sd * (1.8 + u * .8)]; f.rod([x + 1 - u * 5 * s, ty + (air ? 0 : u * 2), z + sd * .6, 1.9 * s], [...e, 1.5 * s], i % 2 ? base : mixc(base, acc, .28), { tip: acc }); } if (air) f.rod([x + 1, ty, z, 2.2 * s], [x - 1 * s, ty - sin(fl + .15) * l * .7, z + sd * cos(fl) * l * .7, 1.5 * s], base); }
    else if (P.arms === 'moth') { const air = a === 'air', fl = air ? .5 + S * .7 : 1.12 + S * .06, ty = y - r * .6, luna = [160, 236, 190], rim = [214, 130, 190], pt = (fx, l) => [x - 2 + fx * s, ty - sin(fl) * l * s, z * .5 + sd * cos(fl) * l * s], A1 = pt(1.5, 13), A2 = pt(-7, 12), o = { g: 24 + g }; f.rod([x - 1, ty, z * .5, 2 * s], [...A1, 4.2 * s], luna, o).rod([x - 3, ty, z * .5, 2 * s], [...A2, 4.2 * s], luna, o).path([[...pt(-7, 7), 3.4 * s], [...pt(-13, 3), 2.2 * s], [...pt(-18, -1), 1]], luna, { tip: rim }); for (const e of [A1, A2]) for (const d of sides) f.ball([e[0], e[1] + d * sin(fl) * .1, e[2] + d * 3.2 * s, 2 * s], [255, 226, 120]).ball([e[0], e[1], e[2] + d * 4.6 * s, 1.1 * s], [70, 30, 90]); f.rod([x + 1, ty - 1, z * .5, 1.1], [A1[0] + 3.6 * s, A1[1] - 1 * s, A1[2], 1.1], rim); }
    else if (P.arms === 'scythe') { const e = [x + 5 * s, y - 4 * s + sw, z + sd * 1.6 * s, 1.3 * s]; f.rod([x, y, z, 1.8 * s], e, base, { ...skin, g }).path([[e[0], e[1], e[2], 1.6 * s], [e[0] + 4 * s, e[1] + 2.4 * s, e[2], 1.25 * s], [e[0] + 5 * s, e[1] + 7.5 * s, e[2], .7]], acc, { tip: BONE }); }
    else if (P.arms === 'pincer') { const c = apple ? mixc(base, [255, 150, 120], .3) : P.skin === 'plate' ? base : acc, o = { g }, el = apple ? [x + 1, y, z + sd * 6 * s, 2.2 * s] : [x + 3.4 * s, y + 3 * s, z + sd * 2.4 * s, 1.8 * s], h = apple ? [x + 2 * s, y - 8 * s + sw, z + sd * 8.5 * s, 4.2 * s] : [x + 8 * s, y - .5 * s + sw, z + sd * 2.4 * s, 3.3 * s], op = .6 + .5 * S; f.rod([x, y, z, 1.9 * s], el, c, o).rod(el, [h[0], h[1], h[2], 1.9 * s], c, o).ball(h, c, o);
      const F = (dx, dy, dz, r2) => apple ? [h[0] + dz * s, h[1] - dx * 1.25 * s, h[2] - sd * dy * 1.25 * s, r2 * 1.2] : [h[0] + dx * s, h[1] + dy * s, h[2] + dz * s, r2]; f.path([F(1.4, -2, 0, 2.2 * s), F(5, -3.4 - op, 0, 1.7 * s), F(7.6, -1.2 - op * .7, 0, .8)], c, { tip: BONE }).path([F(1.4, 1.4, 0, 1.8 * s), F(4.8, 1.9 + op * .4, 0, 1.4 * s), F(7, .6 + op * .3, 0, .8)], c, { tip: BONE }); }
    else { const e = [x + 3 * s, y + 3 * s + sw, z + sd * .6, 1.35 * s]; f.rod([x, y, z, 1.8 * s], e, base, { ...skin, g }).ball([e[0] + .6, e[1] + .5, e[2], 1.5 * s], belly); }
  });

  f.turn(opt.yaw ?? YAW[opt.dir ?? 0], TILT);
  const s = cel(f, { skin: skinFn(G), scale, depth: opt.depth ?? .08, edge: opt.edge, colors: opt.colors || (G.mix ? 8 : 6) }); s.ground = ground * scale * cos(TILT); s.geo = { B, ground, yaw: opt.yaw ?? YAW[opt.dir ?? 0] }; return s;
}

/* ---------- insects ---------- */
function insect(G, p = 0, scale = 1, dir = 0) {
  const f = new Forge(), [a, b, c] = G.c.map(C), w = sin(p * TAU), sides = [1, -1];
  if (G.bug === 'moth') { const fl = .35 + w * .8; f.rod([-1.8, .3, 0, 1], [1.4, 0, 0, 1.1], c); for (const sd of sides) f.rod([0, -.4, sd * .6, 1.1], [.8, -.4 - sin(fl) * 4, sd * (.8 + cos(fl) * 4), 2.2], a, { tip: b }).rod([-1, -.2, sd * .6, 1], [-2.6, -.2 - sin(fl) * 2.6, sd * (.8 + cos(fl) * 3), 1.6], mixc(a, c, .3)).rod([1.6, -.4, sd * .4, .6], [3.4, -2, sd * 1.4, .55], c); }
  else if (G.bug === 'beetle') { const h = G.armor > 4 ? 1 : 0; for (const sd of sides) for (const i of [-1.6, .2, 2]) f.rod([i, .5, sd * 1.8, .7], [i + sin(p * TAU + i + sd) * .8, 3, sd * 3.6, .6], c); f.rod([-1.2, 0, 0, 2.9 + h * .4], [.4, 0, 0, 2.9 + h * .4], a).ball([2.8, .6, 0, 1.8], c).rod([3.6, 0, 0, .7], [5.4 + h, -1.8, 0, .6], b); for (const sd of sides) f.ball([-1, -2, sd * 1.4, 1], b).ball([3.6, 0, sd * 1, .7], [255, 250, 230], { eye: 1 }); }
  else { for (const sd of sides) f.rod([-.5, 0, sd * .4, .6], [-1.6, -1.2 - w, sd * 2, .8], [230, 230, 255]); f.rod([-1, 0, 0, .9], [.8, 0, 0, .8], a).ball([1.4, .1, 0, .7], b, { glow: .5 }); }
  f.turn(YAW[dir], TILT); return cel(f, { scale, colors: 4 });
}

/* genome for any wild species, so mutations show on the animal */
function wildLook(s) {
  const l = s.look, t = s.t, plan = PLANS[l.body], first = s.sizeAt ??= t.size, show = {};
  for (const m of s.muts) { const k = { bite: 'mouth', sense: 'eyes', speed: 'legs', armor: 'skin', stealth: 'skin', heat: 'ears', immune: 'tail' }[m.trait]; if (k) show[k] = (show[k] || 0) + m.amt; }
  const wide = 1 + (t.size - first) * .03;
  return { mix: s.mix, body: { n: plan.n.map(n => [n[0], n[1], n[2] * wide]), leg: plan.leg }, at: l.at, parts: l, c: l.c, pat: l.pat, show, armor: t.armor, toxin: t.toxin };
}
Object.assign(ART, { creature, insect, wildLook, heading, YAW, TILT });
})();
