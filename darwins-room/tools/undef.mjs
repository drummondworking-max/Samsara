// Names nobody has defined, and names given twice in one class or object (the later one silently wins), in every js file of the game: node tools/undef.mjs [folder]. check.mjs calls it too. `node --check` does not see these: they only fail when the line is played.
import { readdirSync, readFileSync, existsSync } from 'fs'; import { execSync } from 'child_process'; import { createRequire } from 'module'; import { fileURLToPath, pathToFileURL } from 'url';
const PAGE = 'window document globalThis localStorage requestAnimationFrame cancelAnimationFrame setTimeout clearTimeout setInterval clearInterval performance navigator location Image Path2D URL Blob matchMedia getComputedStyle innerWidth innerHeight devicePixelRatio addEventListener removeEventListener AudioContext webkitAudioContext console OffscreenCanvas ImageData File fetch queueMicrotask Event CustomEvent ResizeObserver FileReader structuredClone atob btoa scrollTo NodeFilter visualViewport process'.split(' ');
/* they work, but leak into every file: passed on to whoever owns the file; take them out here once they are declared */
export const KNOWN = ['body.js Z', 'body.js q', 'body.js b'], known = t => KNOWN.includes(t.replace(/:\d+ '(.+)' is not.*/, ' $1'));
export function undef(dir = fileURLToPath(new URL('..', import.meta.url))) {
  let at; for (const root of [() => dir, () => execSync('npm root -g', { encoding: 'utf8' }).trim()]) try { at ||= createRequire(pathToFileURL(root() + '/x.js')).resolve('eslint'); } catch { } if (!at) for (const p of ['/opt/node22/lib/node_modules/eslint/lib/api.js']) if (existsSync(p)) at = p;
  if (!at) return ['eslint is missing (npm i -g eslint): undefined names were NOT checked'];
  const { Linter } = createRequire(import.meta.url)(at), files = readdirSync(dir).filter(f => f.endsWith('.js')), src = files.map(f => readFileSync(dir + '/' + f, 'utf8')), own = new Set();
  for (const s of src) { for (const m of s.matchAll(/\b(?:globalThis|window)\.([A-Za-z_$][\w$]*)\s*=(?!=)/g)) own.add(m[1]); }
  const globals = Object.fromEntries([...PAGE, ...own].map(k => [k, 'writable'])), L = new Linter(), out = new Set();
  files.forEach((f, i) => { for (const m of L.verify(src[i], { languageOptions: { sourceType: 'script', ecmaVersion: 'latest', globals }, rules: { 'no-undef': 2, 'no-dupe-class-members': 2, 'no-dupe-keys': 2, 'no-const-assign': 2 } })) out.add(`${f}:${m.line} ${m.message}`); }); return [...out];
}
if (process.argv[1] === fileURLToPath(import.meta.url)) { const l = undef(process.argv[2]); console.log(l.length ? l.join('\n') : 'no undefined names'); process.exit(l.every(known) ? 0 : 1); }
