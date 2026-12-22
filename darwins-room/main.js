/* Darwin's Room: screens, the turn loop, and what is remembered between runs. */
(() => {
const { TRAITS, PARTS, FOUNDERS, BIOMES, ORDER, WEATHER, PHASES, TIERS, ACTIONS, PERKS, RARITY, DIETS, CHIMERAS, EVENTS } = DATA, { FORMS, WAGERS } = RULES;
const $ = s => document.querySelector(s), esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`), app = $('#app'), panel = $('#panel'), stage = $('#stage'), hud = $('#hud'), tools = $('#tools'), sheet = $('#sheet');
const KEY = 'darwins-room.v1', NUM = ['One', 'Two', 'Three'], clamp = (x, a, b) => Math.min(b, Math.max(a, x)), sgn = (n, d = 0) => (n < 0 ? '−' : '+') + Math.abs(n).toFixed(d);
let M = { lv: 1, xp: 0, medals: {}, claimed: {}, runs: 0, wins: 0, sound: true, hints: true }, S = null, D = null, screen = 'title', view = { biome: 'forest', tier: 0 }, busy = false, rate = 1, last = null, result = null;
const scene = new SCENE.Scene($('#view'));

/* ---------- memory ---------- */
const pack = () => ({ M, S, D, screen: S && !S.over ? 'run' : 'title', view, last });
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(pack())); } catch { /* private mode: play on without saving */ } };
const load = o => { if (!o || !o.M) return; M = { ...M, ...o.M }; S = o.S && !o.S.over && o.S.v === 1 ? o.S : null; D = o.D || null; view = o.view || view; last = o.last || null; };

/* ---------- small helpers ---------- */
const pics = new Map();
function pic(s) { const k = `${s.name}.${s.id}.${s.muts?.length || 0}`; if (!pics.has(k)) { if (pics.size > 90) pics.clear(); const L = s.look, t = { armor: 0, ...s.t }; pics.set(k, L.plant ? ART.plant(L.plant, L.c, t, 5, 1.1, .1).lit() : L.bug ? ART.insect({ ...L, armor: t.armor }, .1, 2, 1).lit() : ART.creature(ART.wildLook({ ...s, t, muts: s.muts || [] }), { a: /wing|moth/.test(L.arms) ? 'air' : 'idle', p: .15 }, 1.15, { dir: 1 }).lit()); } return copy(pics.get(k)); }
const copy = c => { const o = document.createElement('canvas'); o.width = c.width; o.height = c.height; o.getContext('2d').drawImage(c, 0, 0); return o; };
const mePic = d => copy(ART.creature(CREATOR.genome(d), { a: 'idle', p: .15 }, 1.2, { dir: 1 }).lit());
const fill = root => { root.querySelectorAll('[data-sp]').forEach(i => { const s = S.sp.find(q => q.id === +i.dataset.sp); if (s) i.replaceWith(s.kind === 'you' ? mePic(D) : pic(s)); }); };
const traitLine = (t, inv) => Object.entries(t).filter(([, v]) => v).map(([k, v]) => `<span>${TRAITS[k][0]} <b class="${v < 0 !== !!inv ? 'neg' : ''}">${sgn(v)}</b></span>`).join('');
const show = (name, html) => { screen = name; app.dataset.screen = name; panel.innerHTML = html; panel.scrollTop = 0; $('#hero').innerHTML = ''; hud.hidden = name !== 'run'; tools.innerHTML = ''; if (name !== 'create') CREATOR.close(); size(); };
const size = () => { scene.resize(); CREATOR.draw(); };
const biome = b => { app.dataset.biome = b; AUDIO.biome(b); };
function open(html, fn) { sheet.innerHTML = `<div>${html}<div class="cl"><button class="b close" data-close>Close</button></div></div>`; sheet.hidden = false; fn && fn(sheet); sheet.querySelector('[data-close]').focus({ preventScroll: true }); }
sheet.onclick = e => { if (e.target === sheet || e.target.closest('[data-close]')) sheet.hidden = true; };
addEventListener('keydown', e => { if (e.key === 'Escape') sheet.hidden = true; });
const unlocked = (b, t) => t ? !!M.medals[b + (t - 1)] : ORDER.indexOf(b) === 0 || !!M.medals[ORDER[ORDER.indexOf(b) - 1] + 0];

/* ---------- title ---------- */
function title() {
  const cast = [CHIMERAS.crabapple, CHIMERAS.pavobear, CHIMERAS.kraquila]; const T = SIM.newRun({ biome: 'forest', tier: 0, parts: FOUNDERS[0].parts, name: '', seed: 7 }); T.sp = [T.sp[0], ...T.sp.filter(s => s.kind === 'plant'), ...cast.map((c, i) => ({ ...T.sp[1], ...SIM.clone(c), id: 80 + i, base: c.pop, muts: [], hist: [], t: { ...T.sp[1].t, ...c.t } }))]; T.show0 = 1; T.turn = 2; const f = D || CREATOR.fresh(FOUNDERS[0]); Object.assign(T, { body: f.body, parts: f.parts, at: f.at, coat: f.c, pat: f.pat });
  biome('forest'); show('title', `${S ? '<button class="b main" id="cont">Continue: turn ' + (S.turn + 1) + ' of ' + S.max + '</button>' : ''}<button class="b ${S ? '' : 'main'}" id="new">${S ? 'Start over with a new species' : 'Make a species'}</button>
    <p class="s dim">Lineage level ${M.lv}. ${M.runs ? `${M.wins} of ${M.runs} species have made it.` : 'Every run raises it, and new levels unlock new parts.'}</p><div class="row end"><button class="b" id="how">How to play</button><button class="b" id="snd">Sound: ${M.sound ? 'on' : 'off'}</button></div>`);
  $('#hero').innerHTML = `<h1>Darwin’s<br>Room</h1><p>Evolve, Survive, Reproduce, Reboot</p>`;
  scene.setup('forest', T); scene.tod = scene.todTo = 2; const spot = { 0: [.2, .92], 80: [.45, .74], 81: [.72, .42], 82: [.24, .3] }; for (const a of scene.agents) { const q = spot[a.sp]; if (q) { a.x = q[0]; a.d = q[1]; a.dir = a.sp === 81 ? 2 : 1; a.wait = 1e9; } }
  if (S) $('#cont').onclick = () => { AUDIO.play('tap'); resume(); }; $('#new').onclick = () => { S = null; create(); }; $('#how').onclick = how; $('#snd').onclick = () => { M.sound = AUDIO.on = !M.sound; save(); $('#snd').textContent = `Sound: ${M.sound ? 'on' : 'off'}`; };
}
const how = () => open(`<h2>How to play</h2><p><b class="gold">The goal.</b> Keep at least two of your species alive until the turns run out. Holding 40% of the biome at the end and reaching a Form earn the other two medals.</p><p><b class="gold">Each turn</b> you pick one of four actions. The numbers on the button come from the real rules, give or take 12% luck. Repeating an action weakens it by 15% each time.</p><p><b class="gold">Everything evolves.</b> When something is about to change, you see what and why two turns ahead. Things that change because of you are marked in red. The more of the biome you hold, the harder it studies you.</p><p><b class="gold">Niches</b> decide your menu. Flying or leaping catches winged prey, strong jaws crack shells, climbing reaches treetops, digging buries food. No body can do all of it: parts clash and cost, only four parts and four habits can develop, and a trait pushed past 6 weakens its opposite.</p><p><b class="gold">Forms</b> are recipes: one trait high enough, plus one habit. They change the rules, so pick one early and build towards it.</p><p><b class="gold">Day and night</b> have different animals. All of them are up at dawn and dusk. A hunter that is asleep barely eats.</p><p><b class="gold">Chimeras</b> are two creatures in one body. Outlast one and you can take one of its parts for good.</p>`);

/* ---------- making a species ---------- */
function create() { biome(view.biome); show('create', ''); scene.S = null; scene.setup(view.biome, null); scene.S = null; scene.agents = []; scene.plants = []; scene.tod = scene.todTo = 1; tools.innerHTML = '<button id="back">Back</button><button id="spin">Turn</button>'; $('#back').onclick = title; $('#spin').onclick = CREATOR.turn; CREATOR.open(M, D, d => { D = d; save(); stages(); }); }

/* ---------- choosing a stage ---------- */
function stages() {
  const T = CREATOR.traitsOf(D), clim = B => { const w = Math.max(...B.temp) - 2 - T.heat, c = -Math.min(...B.temp) - 2 - T.cold; return w > 0 || c > 0 ? `<p class="s bad"><b>${esc(D.name)} would ${w > 0 && c > 0 ? 'overheat by day and freeze by night' : w > 0 ? 'overheat' : 'freeze'} here.</b> ${[w > 0 ? `Needs ${w} more Heat` : '', c > 0 ? `${w > 0 ? '' : 'Needs '}${c} more Cold` : ''].filter(Boolean).join(' and ')}. Skin, ears and tail are the usual fixes.</p>` : `<p class="s good">${esc(D.name)} can stand the usual climate here.</p>`; };
  const draw = () => { const b = view.biome, B = BIOMES[b], open_ = unlocked(b, 0);
    panel.innerHTML = `<div class="biomes">${ORDER.map(k => `<button class="b ${k === b ? 'on' : ''}" data-b="${k}">${BIOMES[k].name}</button>`).join('')}</div><p class="s">${B.line}. ${open_ ? `Temperatures run from ${Math.min(...B.temp)} to +${Math.max(...B.temp)}.` : `<span class="gold">Win ${BIOMES[ORDER[ORDER.indexOf(b) - 1]].name} I to open it.</span>`}</p>${open_ ? clim(B) : ''}
      ${TIERS.map((T, i) => { const ok = unlocked(b, i), m = M.medals[b + i] || 0; return `<button class="card" data-t="${i}" ${ok ? '' : 'disabled style="opacity:.5"'}><h3>${B.name} ${T.name}<span class="medals" aria-label="Medals">${[1, 2, 4].map(q => `<i class="${m & q ? 'on' : ''}"></i>`).join('')}</span></h3><span>${T.turns} turns. ${['Hunters learn slowly.', 'Faster learning, and something invades.', 'Relentless. Invaders, then visitors.'][i]}</span>${ok ? '' : `<div class="gold">Win ${i ? B.name + ' ' + TIERS[i - 1].name : 'the biome before it'} first</div>`}</button>`; }).join('')}
      <p class="s dim">Medals: survive, hold 40% of the biome at the end, take a Form.</p>`;
    panel.querySelectorAll('[data-b]').forEach(e => e.onclick = () => { view.biome = e.dataset.b; AUDIO.play('tap'); biome(view.biome); scene.setup(view.biome, null); scene.agents = []; scene.plants = []; scene.S = null; draw(); }); panel.querySelectorAll('[data-t]').forEach(e => e.onclick = () => { view.tier = +e.dataset.t; begin(); }); };
  show('stages', ''); biome(view.biome); scene.setup(view.biome, null); scene.S = null; scene.agents = []; scene.plants = []; scene.tod = scene.todTo = 2.2; tools.innerHTML = '<button id="back">Back to species</button>'; $('#back').onclick = create; draw();
}
function begin() {
  const sh = CREATOR.shapeTraits(D), G = CREATOR.genome(D);
  S = SIM.newRun({ biome: view.biome, tier: view.tier, parts: { ...D.parts }, coat: [...D.c], name: D.name, seed: Math.random() * 2 ** 31 | 0, rerolls: 2, mod: sh.t, upAdj: sh.up, body: G.body });
  S.at = SIM.clone(D.at); S.pat = D.pat; S.picks = 0; S.rr = S.diet === 'omni' ? 4 : 2; last = null; AUDIO.play('level'); resume();
}
function resume() { D ||= CREATOR.fresh(FOUNDERS[0]); view = { biome: S.biome, tier: S.tier }; pics.clear(); biome(S.biome); show('run', ''); scene.setup(S.biome, S); scene.wx = S.weather?.id || null; scene.wxS = scene.wx; scene.wxK = scene.wx ? 1 : 0; tools.innerHTML = '<button id="menu">Menu</button>'; $('#menu').onclick = menu; next(); }
const menu = () => { open(`<h2>${esc(S.name)}, ${BIOMES[S.biome].name} ${TIERS[S.tier].name}</h2><button class="b" id="m1">How to play</button><button class="b" id="m2">Sound: ${M.sound ? 'on' : 'off'}</button><button class="b" id="m3">Save and leave</button>`); $('#m1').onclick = how; $('#m2').onclick = e => { M.sound = AUDIO.on = !M.sound; e.target.textContent = `Sound: ${M.sound ? 'on' : 'off'}`; save(); }; $('#m3').onclick = () => { if (busy) return; sheet.hidden = true; save(); title(); }; };

/* ---------- HUD ---------- */
function head() {
  const n = SIM.heads(S), dom = SIM.dominion(S), att = SIM.attention(S), turns = S.food / Math.max(.1, SIM.me(S).pop * (.72 + S.up * .013 + SIM.me(S).t.size * .035)), marks = new Set([...S.arrivals, ...S.events.filter(e => e[0] - S.turn <= 3).map(e => e[0])]);
  hud.innerHTML = `<div class="track" role="img" aria-label="Turn ${S.turn + 1} of ${S.max}">${Array.from({ length: S.max }, (_, i) => `<i class="p${i % 4} ${i < S.turn ? 'done' : i === S.turn ? 'now' : ''} ${marks.has(i) && i >= S.turn ? 'ev' : S.next?.at === i ? 'ev wx' : ''}"></i>`).join('')}</div>
    <div class="stats"><div class="chip"><b>${n}</b><span>${esc(S.name)}</span></div><div class="chip"><b class="${turns < .8 ? 'bad' : ''}">${turns.toFixed(1)}</b><span>${S.cache > 1 ? `fed, +${Math.round(S.cache)}` : 'turns fed'}</span></div><div class="chip" style="--c:${dom >= .4 ? 'var(--good)' : 'var(--gold)'}"><b class="meter" role="img" aria-label="${Math.round(dom * 100)} percent, goal 40"><i style="width:${clamp(dom * 125, 2, 100)}%"></i></b><span>territory</span></div><div class="chip" style="--c:var(--bad)"><b class="${att > .6 ? 'bad' : ''}">${['Low', 'Wary', 'High', 'Fierce'][Math.min(3, att * 4 | 0)]}</b><span>attention</span></div></div>`;
}

/* ---------- the text box ---------- */
const by = id => S.sp.find(s => s.id === id), line = (ic, html, cls = '') => `<div class="line ${cls}">${ic}<span>${html}</span></div>`, art = id => `<i data-sp="${id}"></i>`, sym = (t, c = '') => `<i class="ic ${c}">${t}</i>`;
const why = (s, vs) => vs === 0 ? ` <span class="bad">because of you</span>` : vs === 'climate' ? ' against the climate' : vs != null && by(vs) ? ` against ${by(vs).name}` : '';
function past(R) {
  const o = []; if (!R) return o; const ate = R.ate.slice().sort((a, b) => b.food - a.food)[0];
  for (const e of R.events) {
    if (e.type === 'mut') { if (e.vs === 0 || o.length < 2) o.push(line(art(e.id), e.copy ? `<b>${e.name}</b> copied your <b>${TRAITS[e.trait][0]}</b>. <span class="bad">${sgn(e.amt)}</span>` : `<b>${e.name}</b> evolved: ${TRAITS[e.trait][0]} ${sgn(e.amt)}${why(by(e.id), e.vs)}`)); }
    else if (e.type === 'extinct') o.push(line(art(e.id), `<b>${e.name}</b> died out${e.by ? '. You ate the last of them' : ''}.`)); else if (e.type === 'repelled') o.push(line(art(e.id), `<b class="good">${e.name} is gone for good.</b>`));
    else if (e.type === 'omen') o.push(line(sym('!', 'bad'), `<b class="bad">${e.text}.</b> Three turns.`)); else if (e.type === 'weather') o.push(line(sym('~', 'gold'), `<b>${WEATHER[e.id].name}</b> has begun. ${WEATHER[e.id].line}.`)); else o.push(line(sym(e.type === 'good' ? '+' : '−', e.type), e.text));
  }
  const L = [[R.hunted, 'hunters'], [R.parasites, 'parasites'], [R.hunger, 'hunger'], [R.exposure, R.temp < 0 ? 'cold' : 'heat']].filter(q => q[0] >= .5).map(q => `${Math.round(q[0])} to ${q[1]}`), h = R.eatenBy.slice().sort((a, b) => b.n - a.n)[0];
  if (R.stash > 2) o.push(line(sym('+', 'good'), `Buried ${Math.round(R.stash)} food for later.`)); else if (R.stash < -1) o.push(line(sym('−', 'gold'), `Dug up ${Math.round(-R.stash)} buried food to live on.`)); o.unshift(line(h && h.n > .5 ? art(h.id) : ate ? art(ate.id) : sym('='), `${R.born >= .5 ? `<span class="good">${Math.round(R.born)} born</span>` : 'No young'}, ${L.length ? `<span class="bad">lost ${L.join(', ')}</span>` : 'none lost'}.${ate ? ` Fed mostly on ${ate.name}.` : ''}`)); return o;
}
function coming(F) {
  const o = [], T = F.feed.eatenBy.concat(F.hide.eatenBy).reduce((m, e) => (m[e.id] = Math.max(m[e.id] || 0, e.n), m), {}), env = SIM.envOf(S, 'feed'), ex = SIM.exposure(SIM.me(S).t, env.temp);
  const th = Object.entries(T).filter(e => e[1] > .4).sort((a, b) => b[1] - a[1]).slice(0, 2); for (const [id, n] of th) o.push(line(art(id), `<b>${by(+id).name}</b> is hunting you: <b class="bad">about ${Math.max(1, Math.round(n))}</b> if you stay in the open`));
  if (ex > 0) o.push(line(sym(env.temp < 0 ? '−' : '+', 'bad'), `Deadly ${env.temp < 0 ? 'cold' : 'heat'} now. <b>${env.temp < 0 ? 'Cold' : 'Heat'} ${Math.ceil(ex)}</b> more would make you safe.`));
  for (const s of S.sp.filter(s => s.plan && s.pop > 0).sort((a, b) => (b.plan.vs === 0) - (a.plan.vs === 0)).slice(0, 3)) o.push(line(art(s.id), `<b>${s.name}</b> is growing ${TRAITS[s.plan.trait][0]} ${sgn(s.plan.amt)}${why(s, s.plan.vs)}, ${s.plan.left > 1 ? 'in 2 turns' : 'next turn'}`));
  if (S.next) o.push(line(sym('~', 'gold'), `<b>${WEATHER[S.next.id].name}</b> in ${S.next.at - S.turn}: ${WEATHER[S.next.id].line.toLowerCase()}`)); if (S.weather) o.push(line(sym('~', 'gold'), `<b>${WEATHER[S.weather.id].name}</b>, ${S.weather.left} more. ${WEATHER[S.weather.id].line}`));
  if (S.arrivals[0] - S.turn <= 3 && S.arrivals.length) o.push(line(sym('!', 'bad'), `A newcomer arrives in ${Math.max(1, S.arrivals[0] - S.turn)}. You choose which.`)); if (S.events[0] && S.events[0][0] - S.turn <= 3) o.push(line(sym('!', 'bad'), `${EVENTS[S.events[0][1]].warn}: ${Math.max(1, S.events[0][0] - S.turn)}`));
  const slp = S.sp.filter(s => s.kind === 'carn' && s.pop > 1 && !SIM.awake(s, S.turn)).map(s => s.name); if (slp.length) o.push(line(sym('z'), `<span class="dim">Asleep: ${slp.join(', ')}</span>`)); return o;
}
const HINTS = ['<b>Goal:</b> have at least 2 alive when the bar at the top fills. Each button below shows what it should do to your numbers.', 'Doing the same thing twice in a row works worse each time. Alternate.', 'Animals change with the clock. Hunters that sleep by day come out at dusk.', 'Growing past 12% of the biome draws attention, and hunters start adapting to you.'];
function decide() {
  app.dataset.q = 'decide';   busy = false; head(); const F = Object.fromEntries(Object.keys(ACTIONS).map(a => [a, SIM.forecast(S, a)])), p = S.turn % 4, hint = M.hints && M.runs < 2 && HINTS[S.turn], pop = SIM.me(S).pop, d = r => Math.round(r.to) - Math.round(pop);
  panel.innerHTML = `${hint ? `<div class="hint">${hint}</div>` : ''}<div class="feed">${past(last).slice(0, 3).join('')}${coming(F).join('')}</div>
    <div class="acts">${Object.entries(ACTIONS).map(([k, a]) => { const r = F[k], n = d(r), f = r.food - S.food, x = r.xp; return `<button class="act" data-a="${k}"><strong>${a.name}</strong><span><b class="${n < 0 ? 'bad' : n > 0 ? 'good' : 'dim'}">${n ? sgn(n) + ' alive' : 'steady'}</b><b class="${f < -1 ? 'bad' : 'dim'}">${sgn(Math.round(f))} food</b>${k === 'roam' ? '<b class="gold">evo ×2</b>' : ''}</span></button>`; }).join('')}</div>
    <div class="foot"><button class="b" id="stats">Stats</button><div class="xp">${PHASES[p]}. Evolution ${Math.floor(S.xp)}/${Math.round(SIM.need(S))}<div class="bar"><i style="width:${clamp(S.xp / SIM.need(S) * 100, 0, 100)}%"></i></div></div></div>`;
  fill(panel); panel.querySelectorAll('[data-a]').forEach(b => b.onclick = () => act(b.dataset.a)); $('#stats').onclick = () => stats();
}
function act(a) {
  if (busy) return; busy = true; rate = 1; AUDIO.play('tap'); const acts = panel.querySelector('.acts'); acts.inert = true; const R = SIM.step(S, a); last = R; save();
  const dur = scene.play(R, S), feed = panel.querySelector('.feed'), L = past(R); panel.querySelector('.hint')?.remove(); feed.innerHTML = ''; feed.scrollTop = 0; L.forEach((h, i) => scene.after(.35 + i * .45, () => { feed.insertAdjacentHTML('beforeend', h.replace('class="line ', 'class="line new ')); fill(feed); feed.scrollTop = 1e4; }));
  if (R.events.some(e => e.type === 'omen')) scene.after(1.6, () => AUDIO.play('omen')); scene.after(1.2, head); scene.after(Math.max(dur, .8 + L.length * .45), () => { rate = 1; if (screen === 'run') next(); });
}
function next() { save(); if (S.over) return end(); const q = S.queue[0]; if (!q) return decide(); app.dataset.q = q.q; busy = false; head(); ({ level, arrive, wager, event })[q.q](q); }
const done = () => { S.queue.shift(); S.pend = null; next(); };

/* ---------- choices ---------- */
function level(q) {
  S.pend ||= SIM.offers(S, q); const t = SIM.me(S).t; AUDIO.play(S.pend.some(o => o.type === 'form') ? 'form' : 'level');
  const lead = Object.keys(FORMS).filter(f => SIM.formOk(S, f) && !S.forms.includes(f)).sort((a, b) => SIM.formState(S, b).score - SIM.formState(S, a).score).slice(0, 3);
  const use = SIM.slots(S), card = (o, i) => { if (o.type === 'form') { const f = FORMS[o.id]; return `<button class="card form" data-i="${i}"><h3>${f.name}<em>Form</em></h3>${f.text}</button>`; }
    const tr = SIM.offerTraits(S, o), tx = SIM.tax(S, tr), op = SIM.opens(S, o), P = o.type === 'perk' && PERKS[o.id], part = o.type === 'part' && PARTS[o.slot][o.id], m = P ? RARITY[o.rar].m / (P.min ? RARITY[P.min].m : 1) : 0, f = lead.find(f => P ? FORMS[f].perk === o.id && !S.perks[o.id] : Object.keys(FORMS[f].need).some(k => tr[k] > 0 && t[k] < FORMS[f].need[k]));
    const name = P ? P.name : part ? part.upName : o.type === 'grow' ? 'Growth spurt' : o.k === 'heat' ? 'Sun-hardened' : 'Winter coat', sub = P ? P.text((x, d = 0) => +(x * m).toFixed(d)) : Object.entries(tr).filter(e => e[1]).map(([k, v]) => `<span>${TRAITS[k][0]} ${t[k]} → <b>${+(t[k] + v).toFixed(1)}</b></span>`).join('') + Object.entries(tx).map(([k, v]) => `<span>${TRAITS[k][0]} ${t[k]} → <b class="neg">${+(t[k] + v).toFixed(1)}</b></span>`).join(''), eff = (op.ground ? '<div class="bad">You will be too heavy to fly</div>' : '') + (op.open.length ? `<div class="good">Opens up ${op.open.join(', ')}</div>` : '') + (op.shut.length ? `<div class="good">Shuts out ${op.shut.join(', ')}</div>` : ''), fresh = P ? !S.perks[o.id] : part ? !S.dev[o.slot] : false;
    return `<button class="card r${o.rar}" data-i="${i}"><h3>${name}<em>${RARITY[o.rar].name}${fresh ? `, ${P ? 'habit' : 'part'} ${use[P ? 'perks' : 'parts'] + 1} of 4` : ''}</em></h3><div class="tr">${sub}</div>${eff}${f ? `<div class="toward">Towards ${FORMS[f].name}: ${need(f)}</div>` : ''}</button>`; };
  panel.innerHTML = `<h2 style="font-size:27px">${q.why ? esc(q.why) : `${esc(S.name)} can change`}</h2>${S.pend.map(card).join('')}<div class="row end"><button class="b" id="stats" style="flex:0 0 auto">Stats</button><button class="b" id="rr" ${S.rr ? '' : 'disabled'}>Reroll (${S.rr})</button><button class="b" id="sk">Eat instead</button></div>`;
  panel.querySelectorAll('[data-i]').forEach(b => b.onclick = () => { const o = S.pend[b.dataset.i]; SIM.take(S, o); S.picks++; AUDIO.play(o.type === 'form' ? 'form' : 'level'); for (const a of scene.herd()) { scene.puff(a, '#ffe890', 12, 1); a.hop = 1; } done(); });
  $('#rr').onclick = () => { S.rr--; S.pend = null; level(q); }; $('#sk').onclick = () => { SIM.skip(S); done(); }; $('#stats').onclick = () => stats();
}
const need = f => Object.entries(FORMS[f].need).map(([k, v]) => `${TRAITS[k][0]} ${Math.min(v, SIM.me(S).t[k])}/${v}`).join(', ') + `, ${PERKS[FORMS[f].perk].name}${S.perks[FORMS[f].perk] ? ' ✓' : ''}`;
function danger(d) { const C = SIM.clone(S), id = C.id; SIM.invade(C, d); C.sp[0].t = SIM.me(S).t; if (d.when) C.turn += d.when === 'day' ? (5 - C.turn % 4) % 4 : (7 - C.turn % 4) % 4; const n = SIM.forecast(C, 'feed').eatenBy.find(e => e.id === id)?.n || 0; return n < .15 ? ['No threat to you now', 'good'] : n < .8 ? ['Could take 1 of you a turn', 'gold'] : [`Could take ${Math.round(n)} of you a turn`, 'bad']; }
function arrive(q) {
  const L = SIM.invaders(S, q.n); if (!L.length) return done(); AUDIO.play('omen');
  panel.innerHTML = `<h2 style="font-size:27px">Someone is moving in</h2><p class="s dim">One of these will stay. You learn something from whichever you allow.</p>${L.map((d, i) => { const [w, c] = danger(d); return `<button class="card pic" data-i="${i}"><i data-p="${i}"></i><div><h3>${d.name}</h3><div class="dim">${d.mix ? d.mix + '. ' : ''}${DIETS[d.kind].name}${d.when ? `, ${d.when === 'day' ? 'by day' : 'by night'}` : ''}</div><div class="${c}">${w}</div><div class="tr">You gain ${traitLine(d.gift)}</div></div></button>`; }).join('')}<div class="foot row end"><button class="b" id="stats" style="flex:0 0 auto">Stats</button></div>`; $('#stats').onclick = () => stats();
  panel.querySelectorAll('[data-p]').forEach(i => i.replaceWith(pic({ ...L[i.dataset.p], id: 'n' }))); panel.querySelectorAll('[data-i]').forEach(b => b.onclick = () => { SIM.invade(S, L[b.dataset.i]); AUDIO.play('tap'); scene.sync(S); done(); });
}
function wager(q) {
  const w = WAGERS.find(w => w.id === q.id); AUDIO.play('tap'); panel.innerHTML = `<h2 style="font-size:27px">${w.name}</h2><p>${w.text}</p><div class="card"><span class="good">${w.good}.</span></div><div class="card"><span class="bad">${w.bad}.</span></div><div class="row end"><button class="b" id="stats" style="flex:0 0 auto">Stats</button><button class="b" id="no">Walk past</button><button class="b main" id="yes">Take it</button></div>`;
  $('#stats').onclick = () => stats(); $('#no').onclick = done; $('#yes').onclick = () => { SIM.accept(S, w.id); scene.sync(S); AUDIO.play('level'); S.over = SIM.heads(S) < 2 ? 'extinct' : S.over; done(); };
}
function event(q) {
  const e = EVENTS[q.key], s = by(q.id); if (!s) return done(); if (e.sp.alien) { scene.starfall(q.id); AUDIO.play('fall'); } else { scene.flash = .4; AUDIO.play('omen'); }
  panel.innerHTML = `<h2 style="font-size:27px" class="bad">${e.sp.alien ? 'Something has landed' : 'An invasive species'}</h2><div class="card pic"><i data-sp="${q.id}"></i><div><h3>${s.name}</h3><div class="dim">${e.sp.mix}. ${DIETS[s.kind].name}${s.when ? `, ${s.when === 'day' ? 'by day' : 'by night'}` : ''}</div>${e.text}</div></div><p class="s"><b class="gold">Drive it to extinction for an Epic upgrade.</b> It gets no reinforcements, so ${s.kind === 'herb' ? 'grazing the plants down starves it' + (S.diet === 'herb' ? '' : ', and so does eating it') : 'armour, speed and hiding starve it'}.</p><div class="row end"><button class="b" id="stats" style="flex:0 0 auto">Stats</button><button class="b main" id="ok">Carry on</button></div>`; fill(panel); $('#stats').onclick = () => stats(); $('#ok').onclick = done;
}

/* ---------- looking things up ---------- */
const lock = s => s.kind === 'plant' ? 'Food too high: fly, climb or reach Size 7' : SIM.abil(S, s).fly && SIM.access(S, SIM.me(S), { ...s, t: { ...s.t, armor: 0 } }) < .5 ? 'Out of reach: you need to fly or leap' : 'Shell too thick: needs Bite 6';
const SENS = { plant: 'Plant', bug: 'Insect', para: 'Parasite' };
function others(id) {
  const Y = SIM.me(S), env = SIM.envOf(S, null), rel = s => { const a = SIM.edge(S, s, Y, env), b = SIM.edge(S, Y, s, env); return (a ? `<span class="${a > 1 ? 'bad' : 'gold'}">${a > 1.4 ? 'Hunts you well' : a > .5 ? 'Can hunt you' : 'Struggles to hunt you'}</span> ` : '') + (b ? SIM.access(S, Y, s) < .5 ? `<span class="dim">${lock(s)}</span>` : `<span class="good">${b > 1.4 ? 'Easy food' : b > .6 ? 'Fair food' : 'Hard to eat'}</span>` : ''); };
  const spark = h => { const m = Math.max(1, ...h), n = Math.max(1, h.length - 1); return `<svg viewBox="0 0 64 22" aria-hidden="true"><polyline fill="none" stroke="var(--gold)" stroke-width="2" points="${h.map((v, i) => `${(i / n * 62 + 1).toFixed(1)},${(20 - v / m * 18).toFixed(1)}`).join(' ')}"/></svg>`; };
  const ord = { carn: 0, omni: 1, para: 2, herb: 3, bug: 4, plant: 5 };
  return `<p class="s dim">Tap a species for its traits. Numbers are how many there are; the line is their history.</p>${S.sp.filter(s => s.kind !== 'you' && s.pop > .5).sort((a, b) => ord[a.kind] - ord[b.kind]).map(s => `<details class="sp" ${s.id === id ? 'open' : ''}><summary><i data-sp="${s.id}"></i><div class="s"><h3>${s.name}</h3><span class="dim">${SENS[s.kind] || DIETS[s.kind].name}${s.when ? (s.when === 'day' ? ', by day' : ', by night') : ''}</span><br>${rel(s)}</div><div><div class="num">${Math.round(s.pop)}</div>${spark(s.hist)}</div></summary>${s.mix ? `<p class="s gold">${s.mix}</p>` : ''}<div class="tr s">${Object.entries(s.t).filter(e => e[1] > 0).map(([k, v]) => `<span>${TRAITS[k][0]} ${Math.round(v)}${k in Y.t ? ` <span class="dim">(you ${Y.t[k]})</span>` : ''}</span>`).join('')}</div>${s.muts.length ? `<p class="s dim">Has evolved ${s.muts.slice(-4).map(m => TRAITS[m.trait][0] + (m.vs === 0 ? ' because of you' : '')).join(', ')}.</p>` : ''}</details>`).join('')}${S.sp.some(s => s.pop <= 0) ? `<p class="s dim">Gone: ${S.sp.filter(s => s.pop <= 0).map(s => s.name).join(', ')}</p>` : ''}`;
}
function niche() { const Y = SIM.me(S), a = SIM.abil(S, Y), L = [[a.fly, 'Flies', 'catches winged prey, and ground hunters reach you far less. A third fewer young, and a lot more food needed'], [a.wings && !a.fly, 'Grounded', 'too big or too armoured to fly: needs Size and Armour of 6 or less'], [a.leap, 'Leaps', 'catches winged prey'], [a.climb, 'Climbs', SIM.me(S).t.size <= 4 ? 'reaches treetop food, sheds ticks, and hides where heavier hunters cannot follow' : 'reaches treetop food. At Size 4 or less it would also escape heavy hunters and ticks'], [a.crack >= 1, 'Cracks shells', 'armoured prey is on the menu'], [a.dig, 'Digs', 'pulls sleeping animals out of their dens'], [a.hoard, 'Hoards', 'buries spare food, eaten when you run short. A little rots each turn'], [Y.t.armor >= SIM.SHELL, 'Shelled', 'hunters below Bite 6 barely hurt you']].filter(q => q[0]); return `<p class="s">${L.length ? L.map(q => `<b class="gold">${q[1]}</b>: ${q[2]}.`).join('<br>') : 'None yet. Generalists get by on what is easy to reach, and lose to anything that specialises.'}</p>`; }
function mineHTML() {
  const t = SIM.me(S).t, fs = Object.keys(FORMS).filter(f => SIM.formOk(S, f)).sort((a, b) => S.forms.includes(b) - S.forms.includes(a) || SIM.formState(S, b).score - SIM.formState(S, a).score);
  const Y = SIM.me(S), F = SIM.forecast(S, 'feed'), dead = Object.values(S.deaths).reduce((a, b) => a + b, 0);
  return `<div class="sp"><div class="who"><i data-sp="0"></i><div><h3>${esc(S.name)}</h3><p class="s dim">${DIETS[S.diet].name}, evolution ${S.level}, holding ${Math.round(SIM.dominion(S) * 100)}% of the biome</p></div></div></div>
    <h3>Population</h3>${chart([[Y.hist, 'var(--gold)']])}<div class="facts">${[[SIM.heads(S), 'alive'], [Math.round(S.peakPop), 'at the peak'], [Math.round(S.born), 'born'], [Math.round(dead), 'died'], [Math.round(S.kills), 'prey eaten'], [`${Math.round(S.food)}/${Math.round(SIM.foodCap(S))}`, 'food held'], [F.need.toFixed(0), 'food needed a turn'], [Math.round(S.cache || 0), 'food buried']].map(([n, l]) => `<div><b class="num">${n}</b><span>${l}</span></div>`).join('')}</div>
    <h3>Traits</h3><div class="bars">${Object.entries(t).map(([k, v]) => `<div title="${TRAITS[k][1]}"><span>${TRAITS[k][0]}</span><span class="bar"><i style="width:${clamp(v * 7, 0, 100)}%"></i></span><span class="num ${v < 0 ? 'bad' : ''}">${v}</span></div>`).join('')}</div><h3>Niche</h3>${niche()}<p class="s dim">Developed ${SIM.slots(S).parts} of 4 parts and ${SIM.slots(S).perks} of 4 habits. Your best of Speed, Stealth, Bite and Toxin sets your mastery: 6 makes every contest easier, 8 much easier, and below 6 everything is harder. Armour counts only when you are being hunted, and past 6 it helps less and makes you hungrier. Past 6, each trait eats into its opposite: Speed and Armour, Size and Stealth, Fertility and Bite, Toxin and Gut.</p>${Object.keys(S.perks).length ? `<h3>Habits</h3><p class="s">${Object.entries(S.perks).map(([k, p]) => `<b>${PERKS[k].name}</b>: ${PERKS[k].text((x, d = 0) => +(x * p.v).toFixed(d))}`).join('<br>')}</p>` : ''}<h3>Forms <span class="dim s">up to two</span></h3>${fs.map(f => `<div class="sp ${S.forms.includes(f) ? 'gold' : ''}"><h3>${FORMS[f].name}${S.forms.includes(f) ? ', taken' : ''}</h3><p class="s">${FORMS[f].text}</p><p class="s gold">${need(f)}</p><div class="bar"><i style="width:${SIM.formState(S, f).score * 100}%"></i></div></div>`).join('')}`;
}
/* a small line chart; one [history, colour] pair per line */
function chart(L) { const m = Math.max(1, ...L.flatMap(l => l[0])), w = 320, h = 84; return `<svg class="chart" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" role="img" aria-label="Over time, highest ${Math.round(m)}">${L.map(([d, c]) => `<polyline fill="none" stroke="${c}" stroke-width="3" vector-effect="non-scaling-stroke" points="${d.map((v, i) => `${(i / Math.max(1, S.max) * w).toFixed(1)},${(h - 3 - v / m * (h - 8)).toFixed(1)}`).join(' ')}"/>`).join('')}</svg><div class="axis"><span>Start</span><span>highest ${Math.round(m)}</span><span>turn ${S.max}</span></div>`; }
function biomeHTML() {
  const B = BIOMES[S.biome], T = SIM.me(S).t, p = S.turn % 4, live = S.sp.filter(s => s.pop > .5), animals = live.filter(s => !['plant', 'bug', 'para'].includes(s.kind)), mass = s => s.pop * (1 + s.t.size * .18), all = animals.reduce((n, s) => n + mass(s), 0), plants = S.sp.filter(s => s.kind === 'plant'), veg = plants[0].hist.map((_, i) => plants.reduce((n, s) => n + (s.hist[i] || 0), 0)), cap = plants.reduce((n, s) => n + s.base * 2.1, 0), cover = Math.round(plants.reduce((n, s) => n + s.pop, 0) / cap * 100);
  const muts = S.sp.flatMap(s => s.kind === 'you' ? [] : s.muts), you = muts.filter(q => q.vs === 0).length, tally = Object.entries(muts.reduce((o, q) => (o[q.trait] = (o[q.trait] || 0) + 1, o), {})).sort((a, b) => b[1] - a[1]).slice(0, 4), harsh = TIERS[S.tier].harsh, up = w => animals.concat(live.filter(s => s.kind === 'bug')).filter(s => s.when === w).map(s => s.name).join(', ') || 'none', att = Math.round(SIM.attention(S) * 100);
  return `<p>${B.name} ${TIERS[S.tier].name}, ${PHASES[p].toLowerCase()}. Turn ${S.turn + 1} of ${S.max}.</p>
    <h3>Climate</h3>${B.temp.map((t, i) => { const v = t + Math.sign(t) * harsh * .5, ex = SIM.exposure(T, v); return `<div class="tally t2"><span class="${i === p ? 'gold' : ''}">${PHASES[i]}</span><span class="num">${sgn(v, v % 1 ? 1 : 0)}</span><span class="${ex ? 'bad' : 'good'}">${ex ? `${v < 0 ? 'Freezing' : 'Burning'}: needs ${ex} more ${v < 0 ? 'Cold' : 'Heat'}` : 'You are comfortable'}</span></div>`; }).join('')}
    <p class="s">${S.weather ? `<b class="gold">${WEATHER[S.weather.id].name}</b> for ${S.weather.left} more. ${WEATHER[S.weather.id].line}.` : 'Clear for now.'} ${S.next ? `<b class="gold">${WEATHER[S.next.id].name}</b> arrives in ${S.next.at - S.turn}.` : ''}</p>
    <h3>Plant cover <span class="${cover < 25 ? 'bad' : 'good'}">${cover}%</span></h3>${chart([[veg, 'var(--good)']])}
    <h3>Who holds the land</h3>${animals.sort((a, b) => mass(b) - mass(a)).map(s => `<div class="tally"><span>${esc(s.name)}</span><div class="bar"><i style="width:${mass(s) / all * 100}%;--c:${s.kind === 'you' ? 'var(--gold)' : s.kind === 'carn' ? 'var(--bad)' : 'var(--edge)'}"></i></div><span class="num">${Math.round(mass(s) / all * 100)}%</span></div>`).join('')}
    <h3>How it is answering you</h3><p class="s">Attention ${att}%. It has evolved ${muts.length} ${muts.length === 1 ? 'time' : 'times'}, ${you} because of you.${tally.length ? ` Mostly ${tally.map(([k, n]) => `${TRAITS[k][0]} (${n})`).join(', ')}.` : ''}</p>
    <h3>Day and night</h3><p class="s"><b>Out by day:</b> ${up('day')}.<br><b>Out by night:</b> ${up('night')}.</p>`;
}
let statTab = 'mine';
function stats(t = statTab, id) {
  statTab = t; const T = { mine: 'Yours', others: 'Others', biome: 'Biome' };
  open(`<div class="tabs st">${Object.entries(T).map(([k, n]) => `<button data-st="${k}" class="${k === t ? 'on' : ''}" aria-pressed="${k === t}">${n}</button>`).join('')}</div>${t === 'mine' ? mineHTML() : t === 'others' ? others(id) : biomeHTML()}`, fill);
  sheet.querySelectorAll('[data-st]').forEach(b => b.onclick = () => { AUDIO.play('tap'); stats(b.dataset.st); }); const top = sheet.firstElementChild; top.scrollTop = 0; if (id) { const o = sheet.querySelector('details[open]'); if (o) top.scrollTop = o.offsetTop - 80; }
}
stage.addEventListener('click', e => { if (screen !== 'run' || e.target.closest('button')) return; if (busy) { rate = 4; return; } const r = stage.getBoundingClientRect(), id = scene.hit(e.clientX - r.left, e.clientY - r.top); if (id === 0) stats('mine'); else if (id) stats('others', id); });

/* ---------- the end ---------- */
function end() {
  app.dataset.q = '';
  if (!result || result.S !== S) result = settle(); const { won, m, gain, news, claim } = result, k = view.biome + view.tier; AUDIO.play(won ? 'win' : 'lose'); save(); scene.wx = null;
  const D0 = Object.entries({ Hunters: S.deaths.hunted, Parasites: S.deaths.parasites, Weather: S.deaths.exposure, Hunger: S.deaths.hunger }).sort((a, b) => b[1] - a[1]), max = Math.max(1, D0[0][1]), top = Object.entries(S.by).sort((a, b) => b[1] - a[1])[0];
  const tip = { Hunters: `${top ? top[0] + ' did the most damage. ' : ''}Armour, Speed or Stealth above theirs shuts a hunter down, and Hide cuts its catch.`, Parasites: 'Immunity, or a turn of Roam, shakes them off.', Weather: `Fur helps with cold, scales with heat. Weather is announced three turns ahead.`, Hunger: 'Keep a turn of food in store before you Breed, and watch upkeep in the creator.' }[D0[0][0]];
  show('end', `<h2 style="font-size:32px">${won ? `${esc(S.name)} endures` : `${esc(S.name)} is gone`}</h2><p>${won ? `${SIM.heads(S)} alive after ${S.max} turns, holding ${Math.round(SIM.dominion(S) * 100)}% of the ${BIOMES[S.biome].name.toLowerCase()}.` : `Turn ${S.turn} of ${S.max}. At the peak there were ${Math.round(S.peakPop)}.`}</p>
    <p class="s"><span class="medals" style="vertical-align:-2px">${[1, 2, 4].map(q => `<i class="${m & q ? 'on' : ''}"></i>`).join('')}</span> ${['Survive', 'Hold 40%', 'Take a Form'].map((n, i) => `<span class="${m & 1 << i ? 'gold' : 'dim'}">${n}</span>`).join(', ')}</p>
    ${D0.map(([n, v]) => `<div class="tally"><span>${n}</span><div class="bar"><i style="width:${v / max * 100}%;--c:var(--bad)"></i></div><span class="num">${Math.round(v)}</span></div>`).join('')}${won ? '' : `<p class="s"><b class="gold">What got you:</b> ${tip}</p>`}
    <div><div class="s">Lineage level ${M.lv} <span class="good">+${gain} experience</span></div><div class="bar" style="margin-top:4px"><i style="width:${M.xp}%"></i></div></div>
    ${news.length ? `<h3>New parts</h3><div class="unl">${news.map((n, i) => `<div class="card"><i data-n="${i}"></i>${PARTS[n[0]][n[1]].name}</div>`).join('')}</div>` : ''}${claim.length && !result.took ? `<h3>Take one part to keep</h3><div class="unl">${claim.map((n, i) => `<button class="card" data-c="${i}"><i data-k="${i}"></i>${PARTS[n[0]][n[1]].name}<div class="dim">${PARTS[n[0]][n[1]].from}</div></button>`).join('')}</div>` : result.took ? `<p class="gold">${result.took} is yours in the creator.</p>` : ''}
    <div class="row end"><button class="b" id="stats" style="flex:0 0 auto">Stats</button><button class="b" id="ed">Change species</button><button class="b main" id="ag">${won ? 'Next stage' : 'Try again'}</button></div>`);
  panel.querySelectorAll('[data-n]').forEach(i => i.replaceWith(CREATOR.thumb(...news[i.dataset.n].slice(0, 2), D))); panel.querySelectorAll('[data-k]').forEach(i => i.replaceWith(CREATOR.thumb(...claim[i.dataset.k].slice(0, 2), D)));
  panel.querySelectorAll('[data-c]').forEach(b => b.onclick = () => { const n = claim[b.dataset.c]; M.claimed[n[0] + '.' + n[1]] = 1; result.took = PARTS[n[0]][n[1]].name; end(); }); $('#stats').onclick = () => stats(); const fin = f => () => { S = null; result = null; save(); f(); }; $('#ed').onclick = fin(create); $('#ag').onclick = fin(won ? stages : begin);
}
function settle() {
  const won = S.over === 'won', m = won ? 1 | (SIM.dominion(S) >= .4 ? 2 : 0) | (S.forms.length ? 4 : 0) : 0, k = S.biome + S.tier, fresh = m & ~(M.medals[k] || 0), bits = [1, 2, 4].filter(q => fresh & q).length, lv0 = M.lv;
  const gain = won ? 100 + S.tier * 60 + bits * 30 : Math.round(60 * S.turn / S.max); M.runs++; if (won) { M.wins++; M.medals[k] = (M.medals[k] || 0) | m; } M.xp += gain; while (M.xp >= 100) { M.xp -= 100; M.lv++; }
  const all = Object.entries(PARTS).flatMap(([s, o]) => Object.entries(o).map(([id, p]) => [s, id, p])), news = all.filter(([, , p]) => !p.from && p.lv > lv0 && p.lv <= M.lv), met = S.sp.filter(s => (s.mix || s.alien) && (won || s.pop <= 0)).map(s => s.name), claim = all.filter(([s, id, p]) => p.from && met.includes(p.from) && !M.claimed[s + '.' + id]);
  return { S, won, m, gain, news, claim };
}

/* ---------- go ---------- */
scene.onFloat = (x, y, t, c) => { if (screen !== 'run') return; const b = document.createElement('b'); b.className = c; b.textContent = t; b.style.left = x + 'px'; b.style.top = y + 'px'; $('#floats').append(b); setTimeout(() => b.remove(), 1500); };
scene.onSound = n => AUDIO.play(n);
let prev = 0; function loop(t) { const dt = Math.min(.05, (t - prev) / 1000 || 0); prev = t; if (!document.hidden) { scene.rate = rate; for (let i = 1; i < rate; i++) scene.update(dt); scene.tick(dt); CREATOR.tick(dt); AUDIO.music(dt); AUDIO.night(scene.night || 0); } requestAnimationFrame(loop); }
let started = false; function start(d) { if (started) return; started = true; let o = null; try { o = JSON.parse(localStorage.getItem(KEY)); } catch { /* start clean */ } load(d && d.M ? d : o); AUDIO.on = M.sound; if (d?.M && S) resume(); else title(); new ResizeObserver(size).observe(stage); requestAnimationFrame(loop); }
const hot = window.claude?.hot; hot?.snapshot?.(pack); hot?.ready ? hot.ready(start) : start(hot?.data ?? {});
globalThis.GAME = { get S() { return S; }, get M() { return M; }, scene, get busy() { return busy; }, get screen() { return screen; } };
})();
