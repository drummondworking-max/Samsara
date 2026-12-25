// Name check: node tools/names.mjs. A method or an animation written twice silently replaces the first one.
import fs from 'fs';
const dir = new URL('..', import.meta.url); let bad = 0; const say = (f, k, l) => { bad++; console.log(`${f}: ${k} is defined twice, lines ${l.join(' and ')}`); };
const twice = (f, hits) => { const m = new Map; for (const [k, l] of hits) m.set(k, [...(m.get(k) || []), l]); for (const [k, l] of m) if (l.length > 1) say(f, k, l); };
for (const f of fs.readdirSync(dir).sort()) {
  const js = f.endsWith('.js'); if (!js && !f.endsWith('.css')) continue; const hits = []; let block = 0;
  fs.readFileSync(new URL(f, dir), 'utf8').split('\n').forEach((l, i) => {
    if (!js) { for (const m of l.matchAll(/@keyframes\s+([\w-]+)/g)) hits.push([m[1], i + 1]); return; }
    if (/^\S/.test(l)) block++;
    const m = /^  (?:static |async |get |set )?([A-Za-z_$][\w$]*)\((?:[^()]|\([^()]*\))*\)\s*\{/.exec(l); if (m && !/^(if|for|while|switch|catch|function|with)$/.test(m[1])) hits.push([`${m[1]}() in block ${block}`, i + 1]); });
  twice(f, hits);
}
console.log(bad ? `${bad} doubled names` : 'no doubled names'); process.exit(bad ? 1 : 0);
