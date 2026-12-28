/* Darwin's Room: what a great animal does to the place it comes to. great.js draws it; this is everything around it: its shadow runs over the small ones the turn before,
   the ground shakes under its steps, trees lean and draw aside, the light goes to it, the sea makes room, and tracks stay behind for two turns.
   scene.js asks for: AWE.tick every step, AWE.part(scene, frame) how far a tree in the frame gives way, AWE.lean the wind of it, AWE.swell the sea, AWE.back on the ground, AWE.star its own light */
(() => {
const { sin, cos, abs, min, max, round, floor, PI } = Math, cl = (v, a = 0, b = 1) => min(b, max(a, v)), ease = u => u * u * (3 - 2 * u), ink = '#140a2c';
const LIGHT = { forest: '#ffc070', city: '#fff0b0', desert: '#8ae0ff', beach: '#7affd0', mountain: '#90f0ff' }, DUST = { forest: ['#f08a34', '#ffb63e', '#8ec048'], city: ['#fff6c0', '#9ae8ff', '#ffffff'], desert: ['#f4c890', '#d89058', '#ffe6b8'], beach: ['#ffffff', '#a8e4f4', '#5ab0d8'], mountain: ['#6affb4', '#66e0f0', '#b48cff'] };
/* its shape in one dark colour, for the shadow */
const cast = new Map(), shade = (id, flip) => { const k = id + flip; if (!cast.has(k)) { const [w, h, x, y] = GREAT.DRAW[id].size, p = new GREAT.Hand(w, h, x, y, 1); p.far = true; GREAT.DRAW[id].draw(p, { w: .25, g: 0, t: 0 }); cast.set(k, p.bake(flip, ink)); } return cast.get(k); };
const free = S => S.agents.filter(a => S.free(a) && !(a.lift > 6));
/* one step of something heavy: v 0 .. 1 */
function step(S, g, v, x = g.x) { S.onSound('step'); if (S.calm) return; S.shake = max(S.shake || 0, 1.5 + v * 3.5); S.gust9 = { t: S.t, v, s: g.side }; S.jump(free(S), v > .6 ? 9 : 3); const c = DUST[g.id]; for (let i = 0; i < 8 + v * 16; i++) S.bit(x * S.W + (Math.random() - .5) * 90, S.yOf(.04) - Math.random() * 6, (Math.random() - .5) * 90, -24 - Math.random() * 60, c[i % 3], S.yOf(.05 + Math.random() * .12), .8, 0, i % 3 ? 2 : 4); }
const on = {
  sign(S, g) { const l = free(S); S.after(.35, () => { for (const a of l) if (S.free(a)) { a.dir = g.side > 0 ? 7 : 5; a.wait = max(a.wait || 0, 1.6); } const y = S.herd()[0]; if (y && !S.calm) S.mark(y, 'alert', 1); }); for (const t of [.25, .85, 1.45]) S.after(t, () => S.star9 === g && g.ph === 'sign' && step(S, g, .15)); },
  come(S, g) { const id = g.id; if (!S.calm) { S.dark = S.darkTo = id === 'mountain' ? .3 : .5; S.after(.55, () => { S.darkTo = 0; S.blaze(.14); }); } if (id === 'forest' || id === 'desert') [[.12, .5], [.42, .7], [.74, 1]].forEach(([t, v]) => S.after(t, () => S.star9 === g && step(S, g, v, g.x - g.side * (.8 - t) * .5))); else S.after(id === 'city' ? .55 : .3, () => S.star9 === g && id !== 'mountain' && step(S, g, .8)); },
  act(S, g) { if (g.id === 'beach') S.after(.47, () => { S.sea9 = S.t; S.blaze(.2); }); },
  go(S, g) { S.after(.1, () => !S.calm && g.id !== 'mountain' && step(S, g, .6)); if (S.S) S.left9 = { id: g.id, x: g.x, s: g.side, t: S.t, turn: S.S.turn }; const o = free(S).filter(a => a.kind === 'you'); S.after(.5, () => { for (const a of o) if (S.free(a)) { a.dir = g.side > 0 ? 7 : 5; a.wait = max(a.wait || 0, 1.2); } }); } };
function tick(S, dt) {
  const g = S.star9; if (S.left9 && (!S.S || S.S.turn - S.left9.turn > 2 || S.S.turn < S.left9.turn)) S.left9 = null;
  if (g && S.S && !S.S.show0 && g.awe !== g.ph) { g.awe = g.ph; if (g.ph === 'sign') g.t9 = S.t; on[g.ph]?.(S, g); }
  /* the light goes out for a breath before it is here, and comes back with it */

  const to = g && !S.hero && !S.S?.show0 && (g.ph === 'come' || g.ph === 'act') ? 1 : 0, was = S.awe || 0; S.awe = S.calm ? to : cl(was + (to > was ? dt * 1.9 : -dt * 1.1) * (to === was ? 0 : 1)); if (to > was ? S.awe > to : S.awe < to) S.awe = to;
}
const gust = (S, x) => { const q = S.gust9; if (!q || S.calm) return 0; const u = (S.t - q.t) / .7; return u < 0 || u > 1 ? 0 : -q.s * q.v * 9 * sin(u * PI) * (1 - u * .4) + sin(u * 18 + x) * q.v; };
/* what stands in the frame gives way, each to its own side; stone and lamps do not */
const part = (S, f) => f.stiff || !S.awe ? 0 : (f.x > .5 ? 1 : -1) * ease(S.awe) * S.W * .15;
/* the sea draws back before the wreck, and comes in all at once when it strikes */
const swell = S => { const u = S.sea9 ? (S.t - S.sea9) / 1.7 : 9, a = S.star9?.id !== 'beach' ? 0 : S.star9.ph === 'sign' ? .7 * cl((S.t - (S.star9.t9 || 0)) / 1.2) : max(.7, S.awe || 0); if (S.calm) return 0; return u >= 0 && u < 1 ? 46 * sin(PI * min(1, u * 1.25) ** .6) * (1 - u) : -9 * ease(a); };
const hoof = (A, id, x, y, k, f) => { const p = (dx, dy, w, h, c = ink) => { A.fillStyle = c; A.fillRect(round((x + dx * k * f) / 2) * 2, round((y + dy * k) / 2) * 2, max(2, round(w * k / 2) * 2), max(2, round(h * k / 2) * 2)); }; if (id === 'forest') { p(-9, -2, 8, 6); p(1, -2, 8, 6); p(-7, -5, 6, 4); p(1, -5, 6, 4); p(-6, 5, 4, 2); p(2, 5, 4, 2); } else { p(-10, -4, 20, 8); p(-7, -6, 14, 12); p(-1, -7, 2, 5, '#f0b070'); } };
function back(S, A, G, cam, lights) {
  const g = S.star9, L = S.left9; if (S.hero || S.S?.show0) return;
  /* tracks as wide as one of yours, from where it stood to where it went */
  if (L && (L.id === 'forest' || L.id === 'desert')) { const age = S.S.turn - L.turn; A.globalAlpha = [.5, .5, .34, .2][age] || .2; for (let i = 0; i < 5; i++) { const x = L.x + L.s * (i * .15 - .06); if (S.calm || S.t - L.t > i * .13) hoof(A, L.id, x * S.W - cam, S.yOf(.05 + (i & 1) * .1 + i * .012), 1.15, L.s); } A.globalAlpha = 1; }
  if (L && L.id === 'mountain') for (let i = 0; i < 16; i++) { const x = (i * 61.8 % 100) / 100 * S.W, y = S.yOf(.02 + (i * 37 % 90) / 100), v = S.calm ? 1 : sin(S.t * 1.6 + i * 1.7); if (v < -.2) continue; G.fillStyle = DUST.mountain[i % 3]; const X = round(x / 2) * 2, Y = round(y / 2) * 2; G.fillRect(X, Y, 2, 2); if (v > .5) { G.fillRect(X - 2, Y, 6, 2); G.fillRect(X, Y - 2, 2, 6); } }
  if (L && L.id === 'city' && !S.calm && S.S.turn - L.turn < 2) { const u = S.t - L.t; if (u < 1.6 && S.bits.length < 200) for (let i = 0; i < 2; i++) S.bit(Math.random() * S.W, S.hz - 46 * S.v - Math.random() * 4, (Math.random() - .5) * 60, 10, DUST.city[i], S.yOf(Math.random() * .2), .5, 1, 2); }
  if (!g) return;
  /* the turn before: the shadow of all of it runs over the ground, and over them */
  if (g.ph === 'sign' && g.t9 !== undefined && g.id !== 'beach' /* the sea has a colour of its own that nothing may tint: there the water draws back instead */) { const T = 2.1, u = S.calm ? .5 : (S.t - g.t9) / T; if (u >= 0 && u <= 1) { const s = shade(g.id, g.side < 0), k = 1.35, h = (S.H - S.hz) * .92 / s.h, x = (g.side > 0 ? -.55 + 2.1 * u : 1.55 - 2.1 * u) * S.W - cam; A.save(); A.imageSmoothingEnabled = false; A.globalAlpha = S.calm ? .34 : .6 * min(1, sin(u * PI) * 3); A.beginPath(); A.rect(0, S.hz + 4, S.W, S.H); A.clip(); A.setTransform(k, 0, -g.side * .3, -h, x - s.ox * k, S.hz + s.oy * h + (S.calm ? 0 : abs(sin(u * T * 5)) * 4)); A.drawImage(s.a, 0, 0); A.restore(); } }
  if (S.awe > .05 && g.ph !== 'sign' && g.id !== 'mountain') { const X = round((g.x * S.W - cam) / 4) * 4, Y = S.yOf(g.d) - 52 * g.k; A.fillStyle = LIGHT[g.id]; A.globalAlpha = .2; [.62, .47, .33].forEach((r, i) => { const R = S.W * r * ease(S.awe) + (S.calm ? 0 : round(sin(S.t * 1.4 + i)) * 4); for (let y = -R; y < R; y += 4) { if (Y + y > S.hz + (g.id === 'beach' ? -10 : 2)) break; const w = round(Math.sqrt(R * R - y * y) / 4) * 4; A.fillRect(X - w, round((Y + y) / 4) * 4, w * 2, 4); } }); A.globalAlpha = 1; }
  if (S.awe > .05 && g.ph !== 'sign') { const X = g.x * S.W - cam; lights.unshift([X, S.hz - 20, S.W * .42, LIGHT[g.id], 1.1 * S.awe], [X, S.yOf(.25), S.W * .34, LIGHT[g.id], .7 * S.awe]); }
}
/* an apex hunter comes in larger than life, and goes back to its own size once it has been seen */
function king(S, a) { a.huge = 1.6; S.after(4.2, () => [1.4, 1.2, 0].forEach((z, i) => S.after(i * .14, () => { a.huge = z; }))); }
const thud = (S, x, side) => { if (S.calm || S.soft) return; S.gust9 = { t: S.t, v: .8, s: side }; };
/* on a low stage the sky ends behind the boxes at the top: what flies there flies lower, so that its face is seen */
const low = S => { const y = round(60 / S.css) + 66; return S.star9?.id !== 'mountain' || S.hz >= y ? S : Object.create(S, { hz: { value: y } }); };
globalThis.AWE = { low, king, thud, tick, part, lean: gust, swell, back, reset(S) { S.awe = 0; S.left9 = S.gust9 = S.sea9 = null; } };
})();
