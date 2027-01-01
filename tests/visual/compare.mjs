// Opens each design next to the matching app screen and lists what differs: words, places, sizes and colours.
// Use: node tests/visual/compare.mjs [out folder] [numbers, such as 27,57,90-95]   (needs `npm run dev` on port 5173)
import { chromium } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import pixelmatch from 'pixelmatch';
import { PNG } from 'pngjs';
import { cases, helpers } from './cases.mjs';

const out = process.argv[2] ?? 'tests/visual/out', want = process.argv[3]?.split(',').flatMap((x) => { const [a, b = a] = x.split('-').map(Number); return Array.from({ length: b - a + 1 }, (_, i) => a + i); });
const APP = 'http://localhost:5173', root = path.resolve('design-source'), files = fs.readdirSync(root + '/screens');
fs.mkdirSync(out + '/designs', { recursive: true });
const STORY = new Date(2026, 11, 22, 19, 0).getTime();
const MIME = { png: 'image/png', jpeg: 'image/jpeg', javascript: 'text/javascript', woff2: 'font/woff2', svg: 'image/svg+xml', css: 'text/css' };

/** Every word, picture and control on screen, with its place and look. */
function readScreen(sel) {
  const box = document.querySelector(sel).getBoundingClientRect(), items = [];
  const shown = (e) => { for (let x = e; x && x !== document.body; x = x.parentElement) { const s = getComputedStyle(x); if (x.classList.contains('sr') || s.visibility === 'hidden' || s.display === 'none' || +s.opacity < 0.05 || (s.clip !== 'auto' && s.clip !== '')) return false; } return true; };
  const add = (kind, text, r, s) => { const x = Math.round((r.left - box.left) * 2) / 2, y = Math.round((r.top - box.top) * 2) / 2; if (r.width > 0 && y < 843 && y > -20 && x < 390 && x > -20) items.push({ kind, text, x, y, w: Math.round(r.width), h: Math.round(r.height), look: s }); };
  const walk = document.createTreeWalker(document.querySelector(sel), NodeFilter.SHOW_TEXT);
  while (walk.nextNode()) {
    const n = walk.currentNode, p = n.parentElement;
    if (!n.data.trim() || !p || ['STYLE', 'SCRIPT', 'TITLE'].includes(p.tagName) || !shown(p)) continue;
    const s = getComputedStyle(p), look = `${parseFloat(s.fontSize)}/${s.fontWeight}/${s.color}`;
    for (const m of n.data.matchAll(/[₹+−]|\d[\d,.]*\d|[\p{L}\p{N}\p{M}]+|[^\s\p{L}\p{N}\p{M}]/gu)) { const r = document.createRange(); r.setStart(n, m.index); r.setEnd(n, m.index + m[0].length); add('word', m[0], r.getClientRects()[0] ?? r.getBoundingClientRect(), look); }
  }
  for (const e of document.querySelectorAll(`${sel} img, ${sel} svg, ${sel} input, ${sel} textarea, ${sel} button, ${sel} a`)) {
    if (!shown(e)) continue;
    const s = getComputedStyle(e), t = e.tagName.toLowerCase(), kind = ['a', 'button'].includes(t) ? 'control' : ['input', 'textarea'].includes(t) ? 'input' : 'picture';
    const mark = kind === 'control' && (parseFloat(s.borderTopWidth) > 0 || s.backgroundColor !== 'rgba(0, 0, 0, 0)') ? `${s.backgroundColor}|${parseFloat(s.borderTopWidth) ? s.borderTopColor : '-'}|${s.borderTopLeftRadius}` : kind === 'input' ? `${parseFloat(s.fontSize)}/${s.fontWeight}|${s.borderTopColor}` : kind === 'picture' ? s.color : '';
    if (kind === 'control' && !mark) continue;
    add(kind, kind === 'input' ? '[' + (e.type === 'password' ? 'password' : e.value || 'empty') + ']' : kind, e.getBoundingClientRect(), mark);
  }
  return items;
}
function diff(a, b) {
  const left = [...b], notes = [];
  const moved = new Map();
  for (const d of a) {
    let best = -1, far = Infinity;
    left.forEach((x, i) => { if (x.kind === d.kind && (d.kind !== 'word' || x.text === d.text)) { const k = Math.abs(x.x - d.x) + Math.abs(x.y - d.y) + (d.kind === 'word' ? 0 : Math.abs(x.w - d.w) + Math.abs(x.h - d.h)); if (k < far) { far = k; best = i; } } });
    if (best < 0 || (d.kind !== 'word' && far > 60)) { notes.push(['missing', d]); continue; }
    const [m] = left.splice(best, 1);
    if (d.kind === 'input' && m.text !== d.text) notes.push(['value', d, m.text]);
    if (m.look !== d.look && d.kind !== 'picture') notes.push(['look', d, m.look]);
    const key = `${m.x - d.x},${m.y - d.y}` + (d.kind !== 'word' && (Math.abs(m.w - d.w) > 1 || Math.abs(m.h - d.h) > 1) ? ` size ${d.w}×${d.h}→${m.w}×${m.h}` : '');
    if (Math.abs(m.x - d.x) > 1 || Math.abs(m.y - d.y) > 1 || key.includes('size')) moved.set(key, [...(moved.get(key) ?? []), d]);
  }
  const lines = [], say = (d) => (d.kind === 'word' ? d.text : `<${d.kind}${d.kind === 'input' ? d.text : ''} ${d.x},${d.y} ${d.w}×${d.h}>`);
  const miss = notes.filter((n) => n[0] === 'missing').map((n) => say(n[1])); if (miss.length) lines.push('  only in design: ' + miss.join(' ').slice(0, 400));
  if (left.length) lines.push('  only in app:    ' + left.map(say).join(' ').slice(0, 400));
  const looks = new Map(); for (const [k, d, to] of notes) if (k === 'look') { const key = `${d.look} → ${to}`; looks.set(key, [...(looks.get(key) ?? []), d]); }
  for (const [k, ds] of looks) lines.push(`  look ${k}: ${ds.map(say).join(' ').slice(0, 120)}`);
  for (const [k, d, to] of notes) if (k === 'value') lines.push(`  value ${say(d)} → ${to}`);
  for (const [k, ds] of [...moved].sort((p, q) => q[1].length - p[1].length).slice(0, 8)) lines.push(`  moved ${k}: ${ds.map(say).join(' ').slice(0, 140)}`);
  return lines;
}

const browser = await chromium.launch({ channel: 'chrome' });
const opts = { viewport: { width: 390, height: 844 }, reducedMotion: 'reduce', deviceScaleFactor: 1, hasTouch: true };
async function shootDesign(ctx, n) {
  // The designs never change, so each is drawn only once. Delete the folder to draw them again.
  const file = files.find((f) => f.startsWith(String(n).padStart(3, '0'))), kept = `${out}/designs/${file}`;
  if (fs.existsSync(kept + '.json')) return { items: JSON.parse(fs.readFileSync(kept + '.json', 'utf8')), png: fs.readFileSync(kept + '.png'), name: file.replace('.html', '') };
  const page = await ctx.newPage();
  await page.goto('http://design.test/' + file); await page.waitForTimeout(350); await page.evaluate(() => document.fonts.ready);
  const sel = await page.evaluate(() => { const all = [...document.querySelectorAll('div')].filter((e) => { const r = e.getBoundingClientRect(); return Math.round(r.width) === 390 && Math.round(r.height) === 844; }); (all[0] ?? document.body).id = 'root0'; return '#root0'; });
  const items = await page.evaluate(readScreen, sel), png = await page.screenshot({ clip: { x: 0, y: 0, width: 390, height: 844 } });
  await page.close(); fs.writeFileSync(kept + '.png', png); fs.writeFileSync(kept + '.json', JSON.stringify(items)); return { items, png, name: file.replace('.html', '') };
}
/** One page for each worker. Every case starts from empty storage. */
async function openApp() {
  const page = await (await browser.newContext(opts)).newPage(); page.errors = [];
  page.setDefaultTimeout(4000); page.setDefaultNavigationTimeout(30000);
  page.on('pageerror', (e) => page.errors.push('ERROR ' + e.message)); page.on('console', (m) => { if (m.type() === 'error') page.errors.push('CONSOLE ' + m.text().slice(0, 200)); });
  await page.goto(APP + '/#/how'); return page;
}
async function shootApp(page, k) {
  const errors = page.errors = [];
  await page.evaluate((t) => { localStorage.clear(); sessionStorage.clear(); localStorage.setItem('splitmate:clock', JSON.stringify({ frozen: t })); history.replaceState(null, '', '#/how'); }, STORY);
  await page.reload(); await page.waitForSelector('main', { timeout: 20000 });
  try {
    await page.evaluate(async ({ who, prep, to, helpers }) => {
      const T = Object.assign({}, await import('/src/store/store.ts'), await import('/src/store/actions.ts'));
      if (who === 'sample') T.logIn(); if (who === 'own') { T.setApp({ signUp: { email: 'arun@example.com', phone: '', name: 'Arun', face: 'c00', upi: '' } }); T.finishSignUp(); }
      T.setApp({ loading: false }); await new Promise((r) => setTimeout(r, 20));
      // Forms are cleared on other screens, so open the screen in the same step.
      const run = prep ? (0, eval)('(() => { ' + helpers + '; return (' + prep + '); })()') : null; if (/^\/(add|expense|pay|settle)/.test(to)) { history.replaceState({ idx: 0 }, '', '#' + to); run?.(T); window.dispatchEvent(new PopStateEvent('popstate', { state: { idx: 0 } })); } else { run?.(T); location.hash = to; }
    }, { who: k.who, prep: k.prep ? String(k.prep) : '', to: k.path, helpers });
    await page.waitForTimeout(250); if (k.act) { await k.act(page); await page.waitForTimeout(250); }
    await page.evaluate(() => Promise.all([document.fonts.ready, ...[...document.images].map((i) => i.decode().catch(() => {}))]));
  } catch (e) { errors.push('STUCK ' + e.message.split('\n').slice(0, 3).join(' ')); }
  const items = await page.evaluate(readScreen, '.phone'), png = await page.screenshot(), at = await page.evaluate(() => location.hash);
  return { items, png, errors, at };
}
const designs = await browser.newContext(opts);
await designs.route('http://design.test/**', (r) => { const u = new URL(r.request().url()).pathname.slice(1), ext = u.split('.').pop();
  if (u.endsWith('.html')) return r.fulfill({ contentType: 'text/html', body: fs.readFileSync(root + '/screens/' + (u.startsWith('StatusBar') ? files.at(-1) : u), 'utf8').replaceAll('ASSET/', '/assets/') });
  const f = root + '/' + u; return fs.existsSync(f) ? r.fulfill({ contentType: MIME[ext] ?? 'application/octet-stream', body: fs.readFileSync(f) }) : r.fulfill({ status: 404 }); });

const queue = cases.filter((k) => !want || want.includes(k.n)), results = [];
await Promise.all(Array.from({ length: 8 }, async () => {
  const page = await openApp();
  for (let k; (k = queue.shift());) {
    const [d, a] = await Promise.all([shootDesign(designs, k.n), shootApp(page, k)]);
    const A = PNG.sync.read(d.png), B = PNG.sync.read(a.png), D = new PNG({ width: 390, height: 844 });
    const px = pixelmatch(A.data, B.data, D.data, 390, 844, { threshold: 0.15 });
    const pair = new PNG({ width: 1180, height: 844 }); [A, B, D].forEach((p, i) => PNG.bitblt(p, pair, 0, 0, 390, 844, i * 395, 0));
    fs.writeFileSync(`${out}/${d.name}.png`, PNG.sync.write(pair));
    const lines = [...a.errors.map((e) => '  ' + e), ...diff(d.items, a.items)];
    results.push({ n: k.n, name: d.name, px: (px / (390 * 844) * 100), lines, at: a.at });
  }
}));
await browser.close();
results.sort((a, b) => a.n - b.n);
fs.writeFileSync(out + '/report.txt', results.map((r) => `${r.name}  ${r.px.toFixed(2)}%  ${r.at}\n${r.lines.join('\n')}`).join('\n') + '\n');
console.log(`${results.length} compared. Under 0.5%: ${results.filter((r) => r.px < 0.5).length}. Errors: ${results.filter((r) => r.lines.some((l) => /ERROR|STUCK|CONSOLE/.test(l))).length}`);
