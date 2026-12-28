/* The lower half is the ground under the stage: turf hangs over its edge, old stones lie in it, and all that can be pressed is a block cut from it. One tone a land, cells of 3 px. */
globalThis.SLAB = (() => {
  const LAND = { /* the lit edge, the cap, its shade; the foot of a block; a stone in the ground */
    forest: ['#a6dc62', '#58a83e', '#2f7038', '#33211c', '#143029'], desert: ['#ffe0a0', '#eeb060', '#b8683c', '#4a2320', '#351e27'], beach: ['#ffffff', '#a8ecec', '#4cb4c8', '#10364c', '#102d44'],
    city: ['#ffd0f0', '#f070b0', '#8a3c8c', '#2a2150', '#231e46'], mountain: ['#ffffff', '#dce8ff', '#8fa8ea', '#262f58', '#1c2748'] };
  const DRIP = [[0, 5, 1], [5, 4, 2], [9, 7, 1], [16, 3, 2], [19, 6, 1], [25, 8, 1], [33, 4, 2], [37, 5, 1], [42, 6, 1]], KERB = [[0, 48, 1]], ROCK = [[4, 18, 12, 6], [60, 9, 9, 5], [82, 34, 13, 7], [30, 44, 10, 5], [8, 60, 8, 5], [66, 58, 14, 6]];
  const tile = (w, h, f) => { const c = ART.canvas(w * 3, h * 3), g = c.getContext('2d'); f((x, y, W, H, k) => { g.fillStyle = k; g.fillRect(x * 3, y * 3, W * 3, H * 3); }); return `url(${c.toDataURL()})`; };
  const cut = new Map(), make = id => { const [lit, cap, shade, foot, rock] = LAND[id], D = id === 'city' ? KERB : DRIP; return {
    cap: tile(48, 4, p => { for (const [x, w, d] of D) { p(x, 1, w, d - 1, cap); p(x, d, w, 1, shade); } p(0, 0, 48, 1, cap); for (const [x, w, d] of D) if (d < 2) p(x, 0, w, 1, lit); }),
    foot: tile(48, 3, p => { p(0, 1, 48, 2, foot); for (const [x, w] of [[6, 3], [21, 5], [37, 2]]) p(x, 0, w, 1, foot); }),
    turf: tile(48, 6, p => { for (const [x, w, d] of D) { p(x, 0, w, d + 2, cap); p(x, d + 2, w, 1, shade); } p(0, 0, 48, 1, lit); }),
    deep: tile(96, 72, p => { for (const [x, y, w, h] of ROCK) { p(x + 1, y, w - 2, h, rock); p(x, y + 1, w, h - 2, rock); } }) }; };
  return { wear(id) { if (!LAND[id]) id = 'forest'; if (!cut.has(id)) cut.set(id, make(id)); for (const [k, v] of Object.entries(cut.get(id))) document.documentElement.style.setProperty('--' + k, v); } };
})();
