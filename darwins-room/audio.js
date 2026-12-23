/* Darwin's Room: small synthesised sounds. Nothing plays before the first tap. */
(() => {
let ac, out, bus, noise, beds, on = true, beat = 0, bar = 0, wait = 0, night = 0, push = 0, place = 'forest', wx = null;
/* each biome: a pentatonic scale, a root, four bass steps to walk through, a tempo, and the colour of its air */
const SC = {
  forest: { s: [0, 2, 4, 7, 9], r: 196, b: [0, -3, 5, -5], t: .3, air: [900, .5, .010] }, city: { s: [0, 3, 5, 7, 10], r: 185, b: [0, 3, -2, 5], t: .27, air: [520, .3, .014] }, desert: { s: [0, 1, 5, 7, 8], r: 185, b: [0, 0, 1, -4], t: .36, air: [420, .7, .016] },
  beach: { s: [0, 2, 4, 7, 11], r: 220, b: [0, 5, -3, -5], t: .32, air: [650, .4, .026] }, mountain: { s: [0, 2, 3, 7, 10], r: 174.6, b: [0, -4, 3, -2], t: .38, air: [560, 1.2, .018] },
};
const start = () => { if (ac || !on) return; const A = window.AudioContext || window.webkitAudioContext; if (!A) return; try { make(new A()); } catch { ac = null; } };
function make(ctx) {
  ac = ctx; out = ac.createDynamicsCompressor(); out.threshold.value = -16; out.ratio.value = 5; const g = ac.createGain(); g.gain.value = 1.5; out.connect(g).connect(ac.destination);
  /* the tune goes through a soft echo, effects stay dry and close */
  bus = ac.createGain(); const d = ac.createDelay(1), fb = ac.createGain(), lp = ac.createBiquadFilter(); d.delayTime.value = .33; fb.gain.value = .34; lp.type = 'lowpass'; lp.frequency.value = 1500; bus.connect(out); bus.connect(d); d.connect(lp).connect(fb).connect(d); fb.connect(out);
  noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const n = noise.getChannelData(0); let q = 0; for (let i = 0; i < n.length; i++) n[i] = q = q * .3 + (Math.random() * 2 - 1) * .7;
  const bed = (type, f, q) => { const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; s.loop = true; b.type = type; b.frequency.value = f; b.Q.value = q; g.gain.value = 0; s.connect(b).connect(g).connect(out); s.start(); return { f: b.frequency, g: g.gain }; };
  beds = { air: bed('bandpass', 600, .6), rain: bed('highpass', 2600, .3) };
}
function tone(f, t, len, type = 'square', vol = .06, slide = 0, to = out) { if (!ac || !on) return; const o = ac.createOscillator(), g = ac.createGain(), T = ac.currentTime + t; o.type = type; o.frequency.setValueAtTime(f, T); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, f * slide), T + len); g.gain.setValueAtTime(0, T); g.gain.linearRampToValueAtTime(vol, T + .01); g.gain.exponentialRampToValueAtTime(.0004, T + len); o.connect(g).connect(to); o.start(T); o.stop(T + len + .02); }
/* a burst of filtered noise: bites, steps, wind, thunder */
function hiss(t, len, f, f2, vol, type = 'bandpass', q = 1) { if (!ac || !on) return; const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(), T = ac.currentTime + t; s.buffer = noise; s.loop = true; b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f, T); b.frequency.exponentialRampToValueAtTime(f2, T + len); g.gain.setValueAtTime(0, T); g.gain.linearRampToValueAtTime(vol, T + .006); g.gain.exponentialRampToValueAtTime(.0004, T + len); s.connect(b).connect(g).connect(out); s.start(T, Math.random()); s.stop(T + len + .02); }
const run = (a, step, len, type, vol) => a.forEach((f, i) => tone(f, i * step, len, type, vol));
const FX = {
  growl: () => { tone(92, 0, .5, 'sawtooth', .09, .6); tone(61, .04, .6, 'square', .05, .7); hiss(0, .5, 700, 160, .3, 'lowpass'); }, beat: () => { tone(58, 0, .16, 'sine', .3, .7); tone(50, .23, .2, 'sine', .22, .7); }, drum: () => { tone(98, 0, .3, 'triangle', .16, .5); hiss(0, .08, 500, 120, .3, 'lowpass'); tone(98, .3, .4, 'triangle', .2, .5); hiss(.3, .1, 500, 120, .36, 'lowpass'); }, relief: () => { run([392, 523, 659, 784], .1, .5, 'triangle', .07); tone(196, 0, .9, 'sine', .08); },
  clang: () => { tone(1240, 0, .3, 'triangle', .08, .96); tone(1870, 0, .22, 'triangle', .05, .97); tone(3110, 0, .1, 'square', .015); hiss(0, .05, 5000, 2500, .2); }, crack: () => { for (const t of [0, .05, .12]) hiss(t, .05, 3600 - t * 9000, 900, .4); tone(150, 0, .12, 'square', .06, .5); },
  venom: () => { hiss(0, .3, 900, 3200, .12); tone(330, .04, .3, 'sawtooth', .035, .55); tone(311, .1, .3, 'square', .02, .55); }, dig: () => { for (const t of [0, .14, .28]) hiss(t, .1, 900, 260, .22); },
  tap: () => { tone(520, 0, .05, 'square', .03); tone(780, .03, .05, 'square', .02); }, munch: () => { hiss(0, .07, 1500, 500, .12); hiss(.09, .06, 1100, 420, .09); },
  alert: () => { tone(660, 0, .07, 'square', .04); tone(990, .08, .13, 'square', .045); }, miss: () => hiss(0, .2, 500, 2200, .07),
  hurt: () => { hiss(0, .12, 2400, 300, .5); tone(190, 0, .24, 'sawtooth', .08, .35); tone(82, .02, .3, 'square', .06, .5); }, kill: () => { hiss(0, .1, 2800, 500, .42); tone(300, 0, .12, 'square', .05, .5); tone(587, .12, .14, 'square', .035); },
  fade: () => { tone(330, 0, .5, 'triangle', .07, .5); hiss(.05, .5, 900, 300, .04); }, born: () => { tone(659, 0, .1, 'square', .035); tone(880, .09, .1, 'square', .035); tone(1175, .18, .2, 'square', .035); },
  mutate: () => [0, 1, 2, 3, 4].forEach(i => tone(300 + i * 90 + (i & 1) * 140, i * .05, .12, 'triangle', .045)), step: () => { tone(62, 0, .26, 'sine', .4, .6); hiss(0, .1, 260, 90, .4, 'lowpass'); },
  train: () => { hiss(0, 5.5, 150, 210, .1, 'lowpass'); for (let i = 0; i < 9; i++) for (const q of [0, .11]) hiss(.7 + i * .46 + q, .05, 420, 180, .05 * Math.sin((i + 1) / 10 * Math.PI), 'lowpass'); },
  thunder: () => { hiss(0, 1.7, 420, 60, .9, 'lowpass'); hiss(.22, 1.2, 240, 50, .6, 'lowpass'); }, level: () => run([392, 494, 587, 784], .08, .18, 'square', .045), take: () => { run([523, 659, 784, 1046], .06, .22, 'square', .045); hiss(.05, .5, 3000, 8000, .03, 'highpass'); },
  form: () => { run([262, 392, 523, 659, 784, 1046], .09, .4, 'square', .045); tone(131, 0, .9, 'triangle', .1); }, omen: () => { tone(98, 0, 1.1, 'sawtooth', .05); tone(196, 0, .5, 'triangle', .09); tone(185, .3, .8, 'triangle', .09); },
  fall: () => { tone(1500, 0, 1, 'sine', .06, .07); hiss(0, 1, 4000, 500, .07); hiss(1, .9, 700, 50, .4, 'lowpass'); tone(58, 1, .9, 'sawtooth', .1, .5); }, win: () => { run([392, 494, 587, 784, 988], .13, .5, 'square', .05); run([196, 247, 294, 392], .13, .8, 'triangle', .07); }, lose: () => run([330, 262, 220, 165], .24, .6, 'triangle', .09),
};
/* a quiet generated tune: a walking bass, broken chords that leave gaps, and a melody that moves by step and rests a lot */
let at = 2; const note = (i, S) => S.r * 2 ** ((S.s[((i % 5) + 5) % 5] + 12 * Math.floor(i / 5)) / 12);
function music(dt) {
  if (!ac || !on || ac.state !== 'running') return; const S = SC[place], T = ac.currentTime, w = wx === 'gale' || wx === 'blizzard' || wx === 'sand' ? 3 : 1;
  beds.air.f.setTargetAtTime(S.air[0] * (night > .5 ? .7 : 1), T, 1); beds.air.g.setTargetAtTime(S.air[2] * w * (1 + .6 * Math.sin(T * S.air[1])), T, .4); beds.rain.g.setTargetAtTime(wx === 'rain' || wx === 'tide' ? .05 : 0, T, .6);
  if ((wait -= dt) > 0) return; wait += S.t * (night > .5 ? 1.35 : 1) / (1 + push * .3); if (wait < 0) wait = .1; const root = 2 ** (S.b[bar % 4] / 12), b = beat % 8, soft = night > .5 ? .7 : 1;
  if (b === 0) tone(S.r / 2 * root, 0, S.t * 7, 'triangle', .07 * soft, 0, bus); if (b % 2 === 0 && Math.random() < .55) tone(note([0, 2, 4, 2][b >> 1], S) * root, 0, S.t * 3, 'sine', .03 * soft, 0, bus);
  if (Math.random() < (bar % 4 === 3 ? .12 : b % 4 === 0 ? .6 : .26)) { at = Math.max(0, Math.min(9, at + [-2, -1, -1, 1, 1, 2][Math.random() * 6 | 0])); tone(note(at, S) * (night > .5 ? 1 : 2), 0, S.t * 4, night > .5 ? 'sine' : 'triangle', .036 * soft, 0, bus); }
  /* the city after dark: brushes on the off beat, a lazy electric chord, now and then a horn far away */
  if (place === 'city') { if (b % 2 === 1) hiss(S.t * .16, .05, 6000, 4200, .012 + night * .012, 'highpass'); if (night > .3 && b === 4) hiss(S.t * .08, .14, 2600, 900, .03); if (b === 0 && bar % 2 === 0) for (const i of [0, 2, 4, 6]) tone(note(i, S) * root, i * .02, S.t * 6, 'triangle', .012 + night * .01, 0, bus); if (Math.random() < .012 && !wx) { const f = 300 + Math.random() * 90; tone(f, 0, .3, 'triangle', .008); tone(f * 1.26, 0, .3, 'triangle', .008); } }
  if (push && b % 2 === 0) { tone(b % 4 ? 82 : 65, 0, .14, 'triangle', .05 + push * .07, .6); if (push > .5) hiss(S.t, .04, 4000, 2500, .03 * push); } /* the last turns get a pulse */
  if (night > .5 && !/mountain|city/.test(place) && Math.random() < .13) for (let i = 0; i < 3; i++) tone(3400 + Math.random() * 60, i * .055, .035, 'sine', .008); /* crickets */
  if (night < .3 && place === 'forest' && !wx && Math.random() < .05) { const f = 1700 + Math.random() * 900; tone(f, 0, .09, 'sine', .018, 1.3); tone(f * 1.2, .12, .12, 'sine', .016, .8); } /* a bird */
  if (++beat % 8 === 0) bar++;
}
globalThis.AUDIO = { play: k => FX[k]?.(), music, make, biome: b => { place = b; }, night: n => { night = n; }, push: k => { push = k; }, weather: w => { wx = w; }, get on() { return on; }, set on(v) { on = v; if (ac) v ? ac.resume() : ac.suspend(); else if (v) start(); } };
addEventListener('pointerdown', start);
document.addEventListener('visibilitychange', () => { if (ac) document.hidden || !on ? ac.suspend() : ac.resume(); });
})();
