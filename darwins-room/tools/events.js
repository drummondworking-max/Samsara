/* What an event looks like once its band has gone: one row to a land, first without, then each of its weathers two seconds in.
   node tools/events.js outdir [lands=forest,city only=rain,frost hour=1 tier=1 k=.4 w=390 h=844 calm=1 guests=1 root=dir]   guests: also the uninvited, rabbage and the rest */
const { chromium } = require('playwright'), path = require('path'), fs = require('fs');
(async () => {
  const [, , out, ...o] = process.argv, O = { lands: 'forest,city,desert,beach,mountain', only: '', hour: 1, tier: 1, k: .4, w: 390, h: 844, ...Object.fromEntries(o.map(q => q.split('=')).map(([k, v]) => [k, isNaN(v) ? v : +v])) }, url = 'file://' + path.join(O.root || path.join(__dirname, '..'), 'index.html'); fs.mkdirSync(out, { recursive: true });
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  for (const land of O.lands.split(',')) {
    const p = await b.newPage({ viewport: { width: O.w, height: O.h }, reducedMotion: O.calm ? 'reduce' : 'no-preference' }); p.on('pageerror', e => console.log('ERR', land, e.stack.slice(0, 400))); await p.route(/googleapis|gstatic/, r => r.abort()); await p.goto(url);
    await p.evaluate(([land, O]) => { const D = CREATOR.fresh(DATA.FOUNDERS[0]), S = SIM.newRun({ biome: land, tier: O.tier, parts: { ...D.parts }, coat: [...D.c], name: D.name, seed: 14, body: CREATOR.genome(D).body }); S.at = D.at; S.pat = D.pat; S.queue = []; S.hunt = S.weather = S.next = S.great = null; S.turn = 8 + O.hour; S.food = 40; localStorage.setItem('darwins-room.v1', JSON.stringify({ M: { lv: 6, xp: 0, medals: { forest0: 1 }, claimed: {}, runs: 25, wins: 5, tut: 2, trials: {}, music: 0, fx: 0, notes: Object.fromEntries(Object.keys(TUTOR.NOTES).map(k => [k, 'told'])), isle: {} }, S, D, view: { biome: land, tier: O.tier } })); }, [land, O]);
    await p.goto(url); await p.waitForTimeout(1000); await p.evaluate(() => document.querySelector('#cont').click()); await p.waitForFunction(() => GAME.screen === 'run' && !GAME.curtain); await p.waitForTimeout(1500);
    const L = ['', ...await p.evaluate(b => DATA.BIOMES[b].weather, land)].filter(w => !w || !O.only || O.only.split(',').includes(w)), l = [], shot = async () => l.push((await p.screenshot({ type: 'jpeg', quality: 88, clip: { x: 0, y: O.w > O.h ? 0 : 60, width: O.w > O.h ? O.w * .52 : O.w, height: O.w > O.h ? O.h : Math.round(O.h * .55) - 60 } })).toString('base64'));
    for (const w of L) { await p.evaluate(w => { const s = GAME.scene; s.S.weather = w ? { id: w, left: 3 } : null; s.wx = w || null; s.wxK = 0; s.wxS = w || s.wxS; }, w); await p.waitForTimeout(w ? 4200 : 600); await shot(); }
    if (O.guests) for (const k of ['rabbage', 'visitor']) { await p.evaluate(k => { const s = GAME.scene; s.S.weather = null; s.wx = null; SIM.invade(s.S, DATA.EVENTS?.[k]?.sp || RULES.EVENTS[k].sp); s.sync(s.S); }, k); await p.waitForTimeout(4500); await shot(); }
    console.log(land, L.map(w => w || 'none').join(', '));
    const png = await p.evaluate(async ([l, k]) => { const I = await Promise.all(l.map(async d => createImageBitmap(await (await fetch('data:image/jpeg;base64,' + d)).blob()))), w = Math.round(I[0].width * k), h = Math.round(I[0].height * k), c = document.createElement('canvas'); c.width = l.length * (w + 4); c.height = h; const g = c.getContext('2d'); I.forEach((m, i) => g.drawImage(m, i * (w + 4), 0, w, h)); return c.toDataURL('image/png').split(',')[1]; }, [l, O.k]); fs.writeFileSync(`${out}/${land}.png`, Buffer.from(png, 'base64')); await p.close();
  }
  await b.close();
})();
