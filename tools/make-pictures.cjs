// Turns the emoji list in the design's "Add expense" screen into data.
// Use: node tools/make-pictures.cjs <067-add-expense-live.html> src/domain/pictures.data.ts
const fs = require('fs');
const [src, out] = process.argv.slice(2);
const html = fs.readFileSync(src, 'utf8');
const rows = [...html.matchAll(/shelf\('([^']+)', '([^']+)'\)/g)].map(([, name, text]) => ({ name, pics: text.split('; ').map((x) => { const [mark, label, words] = x.split('|'); return { mark, name: label, words: (label + ' ' + (words || '')).toLowerCase().trim().split(' ') }; }) }));
fs.writeFileSync(out, `// Made by tools/make-pictures.cjs from the design file. Do not edit by hand.\nexport interface Picture { mark: string; name: string; words: string[] }\nexport const SHELVES: { name: string; pics: Picture[] }[] = ${JSON.stringify(rows, null, 1)};\n`);
console.log(rows.length, 'shelves', rows.reduce((a, r) => a + r.pics.length, 0), 'pictures');
