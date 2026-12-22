/* Darwin's Room: the workbench. Drag the spine to sculpt, drag parts along the body, paint. Shape has consequences. */
(() => {
const { PARTS, SLOTS, FOUNDERS, COATS, TRAITS, DIETS, clash, budget, spent } = DATA, { creature, PLANS, AT, PATS, clamp, canvas, TILT } = ART;
const $ = s => document.querySelector(s), esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const TABS = { body: 'Shape', mouth: 'Teeth', eyes: 'Eyes', ears: 'Ears', legs: 'Legs', arms: 'Arms', skin: 'Skin', tail: 'Tail', paint: 'Paint' };
const PAL = ['#fff4e0', '#b9b4c8', '#5a5672', '#2a2440', '#f0c04a', '#f08a3c', '#d8483c', '#8a2440', '#f08ab0', '#b060c0', '#5a3a90', '#3a5ac0', '#58a8e8', '#58d0c0', '#2a8a78', '#5aa848', '#b8d050', '#8a6040'];
const clone = o => JSON.parse(JSON.stringify(o));

/* What the sculpted shape does. Compared with the body plan you started from. */
function shapeTraits(D) {
  const P = PLANS[D.parts.body], n = D.body.n, vol = a => a.reduce((s, q) => s + q[2] ** 2, 0), len = a => a.slice(1).reduce((s, q, i) => s + Math.hypot(q[0] - a[i][0], q[1] - a[i][1]), 0), avg = a => a.reduce((s, q) => s + q[2], 0) / a.length;
  const bulk = vol(n) / vol(P.n), slim = (len(n) / avg(n)) / (len(P.n) / avg(P.n)), leg = D.body.leg / P.leg, head = n[4][2] / P.n[4][2], t = {}, add = (k, v) => { v = Math.round(v); if (v) t[k] = (t[k] || 0) + v; };
  add('size', clamp((bulk - 1) * 3.2, -2, 3)); add('speed', clamp((slim - 1) * 4, -2, 2)); add('armor', clamp((1 - slim) * 2.5, -1, 1)); add('speed', clamp((leg - 1) * 2.4, -1, 2)); add('stealth', clamp((1 - leg) * 2.2, -2, 1)); add('bite', clamp((head - 1) * 4, -1, 2)); add('stealth', clamp((1 - head) * 3, -1, 1));
  let up = Math.round((bulk - 1) * 2);
  for (const s of ['mouth', 'eyes', 'ears', 'legs', 'arms', 'tail']) { const k = D.at?.[s]?.s ?? 1, main = Object.entries(PARTS[s][D.parts[s]].t).sort((a, b) => b[1] - a[1])[0]?.[0]; if (!main) continue; if (k > 1.22) { add(main, 1); up++; } if (k < .8) { add(main, -1); up--; } }
  return { t, up };
}
const fresh = f => ({ name: f.name, parts: { ...f.parts }, body: clone(PLANS[f.parts.body]), at: {}, c: [...COATS[f.hue].c], pat: f.pat || 'none' });
const genome = D => ({ body: { ...D.body, us: PLANS[D.parts.body].us }, parts: D.parts, at: D.at, c: D.c, pat: D.pat });

/* a part tried on the player's own animal. o (optional): { show, form, armor, toxin } as in a run, before: 1 for the animal as it is now, up: levels to add to the part. slot may be null for the whole animal */
const thumbs = new Map();
function thumb(slot, id, D, o = {}) {
  const swap = slot && !o.before && D.parts[slot] !== id, parts = swap ? { ...D.parts, [slot]: id } : D.parts, at = { ...D.at }; if (swap) delete at[slot];
  const show = { ...o.show }; if (slot && !o.before && o.up) show[slot] = (show[slot] || 0) + o.up;
  const G = { body: swap && slot === 'body' ? PLANS[id] : { ...D.body, us: PLANS[parts.body].us }, parts, at, c: D.c, pat: D.pat, show, form: o.form, armor: o.armor, toxin: o.toxin }, k = slot + JSON.stringify(G); if (thumbs.has(k)) return copy(thumbs.get(k));
  const c = creature(G, { a: slot === 'arms' && /wing|moth/.test(parts.arms) ? 'air' : 'idle', p: .15 }, slot === 'body' ? .9 : 1.05, { dir: 1 }).lit(); if (thumbs.size > 240) thumbs.clear(); thumbs.set(k, c); return copy(c);
}
const copy = c => { const o = canvas(c.width, c.height); o.getContext('2d').drawImage(c, 0, 0); return o; };

let D, tab, sel, dir, meta, done, view, drag = null, held = {}, t = 0, on = false;
const owned = (slot, id) => { const p = PARTS[slot][id]; return p.from ? !!meta.claimed[slot + '.' + id] : p.lv <= meta.lv; };

function open(m, design, cb) { meta = m; D = design || fresh(FOUNDERS[0]); tab = 'body'; sel = 2; dir = 0; done = cb; on = true; $('#bench').hidden = false; draw(); panel(); }
function close() { on = false; $('#bench').hidden = true; $('#handles').innerHTML = ''; }

function traitsOf(d) { const k = D; D = d; const t = traits().t; D = k; return t; }
function traits() { const t = Object.fromEntries(Object.keys(TRAITS).map(k => [k, 0])); for (const s in D.parts) for (const [k, v] of Object.entries(PARTS[s][D.parts[s]].t)) t[k] += v; const sh = shapeTraits(D); for (const k in sh.t) t[k] += sh.t[k]; return { t, sh, up: Math.max(0, sh.up + Object.keys(D.parts).reduce((n, s) => n + PARTS[s][D.parts[s]].cost, 0)) }; }

/* screen ↔ model, side view only */
const Z = () => view.zoom, pinAt = k => { const q = view.pins[k] || [0, 0]; return [view.x + q[0] * view.k * Z(), view.y + q[1] * view.k * Z()]; };
const toModel = (X, Y) => { const c = Math.cos(view.yaw), s = Math.sin(view.yaw), x = (X - view.x) / view.k / Z() / c; return [x, ((Y - view.y) / view.k / Z() - x * s * Math.sin(TILT)) / Math.cos(TILT)]; };

function draw() {
  const st = $('#stage').getBoundingClientRect(), k = 1.7, zoom = Math.max(3, Math.floor(Math.min(st.width / 52, st.height / 46) / (k / 2)));
  const pose = { a: drag ? 'idle' : tab === 'legs' ? 'walk' : tab === 'arms' && /wing|moth/.test(D.parts.arms) ? 'air' : 'idle', p: tab === 'body' || drag ? 0 : Math.floor(t * 6) % 6 / 6, blink: t % 4 > 3.85 };
  const [hd, fl] = ART.heading(dir), s = creature(genome(D), pose, k, { dir: hd }), pic = s.lit(), b = $('#bench'); b.width = pic.width; b.height = pic.height; const g = b.getContext('2d'); g.save(); if (fl) { g.translate(pic.width, 0); g.scale(-1, 1); } g.drawImage(pic, 0, 0); g.restore();
  const ox = fl ? pic.width - s.ox : s.ox, x = st.width / 2 - 3 * zoom, y = st.height * .5; Object.assign(b.style, { left: x - ox * zoom + 'px', top: y - s.oy * zoom + 'px', width: pic.width * zoom + 'px', height: pic.height * zoom + 'px' }); view = { x, y, k: k / 2, zoom, yaw: s.geo.yaw, pins: s.geo.pins };
  if (!drag) handles();
}

function handles() {
  /* while nothing but the pose changes, the squares only move, so a finger never lands on one being rebuilt */
  const H = $('#handles'), sig = [tab, dir, sel, !!view.pins[tab]].join(); if (H.firstChild && sig === held.sig && held.body === D.body) return held.all.forEach(o => o.sit());
  H.innerHTML = ''; const all = []; held = { sig, body: D.body, all }; if (dir !== 0) return;
  /* handles ride on the drawn animal; a drag moves the part by as much as the finger moves */
  const put = (key, cls, label, start) => { const h = document.createElement('button'), sit = () => { const [x, y] = pinAt(key); h.style.left = x + 'px'; h.style.top = y + 'px'; }; h.className = 'h ' + cls; h.setAttribute('aria-label', label); sit(); all.push({ h, key, sit, grab: e => {h.setPointerCapture(e.pointerId); const r = $('#stage').getBoundingClientRect(), at = m => toModel(m.clientX - r.left, m.clientY - r.top), a = at(e), { from, move, seek } = start(); drag = h; draw(); /* stand still, then measure */ const p0 = pinAt(key), e0 = [e.clientX, e.clientY]; h.classList.add('on'); h.onpointermove = m => { if (seek) seek((p0[0] + m.clientX - e0[0] - view.x) / view.k / Z(), (p0[1] + m.clientY - e0[1] - view.y) / view.k / Z()); else { const q = at(m); move(from[0] + q[0] - a[0], from[1] + q[1] - a[1]); } draw(); sit(); }; h.onpointerup = h.onpointercancel = () => { drag = null; h.onpointermove = null; draw(); panel(); }; } });
    /* touch areas overlap where the spine is short: the nearest square wins */
    h.onpointerdown = e => { e.preventDefault(); const r = $('#stage').getBoundingClientRect(), far = o => { const [x, y] = pinAt(o.key); return Math.hypot(x - e.clientX + r.left, y - e.clientY + r.top); }; all.reduce((a, b) => far(b) < far(a) ? b : a).grab(e); }; H.append(h); };
  if (tab === 'body') D.body.n.forEach((n, i) => put('n' + i, i === sel ? 'on' : '', ['Rump', 'Belly', 'Chest', 'Neck', 'Head'][i], () => { sel = i; return { from: [n[0], n[1]], move: (mx, my) => { const lo = i ? D.body.n[i - 1][0] + .8 : -20, hi = i < 4 ? D.body.n[i + 1][0] - .8 : 24; n[0] = clamp(mx, lo, hi); n[1] = clamp(my, -20, 7); } }; }));
  else if (view.pins[tab]) put(tab, 'part', 'Move ' + TABS[tab], () => ({ seek: (X, Y) => { /* walk the part over the body until its drawn spot is nearest the finger */
    const legs = tab === 'legs', uk = legs ? 'u2' : 'u', lim = { mouth: [3.9, 4], eyes: [2.6, 4], ears: [1.2, 4], arms: [1.4, 3.4], tail: [0, 1.4], legs: [1.4, 3] }[tab], lo = tab === 'mouth' ? 0 : -1, base = { ...AT[tab], ...(D.at[tab] || {}) };
    const miss = (u, v) => { D.at[tab] = { ...D.at[tab], [uk]: u, ...(legs ? { u: AT.legs.u } : { v }) }; const q = creature(genome(D), { a: 'idle', p: 0 }, 1, { dir: 0, pins: 1 })[tab]; return Math.hypot(q[0] - X, q[1] - Y); };
    let u = clamp(base[uk], ...lim), v = clamp(base.v, lo, .7), best = miss(u, v); for (let st = .5; st > .02; st /= 2) for (let go = true; go;) { go = false; for (const [du, dv] of [[st, 0], [-st, 0], [0, st], [0, -st]]) { const u2 = clamp(u + du, ...lim), v2 = clamp(v + dv, lo, .7), e = miss(u2, v2); if (e < best - .01) { best = e; u = u2; v = v2; go = true; } } } miss(u, v); } }));
}

const diff = t => Object.entries(t).map(([k, v]) => `<span>${TRAITS[k][0]} <b class="${v < 0 ? 'neg' : ''}">${v > 0 ? '+' : '−'}${Math.abs(v)}</b></span>`).join('');
function panel() {
  const el = $('#panel'), { t: T, sh, up } = traits(), keep = el.querySelector('.parts')?.scrollLeft || 0, tk = el.querySelector('.tabs')?.scrollLeft || 0;
  const slot = tab === 'paint' ? null : tab, slider = (id, name, v, a, b, st) => `<label class="sl"><span>${name}</span><input type="range" id="${id}" min="${a}" max="${b}" step="${st}" value="${v}"></label>`;
  let mid = '';
  if (slot) mid = `<div class="parts">${Object.entries(PARTS[slot]).sort((a, b) => owned(slot, b[0]) - owned(slot, a[0]) || a[1].lv - b[1].lv).map(([id, p]) => { const own = owned(slot, id), bad = own && D.parts[slot] !== id && (clash(D.parts, slot, id) || (spent({ ...D.parts, [slot]: id }) > budget(meta.lv) ? `${spent({ ...D.parts, [slot]: id }) - budget(meta.lv)} over budget` : '')), ok = own && !bad; return `<button class="card ${D.parts[slot] === id ? 'on' : ''} ${own ? '' : 'lock'}" ${bad ? 'style="opacity:.62"' : ''} data-id="${id}" ${ok ? '' : 'aria-disabled="true"'}><i data-th="${id}"></i><h3>${own || !p.from ? p.name : '???'}</h3>${bad ? `<div class="bad">${bad}</div>` : ''}${own ? `<div class="tr">${diff(p.t)}</div>${p.diet ? `<div class="gold">${DIETS[p.diet].name}</div>` : ''}<div class="dim">${p.note}. <b>Costs ${p.cost}</b></div>` : `<div class="dim">${p.from ? `Survive a run alongside ${p.from === 'The Visitor' ? 'something not from here' : 'a ' + p.from}` : 'Lineage level ' + p.lv}</div>`}</button>`; }).join('')}</div>`;
  if (tab === 'body') mid = `<p class="s dim">Drag the squares to bend the spine. Shape matters: bulk is strength and hunger, length is speed.</p>${slider('rad', ['Rump', 'Belly', 'Chest', 'Neck', 'Head'][sel] + ' width', D.body.n[sel][2], 2, 12, .1)}${slider('leg', 'Leg length', D.body.leg, 2, 18, .2)}` + mid;
  else if (tab === 'paint') { const ch = ['Coat', 'Belly', 'Marks']; mid = `<div class="sws">${COATS.map((c, i) => `<button class="sw" data-coat="${i}" aria-label="${c.name}" style="--c:linear-gradient(135deg,${c.c[0]} 50%,${c.c[1]} 50% 76%,${c.c[2]} 76%)"></button>`).join('')}</div><div class="row">${ch.map((c, i) => `<button class="b" data-ch="${i}" ${i === chan ? 'style="box-shadow:inset 0 0 0 4px var(--gold)"' : ''}>${c}</button>`).join('')}</div><div class="sws">${PAL.map(c => `<button class="sw ${D.c[chan] === c ? 'on' : ''}" data-col="${c}" aria-label="Colour ${c}" style="--c:${c}"></button>`).join('')}</div><div class="row">${PATS.map(p => `<button class="b" data-pat="${p}" style="padding:4px;font-size:19px;${D.pat === p ? 'box-shadow:inset 0 0 0 4px var(--gold)' : ''}">${{ none: 'Plain', stripe: 'Stripes', spot: 'Spots', mask: 'Mask', back: 'Saddle' }[p]}</button>`).join('')}</div>`; }
  else if (tab !== 'skin' && AT[tab]) mid += slider('psz', 'Part size', D.at[tab]?.s ?? 1, .7, 1.45, .05);
  const diet = PARTS.mouth[D.parts.mouth].diet;
  el.innerHTML = `<div class="tabs">${Object.entries(TABS).map(([k, n]) => `<button class="${k === tab ? 'on' : ''}" data-tab="${k}">${n}</button>`).join('')}</div>${mid}
    <p class="s"><b class="gold">${DIETS[diet].name}.</b> ${DIETS[diet].line} <b>${spent(D.parts)} of ${budget(meta.lv)} spent.</b> <span class="dim">More spent also means more food needed.</span></p>
    <div class="bars">${Object.entries(T).map(([k, v]) => `<div title="${TRAITS[k][1]}"><span>${TRAITS[k][0]}</span><span class="bar"><i style="width:${clamp(v * 9, 0, 100)}%;${sh.t[k] ? '--c:var(--rare)' : ''}"></i></span><span class="num ${v < 0 ? 'bad' : ''}">${v}</span></div>`).join('')}</div>
    <div class="row"><input type="text" id="nm" maxlength="14" aria-label="Species name" value="${esc(D.name)}"><button class="b" id="again" style="flex:0 0 auto">New</button></div>
    <button class="b main" id="go">Choose a biome</button>`;
  el.querySelector('.tabs').scrollLeft = tk; const P = el.querySelector('.parts'); if (P) { P.scrollLeft = keep; P.querySelectorAll('[data-th]').forEach(i => i.replaceWith(thumb(slot, i.dataset.th, D))); }
  const live = (id, f) => { const r = $('#' + id); if (r) { r.oninput = () => { f(+r.value); draw(); }; r.onchange = () => panel(); } };
  live('rad', v => D.body.n[sel][2] = v); live('leg', v => D.body.leg = v); live('psz', v => D.at[tab] = { ...D.at[tab], s: v });
  $('#nm').oninput = e => D.name = e.target.value; $('#go').onclick = () => { D.name = D.name.trim() || 'Nameless'; AUDIO.play('tap'); done(D); };
  $('#again').onclick = () => { const i = (FOUNDERS.findIndex(f => f.parts.body === D.parts.body && f.parts.mouth === D.parts.mouth) + 1) % FOUNDERS.length; D = fresh(FOUNDERS[i]); draw(); panel(); };
  el.onclick = e => { const b = e.target.closest('button'); if (!b || !on) return; const q = b.dataset;
    if (q.tab) { tab = q.tab; dir = 0; el.scrollTop = 0; el.querySelector('.parts')?.scrollTo(0, 0); }
    else if (q.id) { if (!owned(tab, q.id) || b.getAttribute('aria-disabled')) return; if (tab === 'body') { D.body = clone(PLANS[q.id]); } D.parts[tab] = q.id; if (tab !== 'body') delete D.at[tab]; }
    else if (q.coat) D.c = [...COATS[q.coat].c]; else if (q.ch) chan = +q.ch; else if (q.col) D.c[chan] = q.col; else if (q.pat) D.pat = q.pat; else return;
    AUDIO.play('tap'); draw(); panel(); if (q.tab) el.querySelector('.on')?.scrollIntoView({ inline: 'center', block: 'nearest' }); };
}
let chan = 0, acc = 0;
function tick(dt) { if (!on) return; t += dt; acc += dt; if (acc > .14 && !drag) { acc = 0; if (tab !== 'body' || t % 4 > 3.7 || t % 4 < .3) draw(); } }
function turn() { dir = (dir + 1) % 8; draw(); }
globalThis.CREATOR = { traitsOf, open, close, tick, turn, draw: () => on && draw(), fresh, genome, shapeTraits, thumb, traitsHTML: diff, get design() { return D; } };
})();
