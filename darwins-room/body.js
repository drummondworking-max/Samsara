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
  bead: [['WK', 'WK'], ['WWK', 'WKK', 'WKK'], ['WWWK', 'WWKK', 'WKKK', 'WWKK'], ['.WWW.', 'WWWKK', 'WWKKK', 'WWKKK', '.WWW.']],
  round: [['YK', 'YK'], ['YYY', 'YKK', 'YKK'], ['.YY.', 'YWKY', 'YKKY', '.YY.'], ['.YYY.', 'YYWKY', 'YYKKY', 'YYKKY', '.YYY.']],
  slant: [['LL', 'YK'], ['LL.', 'YLL', 'YYK'], ['LL..', 'YLLL', 'YYKK', '.YKK'], ['LLL..', 'YYLLL', 'YYYKK', 'YYYKK', '.YYY.']],
  comp: [['RP', 'RR'], ['RRR', 'RPR', 'RRR'], ['.RR.', 'RPRR', 'RRPR', '.RR.'], ['.RRR.', 'RPRPR', 'RRRRR', 'RPRPR', '.RRR.']],
  human: [['WK', 'WK'], ['LLL', 'WIK', 'WIK'], ['LLLL', 'WIII', 'WIKI', 'WIII'], ['LLLLL', 'WWIIW', 'WIWKI', 'WIKKI', '.WII.']],
};

/* Motion. Key poses: [lift, squash (+ flat, − tall), lean (+ nose down), lunge, head x, head y, mouth open]. BOUND also has [hind foot x, fore foot x] */
const BOUND = [[0, .16, .05, 0, 0, 1, 0, 2, -1], [2.6, -.13, -.14, 0, 1, -1, 0, -4, 3], [5.6, -.07, -.03, 0, .5, 0, 0, -4.5, 4], [3.4, -.04, .12, 0, 0, .5, 0, 0, 3], [0, .2, .1, 0, .5, 1.6, 0, 2, 0], [0, .06, 0, 0, 0, .3, 0, 3, -2]];
const BITE = [[0, .2, -.1, -3, -1.5, -1.5, 1.2], [1.5, -.16, .06, 6, 3.5, 0, 2.6], [0, .08, .12, 6.5, 2.5, 1.6, 0], [0, .08, .03, 2, 0, .5, 0], [0, 0, 0, 0, 0, 0, 0]];
const HURT = [[1, .24, -.08, -3, -2, 1, 1.6], [3.2, -.14, -.12, -4.5, -1, -1.5, 1.2], [0, .16, .04, -3, 0, 1, 0], [0, 0, 0, 0, 0, 0, 0]];
const tween = (T, p, loop) => { const n = loop ? T.length : T.length - 1, u = loop ? (p % 1 + 1) % 1 * n : clamp(p, 0, 1) * n, i = Math.min(Math.floor(u), n - 1), a = T[i], b = T[(i + 1) % T.length]; return a.map((v, k) => v + (b[k] - v) * (u - i)); };
function motion(a, p, P, leg) {
  const S = sin(p * TAU);
  if (a === 'walk') return P.body === 'puff' && P.legs !== 'tent' && P.legs !== 'crab' || P.legs === 'spring' ? tween(BOUND, p, 1) : [(1 - cos(p * TAU * 2)) * .8, cos(p * TAU * 2) * .05, S * .035, 0, 0, sin(p * TAU * 2 - 1.2) * .9, 0];
  if (a === 'bite') return tween(BITE, p); if (a === 'hurt') return tween(HURT, p);
  if (a === 'air') return [-S * 1.5, 0, -.05, 0, 0, S * .5, 0];
  if (a === 'rest') return [-leg * .75, .1 + S * .05, .02, 0, 0, 0, 0];
  if (a === 'eat') return [0, .05, .1, 0, 0, 0, tween([[1.6], [0], [.9], [0]], p, 1)[0]];
  return [0, S * .075, 0, 0, 0, S * .5, 0];
}

const SLOTK = ['mouth', 'ears', 'legs', 'arms', 'skin', 'tail'], GOLD = [255, 204, 64], PALS = new Map(); /* gold trim marks a part raised three times */
function creature(G, pose = { a: 'idle', p: 0 }, scale = 1, opt = {}) {
  const dir = opt.dir ?? 0, G0 = G;
  const f = new Forge(), B = { n: G.body.n.map(n => [...n]), leg: G.body.leg, us: G.body.us || PLANS[G.parts.body]?.us }, P = G.parts, show = G.show || {};
  const { a, p } = pose, yg = opt.young || 0, at = s => ({ ...AT[s], ...(G.at?.[s] || {}) }), lv = s => show[s] || 0, big = s => (1 + .6 * (1 - Math.exp(-.3 * lv(s)))) * at(s).s * (yg ? 1 - yg * (s === 'eyes' ? -.2 : /antler|ram/.test(P[s]) || /tusk|saber/.test(P[s]) ? .55 : s === 'ears' ? .15 : .35) : 1);
  if (yg) { /* hatchling: the body shrinks, the head hardly does */ B.leg *= 1 - yg * .5; const solid = /apple|disc/.test(P.body); B.n.forEach((n, i) => { n[0] *= 1 - yg * .42; n[1] *= 1 - yg * .42; n[2] *= 1 - yg * (i === 4 && !solid ? .08 : .4); }); }
  const [base, belly, acc] = G.c.map(C), deep = mixc(base, [16, 8, 40], .42), horn = mixc(BONE, acc, .35), horn0 = horn, skin = { m: 'skin', k: 'x' }, trim = (s, c) => lv(s) >= 3 ? GOLD : c, back = dir > 4 && dir < 8, S = sin(p * TAU);
  const low = Math.max(B.n[0][1] + B.n[0][2] * .8, B.n[2][1] + B.n[2][2] * .72), ground = low + B.leg + ({ stilt: 5 + Math.min(5, lv('legs') * 1.3), spring: 1.4 }[P.legs] || 0), octo = P.body === 'octo', apple = P.body === 'apple', disc = P.body === 'disc', biped = P.body === 'strut';
  const [up, sq, lean, lunge, hX, hY, open, hindX, foreX] = motion(a, p, P, B.leg), mid = B.n[1][0], was = [B.n[2][0], B.n[2][1]];
  B.n.forEach((n, i) => { n[1] = ground - (ground - n[1]) * (1 - sq) - up + (n[0] - mid) * lean; n[0] = mid + (n[0] - mid) * (1 + sq * .45) + lunge; n[2] *= 1 + sq * .4; if (i > 2 && !apple && !disc) { n[0] += hX * (i - 2) / 2; n[1] += hY * (i - 2) / 2; } });
  if ((a === 'eat' || a === 'rest') && !apple && !disc) { const chew = a === 'eat' ? tween([[1.2], [0], [3.4], [2.2]], p, 1)[0] : 1.5 - S * .5, d = Math.min(ground - B.n[4][2] * (octo ? 1.2 : .8) - B.n[4][1] - chew, octo ? 4 : 99) * (a === 'rest' ? .7 : 1); B.n[4][1] += d; B.n[4][0] += 1.5 + Math.max(0, d) * .2; B.n[3][1] += d * .5; B.n[3][0] += 1 + Math.max(0, d) * .1; }
  G = { ...G, body: B, off: [B.n[2][0] - was[0], B.n[2][1] - was[1]] };
  if (!apple && !disc) { B.n[4][2] *= 1.36 + clamp(6 - B.n[4][2], 0, 2.4) * .16; B.n[4][1] -= 1.6; }
  if ((dir === 2 || dir === 6) && !apple && !disc) { B.n.forEach(n => n[2] *= 1.1); if (dir === 2) B.n[4][1] += 1.4; }
  const [hx, hy, hr] = B.n[4], sides = [1, -1], add = (q, n, l, r, dx = 0, dy = 0, dz = 0) => [q[0] + n[0] * l + dx, q[1] + n[1] * l + dy, q[2] + n[2] * l + dz, r];

  /* the drawn head is bigger than its spine node, so points under it are lifted to its surface */
  const lift = (q, sd) => { const d = hr * hr * .9 - (q[0] - hx) ** 2 - (q[1] - hy) ** 2; return d > q[2] * q[2] ? [q[0], q[1], sd * Math.sqrt(d), ...q.slice(3)] : q; };

  /* trunk */
  for (let i = 0; i < 4; i++) { const m = B.n[i], q = B.n[i + 1]; f.rod([m[0], m[1], 0, m[2]], [q[0], q[1], 0, q[2]], base, { m: 'skin', k: 'body', g: 1 }); }

  /* legs */
  const L = at('legs'), ls = big('legs'), kind = P.legs, many = B.us || (kind === 'crab' || kind === 'tent' ? (biped ? [L.u + .5, L.u + 1.2] : [L.u, (L.u + L.u2) / 2, L.u2]) : null);
  const hips = many || (biped ? [clamp(L.u + .75, 0, 4)] : [L.u, L.u2]);
  hips.forEach((u, i) => sides.forEach(sd => {
    const front = i > 0, [x, y0, r] = spine(B, u), y = y0 + r * .35, z = sd * r * .62, floor = ground - Math.max(0, hindX === undefined ? up * (a === 'walk' || a === 'air' ? 0 : 1) : up), len = Math.max(1.5, ground - y - Math.max(0, up)), ph = many ? i * .33 + (sd > 0 ? 0 : .5) : (sd > 0) === front ? .5 : 0, q = (p + ph) * TAU, g = 10 + i * 2 + (sd > 0 ? 1 : 0);
    const far = sd < 0 && (dir < 2 || dir === 7);
    if (kind === 'none') return;
    if (kind === 'tent') { const ox = (i - (hips.length - 1) / 2) * 2.6, tc = octo || disc || P.skin === 'jelly' ? acc : base, r0 = clamp(r * .5, 1.4, 3) * ls, pts = []; const w = a === 'walk' ? 2 : 1;
      for (let k = 0; k <= 6; k++) { const t = k / 6, curl = Math.max(0, t - .66) * 3; pts.push([x + ox * t * 1.4 + sin(q + t * 4.5) * w * t + ox * curl * .7, Math.min(ground - r0 * .3, y + len * 1.05 * t) - curl * 1.3 - (a === 'air' ? len * .3 * t : 0), z * (1 + t * .5) + sd * curl * 2.6 + cos(q + t * 4) * w * t * .6, Math.max(.9, r0 * (1 - t * .68))]); }
      f.path(pts, tc, { g }); if (lv('legs') >= 1) f.ball([...pts[6].slice(0, 3), Math.max(1.2, r0 * .62)], trim('legs', acc));  for (let k = 1; k < 6; k += 2) f.ball([pts[k][0] + .5, pts[k][1], pts[k][2] + sd * pts[k][3] * .8, 1], belly); return; }
    if (kind === 'crab') { const c = apple ? base : acc, out = r * .4, ox = (i - (hips.length - 1) / 2) * 3.4, st = a === 'walk' ? sin(q) * 2 : 0, up = a === 'walk' ? Math.max(0, cos(q)) * 2 : 0, k = [x + ox * .7, y - len * .15 - 1, z + sd * (out + 3.4), 1.6 * ls]; f.rod([x, y, z, 1.7 * ls], k, c).rod(k, [x + ox + st, ground - .5 - up, z + sd * (out + 5.6), .7], c, { tip: trim('legs', BONE) }); if (lv('legs') >= 1) f.ball([k[0], k[1] - .8, k[2], 1.5 * ls], trim('legs', belly)); return; }
    let fx = x + (front ? .6 : -.4), fy = ground - 1; const stride = Math.min(6, 2 + len * .32);
    fy = floor - 1; if (hindX !== undefined) fx += (front ? foreX : hindX) * (.6 + len * .05) + (sd > 0 ? .7 : -.7); else if (a === 'walk') { fx += cos(q) * stride; fy -= Math.max(0, sin(q)) * (1.6 + len * .16); } else if (lunge) fx -= lunge * (lunge > 0 && !front ? .9 : .5); if (a === 'air') { fx -= 3; fy = y + len * .55; } if (a === 'rest') fx += front ? 3 : -2;
    const spring = kind === 'spring', stilt = kind === 'stilt', kx = (x + fx) / 2 + (front ? 1 : -1) * len * (spring ? .3 : .16) * (stilt ? -.6 : 1), ky = (y + fy) / 2 - (spring ? 1 : 0), th = (stilt ? .75 : spring && !front ? 1.5 : kind === 'hoof' ? .9 : 1.1) * ls, r0 = clamp(r * .42, 1.5, 3.6) * th, o = { m: 'skin', k: 'limb', g, far }, fz = z * 1.08;
    if (sd > 0 && front) f.pin('legs', [(x + fx) / 2, (y + fy) / 2, fz]);
    f.rod([x, y, z, r0], [kx, ky, z * 1.08, Math.max(1, r0 * .7)], base, o).rod([kx, ky, z * 1.08, Math.max(1, r0 * .7)], [fx, fy - .6, fz, Math.max(.95, r0 * .5)], base, o);
    if (kind === 'paw' && lv('legs') >= 1) f.ball([fx + .8, fy - .6, fz, 1.75 * ls], trim('legs', belly), { far }); if (P.feat === 'boots') f.rod([fx, fy - len * .38, fz, 2.4], [fx + .8, fy - .8, fz, 2.9], WHITE, { far });
    if (kind === 'hoof') { f.rod([fx, fy - 1, fz, 1.9 * ls], [fx + .8, fy - .2, fz, 1.9 * ls], acc, { far }); if (lv('legs') >= 1) f.ball([fx - .4, fy - 2.6 * ls, fz, 1.7 * ls], trim('legs', belly), { far }); }
    else if (kind === 'web') for (const w of [-1.8, 0, 1.8]) f.rod([fx - 1, fy - .4, fz, 1.2 * ls], [fx + 3.8 * ls, fy + .1, fz + w * ls, 1.2 * ls], trim('legs', [250, 160, 52]), { far });
    else if (stilt) for (const w of [-1.2, 1.2]) f.rod([fx, fy, fz, .8], [fx + 2.6, fy + .4, fz + w, .7], acc);
    else if (spring) { f.rod([fx - 1.2, fy - .3, fz, 1.5 * ls], [fx + 3.4 * ls, fy, fz, 1.3], trim('legs', belly), { far }); if (!front) f.ball([x + .4, y - r * .1, z * 1.05, r0 * 1.35], base, o); }
    else f.rod([fx, fy - .5, fz, 1.9 * ls], [fx + 1.6 * ls, fy - .2, fz, 1.7 * ls], belly, { far });
  }));

  /* tail */
  { const t = at('tail'), s = big('tail'), [cx, cy, cr] = spine(B, t.u), x = cx - cr * .7, y = cy + sin(t.v * 1.5) * cr * .7, w = S * (a === 'walk' ? 1.4 : .8); f.pin('tail', [x, y, 0]);
    const T = { none: () => {},
      stub: () => f.ball([x - 1.6 * s, y - 1.4, 0, (P.skin === 'fur' ? 3.3 : 2.5) * s * (dir === 6 ? 1.35 : 1)], P.feat === 'thistle' ? base : belly, skin),
      brush: () => f.path([[x, y, 0, 1.6 * s], [x - 5 * s, y - 2, w, 3 * s], [x - 10 * s, y - 6 * s, w * 1.6, 3.8 * s], [x - 12 * s, y - 10 * s, w * 2, 2 * s]], base, skin).ball([x - 12 * s, y - 11 * s, w * 2, 2.4 * s], trim('tail', belly)),
      whip: () => f.path([[x, y, 0, 1.9 * s], [x - 6 * s, y + 1, w, 1.4 * s], [x - 12 * s, y - 2, w * 2.4, 1.1 * s], [x - 17 * s, y - 7, w * 4, .9 * s]], base, { ...skin, tip: acc }).ball([x - 17 * s, y - 7.6, w * 4, P.feat === 'pom' ? 4.2 : lv('tail') >= 1 ? 1.9 * s : 1], P.feat === 'pom' ? WHITE : trim('tail', acc)),
      club: () => { f.path([[x, y, 0, 2.6 * s], [x - 6 * s, y + 1, w, 2 * s], [x - 11 * s, y, w * 2, 1.8 * s]], base, skin).ball([x - 13 * s, y, w * 2, 4 * s], trim('tail', horn)); for (let i = 0; i < 6; i++) { const q = i / 6 * TAU; f.rod([x - 13 * s, y, w * 2, 1.6], [x - 13 * s, y + sin(q) * 6 * s, w * 2 + cos(q) * 6 * s, .6], BONE); } },
      fan: () => { for (let i = 0; i < 7; i++) { const q = -1.25 + i / 6 * 2.5, l = (11 + i % 2) * s, e = [x - l * .55, y - cos(q) * l * .8 + 1, sin(q) * l, 2.1 * s]; f.rod([x, y, 0, 1], e, i % 2 ? base : deep, { tip: trim('tail', acc) }).ball([e[0] + .8, e[1], e[2], 1.5 * s], i % 2 ? belly : acc); } },
      train: () => { const n = 11; for (let i = 0; i < n; i++) { const q = -1.65 + i / (n - 1) * 3.3, l = (i % 2 ? 24 : 19) * s, e = [x - l * .42 - 2, y - cos(q) * l * .88, sin(q) * l + w * .4]; f.rod([x, y, 0, 1.2], [...e, 3 * s], i % 2 ? [28, 128, 104] : [24, 98, 118], { tip: [70, 190, 110] }).ball([e[0], e[1], e[2], 3.4 * s], [236, 180, 60]); for (const d of [.9, -.9]) f.ball([e[0] + d * 1.6 * s, e[1], e[2], 2.5 * s], [30, 150, 200]).ball([e[0] + d * 3 * s, e[1], e[2], 1.4 * s], [26, 20, 90]); } },
      sting: () => { const P6 = [[x, y, 0, 2.8 * s], [x - 6 * s, y - 2, 0, 2.7 * s], [x - 10 * s, y - 8 * s, w * .4, 2.5 * s], [x - 9.5 * s, y - 15 * s, w * .7, 2.3 * s], [x - 4.5 * s, y - 20 * s, w, 2.2 * s], [x + 1 * s, y - 20.5 * s, w, 2.4 * s]]; P6.slice(1).forEach((q, i) => f.rod(P6[i], q, base).ball([q[0], q[1], q[2], q[3] * 1.16], i % 2 ? acc : mixc(base, belly, .4))); f.path([[x + 2 * s, y - 20 * s, w, 1.7 * s], [x + 5.4 * s, y - 18.6 * s, w, 1.1 * s], [x + 6.6 * s, y - 15 * s, w, .7]], [40, 20, 40], { tip: [180, 255, 90] }); },
      shell: () => { const [mx, my, mr] = spine(B, 1.1), R = clamp(mr * 1.1 + 4.2, 7.5, apple ? 9 : 13) * s, sy = my - mr * .5 - R * .62, zz = mr * .55; f.rod([mx, sy, -zz, R], [mx, sy, zz, R], acc, { flat: .5 }).rod([mx + R * .5, sy + R * .75, -zz, R * .42], [mx + R * .5, sy + R * .75, zz, R * .42], acc, { flat: .5 }); let o = null; for (let i = 0; i <= 26; i++) { const q = .9 - i * .42, d = R * (.8 - i * .028); const e = [mx + cos(q) * d, sy + sin(q) * d]; if (o) for (const sd of sides) f.line([...o, sd * (zz + R * .45)], [...e, sd * (zz + R * .45)], [255, 232, 190], { on: 1, tol: 3 }); o = e; } } };
    (T[P.tail] || T.stub)(); }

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

  /* one big feature that only this animal has */
  if (P.feat === 'thistle') { const q = surf(B, .1, -.7), X = q[0] - 2.4, Y = q[1] - 1.6; f.ball([X, Y, 0, 3.5], [96, 150, 84]); for (let i = 0; i < 9; i++) { const k = i / 8 * TAU, m = i === 8 ? 0 : 5.4; f.rod([X - 1, Y - 2, 0, 1.5], [X - 4.4 + cos(k) * m * .9, Y - 7.4 - cos(k) * m * .55, sin(k) * m, 1.2], i % 2 ? [246, 120, 214] : [184, 62, 184]); } }
  if (P.feat === 'crag') for (const [u, r, h] of [[.7, .5, .8], [1.7, .72, 1.25], [2.7, .5, .8]]) { const q = surf(B, u, -.9), R = q[3] * r; f.rod([q[0] + R * .3, q[1] + R * .3, 0, R], [q[0] - R * .3, q[1] - R * h, 0, R * .5], [150, 152, 166], { tip: [226, 230, 240] }); }
  if (P.feat === 'kettle') { const [x, y, r] = spine(B, 1.6), R = r * 1.5, c = [226, 122, 58]; f.ball([x, y - r * .7, 0, R], c).rod([x - R * .8, y - r * .5, 0, R * .5], [x + R * .8, y - r * .5, 0, R * .5], [150, 66, 44]).ball([x, y - r * .7 - R, 0, 1.8], [255, 216, 110]).ball([x + R * .2, y - r - R * .3, R * .8, 1.7], [255, 200, 130]); }

  /* skin that grows: ridge spikes with armour, needles, bells */
  const spikes = Math.floor(clamp((G.armor || 0) / 2.4 - (P.skin === 'plate' ? -1 : 1), 0, 6));
  if (!apple && P.skin !== 'cactus') for (let i = 0; i < spikes; i++) { const q = surf(B, .3 + i * (2.7 / Math.max(1, spikes - 1)), -1), l = 2.6 + (G.armor || 0) * .17; f.rod([q[0], q[1], 0, 1.7], [q[0] - 1.6, q[1] - l, 0, .6], horn, { tip: BONE }); }
  if (P.skin === 'cactus') { for (let i = 0; i < 4; i++) { const q = surf(B, i * .62 + .1, -1), l = 4.6 + i % 2 * 1.4; f.line([q[0] + q[4][0] * 1.5, q[1] + q[4][1] * 1.5, q[2] + q[4][2] * 1.5], [q[0] + q[4][0] * l - 1.6, q[1] + q[4][1] * l, q[2] + q[4][2] * l], [255, 246, 214]); } for (const sd of sides) { const q = surf(B, sd > 0 ? 1.7 : .7, -.55, sd), h = sd > 0 ? 10.5 : 8.5, X = q[0], Z = q[2]; f.path([[X, q[1], Z, 2], [X, q[1] - 1.5, Z + sd * 3.4, 2.1], [X, q[1] - h, Z + sd * 3.6, 2.1]], base, { g: 5 }).line([X + 1, q[1] - 2, Z + sd * 5.4], [X + 1, q[1] - h + 1, Z + sd * 5.4], belly).ball([X, q[1] - h - 2, Z + sd * 3.6, 1.9], acc); } const q = surf(B, 3.9, -1); f.ball([hx - 1.4, hy - hr - .4, 0, 2.3], acc).ball([hx + 1.4, hy - hr - .4, 0, 2.3], acc).ball([hx, hy - hr - 1.6, 0, 1.6], [255, 226, 110]); }
  if (P.leaf) { for (let i = 0; i < 8; i++) for (const sd of sides) { const q = surf(B, .25 + i * .42, [-.8, -.25, .1][i % 3], sd, 1); f.line(q, q, acc, { on: 1, tol: 1.5 }); }
    for (let i = 0; i < 6; i++) { const k = i / 6 * TAU, R = hr * 1.05; f.path([[hx - 1, hy - hr * .98, 0, 1.5], [hx - 1 + cos(k) * R * .6, hy - hr * 1.2, sin(k) * R * .6, 1.9], [hx - 1 + cos(k) * R, hy - hr * .75, sin(k) * R, .9]], [84, 176, 72], { tip: [150, 214, 96] }); } f.rod([hx - 1, hy - hr, 0, 1.1], [hx - 2, hy - hr * 1.6, 0, 1], [84, 130, 60]); }
  if (P.skin === 'star') for (let i = 0; i < 9 + 3 * Math.min(4, lv('skin')); i++) for (const sd of sides) { const q = surf(B, .2 + i * .42, [-.75, -.1, -.5, .15, -.85][i % 5], sd, 1); f.line(q, q, i % 3 ? WHITE : acc, { on: 1, tol: 1.5, glow: 1 }); }
  if (P.skin === 'cone') { for (let row = 0; row < 3; row++) for (const sd of row === 1 ? sides : [0]) { const q = surf(B, .3 + row * 1.15, sd ? -.3 : -1, sd || 1), r = q[3] * .62, n = q[4], l = 1 + .08 * lv('skin'); f.rod([q[0] + r * .7, q[1] + r * .3, q[2], r], [q[0] - r * 1.1 + n[0], q[1] + n[1] * 2.6 * l, q[2] + n[2] * 2.6 * l, r * .55], base, { tip: trim('skin', belly) }); }
    for (const k of [-.7, 0, .7]) f.rod([hx - hr * .4, hy - hr * .8, 0, 1.2], [hx - hr * .4 - 3 + k * 3, hy - hr * 1.7 + Math.abs(k) * 1.5, k * 3, .9], acc); }
  if (P.skin === 'jelly') { const [cx, cy, cr] = spine(B, 1.4); if (!disc) { const R = cr * .55 + 3.6; f.rod([cx - cr, cy - cr * .8, 0, R], [cx + cr * .8, cy - cr * .8, 0, R], mixc(belly, base, .3), { g: 8 }).ball([cx, cy - cr * 1.2, 0, R * .95], mixc(belly, WHITE, .3), { g: 8 }); } for (let i = 0; i < 10; i++) { const k = i / 10 * TAU, X = cx + cos(k) * cr * 1.9, Z = sin(k) * cr * 1.15, l = 6 + (i % 3) * 3; f.ball([X, cy, Z, 1.1], acc, { glow: .7 }).path([[X, cy, Z, .9], [X + sin(p * TAU + i) * 1.4, cy + l * .5, Z, .8], [X - sin(p * TAU + i) * 1.4, cy + l, Z, .65]], mixc(acc, WHITE, .3), { glow: .35 }); } }
  if (P.skin === 'jelly' && lv('skin') >= 1) for (let i = 0; i < 1 + Math.min(4, lv('skin')); i++) for (const sd of sides) { const q = surf(B, .3 + i * .6, [-.55, -.2][i % 2], sd, 1.1); f.ball([q[0], q[1], q[2] + sd * 1.4, 1.7], trim('skin', acc), { glow: .6 }); }
  if (P.skin === 'cactus' && lv('skin') >= 1) for (let i = 0; i < 1 + Math.min(3, lv('skin')); i++) { const q = surf(B, 2.6 - i * .8, -1); for (const d of [-1.7, 0, 1.7]) f.rod([q[0], q[1], 0, 1], [q[0] + d * 1.3, q[1] - 3.4 + Math.abs(d) * .6, 0, 1.4], trim('skin', acc)); }
  if (disc) { const [cx, cy, cr] = spine(B, 2); for (let i = 0; i < 12; i++) { const k = i / 12 * TAU, on = (i + Math.floor(p * 6)) % 3 === 0; f.rod([cx + cos(k) * cr * .9, cy + 1.5, sin(k) * cr * .9, 2.4], [cx + cos(k) * cr * 1.75, cy + 2.4, sin(k) * cr * 1.75, 1.7], mixc(base, belly, .4), { g: 9 }).ball([cx + cos(k) * cr * 1.95, cy + 2, sin(k) * cr * 1.95, 1.2], on ? [255, 255, 220] : acc, { glow: on ? 1 : .5 }); } }

  /* ears and headgear */
  const h0 = f.p.length, h1 = f.q.length, look = apple || disc || octo ? 0 : LOOK[dir];
  { const t = at('ears'), s = big('ears'), w = S * .5, pair = fn => sides.forEach(sd => { const q = surf(B, t.u, Math.max(-1, t.v + .28), sd); fn(sd, q[0] - (t.u > 3.5 ? hr * .35 : 0), q[1], q[2]); }), top = surf(B, t.u, -1), X = top[0], Y = top[1]; f.pin('ears', [X, Y - 2.5, 0]);
    const H = { none: () => {},
      nub: () => pair((sd, x, y, z) => { const Y = y - (1.6 + hr * .32) * s; f.ball([x - 1, Y, z * 1.08, 2.5 * s], base, skin); if (/fur|hide/.test(P.skin)) f.ball([x + .8, Y + .2, z * 1.08 + sd * .5, 1.6 * s], belly); if (lv('ears') >= 1) f.rod([x - 1, Y - 1.4 * s, z * 1.08, 1.2 * s], [x - 2, Y - 4.6 * s, z * 1.2, .7], trim('ears', acc)); }),
      tall: () => pair((sd, x, y, z) => f.rod([x, y, z, 1.8 * s], [x - 2 * s, y - 9.5 * s + w, z + sd * 2 * s, 1.3 * s], base, skin).rod([x + .9, y - 1.5, z, .9 * s], [x - .9 * s, y - 8.4 * s + w, z + sd * 1.9 * s, .8], belly).ball([x - 2.2 * s, y - 9.8 * s + w, z + sd * 2 * s, lv('ears') >= 1 ? 1.7 * s : .5], lv('ears') >= 1 ? trim('ears', acc) : base)),
      fan: () => pair((sd, x, y, z) => f.rod([x, y, z, 1.7 * s], [x - 2 * s, y - 3.4 * s + w, z + sd * 4.6 * s, 4 * s], base, { ...skin, flat: .6 }).rod([x + 1.4, y, z, .9], [x - .4 * s, y - 3.2 * s + w, z + sd * 4.6 * s, 2.7 * s], mixc(belly, acc, .25), { flat: .6 }).line([x, y, z + sd * 2], [x - .6 * s, y - 5 * s + w, z + sd * 6 * s], lv('ears') >= 1 ? trim('ears', acc) : belly, { tol: 2 })),
      antler: () => pair((sd, x, y, z) => { const at2 = (dx, dy, dz, r) => [x + dx * s, y + dy * s, z + sd * dz * s, r]; const horn = P.feat === 'bramble' ? [86, 158, 62] : horn0, tn = Math.min(3, Math.floor(lv('ears'))); if (P.feat === 'bramble') for (const e of [at2(-6, -8.8, 6.6, 1.75), at2(1.6, -13.8, 5, 1.75), at2(4, -9.8, 1.4, 1.75)]) f.ball(e, [214, 40, 84]); for (let i = 0; i < tn; i++) f.rod(at2(-1.4, -9 - i, 4.6, 1), at2(-6 + i * 4, -13 - i * 1.6, 8 - i * 2, .9), horn, { tip: trim('ears', BONE) });
        f.path([at2(0, 0, 0, 1.3 * s), at2(-2, -5, 3, 1.15 * s), at2(-1, -10, 5, 1 * s), at2(1.4, -13, 5, .8)], horn, { tip: P.feat === 'bramble' ? horn : trim('ears', BONE) }).rod(at2(-1.8, -4.6, 2.8, 1), at2(-5.6, -8, 6.4, .85), horn).rod(at2(-1.2, -8, 4.2, 1), at2(3.4, -9.6, 1.6, .85), horn); }),
      feeler: () => pair((sd, x, y, z) => f.path([[x, y, z, .9 * s], [x + 2 * s, y - 6 * s, z + sd * 1.6 * s, .8], [x + 6 * s, y - 8 * s + w * 2, z + sd * 3 * s, .8]], acc).ball([x + 6.6 * s, y - 8 * s + w * 2, z + sd * 3.2 * s, 1.6 * s], lv('ears') >= 1 ? trim('ears', [120, 255, 220]) : belly)),
      stem: () => { const [cx, cy, cr] = B.n[2]; f.path([[cx - 1, cy - cr * .8, 0, 1.4], [cx - .6, cy - cr - 3.6, 0, 1.1], [cx + .8, cy - cr - 6.4, w, 1.4]], [106, 66, 44]).path([[cx - .8, cy - cr - 2, 0, .8], [cx - 4, cy - cr - 5, w + 1, 2.6], [cx - 8.6, cy - cr - 3.6, w + 2, .8]], [96, 176, 72], { flat: .5, tip: [180, 226, 110] }); f.ball([cx - 1, cy - cr * .86, 0, 3], deep, { flat: .3 }); },
      cap: () => { const R = 6.4 * s, ty = Y - 3 * s + w * .4; f.rod([X, Y + 2, 0, 2 * s], [X, ty, 0, 2 * s], belly); for (let i = 0; i < 9; i++) { const k = i / 9 * TAU; f.ball([X + cos(k) * R * .72, ty + .6, sin(k) * R * .72, R * .4], acc, { g: 7 }); } f.ball([X, ty - R * .22, 0, R * .8], acc, { g: 7 }); for (let i = 0; i < 6; i++) { const k = i / 6 * TAU + .5; f.ball([X + cos(k) * R * .74, ty - R * .32, sin(k) * R * .74, 1.8 * s], [255, 246, 228]); } f.ball([X - .4, ty - R * .92, 0, 2.1 * s], [255, 246, 228]); },
      ram: () => pair((sd, x, y, z) => { const pts = [], R = 3.7 * s, gold = [226, 170, 84]; for (let i = 0; i <= 9 + Math.min(4, lv('ears')); i++) { const q = -1.2 - i * .6; pts.push([x - R * .7 + cos(q) * R * (1 - i * .02), y + R * .7 + sin(q) * R, sd * (hr * .8 + i * .3), (2 - i * .12) * s]); } pts.slice(1).forEach((q, i) => f.rod(pts[i], q, i % 3 === 2 ? [150, 92, 60] : gold)); }),
      petal: () => { if (lv('ears') >= 1) for (let k = 0; k < 9; k++) { const q = (k + .5) / 9 * TAU, R = hr * 2 * s; f.rod([hx - hr * .9, hy, 0, 1.8], [hx - hr * 1.1, hy - sin(q) * R, cos(q) * R, 2 * s], [240, 112, 44]); } for (let k = 0; k < 11; k++) { const q = k / 11 * TAU + w * .06, R = hr * 1.7 * s, cy = -sin(q), cz = cos(q); f.rod([hx - hr * .55, hy + cy * hr * .8, cz * hr * .8, 1.9 * s], [hx - hr * .75, hy + cy * R, cz * R, 1.9 * s], [255, 214, 58]); } },
      plume: () => { pair((sd, x, y, z) => { const at2 = t2 => [x - 1.5 * s * sin(t2 * 3), y - 10.5 * s * t2, z + sd * 3.4 * s * t2]; f.path([[...at2(0), .9], [...at2(.5), .8], [...at2(1), .7]], acc); for (let i = 1; i < 6; i++) { const b = at2(i / 6), l = 3 * s * (1.1 - i / 6); f.rod([...b, .7], [b[0] - l, b[1] - l * .6, b[2] + sd * .6, .6], acc).rod([...b, .7], [b[0] + l, b[1] - l * .6, b[2] + sd * .6, .6], acc); } f.rod([x - 1, y + 1, z * 1.1, 1.8 * s], [x - 1.6, y - 3.4 * s, z * 1.3, .9], base, skin); }); },
      crest: () => { for (let i = 0; i < 5; i++) { const q = -Math.PI * (.42 + i * .1), l = (octo ? 6 : 9) * s, e = [X - 1 + cos(q) * l, Y + 1 + sin(q) * l + w * .3, (i - 2) * .7]; f.rod([X - 1, Y + 1, 0, .9], [...e, .8], octo ? belly : [30, 96, 210]).ball([...e, 1.7 * s], octo ? base : [60, 210, 200]); } if (!octo) sides.forEach(sd => f.ball([hx - hr * .2, hy - hr * .75, sd * hr * .65, 2.1 * s], base, skin)); } };
    (H[P.ears] || H.nub)(); }

  /* mouth */
  { const t = at('mouth'), s = big('mouth') * clamp(hr / 4.6, .75, 1.5), x = hx + hr * .82, y = hy + t.v * hr * .9, op = open, tooth = [255, 252, 238]; f.pin('mouth', [x + 2.4 * s, y + 1, 0]);
    const snout = (l, r, c = base) => f.rod([hx + hr * .3, y, 0, r * 1.15], [x + l, y + .2, 0, r * .85], c, { m: 'skin', k: 'x', g: 1 }); const nose = l => f.mark([x + l, y - 1.2 * s, 0], [1, -.1, .4], s * scale > 1.9 ? ['KK', 'KK'] : dir === 2 ? ['K'] : ['KK'], { min: 0, tol: 4 });
    const pair = (X, dy, z, r, l) => sides.forEach(sd => f.line([x + X * s, y + dy * s, sd * z * s], [x + X * s, y + (dy + l) * s, sd * z * s], tooth));
    if (op > .7 && P.mouth !== 'beak' && P.mouth !== 'sieve') f.rod([x - hr * .3, y + 1.6 * s, 0, 1.4 * s], [x + 1.6 * s, y + (1.2 + op * .5) * s, 0, (.7 + op * .35) * s], [120, 24, 48], E).rod([x - hr * .4, y + (1.8 + op) * s, 0, 1.4 * s], [x + 1.4 * s, y + (1.9 + op * 1.1) * s, 0, 1 * s], belly);
    const M = { none: () => { const n = []; for (let i = -3; i <= 3; i++) { const q = i * .21; n.push([hx + cos(q) * (hr + .4), hy + hr * (.52 - i * i * .02) + (i ? 0 : op), sin(q) * (hr + .4), .8]); } n.slice(1).forEach((q, i) => f.line(n[i], q, [70, 8, 34], { tol: 1.6, on: 1 })); },
      molar: () => { const m = lv('mouth'); snout(.6 * s, 2.5 * s, belly); nose(2.6 * s); f.line([x + 2.2 * s, y + 1.1 * s, -1.2 * s], [x + 2.2 * s, y + 1.1 * s, 1.2 * s], [150, 70, 84], { on: 1, tol: 3 }); /* a square block, so it never reads as fangs */
        if (m >= 1) for (let k = 0; k < (m >= 3 ? 2 : 1); k++) f.line([x - .2 * s, y + (2.4 + k * .8) * s + op * .5, -1.3 * s], [x + 2.1 * s, y + (2.4 + k * .8) * s + op * .5, 1.3 * s], tooth, { tol: 5 }); },
      fang: () => { snout(2.6 * s, 2 * s, belly); nose(4.2 * s); sides.forEach(sd => f.line([x - .6 * s, y + 1.3 * s, sd * 2 * s], [x + 3 * s, y + 1.3 * s, sd * 1.7 * s], [70, 8, 34], { tol: 3 })); pair(2.4, 1.9, 1.4, .9, 1.3 + Math.min(4, lv('mouth')) * .8 + op); if (lv('mouth') >= 3) pair(.4, 1.9, 1.9, .9, 1.6); },
      mixed: () => { snout(1.6 * s, 2.3 * s, belly); nose(3.3 * s); f.rod([x - .6 * s, y + 1.9 * s, 0, 1.7 * s], [x + 1.6 * s, y + 2.3 * s + op, 0, 1.4 * s], base, skin).line([x + 2.2 * s, y + 1.7 * s, -1.4 * s], [x + 2.2 * s, y + 1.7 * s, 1.4 * s], [70, 8, 34], { tol: 3 }); sides.forEach(sd => f.line([x + 2.2 * s, y + 1.9 * s + op, sd * 1.7 * s], [x + 2.2 * s, y + (.7 - Math.min(4, lv('mouth')) * .5) * s + op, sd * 1.7 * s], tooth, { tol: 4 })); },
      beak: () => { const bc = mixc([250, 176, 52], acc, .12); f.path([[x - 1, y - .4, 0, 2.4 * s], [x + 2.8 * s, y, 0, 1.7 * s], [x + 5 * s, y + 2 * s, 0, .8], ...(lv('mouth') >= 1 ? [[x + 5.2 * s, y + 4.4 * s, 0, .7]] : [])], bc, { tip: mixc(bc, [90, 40, 30], .5) }).rod([x - 1, y + 1.7 * s, 0, 1.3 * s], [x + 2.4 * s, y + 2.2 * s + op, 0, .9], mixc(bc, [80, 30, 40], .4)); },
      tusk: () => { snout(2 * s, 2.9 * s, belly); P.trunk || nose(4.4 * s); sides.forEach(sd => f.path([[x + .2 * s, y + 1.8 * s, sd * 2.4 * s, 1.1 * s], [x + 3.4 * s, y + 3 * s, sd * 3.4 * s, 1 * s], [x + 6 * s, y + .4 * s, sd * 3.4 * s, .8], ...(lv('mouth') >= 1 ? [[x + 5.4 * s, y - 2.6 * s, sd * 3.2 * s, .7]] : [])], [255, 248, 226], { tip: trim('mouth', [255, 248, 226]) })); if (P.trunk) f.path([[x + 1 * s, y - .6 * s, 0, 2.3 * s], [x + 4 * s, y + 2.4 * s, S * .5, 1.9 * s], [x + 4.4 * s, y + 6 * s, S, 1.6 * s], [x + 6.6 * s, y + 8.4 * s, S * 1.4, 1.5 * s]], base); },
      saber: () => { snout(2.8 * s, 2.8 * s, belly); nose(5.2 * s); sides.forEach(sd => f.path([[x + 2.4 * s, y + .8 * s, sd * 1.6 * s, 1.2 * s], [x + 2.6 * s, y + 4 * s, sd * 1.7 * s, 1 * s], [x + 1.6 * s, y + 7 * s, sd * 1.6 * s, .65]], tooth)); },
      sieve: () => { snout(1 * s, 2 * s); f.path([[x + 1, y, 0, 1.2 * s], [x + 5 * s, y + 1.4 * s, 0, .95 * s], [x + 8.5 * s, y + 4 * s, 0, .7]], acc, { tip: [150, 255, 120] }).ball([x + 8.4 * s, y + 4.8 * s, 0, 1], [150, 255, 120], { glow: .7 }); } };
    (M[P.mouth] || M.molar)();
    if (P.feat === 'snoot') f.rod([x + 2.4 * s, y - .8 * s, 0, 3 * s], [x + 4.6 * s, y - 1 * s, 0, 3.5 * s], [255, 138, 160], { flat: .5 }).mark([x + 6.4 * s, y - 1 * s, 0], [1, 0, .3], ['K.K', 'K.K'], { min: 0, tol: 6 });
    if (P.feat === 'posy') { for (const e of [-1, 0, 1]) f.rod([x + 1.4 * s, y + 1 * s, 0, 1.1], [x + (3 + Math.abs(e)) * s, y + (.4 + e * 2.4) * s, e * 4.4, 1.3], [96, 176, 72]); f.ball([x + 4.4 * s, y - 2.6 * s, 3.6, 2.7], [255, 214, 64]).ball([x + 3.6 * s, y - .8 * s, -3.6, 2.4], [240, 96, 150]).ball([x + 5.4 * s, y - 2.6 * s, 4.6, 1.2], [226, 110, 40]); } }

  const shut = pose.blink || a === 'rest' || a === 'hurt' && p > .6, pain = a === 'hurt' && !shut, look1 = { 0: -.75, 1: -.3, 7: -1.3 }[dir] || 0;
  /* eyes: small pictures, always crisp, placed on the head and turned with it */
  { const t = at('eyes'), eye = sd => { const q = surf(B, t.u, t.v + (third ? .34 : .12), sd * (apple ? .72 : 1), .92); return apple || t.u > 3.9 ? q : lift(q, sd); }, third = P.eyes === 'third', e0 = eye(1); f.pin('eyes', e0); const s = big('eyes') * clamp(hr / 6, .85, 1.5) * scale, lid = mixc(base, [40, 10, 30], .55);
    const [k, r0, inks, o] = { bead: ['bead', 1.7], wide: ['round', 2.3, { Y: [255, 226, 92] }, { glow: 1 }], hunter: ['slant', 1.9, { Y: [255, 206, 66], L: deep }], comp: ['comp', 2.3, { R: mixc(acc, [255, 60, 90], .6), P: [255, 200, 190] }], third: ['bead', 1.35], human: ['human', apple ? 3 : 2.2, { I: [64, 140, 220], L: lid }] }[P.eyes] || ['bead', 1.7];
    const set = EYE[k], d = clamp(Math.round(r0 * s), 2, 5), map = set[Math.min(set.length - 1, d - 2)];
    if (third && disc) { const n = [cos(look1), -.25, -sin(look1)]; f.mark([hx + n[0] * hr * .7, hy - 2.6, n[2] * hr * .7], n, shut ? ['KKKKK'] : pain ? ['KK...', '..KK.', 'KK...'] : ['.CCC.', 'CCWKC', 'CCKKC', 'CCKKC', '.CCC.'], { ink: { C: [120, 255, 230] }, glow: 1, min: .1 }); }
    else sides.forEach(sd => { const q = eye(sd), m = shut ? ['K'.repeat(map[0].length)] : pain ? (d < 4 ? ['K..', '.KK', 'K..'] : ['KK..', '..KK', 'KK..']) : map; f.mark(q, q[4], m, { ink: inks || {}, flip: dir === 2 && sd < 0, pair: dir === 2 && t.u > 3 ? sd : 0, gap: Math.max(1, Math.round((t.u > 3 ? hr : 5) * scale * .13)), dx: dir === 2 ? [0, 0] : dir === 1 ? (sd > 0 ? [-1, 1] : [-1, 0]) : [-3, 1], ...(shut || pain ? {} : o) }); });
    if (third && !disc) f.mark([hx + hr * .45, hy - hr * .95, 0], [.6, -.6, .3], d > 3 ? ['.CC.', 'CWKC', 'CKKC', '.CC.'] : ['CC', 'CC'], { ink: { C: [120, 255, 230] }, glow: 1, min: -.2 }); }
  if (look) f.spin(h0, h1, look, hx - hr * .2);

  /* arms */
  if (!(P.arms === 'fore' && !biped && lv('arms') < 1) && P.arms !== 'none') sides.forEach(sd => {
    const t = at('arms'), s = big('arms'), q = surf(B, t.u, t.v, sd, .8), [x, y, z, r] = q, sw = sin(p * TAU + (sd > 0 ? 0 : 2)) * .6, g = 20 + (sd > 0 ? 1 : 0); if (sd > 0) f.pin('arms', [x + 2.5 * s, y + 2 * s, z]);
    if (P.arms === 'claw') { const e = [x + 5 * s, y + 3.4 * s + sw, z + sd * .8, 1.6 * s]; f.rod([x, y, z, 2 * s], e, base, { ...skin, g }); for (const d of [-1.1, 1.1]) if (s * scale > 1.5) f.rod([e[0] + 1.6 * s, e[1] + .3 * s, e[2] + d * 1.3, 1.1 * s], [e[0] + 3.4 * s, e[1] + 2.6 * s, e[2] + d * 1.3, .7], trim('arms', [255, 250, 236])); else f.line([e[0] + 1.8 * s, e[1] + .4 * s + d * .5, e[2] + d], [e[0] + 3 * s, e[1] + 2.6 * s + d * .5, e[2] + d], trim('arms', [255, 250, 236]), { tol: 3 }); }
    else if (P.arms === 'spade') { const e = [x + 4 * s, y + 3.6 * s + sw, z + sd * 1.2, 1.7 * s]; f.rod([x, y, z, 2 * s], e, base, { ...skin, g }).rod([e[0], e[1], e[2], 1.6 * s], [e[0] + 3.4 * s, e[1] + 2 * s, e[2] + sd, 2.6 * s], horn, { tip: trim('arms', horn) }); }
    else if (P.arms === 'wing') { const air = a === 'air', fl = air ? .32 + S * .68 : 0, ty = y - r * .5, l = (air ? 19 : 13) * s; for (let i = 0; i < 7; i++) { const u = i / 6, L2 = l * (1 - u * .3), e = air ? [x - (5 + u * 12) * s, ty - sin(fl + .15) * L2 * (1 - u * .5), z + sd * cos(fl) * L2 * (1 - u * .55)] : [x - (9 - u * 1.5) * s - 3, ty + (u * 7 - 1) * s, z + sd * (1.8 + u * .8)]; f.rod([x + 1 - u * 5 * s, ty + (air ? 0 : u * 2), z + sd * .6, 1.9 * s], [...e, 1.5 * s], i % 2 ? base : mixc(base, acc, .28), { tip: i % 2 ? acc : trim('arms', acc) }); } if (air) f.rod([x + 1, ty, z, 2.2 * s], [x - 1 * s, ty - sin(fl + .15) * l * .7, z + sd * cos(fl) * l * .7, 1.5 * s], base); }
    else if (P.arms === 'moth' && a !== 'air') { const [bx, by, br] = spine(B, 1.7), luna = [160, 236, 190], o = { g: 50 + g }, W = (u, v, d) => [bx + br * .7 - u * 12 * s, by - br * .75 + v * 6 * s + S * .3, sd * (br * (.66 + v * .3) + d)]; f.rod([...W(0, 0, 0), 2.4 * s], [...W(.6, .3, 1), 4.6 * s], luna, o).rod([...W(.6, .3, 1), 4.6 * s], [...W(1.05, .6, 1.4), 2.2 * s], luna, o).rod([...W(1.05, .6, 1.4), 1.8 * s], [...W(1.4, 1.2, 1.4), 1 * s], trim('arms', [214, 130, 190])); const e = W(.58, .3, 1); f.ball([e[0], e[1], e[2] + sd * 3.6 * s, 2.5 * s], [255, 226, 120]).ball([e[0], e[1], e[2] + sd * 5.6 * s, 1.3 * s], [70, 30, 90]); }
    else if (P.arms === 'moth') { const air = a === 'air', fl = air ? .5 + S * .7 : 1.12 + S * .06, ty = y - r * .6, luna = [160, 236, 190], rim = [214, 130, 190], pt = (fx, l) => [x - 2 + fx * s, ty - sin(fl) * l * s, z * .5 + sd * cos(fl) * l * s], A1 = pt(1.5, 13), A2 = pt(-7, 12), o = { g: 24 + g }; f.rod([x - 1, ty, z * .5, 2 * s], [...A1, 4.2 * s], luna, o).rod([x - 3, ty, z * .5, 2 * s], [...A2, 4.2 * s], luna, o).path([[...pt(-7, 7), 3.4 * s], [...pt(-13, 3), 2.2 * s], [...pt(-18, -1), 1]], luna, { tip: trim('arms', rim) }); for (const e of [A1, A2]) for (const d of sides) f.ball([e[0], e[1] + d * sin(fl) * .1, e[2] + d * 3.2 * s, 2 * s], [255, 226, 120]).ball([e[0], e[1], e[2] + d * 4.6 * s, 1.1 * s], [70, 30, 90]); f.rod([x + 1, ty - 1, z * .5, 1.1], [A1[0] + 3.6 * s, A1[1] - 1 * s, A1[2], 1.1], rim); }
    else if (P.arms === 'scythe') { const o = { g: 30 + g }, zz = z + sd * 3 * s, h = [x + 4 * s, y - 2.6 * s + sw, zz]; f.rod([x, y, z, 1.8 * s], [x + 1.4 * s, y + 2.2 * s, zz, 1.6 * s], base, { ...skin, g }).rod([x + 1.4 * s, y + 2.2 * s, zz, 1.6 * s], [...h, 1.6 * s], base, { ...skin, g }).path([[...h, 1.5 * s], [h[0] + 4 * s, h[1] - 1.4 * s, zz, 2 * s], [h[0] + 7.6 * s, h[1] + 1.2 * s, zz, 1.7 * s], [h[0] + 9 * s, h[1] + 5.6 * s, zz, .8]], acc, { ...o, tip: trim('arms', mixc(acc, WHITE, .55)) }); }
    else if (P.arms === 'pincer') { const c = apple ? mixc(base, [255, 150, 120], .3) : P.skin === 'plate' ? mixc(base, [255, 170, 90], .4) : acc, o = { g }, op = 1 + S;
      if (apple) { const el = [x + 1, y, z + sd * 6 * s, 2.2 * s], h = [x + 2 * s, y - 8 * s + sw, z + sd * 8.5 * s, 4.2 * s], F = (dx, dy, r2) => [h[0], h[1] - dx * 1.25 * s, h[2] - sd * dy * 1.25 * s, r2 * 1.2]; f.rod([x, y, z, 1.9 * s], el, c, o).rod(el, [h[0], h[1], h[2], 1.9 * s], c, o).ball(h, c, o).path([F(1.4, -2, 2.2 * s), F(5, -3.4 - op * .5, 1.7 * s), F(7.6, -1.2 - op * .4, .8)], c, { tip: BONE }).path([F(1.4, 1.4, 1.8 * s), F(4.8, 1.9 + op * .2, 1.4 * s), F(7, .6, .8)], c, { tip: BONE }); }
      /* a fist low in front of the chest, and two fat fingers with daylight between */
      else { const h = [x + 7.5 * s, y + 4 * s + sw, z + sd * 3.4 * s, 2.7 * s]; f.rod([x, y, z, 1.6 * s], [x + 3 * s, y + 4.4 * s, z + sd * 2.6 * s, 1.5 * s], base, { ...skin, g }).rod([x + 3 * s, y + 4.4 * s, z + sd * 2.6 * s, 1.5 * s], [h[0], h[1], h[2], 1.6 * s], base, { ...skin, g }).ball(h, c, o).path([[h[0] + 1 * s, h[1] - 2.2 * s, h[2], 1.8 * s], [h[0] + 4.4 * s, h[1] - (3.6 + op * .5) * s, h[2], 1.7 * s], [h[0] + 7 * s, h[1] - (2 + op * .5) * s, h[2], 1]], c, { ...o, tip: trim('arms', c) }).path([[h[0] + 1.4 * s, h[1] + 1.6 * s, h[2], 1.4 * s], [h[0] + 4.6 * s, h[1] + 2.2 * s, h[2], 1.2 * s], [h[0] + 6.4 * s, h[1] + 1.4 * s, h[2], .9]], c, o); } }
    else { const e = [x + 3 * s, y + 3 * s + sw, z + sd * .6, 1.35 * s]; f.rod([x, y, z, 1.8 * s], e, base, { ...skin, g }).ball([e[0] + .6, e[1] + .5, e[2], (lv('arms') >= 1 ? 2.1 : 1.5) * s], trim('arms', belly)); }
  });

  B.n.forEach((n, i) => f.pin('n' + i, [n[0], n[1] + n[2] * (i === 3 ? .8 : -.9), 0]));
  const yaw = opt.yaw ?? (apple && !dir ? .8 : YAW[dir]); /* crabs go sideways, so the face stays with us */
  f.turn(yaw, TILT, RISE[dir]);
  const pins = Object.fromEntries(f.q.filter(q => q.name).map(q => [q.name, [q.x1, q.y1]])); if (opt.pins) return pins;
  /* the palette is chosen once per species, so it never flickers as the animal turns */
  const tox = Math.max(0, (G.toxin || 0) - 5), pk = [...Object.values(P).filter(v => typeof v === 'string'), G.c, G.pat, tox, !!G.armor, SLOTK.map(k => lv(k) >= 3 ? 2 : lv(k) >= 1 ? 1 : 0)].join(); if (!opt.pal && !PALS.has(pk)) { if (PALS.size > 300) PALS.clear(); PALS.set(pk, creature(G0, { a: 'idle', p: 0 }, 1.6, { dir: 1, pal: 1 }).pal); }
  const s = cel(f, { skin: skinFn(G, back), scale, depth: opt.depth ?? .08, edge: opt.edge, colors: opt.colors || (G.mix || P.feat || P.tail === 'train' || P.arms === 'moth' || P.ears === 'ram' || SLOTK.some(k => lv(k) >= 1) ? 8 : 6), pal: opt.pal ? null : PALS.get(pk) }); s.ground = ground * scale * cos(TILT); s.geo = { B, ground, pins, yaw }; return s;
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
