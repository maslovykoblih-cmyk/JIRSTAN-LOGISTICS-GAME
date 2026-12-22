// Nahradí osobní údaje v klonu (výchozí v66/www) podle pravidla.json.
//   node tools/anonymizace/anonymizuj.mjs --kontrola   jen vypíše, co by v klonu zbylo
//   node tools/anonymizace/anonymizuj.mjs              provede nahrazení
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const zde = path.dirname(fileURLToPath(import.meta.url));
const www = path.resolve(zde, '../../v66/www');
const p = JSON.parse(fs.readFileSync(path.join(zde, 'pravidla.json'), 'utf8'));
const soubory = [];
(function projdi(d) { for (const f of fs.readdirSync(d, { withFileTypes: true })) { const c = path.join(d, f.name); f.isDirectory() ? projdi(c) : /\.(html|js|css|json|md)$/.test(f.name) && soubory.push(c); } })(www);
const jenKontrola = process.argv.includes('--kontrola');
let zmen = 0, zbyva = 0;
for (const s of soubory) {
  let t = fs.readFileSync(s, 'utf8'); const puvodni = t;
  if (!jenKontrola) for (const [z, na] of p.text) { zmen += t.split(z).length - 1; t = t.split(z).join(na); }
  if (t !== puvodni) fs.writeFileSync(s, t);
  t.split('\n').forEach((r, i) => { const m = r.match(new RegExp(p.kontrola, 'gi')); if (m) { zbyva += m.length; console.log(`ZBÝVÁ ${path.relative(www, s)}:${i + 1} ${[...new Set(m)].join(', ')}`); } });
}
console.log(`nahrazeno ${zmen}, zbývá ${zbyva}`); process.exitCode = zbyva ? 1 : 0;
