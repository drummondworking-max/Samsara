/* Darwin's Room: the first thing anybody does. Three eggs on the path, the great stag watching over them; the one you tap is you.
   HATCH.open({ scene, stage, panel, form, coats, done(coat) }): form(coat) gives the animal inside. HATCH.close() clears it away. */
(() => {
const INK = '#1a1230', hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)), mix = (a, b, k) => `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * k))})`, W = 38, H = 46;
let live = null;
/* one egg: cut is how far it has cracked (0 to 1), part 'top' or 'low' only that half, eyes a look out of the dark */
const zig = x => 19 + Math.round(Math.abs((x * 1.15 + 3) % 9 - 4.5) * 1.5 - 3.4 + (x >> 3 & 1));
function egg(c, { cut = 0, part, eyes = 0 } = {}) {
  const o = document.createElement('canvas'), g = o.getContext('2d'), A = hex(c[0]), B = hex(c[1]), D = hex(c[2]); o.width = W; o.height = H; const inside = (x, y) => { const v = (y + .5 - 26) / (y < 26 ? 25 : 19), u = (x + .5 - 19) / 18.2; return u * u + v * v < 1; }, dot = (x, y, q) => { g.fillStyle = q; g.fillRect(x, y, 1, 1); };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { if (!inside(x, y) || part === 'top' && y > zig(x) || part === 'low' && y < zig(x)) continue; const rim = !inside(x - 1, y) || !inside(x + 1, y) || !inside(x, y - 1) || !inside(x, y + 1), lit = (x - 13) * .041 + (y - 16) * .038, s = [[11, 14, 4.4], [24, 9, 3], [29, 25, 5], [9, 30, 4], [20, 39, 4.2], [19, 22, 3]].some(([a, b, r]) => Math.hypot(x - a, y - b) < r); let q = s ? mix(A, D, lit > .75 ? .4 : 0) : mix(B, A, lit > .95 ? .55 : lit > .6 ? .28 : 0); if (!s && Math.hypot(x - 14, (y - 8) * .7) < 2.4) q = '#ffffff'; dot(x, y, rim ? INK : q); }
  if (part) for (let x = 1; x < W - 1; x++) { const y = zig(x); if (inside(x, y)) { dot(x, y, INK); if (part === 'low' && inside(x, y + 1)) dot(x, y + 1, '#fff8e8'); } }
  else if (cut) for (let x = 0; x < W * cut; x++) { const y = zig(x); if (!inside(x, y)) continue; dot(x, y, INK); }
  if (eyes) for (let x = 8; x < 31; x++) for (let y = 16 + (x * 5 % 4 >> 1); y < 26 - (x * 7 % 4 >> 1); y++) dot(x, y, '#241838');
  if (eyes) for (const x of [13, 22]) { g.fillStyle = eyes > 1 ? '#241838' : '#ffffff'; g.fillRect(x, 18, 4, 5); if (eyes === 1) { g.fillStyle = INK; g.fillRect(x, 20, 2, 2); } }
  return o;
}
function open(o) {
  const { scene, stage, coats } = o, calm = scene.calm, nest = document.createElement('div'); nest.id = 'nest'; close(); const L = live = { nest, raf: 0, picked: -1 }; stage.append(nest);
  const eggs = coats.map((c, i) => { const b = document.createElement('button'); b.setAttribute('aria-label', `Egg ${i + 1}, ${c.name}`); b.style.setProperty('--i', i); b.append(egg(c.c)); nest.append(b); b.onclick = () => pick(i); return b; });
  const place = () => { const k = scene.css; nest.style.setProperty('--px9', k + 'px'); eggs.forEach((b, i) => { const s = b.firstChild; s.style.width = W * k + 'px'; b.style.left = scene.W * (.5 + (i - 1) * (scene.W < 200 ? .29 : .24)) * k + 'px'; b.style.top = scene.yOf((i === 1 ? .1 : 0) + (scene.H - scene.hz > 150 && scene.H > scene.W ? .56 : .74)) * k + 'px'; }); };
  eggs[1].append(TUTOR.hand()); /* which way to go: under the middle egg, gone with the first tap */
  place(); L.ro = new ResizeObserver(place); L.ro.observe(stage);
  const show = (b, c) => { const old = b.firstChild; c.style.width = c.width * scene.css + 'px'; old.replaceWith(c); };
  function pick(i) {
    if (L.picked >= 0 || L !== live) return; L.picked = i; nest.dataset.on = i; const b = eggs[i], c = coats[i].c, k = scene.css; eggs.forEach(e => { e.disabled = true; }); o.said?.(i); AUDIO.play('tap');
    const cub = (a, p, dir) => ART.creature(o.form(c), { a, p, blink: a === 'blink' }, 2.8, { dir, young: 1 }), R = ART.creature(o.form(c), { a: 'idle', p: 0 }, 1, { dir: 1, young: 1, rig: 1 }), z = 2.8 / 2, h = R.at('n4'), pic = document.createElement('i'); pic.className = 'cub';
    /* the chick is drawn before the shell gives way, so that nothing stutters */
    const P = [cub('startle', .5, 1), cub('idle', 0, 1), cub('hop', .5, 1), cub('idle', .5, 1)], top = egg(c, { part: 'top' }), low = egg(c, { part: 'low' }); const T0 = performance.now(), rate = calm ? 9 : 1; let at = -1;
    const put = s => { const l = s.lit(); l.style.cssText = `width:${s.w * k}px;left:${-s.ox * k}px;top:${-(s.oy + (s.geo?.ground || 0) * z) * k}px`; pic.replaceChildren(l); };
    const acts = [[0, () => b.classList.add('shake')], [.3, () => { show(b, egg(c, { cut: .55 })); AUDIO.play('crack'); }], [.62, () => { show(b, egg(c, { cut: 1 })); AUDIO.play('crack'); }],
      [.9, () => { b.classList.remove('shake'); show(b, low); put(P[0]); b.prepend(pic); top.className = 'cap'; top.style.width = W * k + 'px'; top.style.setProperty('--x', h[0] * z * k + 'px'); top.style.setProperty('--y', -(P[1].oy + (P[1].geo?.ground || 0) * z + 25) * k + 'px'); b.append(top); AUDIO.play('born'); scene.great('forest', 'act', { act: 'roam', n: 2 }); }],
      [1.45, () => { AUDIO.play('thump'); put(P[1]); }], [1.62, () => { b.classList.add('off'); }], /* and its hat has landed */
      [1.8, () => { AUDIO.voice('herb', 1, 'young'); put(P[2]); }], [1.98, () => put(P[1])], [2.2, () => { const n = eggs[i === 1 ? 2 : 1]; show(n, egg(coats[i === 1 ? 2 : 1].c, { cut: 1, eyes: 1 })); }], [2.3, () => put(P[2])], [2.46, () => put(P[3])], [2.6, () => { const n = eggs[i === 1 ? 2 : 1]; show(n, egg(coats[i === 1 ? 2 : 1].c, { cut: 1, eyes: 2 })); }], [2.65, () => o.done(c)]];
    const run = () => { if (L !== live) return; const t = (performance.now() - T0) / 1000 * rate; while (at + 1 < acts.length && t >= acts[at + 1][0]) acts[++at][1](); if (at + 1 < acts.length) L.raf = requestAnimationFrame(run); }; run();
  }
}
function close() { if (!live) return; cancelAnimationFrame(live.raf); live.ro?.disconnect(); live.nest.remove(); live = null; }
globalThis.HATCH = { open, close, egg, get on() { return !!live; }, get picked() { return live ? live.picked : -1; } };
})();
