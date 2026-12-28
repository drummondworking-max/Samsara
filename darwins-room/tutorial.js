/* Darwin's Room: the first life. Eight turns with Darwin at your side, learned by doing.
   The rules are the real ones (sim.js); only the herd, the hour of the hunt and the cards are arranged, so every lesson really happens.
   main.js calls: make() a run, ready(S) before a turn, steer(S, a) before a step, after(S, R) behind it, turn()/cards() to speak, hush() to fall silent. */
(() => {
const MAX = 8, SEED = 30, FOE = 'Duskfang', clamp = (x, a, b) => Math.min(b, Math.max(a, x)), foe = S => S.sp.find(s => s.name === FOE), you = S => S.sp[0], plain = s => s.replace(/<[^>]+>/g, '');
const NUM = ['none', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen'], num = n => NUM[n] || String(n), cap = s => s[0].toUpperCase() + s.slice(1);

/* ---------- the arranged life ---------- */
const BUTTONS = [['feed'], ['feed', 'breed'], ['feed', 'breed'], ['feed', 'breed', 'hide'], ['feed', 'breed', 'hide', 'roam']];
const CARDS = { 2: [{ type: 'part', slot: 'legs', id: 'paw', rar: 1 }, { type: 'part', slot: 'tail', id: 'brush', rar: 1 }, { type: 'part', slot: 'skin', id: 'fur', rar: 1 }], 5: ['store', 'nursery', 'ambush'].map(id => ({ type: 'perk', id, rar: 1 })) }; // the second hand is one road for each of three buttons: food, young, hiding
const PACK = [6, 6, 2, 16, 4, 5, 5, 4]; // how many hunters there are each turn: few at dusk so that Feed gains, many at night so that Hide is plainly the best button on it
function make(d) {
  const S = SIM.newRun({ biome: 'forest', tier: 0, parts: { ...d.parts }, coat: [...d.c], name: d.name, seed: SEED, rerolls: 0, body: d.body });
  S.sp = S.sp.filter(s => s.kind === 'you' || s.kind === 'plant' || s.name === FOE || s.name === 'Bramblebuck');
  Object.assign(S, { tut: 1, max: MAX, arrivals: [], events: [], nextWeather: 99, nextWager: 99, nextHunt: 99, miles: [.25, .4, .55], brink: -1, rr: 0, picks: 0, at: SIM.clone(d.at), pat: d.pat }); ready(S); return S;
}
/* nothing may happen that was not planned, and everything planned must */
function ready(S) {
  const t = S.turn, f = foe(S); S.known = BUTTONS[Math.min(t, 4)].slice(); S.chance = null; S.hunt = null; S.weather = S.next = null; if (f) { f.pop = PACK[t] ?? 4; f.evo = 0; } for (const s of S.sp) if (s.kind !== 'you') { s.evo = 0; s.plan = null; }
  if (t === 1) S.xp = Math.max(S.xp, SIM.need(S) - 6); if (t === 4) S.xp = SIM.need(S) - 8.6; if (t === 2 || t === 3) S.xp = Math.min(S.xp, 5); if (t > 4) S.xp = Math.min(S.xp, 4);
  if (f && (t === 2 || t === 3)) S.hunt = { id: f.id, at: 3 };
  if (f && t === 4) /* so it has happened, before their eyes, when he speaks of it */ f.plan = { trait: 'sense' /* the part one sees best on a small dark hunter */, amt: 2, vs: 0, left: 1 };
}
/* a promise is kept to the letter: of all the dice, the ones that do what the button said */
function steer(S, a) {
  const F = SIM.forecast(S, a), n = x => Math.round(x), p = you(S).pop; let best = 1e9, seed = S.rng;
  for (let i = 0; i < 40 && best; i++) { const C = SIM.clone(S); C.rng = SEED * 977 + i * 7919 + S.turn; const r0 = C.rng; SIM.step(C, a); const e = Math.abs(n(you(C).pop) - n(p) - n(F.to) + n(p)) * 3 + Math.abs(n(C.food) - n(F.food)) + (C.over === 'extinct' ? 99 : 0); if (e < best) { best = e; seed = r0; } } S.rng = seed; S.vow = n(F.to) - n(p);
}
function after(S, R) {
  const Y = you(S); if (Y.pop < 5) Y.pop = 5; if (S.food < Y.pop) S.food = Y.pop; if (S.over !== 'won') S.over = null; S.lvl0 = S.level; S.queue = [];
  if (S.over) return; if (CARDS[S.turn]) { S.xp = 0; S.queue = [{ q: 'level' }]; S.pend = SIM.clone(CARDS[S.turn]); } ready(S);
}

/* ---------- what he says ---------- */
/* say: at most 90 characters. at: what is lit. do: 'tap' the lit thing itself, or 'use' the real button in it. free: nothing is held back */
const LINES = {
  0: S => [
    { say: `${cap(num(SIM.heads(S)))} of you, all optimists. And that is a Duskfang. <b>Tap it</b>, politely.`, mood: 'worried', at: '@bad', do: 'tap', act: 'roar' },
    { say: 'To it, <b>you</b> are lunch. Eat first, worry later: <b>Feed</b>.', mood: 'pointing', at: '[data-a=feed]', do: 'use', why: 'First Feed. The rest can wait.' }],
  1: () => [
    { say: 'Each gold bar is one turn of food. Turn some into young: <b>Breed</b>.', mood: 'pointing', at: '[data-a=breed]', do: 'use', glint: '.chip.food', why: 'First Breed. You can afford it.' }],
  2: S => [
    { say: 'A skull! A pack strikes <b>next</b> turn. You always get one turn of warning. <b>Tap it.</b>', mood: 'surprised', at: '.track img[src]', skull: 1, do: 'tap' },
    { say: `<b>Buttons keep their word</b>, give or take one. Now <b>Feed</b> while you can.`, mood: 'thinking', glint: '.chip', at: '[data-a=feed]', do: 'use', why: 'They strike next turn. Eat now.' }],
  3: (S, F) => [
    { say: `They are here. In the open you would lose ${num(Math.max(1, SIM.heads(S) - Math.round(F.feed.to)))}. <b>Hide!</b>`, mood: 'surprised', at: '[data-a=hide]', do: 'use', why: 'Not in the open. Hide!' }],
  4: S => [
    { say: 'Gone home hungry. <b>Roam</b> evolves you twice as fast, but in the open.', mood: 'pleased', at: '[data-a=roam]', do: 'use', why: 'Roam, while they lick their wounds.' }],
  5: S => { const f = foe(S), m = f?.muts.filter(m => m.vs === 0).at(-1), a = m && SIM.answer(S, f, m.trait); return [
    { say: `You changed, so it did: <b>${a ? a[0] : 'longer legs'}</b>. <b>Red</b> means it was you. <b>Tap it.</b>`, mood: 'thinking', at: '@bad', do: 'tap' },
    { say: 'That is the whole game. Now <b>your turn</b>: any button. I shall only watch.', mood: 'idle', free: 1 }]; },
  6: () => [{ say: 'Two turns to the flag. Get there with <b>two of you alive</b> and your kind endures.', mood: 'speaking', free: 1 }],
  7: () => [{ say: 'The last night. Read your buttons, and choose well.', mood: 'thinking', free: 1 }],
};
const DEAL = {
  2: [{ say: 'Your young came out different! <b>Tap one</b> to try it on.', mood: 'surprised', at: '#panel .card.tc', do: 'use', why: 'Tap a card. Trying costs nothing.' }, { say: 'Look at you! <b>Evolve</b> keeps it.', mood: 'pleased', at: '#panel .card.tc, #ev', do: 'use', why: 'A card, or Evolve.' }],
  5: [{ say: 'Each helps another <b>button</b>. Which do you press most?', mood: 'thinking', at: '#panel .card.tc, #ev', do: 'use', why: 'A card, then Evolve.' }],
};
/* the first real lives: one word about each new thing, once */
const NOTES = {
  forest: 'Nuts are ripening, one a turn. <b>Breed</b> when there are three or more: a litter raised on nuts is a large one.',
  city: 'They empty the bins every six turns. <b>Feed</b> when they are full, and <b>Breed</b> in the quiet after.',
  desert: 'Four swallows, and the sun drinks one a turn. <b>Roam</b> before the last, and <b>Breed</b> when you are full.',
  beach: '<b>Feed</b> while the sea is out, by dawn and day. At dusk it comes in, and that is the hour to <b>Breed.</b>',
  mountain: 'Listen to the snow. Three layers and a <b>Roam</b> brings it down on them. Five, and it is you: <b>Hide.</b>',
  kin: 'Look at its face. <b>It was you</b>, once. Call it, and it may remember.',
  stand: 'I have seen <b>four</b> become forty. I have also seen the other thing. Bet, or carry on.',
  bare: 'An empty larder has a way of <b>emptying the herd</b>. Keep half a turn of food back.',
  plan: 'You keep changing. Into <b>what</b>? Pick a shape, and the cards that lead there will carry a flag.',
  land: 'The green isle is <b>your share of the land</b>. Hold more and rivals study you harder.', wager: 'A wager. It gives and it takes. <b>Walking past</b> is no shame.', event: 'A stranger to these woods. <b>Wipe it out</b> and you win an Epic change.', guest: 'You choose your new neighbour. Whoever comes <b>teaches you something</b>.',
  worn: '<b>Worn</b> means too much of the same: it works less well. Do something else, and it recovers.', toll: 'PIC is what you could lose: LO with the best button, HI with the worst.', may: 'A <b>question mark</b>: less than one of you, on average. Perhaps none.', aim: 'The cup is your goal. A <b>Form</b> needs the right traits and one habit. A plan leads you there.', deal: 'Nothing you like? <b>Reroll</b> deals again. <b>Eat</b> takes food in place of a change.',
  signs: 'Green helps, red costs. <b>Tap a sign</b> and it says its name.', half: 'A half circle on a card: <b>half of something new</b>. Tap it, and read what the other half is.',
  form: 'A <b>Form</b>! These are rare, and they change the rules for you.', fusion: 'Two halves make a <b>Fusion</b>. One in a lifetime. I should take it.', bounty: 'A <b>bounty</b> hangs on the map: win that stage in that way for marks.' };

/* ---------- how he says it ---------- */
let X = null, steps = [], at = 0, on = false, raf = 0, box = null, drawn = '', timer = 0, met = null; const calm = () => X.scene.calm;
const el = (tag, cls) => Object.assign(document.createElement(tag), { className: cls || '' }), root = el('div'), dim = document.createElement('canvas'), hand = document.createElement('canvas'), hole = el('button', 'hole');
root.id = 'tutor'; root.hidden = true; dim.setAttribute('aria-hidden', 'true'); hand.setAttribute('aria-hidden', 'true'); hand.className = 'hand'; root.append(dim, hole, hand);
{ const M = ['...kk.......', '..kwwk......', '..kwwk......', '..kwwk......', '..kwwkk.....', '..kwwkwkk...', '..kwwkwkwkk.', 'kkkwwkwkwkwk', 'kwkwwwwwwkwk', 'kwwwwwwwwwwk', '.kwwwwwwwwwk', '.kwwwwwwwwsk', '..kwwwwwwsk.', '..kswwwwssk.', '...kkkkkkk..', '...krrrrrk..', '...kkkkkkk..'], P = { k: '#1a1230', w: '#fff8e8', s: '#d8c8d8', r: '#ff5a5a' }; hand.width = 12; hand.height = 17; const g = hand.getContext('2d'); M.forEach((r, y) => [...r].forEach((c, x) => { if (P[c]) { g.fillStyle = P[c]; g.fillRect(x, y, 1, 1); } })); }
/* his face, two frames a mood; the mouth moves while the words appear */
const face = (i, mood) => { const put = (m, f) => { const c = ART.darwin.shot(m, f), o = i.firstChild, k = m + f; if (i.dataset.f === k) return; i.dataset.f = k; const n = document.createElement('canvas'); n.width = c.width; n.height = c.height; n.getContext('2d').drawImage(c, 0, 0); o ? o.replaceWith(n) : i.append(n); }; put(mood, 0); return put; };
const markup = (html, mood, cls = '') => `<div class="say ${cls}" data-mood="${mood}"><i aria-hidden="true"></i><p aria-live="polite">${html}</p></div>`;
/* words arrive quickly, one after another, in a space already set aside for them */
function wake(e) {
  if (!e || e.dataset.up) return; e.dataset.up = 1; const i = e.querySelector('i'), p = e.querySelector('p'), mood = e.dataset.mood, put = face(i, mood); if (calm()) return;
  const w = document.createTreeWalker(p, NodeFilter.SHOW_TEXT), T = []; while (w.nextNode()) T.push(w.currentNode); const l = []; for (const t of T) { const f = document.createDocumentFragment(); for (const q of t.data.split(/(?<= )/)) { const s = el('span'); s.textContent = q; s.style.opacity = 0; l.push(s); f.append(s); } t.replaceWith(f); }
  let n = 0, k = 0; const go = () => { if (!e.isConnected) return; if (n < l.length) { l[n++].style.opacity = 1; put(mood, n >> 1 & 1); if (n % 3 === 1) AUDIO.play('talk'); setTimeout(go, 48); } else { const still = mood === 'surprised' || mood === 'pleased' ? mood : mood === 'speaking' ? 'idle' : mood; k++; const blink = k % 14 === 13; blink ? put('idle', 1) : put(still, 0); setTimeout(go, blink ? 150 : 260); } }; setTimeout(go, 60);
}
const wakeAll = r => r.querySelectorAll('.say').forEach(wake);
const st = () => on ? steps[at] : null;
/* where the light falls, in css pixels */
function spot() {
  const q = st(); if (!q || q.free) return null; let r = null; const add = (x, y, X2, Y2) => { r = r ? [Math.min(r[0], x), Math.min(r[1], y), Math.max(r[2], X2), Math.max(r[3], Y2)] : [x, y, X2, Y2]; };
  if (q.at[0] === '@') { const t = met || (met = X.tags().find(t => t.e.classList.contains(q.at.slice(1)))); if (!t) return null; const s = X.stage.getBoundingClientRect(), k = X.scene.css, a = t.a, L = a.last; if (a.sp !== undefined && !L && !a.dead) { q.lost = 0; return null; } if (a.sp !== undefined && L && !a.dead) { add(s.left + L.x * k, s.top + L.y * k, s.left + (L.x + L.s.w) * k, s.top + (L.y + L.s.h) * k); if (a.st === 'idle') a.wait = Math.max(a.wait || 0, 1.5); } else { const p = X.scene.pos(a); add(s.left + p[0] * k - 38, s.top + p[1] * k - 74, s.left + p[0] * k + 38, s.top + p[1] * k + 8); } if (!t.e.hidden) { const b = t.e.getBoundingClientRect(); add(b.left, b.top, b.right, b.bottom + 4); } const w = X.app.getBoundingClientRect(); r = [Math.max(r[0], s.left), Math.max(r[1], s.top), Math.min(r[2], s.right), Math.min(r[3], s.bottom)]; if (r[2] - r[0] < 50) r[2] = r[0] + 50; }
  else { let l = [...document.querySelectorAll(q.at)]; if (q.skull) l = l.slice(0, 1).map(e => e.closest('i')); else if (q.at === '.chip') l = l.slice(0, 1); for (const e of l) { const b = e.getBoundingClientRect(); if (b.width) { const p = X.panel.contains(e) ? X.panel.getBoundingClientRect() : null; add(b.left, p ? Math.max(b.top, p.top) : b.top, b.right, p ? Math.min(b.bottom, p.bottom) : b.bottom); } } if (q.skull && r) r = [r[0] - 8, r[1] - 4, r[2] + 8, r[3] + 26]; }
  if (!r) return null; const g = 8; r = [r[0] - g, r[1] - g, r[2] + g, r[3] + g]; const x = Math.max(0, 44 - (r[2] - r[0])) / 2, y = Math.max(0, 44 - (r[3] - r[1])) / 2; return [r[0] - x, Math.max(2, r[1] - y), r[2] + x, r[3] + y]; /* the frame is never cut by the upper edge */
}
/* where the hand covers nothing: on a button the gap between its words, at the skull below the boxes */
function hold9(q) {
  const W = 38, H = 53, hit = (x, y, l) => l.reduce((n, r) => n + Math.max(0, Math.min(x + W, r.right) - Math.max(x, r.left)) * Math.max(0, Math.min(y + H + 4, r.bottom) - Math.max(y, r.top)), 0);
  if (q.skull) { const x = (box[0] + box[2]) / 2 - 8, l = [...document.querySelectorAll('.chip')].map(e => e.getBoundingClientRect()).filter(r => r.width && r.right > x - 4 && r.left < x + W + 4); return l.length ? [x, Math.max(...l.map(r => r.bottom)) + 4] : null; }
  const e = q.do === 'use' && /data-a/.test(q.at) && document.querySelector(q.at); if (!e) return null; const l = [], r = e.getBoundingClientRect(), w = document.createTreeWalker(X.panel, NodeFilter.SHOW_TEXT);
  while (w.nextNode()) if (w.currentNode.data.trim()) { const g = document.createRange(); g.selectNodeContents(w.currentNode); l.push(...g.getClientRects()); } l.push(...[...e.querySelectorAll('canvas,img')].map(i => i.getBoundingClientRect()));
  for (const o of X.panel.querySelectorAll('button')) if (o !== e) l.push(o.getBoundingClientRect());
  let best = null, y = Math.max(r.top + 6, r.bottom - H - 2), mid = (r.left + r.right) / 2 - W / 2; for (const yy of [y, y - 8, y + 8, r.bottom - 10]) for (let d = 0; d < r.width / 2 - 20; d += 4) for (const x of [mid + d, mid - d]) { const n = hit(x, yy, l) + d * .02 + (yy > r.top + 16 ? 24 : 0); if (!best || n < best[2]) best = [x, yy, n]; } return best;
}
/* the dark is one canvas of large pixels with two windows in it: what matters, and Darwin */
const PX = 4, cut = (g, r, soft) => { const [a, b, c, d] = r.map((v, i) => Math.round(v / PX)); g.clearRect(a + 1, b, c - a - 2, d - b); g.clearRect(a, b + 1, c - a, d - b - 2); if (!soft) return; g.fillStyle = '#ffd25e'; const w = c - a, h = d - b; g.fillRect(a + 2, b - 1, w - 4, 1); g.fillRect(a + 2, d, w - 4, 1); g.fillRect(a - 1, b + 2, 1, h - 4); g.fillRect(c, b + 2, 1, h - 4); g.fillRect(a, b, 1, 1); g.fillRect(a + 1, b, 1, 1); g.fillRect(a, b + 1, 1, 1); g.fillRect(c - 1, b, 1, 1); g.fillRect(c - 2, b, 1, 1); g.fillRect(c - 1, b + 1, 1, 1); g.fillRect(a, d - 1, 1, 1); g.fillRect(a + 1, d - 1, 1, 1); g.fillRect(a, d - 2, 1, 1); g.fillRect(c - 1, d - 1, 1, 1); g.fillRect(c - 2, d - 1, 1, 1); g.fillRect(c - 1, d - 2, 1, 1); };
let last = 0; function frame(t) {
  raf = 0; const q = st(); if (!q || q.free) return; raf = requestAnimationFrame(frame); if (t - last < 30) return; last = t; if (!X.sheet.hidden) { root.hidden = true; return; } root.hidden = false;
  const r = spot(), s = X.panel.querySelector('.box.talk, .say'); if (!r) { hole.hidden = hand.hidden = true; if (q.at[0] === '@' && ++q.lost > 40) q.do === 'tap' && step(); return; } q.lost = 0; box = !box || calm() ? r : box.map((v, i) => Math.abs(r[i] - v) < 3 ? r[i] : v + (r[i] - v) * .34);
  const deal = /card/.test(q.at), W = Math.ceil(innerWidth / PX), H = Math.ceil(innerHeight / PX), b = s?.getBoundingClientRect(), k = [W, H, ...box.map(v => Math.round(v / PX)), b && b.top | 0, b && b.bottom | 0].join(); if (k !== drawn) { drawn = k; if (dim.width !== W || dim.height !== H) { dim.width = W; dim.height = H; } const g = dim.getContext('2d'); g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, W, H); g.fillStyle = '#0a082098'; const P = X.panel.getBoundingClientRect(), far = q.do === 'tap'; /* a lesson in the scene dims everything else; one on a button leaves the scene its light */ if (!deal) g.fillRect(far ? 0 : P.left / PX | 0, far ? 0 : P.top / PX | 0, W, H); if (b) { const f = s.querySelector('i')?.getBoundingClientRect(); cut(g, [b.left - 4, Math.min(b.top, f ? f.bottom - 100 : b.top) - 4, b.right + 4, b.bottom + 4]); } if (!deal) cut(g, box, 1); }
  hole.hidden = q.do !== 'tap'; if (!hole.hidden) hole.style.cssText = `left:${box[0]}px;top:${box[1]}px;width:${box[2] - box[0]}px;height:${box[3] - box[1]}px`;
  if (deal) { const ev = X.panel.querySelector('#ev'), e = ev && !ev.disabled ? ev : X.panel.querySelector('.card.tc'), c = e.getBoundingClientRect(), z = e === ev ? c.right - 70 : c.right - 20, low = e === ev ? Math.min(c.bottom, innerHeight - 8) - 30 : c.top + 62, /* beside the first animal: no number may be under the hand */ bob = calm() ? 0 : [0, 3, 6, 3][(t / 170 | 0) % 4]; hand.hidden = false; hand.style.transform = `translate(${Math.round(z)}px,${Math.round(low + bob)}px)`; return; }
  hand.hidden = false; const put9 = hold9(q); if (put9) { const bob = calm() ? 0 : [0, 2, 4, 2][(t / 170 | 0) % 4]; hand.style.transform = `translate(${Math.round(put9[0])}px,${Math.round(put9[1] + bob)}px)`; return; } const below = box[3] + 34 < innerHeight && !(b && box[3] < b.top && box[3] + 40 > b.top && q.do === 'use'), x = clamp((box[0] + box[2]) / 2 - 8, 4, innerWidth - 44), y = below ? box[3] - 12 : box[1] - 38, bob = calm() ? 0 : [0, 3, 6, 3][(t / 170 | 0) % 4]; hand.style.transform = `translate(${Math.round(x)}px,${Math.round(below ? y + bob : y - bob)}px)${below ? '' : ' scaleY(-1)'}`;
}
/* the hunter answers a polite tap in its own way */
const ACTS = { roar: a => { const s = X.scene; a.wait = 1.6; a.one = { k: 'call', t: 0, T: 1, n: 6 }; s.onVoice(a.sp, 'alarm'); s.after(.18, () => { if (!calm()) s.shake = 3; s.jump(s.herd(), 9); for (const b of s.herd()) s.mark(b, 'alert', .8); }); } };
function step() { const q0 = st(); if (q0?.act && met?.a) ACTS[q0.act](met.a); at++; met = null; if (at >= steps.length) return hush(); AUDIO.play('tap'); X.mark(at); paint(); }
function paint() {
  const q = st(); document.querySelectorAll('.heed').forEach(e => e.classList.remove('heed')); if (!q) return; if (q.glint) document.querySelector(q.glint)?.classList.add('heed'); const host = X.panel.querySelector('.tspace') || X.panel.querySelector('.box .feed'); if (!host) return hush();
  X.app.dataset.tut = q.free ? 'free' : 'on'; const d = markup(q.say, q.mood);
  if (host.classList.contains('feed')) { host.parentNode.classList.toggle('talk', !q.free); if (q.free) { host.querySelector('.say')?.remove(); host.insertAdjacentHTML('afterbegin', d); } else { host.innerHTML = d; } host.scrollTop = 0; } else host.innerHTML = d; wakeAll(host);
  X.panel.querySelectorAll('.taught').forEach(e => e.classList.remove('taught')); X.panel.querySelectorAll('.act').forEach(e => { const mine = q.free || q.at[0] !== '@' && e.matches(q.at); e.classList.toggle('taught', mine && !q.free); e.setAttribute('aria-disabled', !mine); });
  if (q.free) { root.hidden = true; on = false; return; } hole.setAttribute('aria-label', plain(q.say)); if (q.do === 'tap') { hole.hidden = false; hole.focus({ preventScroll: true }); } if (!raf) raf = requestAnimationFrame(frame);
}
function begin(l, from = 0) { steps = l; at = l[from] ? from : 0; met = null; box = null; drawn = ''; on = l.length > 0; if (on) { q0(); paint(); } }
const q0 = () => { steps.forEach(q => { q.lost = 0; }); if (steps[at]?.act) setTimeout(clear, 0); };
/* whoever is introduced stands alone */
const clear = () => { const s = X.scene, a = X.tags().find(t => t.e.classList.contains('bad'))?.a; if (!a) return; a.wait = Math.max(a.wait || 0, 6); for (const b of s.agents) if (b !== a && b.kind !== 'you' && !b.gone && !b.busy && Math.abs(b.x - a.x) < .3) { if (s.t < 2) b.x = a.x < .5 ? .84 : .16; else s.go(b, a.x < .5 ? .84 : .16, b.d, .9, 'idle'); } };
function hush() { document.querySelectorAll('.heed').forEach(e => e.classList.remove('heed')); on = false; steps = []; met = null; root.hidden = true; hand.hidden = hole.hidden = true; if (X) { delete X.app.dataset.tut; X.panel.querySelectorAll('.box.talk').forEach(e => e.classList.remove('talk')); } cancelAnimationFrame(raf); raf = 0; clearTimeout(timer); }
/* a tap on the wrong thing is answered, never obeyed */
function nudge() { const q = st(), e = X.panel.querySelector('.say'); if (!q || !e) return; AUDIO.play('miss'); let w = e.querySelector('small'); if (!w) { w = el('small'); e.querySelector('p').append(w); } w.textContent = q.why || 'Tap where the hand points.'; if (!calm()) { for (const o of [e, hand]) { o.classList.remove('no'); void o.offsetWidth; o.classList.add('no'); } } }
addEventListener('click', e => {
  if (!on || !X) return; const q = st(), t = e.target; if (!q || q.free || !X.sheet.hidden && X.sheet.contains(t) || t.closest?.('.skip')) return; if (t === hole) return;
  if (q.do === 'use' && t.closest?.(q.at)) { if (steps[at + 1]) setTimeout(() => { if (st() === q) { at++; paint(); } }, 0); return; }
  e.stopImmediatePropagation(); e.preventDefault(); nudge();
}, true);
hole.onclick = () => { const q = st(); if (q?.do === 'tap') step(); };

globalThis.TUTOR = { hand: () => { const c = el('canvas', 'hand9'); c.width = hand.width; c.height = hand.height; c.getContext('2d').drawImage(hand, 0, 0); return c; },
  MAX, LINES, DEAL, NOTES, make, ready, steer, after, hush, markup, wake: wakeAll,
  join(x) { X = x; document.body.append(root); },
  turn(S, F) { hush(); begin((LINES[S.turn] || (() => []))(S, F), S.beat?.[0] === S.turn ? S.beat[1] : 0); /* a reload goes on where it was */ }, cards(S) { hush(); begin(DEAL[S.turn] || []); },
  get step() { return steps[at] || null; }, get on() { return on; },
};
})();
