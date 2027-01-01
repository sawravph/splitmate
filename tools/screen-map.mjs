/** Writes design-source/screen-map.md: where each of the 125 designs lives in the app. */
import fs from 'node:fs'; import { cases } from '../tests/visual/cases.mjs';
const app = fs.readFileSync('src/App.tsx', 'utf8'), names = {};
const files = { St: 'start', S: 'settle', P: 'profile' }, own = {};
for (const f of fs.readdirSync('src/screens')) for (const m of fs.readFileSync('src/screens/' + f, 'utf8').matchAll(/export (?:function|const) ([A-Z]\w+)/g)) own[m[1]] = f;
for (const m of app.matchAll(/<Route path="([^"]+)" element={<([\w.]+)([^>]*?)\/>}/g)) { const [a, b] = m[2].split('.'); names[m[1]] = { screen: b ?? a, file: b ? files[a] + '.tsx' : own[a] }; }
const shots = fs.readdirSync('design-source/screens').filter((f) => /^\d{3}-/.test(f));
const rx = Object.keys(names).filter((r) => r !== '*').sort((a, b) => (a.match(/:/g)?.length ?? 0) - (b.match(/:/g)?.length ?? 0)).map((r) => [new RegExp('^' + r.replace(/:\w+/g, '[^/]+') + '$'), names[r]]);
const rows = cases.map((c) => { const path = c.path.split('?')[0], hit = rx.find(([r]) => r.test(path))?.[1], file = shots.find((f) => f.startsWith(String(c.n).padStart(3, '0'))), title = file.replace(/^\d+-/, '').replace(/\.(dc\.)?html$/, '').replace(/-live$/, '').replace(/-/g, ' '); return `| ${c.n} | ${title[0].toUpperCase() + title.slice(1)} | \`${path}\` | ${hit?.screen ?? '?'} | ${hit ? `[${hit.file}](../src/screens/${hit.file})` : '?'} |`; });
fs.writeFileSync('design-source/screen-map.md', `# Where each design lives\n\n${rows.length} designs, ${new Set(rows.map((r) => r.split('|')[4].trim())).size} app screens. Addresses show the sample data (Flat 4B, Goa trip, Movie nights). The same screen serves every other group and friend.\n\n| Design | Name | Address in the app | Screen | Code |\n|---|---|---|---|---|\n${rows.join('\n')}\n`);
console.log(rows.length, rows.filter((r) => r.includes('?')).length, 'unmatched');
