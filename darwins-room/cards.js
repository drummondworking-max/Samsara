/* What a change card says at a glance: icons with numbers, gains in green and every cost in red. The words below the cards say the rest.
     CARDS.face(S, o)  { good, bad }: lists of { i: [icons], v: 'the number, if there is one' }
     CARDS.words(S, o) the same change in sentences, costs included
   No DOM here, so tools/cards.mjs can hold every card in the data to it. */
(() => {
const { TRAITS, PERKS } = DATA, { MUTS, FUSE, FORMS } = RULES, neg = v => String(v).replace('-', '−'), NO = 'no';
const TIC = { fert: 'breed', stealth: 'hide', sense: 'eye', gut: 'gut', heat: 'sun' }, trait = k => TIC[k] || k;
/* icons for each habit; the number is read out of its own text, so the two can never disagree. A sign where the text has only words for it */
const HABIT = { chew: ['feed leaf'], litters: ['breed'], thrift: ['bowl'], store: ['dig', '+'], herd: ['skull', '−'], pack: ['meat'], scav: ['skull meat', ''], seeds: ['leaf', '+'], burrow: ['sun cold'], night: ['moon feed'], groom: ['bug'], alarm: ['skull', '−'], warn: ['toxin', '+'], wander: ['roam grow', '+'], nursery: ['breed bowl', '−'], ambush: ['hide feed', '+'], gorge: ['feed', '+'], kin: ['grow'], web: ['feed'], queen: ['grow', '+'], decoy: ['eye', '−'], bloodt: ['skull', '−'] };
/* what a mutation, fusion or Form does beyond its traits: 'icons number', gains | costs. no: that is gone now */
const MORE = {
  wings: 'fly | feed −20%', hooks: 'tree', spades: 'dig', springs: 'fly meat', grinders: 'both', twohead: 'feed +60% | bowl +10%', giant: '| breed −20%', dwarf: 'bowl −25%, breed +10%', nocturnal: 'moon feed +60% | sun feed −15%', sixlegs: '| bowl +4%', longneck: 'tree', pouch: 'hide breed', glow: 'breed +35%', lantern: 'meat', stubbed: 'skull 0',
  vampire: 'moon breed', hedgehog: 'armor', granary: 'dig ×2', owl: 'moon eye', siren: 'breed +20%', stampede: 'roam skull −50%', kraken: 'speed meat | speed 1', phoenix: 'fire 8 | breed −40%', snail: 'hide skull 0 | hide breed no, roam no', medusa: 'eye | hide skull', treant: 'sun bowl 0 | moon feed no, moon roam no', pharaoh: 'skull feed +4 | breed bowl ×5', dragon: 'meat | feed skull ×2', unicorn: 'skull 0 | skull ×2',
  jugger: 'armor', swarm: 'breed bowl 0', ghost: 'hide feed', venom: 'toxin skull', apex: 'meat ×2', garden: 'leaf +60% | roam leaf no', court: 'moon eye', weather: 'sun cold', wind: 'roam feed', canopy: 'tree', symb: 'bug 0, breed +15%',
};
const read = s => (s || '').split(',').map(q => q.trim()).filter(Boolean).map(q => { const w = q.split(' '), v = /^[a-z]+$/.test(w.at(-1)) && w.at(-1) !== NO ? '' : w.pop(); return { i: w, v }; });
/* food one of you eats a turn, everything else left out */
const eats = S => { const C = SIM.clone(S), me = SIM.me(C); for (const s of C.sp) if (s !== me) s.pop = 0; C.weather = null; me.pop = 20; C.food = 200; return (SIM.forecast(C, 'feed').need || 0) / 20; };
const after = (S, o) => { const C = SIM.clone(S); SIM.take(C, o); return C; };
function parts(S, o) {
  const tr = SIM.offerTraits(S, o), tx = o.type === 'part' || o.type === 'grow' || o.type === 'acclim' ? SIM.tax(S, tr) : {}, d = {}, op = SIM.opens(S, o), M = MUTS[o.id] || {}, was = eats(S), said = M.eat || o.type === 'perk' || o.type === 'form' || FUSE[o.id];
  for (const t of [tr, tx]) for (const k in t) d[k] = (d[k] || 0) + t[k]; const more = said || !was ? 0 : Math.round((eats(after(S, o)) / was - 1) * 100);
  return { d: Object.entries(d).filter(e => e[1]).map(([k, v]) => [k, +v.toFixed(1)]), op, more };
}
/* a mutation, fusion or Form by itself, as The Room keeps it: no animal, so only what is true for every one */
const plain = id => { const [g, b] = (MORE[id] || '').split('|'), t = Object.entries((MUTS[id] || FUSE[id] || FORMS[id])?.t || {}), f = s => t.filter(e => e[1] * s > 0).map(([k, v]) => ({ i: [trait(k)], v: (v > 0 ? '+' : '') + neg(v), k })); return { good: [...read(g), ...f(1)], bad: [...read(b), ...f(-1)] }; };
/* a part by itself, as it comes in the creator */
const piece = (slot, id) => { const L = Object.entries(DATA.PARTS[slot][id].t).filter(e => e[1]).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1])), f = s => L.filter(e => e[1] * s > 0).map(([k, v]) => ({ i: [trait(k)], v: (v > 0 ? '+' : '') + neg(v), k })); return { good: f(1), bad: f(-1) }; };
const text = o => { if (o.type !== 'perk') return (o.type === 'form' ? FORMS[o.id] : FUSE[o.id] || MUTS[o.id])?.text || ''; const P = PERKS[o.id], R = DATA.RARITY, m = R[o.rar].m / (P.min ? R[P.min].m : 1); return P.text((x, d = 0) => +(x * m).toFixed(d)); };
/* what the change does for mastery: [now, after] in % off what packs take, or nothing */
const master = (S, o) => { const a = SIM.mastery(S)?.off || 0, b = S.tier && !S.tut ? SIM.mastery(after(S, o))?.off || 0 : 0; return b > a ? [a, b] : null; };
function face(S, o) {
  const { d, op, more } = parts(S, o), good = [], bad = [];
  if (o.type === 'perk') { const [i, s] = HABIT[o.id], n = text(o).match(/([+−]?)(\d[\d.]*%?)/); good.push({ i: i.split(' '), v: n ? (s ?? n[1]) + n[2] : '' }); }
  else if (MORE[o.id] && (o.type === 'mut' || o.type === 'form')) { const [g, b] = MORE[o.id].split('|'); good.push(...read(g)); bad.push(...read(b)); }
  const du = SIM.duetOf(S, o); if (du) { const [g, b] = du.sign.split('|'); good.push(...read(g)); bad.push(...read(b)); }
  for (const [k, v] of d.slice().sort((a, b) => Math.abs(b[1]) - Math.abs(a[1]))) (v > 0 ? good : bad).push({ i: [trait(k)], v: (v > 0 ? '+' : '') + neg(v), k });
  { const m = master(S, o); if (m) good.unshift({ i: ['skull'], v: `−${m[1] - m[0]}%` }); }
  if (op.ground) bad.push({ i: ['fly'], v: NO }); if (op.fall) bad.push({ i: ['tree'], v: NO }); if (more > 0) bad.push({ i: ['bowl'], v: `+${more}%` });
  return { good, bad };
}
function words(S, o) {
  const { d, op, more } = parts(S, o), t = SIM.me(S).t, P = o.type === 'perk', f = FUSE[o.id], du = SIM.duetOf(S, o), m = master(S, o);
  return `${m ? `<p class="gold"><span><b>Mastery${m[0] ? '' : ' begins'}.</b> ${m[0] ? `Packs take ${m[1]}% less instead of ${m[0]}%` : `Packs take ${m[1]}% less when you answer them right`}.</span></p>` : ''}${o.type === 'part' || o.type === 'grow' || o.type === 'acclim' ? '' : `<p>${text(o)}</p>`}${d.length ? `<p class="tr">${d.map(([k, v]) => `<span>${TRAITS[k][0]} ${neg(+t[k].toFixed(1))} → <b${v < 0 ? ' class="neg"' : ''}>${neg(+(t[k] + v).toFixed(1))}</b></span>`).join('')}</p>` : ''}${du ? `<p class="gold"><span><b>${du.name}.</b> ${du.text}</span></p>` : ''}${[f?.cost, du?.cost, op.ground && (o.type === 'mut' ? 'You will never fly again.' : 'You will be too heavy to fly.'), op.fall && (o.type === 'mut' ? 'You will never climb again.' : 'You will be too heavy to climb.'), more > 0 && `Each of you needs ${more}% more food.`].filter(Boolean).map(q => `<p class="bad">${q}</p>`).join('')}${op.open.length && !P ? `<p class="good">Opens up ${op.open.join(', ')}</p>` : ''}${op.shut.length ? `<p class="good">Shuts out ${op.shut.join(', ')}</p>` : ''}`;
}
globalThis.CARDS = { face, plain, trait, piece, words, text, HABIT, MORE, NO };
})();
