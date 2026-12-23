/* Plays a whole run through the real interface. [BIOME=desert FOUNDER=2 TIER=1] node tools/play.js [w] [h] [outdir] */
const { chromium } = require('playwright'), path = require('path');
(async () => {
  const [w, h, out] = [+process.argv[2] || 390, +process.argv[3] || 844, process.argv[4] || '.'], shots = (process.argv[5] || 'title,create,paint,stages,decide,mid,level,arrive,event,end,stats,others,biome').split(',');
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: true }); const errs = [];
  p.on('pageerror', e => errs.push(e.stack)); if (!process.env.FONTS) await p.route(/googleapis|gstatic/, r => r.abort()); await p.goto('file://' + path.join(__dirname, '../index.html'));
  const calm = () => p.waitForFunction(() => !GAME.curtain), shot = async n => { if (shots.includes(n)) { shots.splice(shots.indexOf(n), 1); await calm(); await p.waitForTimeout(500); await p.screenshot({ path: `${out}/${w}-${n}.png` }); } };
  const { BIOME = 'forest', FOUNDER = 0, TIER = 0 } = process.env;
  if (process.env.BIOME) { await p.evaluate(([b, f, t]) => { const m = {}; for (const k of ['forest', 'city', 'desert', 'beach', 'mountain']) for (const i of [0, 1, 2]) m[k + i] = 1; localStorage.setItem('darwins-room.v1', JSON.stringify({ M: { lv: 9, xp: 0, medals: m, claimed: {}, runs: 3, wins: 3, sound: false, hints: false }, S: null, D: CREATOR.fresh(DATA.FOUNDERS[+f]), view: { biome: b, tier: +t } })); }, [BIOME, FOUNDER, TIER]); await p.reload(); }
  await p.waitForSelector('#new'); await shot('title'); await p.click('#new'); await calm(); await shot('create'); await p.click('[data-tab=paint]'); await shot('paint'); await p.click('#go'); await calm(); await shot('stages'); await p.click(`[data-t="${TIER}"]`); await calm();
  let over = 0, n = 0; const t0 = Date.now(); while (Date.now() - t0 < 150000) {
    const s = await p.evaluate(() => { const C = GAME; if (C.screen === 'end') return 'end'; if (C.curtain) return 'busy'; if (C.busy) { document.querySelector('#view').click(); return 'busy'; } const q = C.S.queue[0]; return q ? q.q : 'decide'; });
    if (s === 'end') break; if (s === 'busy') { if (n === 3) await shot('mid'); await p.waitForTimeout(120); continue; }
    if (s === 'decide' && n < 2 && n) await shot('decide'); if (s === 'decide' && n === 9 && shots.includes('stats')) { await p.click('#stats'); await shot('stats'); await p.click('[data-st=others]'); await p.click('details'); await shot('others'); await p.click('[data-st=biome]'); await shot('biome'); await p.click('[data-close]'); } if (s !== 'decide') await shot(s);
    const over = await p.evaluate(() => document.querySelector('#panel').scrollHeight - document.querySelector('#panel').clientHeight); if (over > 2) errs.push(`overflow ${s} ${over}px`);
    await p.evaluate(s => { const $ = q => document.querySelector(q); if (s === 'decide') { const S = GAME.S, u = a => { const r = SIM.forecast(S, a); return Math.log(Math.max(.5, r.to)) * 10 + Math.min(r.food / r.to, 1.5) * 3 + r.xp * .2; }; $(`[data-a=${['feed', 'breed', 'hide', 'roam'].sort((a, b) => u(b) - u(a))[0]}]`).click(); } else if (s === 'wager') $('#no').click(); else if (s === 'event') $('#ok').click(); else $('[data-i]')?.click(); }, s); if (s === 'decide') n++; }
  await shot('end'); console.log(w, h, await p.evaluate(() => [GAME.screen, GAME.S.over, GAME.S.turn, GAME.M.lv].join(' ')), [...new Set(errs)].slice(0, 12).join('\n')); await b.close();
})();
