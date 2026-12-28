/* The lower half is the ground under the stage: turf hangs over its edge, old stones lie in it, and all that can be pressed is a block cut from it. One tone a land, cells of 3 px. */
globalThis.SLAB = (() => {
  const LAND = { /* the lit edge, the cap, its shade; the foot of a block; a stone in the ground */
    forest: ['#a6dc62', '#58a83e', '#2f7038', '#33211c', '#143029'], desert: ['#ffe0a0', '#eeb060', '#b8683c', '#4a2320', '#351e27'], beach: ['#ffffff', '#a8ecec', '#4cb4c8', '#10364c', '#102d44'],
    city: ['#ffd0f0', '#f070b0', '#8a3c8c', '#2a2150', '#231e46'], mountain: ['#ffffff', '#dce8ff', '#8fa8ea', '#2d3142', '#1c2748'] };
  /* what hangs over a card says how rare it is: ice, honey, slime, gold. A common one wears the turf of the land */
  const RARE = { rare: ['#e4f6ff', '#6cc6ff', '#3a74c0'], epic: ['#fff2b8', '#ffb03a', '#b0601c'], odd: ['#d4fff2', '#8af0d0', '#8a5ce0'], form: ['#fffbe0', '#ffe066', '#e0902c'] };
  const DRIP = [[0, 5, 1], [5, 4, 2], [9, 7, 1], [16, 3, 2], [19, 6, 1], [25, 8, 1], [33, 4, 2], [37, 5, 1], [42, 6, 1]], KERB = [[0, 48, 1]], ROCK = [[4, 18, 12, 6], [60, 9, 9, 5], [82, 34, 13, 7], [30, 44, 10, 5], [8, 60, 8, 5], [66, 58, 14, 6]];
  const tile = (w, h, f) => { const c = ART.canvas(w * 3, h * 3), g = c.getContext('2d'); f((x, y, W, H, k) => { g.fillStyle = k; g.fillRect(x * 3, y * 3, W * 3, H * 3); }); return `url(${c.toDataURL()})`; };
  const lid = (D, [lit, cap, shade]) => tile(48, 4, p => { for (const [x, w, d] of D) { p(x, 1, w, d - 1, cap); p(x, d, w, 1, shade); } p(0, 0, 48, 1, cap); for (const [x, w, d] of D) if (d < 2) p(x, 0, w, 1, lit); });
  const cut = new Map(), make = id => { const [lit, cap, shade, foot, rock] = LAND[id], D = id === 'city' ? KERB : DRIP; return {
    cap: lid(D, LAND[id]), ...Object.fromEntries(Object.entries(RARE).map(([k, c]) => ['cap-' + k, lid(DRIP, c)])),
    foot: tile(48, 3, p => { p(0, 1, 48, 2, foot); for (const [x, w] of [[6, 3], [21, 5], [37, 2]]) p(x, 0, w, 1, foot); }),
    turf: tile(48, 6, p => { for (const [x, w, d] of D) { p(x, 0, w, d + 2, cap); p(x, d + 2, w, 1, shade); } p(0, 0, 48, 1, lit); }),
    deep: tile(96, 72, p => { for (const [x, y, w, h] of ROCK) { p(x + 1, y, w - 2, h, rock); p(x, y + 1, w, h - 2, rock); } }) }; };
  /* what a pressed block throws up, one way a choice: crumbs from a bite, hearts, leaves closing over it, clods from running feet. It moves by itself, however busy the page is */
  const TREAD = { /* from where on the block, how far, how high, when; what it is made of */
    feed: [[30, 14, -26, 34, 0, 'r'], [40, 20, 18, 46, 0, 'c'], [48, 12, 44, 30, 0, 'r'], [22, 26, -40, 20, 30, 'c'], [44, 26, 62, 22, 30, 'l'], [36, 10, 4, 56, 60, 'r']],
    breed: [[14, 4, -8, 44, 0, 'h'], [36, 0, 6, 62, 90, 'h'], [56, 8, 16, 40, 180, 'h']],
    hide: [[8, -40, 6, -44, 0, 'l'], [30, -56, -4, -56, 30, 'c'], [52, -44, 6, -46, 0, 's'], [76, -52, -6, -52, 60, 'l'], [104, -46, 6, -46, 30, 'c'], [134, -54, -4, -54, 70, 's']],
    roam: [[40, 6, -46, 22, 0, 'c'], [34, 8, -62, 12, 0, 's'], [44, 4, -30, 34, 30, 'l'], [84, 6, -46, 22, 130, 'c'], [78, 8, -62, 12, 130, 's'], [88, 4, -30, 34, 160, 'l']] };
  const tread = (e, a, id, heart) => { const b = e.getBoundingClientRect(), [lit, cap, shade] = LAND[id] || LAND.forest, C = { l: lit, c: cap, s: shade, r: id === 'mountain' ? '#ffd25e' : '#ff5a5a' }, box = document.body.appendChild(Object.assign(document.createElement('div'), { className: 'clods' })); let left = 0;
    for (const [x, y, dx, up, wait, k] of TREAD[a] || []) { const i = box.appendChild(k === 'h' ? Object.assign(new Image(), { src: heart, width: 28, height: 26 }) : document.createElement('i')); i.style.cssText += `left:${Math.round(b.left + x)}px;top:${Math.round(b.top + y)}px;${k === 'h' ? '' : `background:${C[k]};`}`; const at = (u, v, o = 1) => ({ transform: `translate(${Math.round(u / 3) * 3}px,${Math.round(v / 3) * 3}px)`, opacity: o, easing: 'steps(3, jump-start)' });
      left++; const m = i.animate(a === 'breed' ? [at(0, 0), at(dx, -up * .7), at(dx, -up), at(dx, -up - 6, 0)] : a === 'hide' ? [at(0, 0), at(dx * 3, -up * .5), at(dx, -up), at(dx, -up, 0)] : [at(0, 0), at(dx * .5, -up), at(dx * .85, -up * .5), at(dx, 24, 0)], { duration: 380, delay: wait, fill: 'both' }); m.onfinish = m.oncancel = () => --left || box.remove(); } };
  return { tread, wear(id) { if (!LAND[id]) id = 'forest'; if (!cut.has(id)) cut.set(id, make(id)); for (const [k, v] of Object.entries(cut.get(id))) document.documentElement.style.setProperty('--' + k, v); } };
})();
