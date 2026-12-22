/* Darwin's Room: small synthesised sounds. Nothing plays before the first tap. */
(() => {
let ac, out, on = true, next = 0, scale = [0, 2, 4, 7, 9], root = 196, night = 0;
const SC = { forest: [[0, 2, 4, 7, 9], 196], desert: [[0, 1, 5, 7, 8], 185], beach: [[0, 2, 4, 7, 11], 220], mountain: [[0, 2, 3, 7, 10], 174.6] };
const start = () => { if (ac || !on) return; const A = window.AudioContext || window.webkitAudioContext; if (!A) return; try { ac = new A(); out = ac.createGain(); out.gain.value = .5; out.connect(ac.destination); } catch { ac = null; } };
function tone(f, t, len, type = 'square', vol = .06, slide = 0) { if (!ac || !on) return; const o = ac.createOscillator(), g = ac.createGain(), T = ac.currentTime + t; o.type = type; o.frequency.setValueAtTime(f, T); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, f * slide), T + len); g.gain.setValueAtTime(0, T); g.gain.linearRampToValueAtTime(vol, T + .012); g.gain.exponentialRampToValueAtTime(.0004, T + len); o.connect(g).connect(out); o.start(T); o.stop(T + len + .02); }
const run = (a, step, len, type, vol) => a.forEach((f, i) => tone(f, i * step, len, type, vol));
const FX = {
  tap: () => tone(420, 0, .06, 'square', .03), hurt: () => { tone(170, 0, .22, 'sawtooth', .06, .4); tone(90, .02, .2, 'square', .05, .5); }, kill: () => tone(240, 0, .14, 'sawtooth', .04, .5),
  level: () => run([392, 494, 587, 784], .08, .18, 'square', .045), form: () => run([262, 392, 523, 659, 784, 1046], .09, .4, 'square', .045), omen: () => { tone(196, 0, .5, 'triangle', .09); tone(185, .16, .7, 'triangle', .09); },
  fall: () => { tone(1400, 0, .75, 'sine', .06, .08); tone(60, .75, .7, 'sawtooth', .1, .5); }, win: () => run([392, 494, 587, 784, 988], .13, .5, 'square', .05), lose: () => run([330, 262, 220, 165], .2, .5, 'triangle', .09),
};
/* a slow, sparse tune that thins out at night */
function music(dt) { if (!ac || !on || (next -= dt) > 0) return; const n = scale[Math.random() * scale.length | 0] + (Math.random() < .35 ? 12 : 0), f = root * 2 ** (n / 12) * (night > .5 ? .5 : 1); tone(f, 0, 1.6, 'triangle', .035); if (Math.random() < .4) tone(f * 1.5, .25, 1.4, 'sine', .022); if (Math.random() < .22) tone(root / 2, 0, 3, 'sine', .05); next = (night > .5 ? .9 : .5) * (1 + (Math.random() * 3 | 0)); }
globalThis.AUDIO = { play: k => FX[k]?.(), music, biome: b => { [scale, root] = SC[b]; }, night: n => { night = n; }, get on() { return on; }, set on(v) { on = v; if (ac) v ? ac.resume() : ac.suspend(); else if (v) start(); } };
addEventListener('pointerdown', start);
document.addEventListener('visibilitychange', () => { if (ac) document.hidden || !on ? ac.suspend() : ac.resume(); });
})();
