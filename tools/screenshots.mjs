/** Takes the pictures in docs/. Needs `npm run dev` and Google Chrome. */
import { chromium } from '@playwright/test'; import fs from 'node:fs';
const APP = 'http://localhost:5173', STORY = new Date(2026, 11, 22, 19).getTime(), out = 'docs/screenshots/';
const b = await chromium.launch({ channel: 'chrome' }), ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, reducedMotion: 'reduce' }), p = await ctx.newPage(); p.setDefaultTimeout(8000);
await p.addInitScript((t) => localStorage.setItem('splitmate:clock', JSON.stringify({ frozen: t })), STORY);
const shot = async (name) => { await p.evaluate(() => { document.activeElement?.blur(); return document.fonts.ready; }); await p.waitForTimeout(350); await p.screenshot({ path: `${out}${name}.png` }); };
const go = (h) => p.goto(`${APP}/#${h}`), btn = (name) => p.getByRole('button', { name, exact: true }).click();
await go('/'); await shot('welcome');
await go('/login'); await btn('Continue with Google'); await p.getByText('Your groups').waitFor(); await shot('dashboard');
await go('/g/flat'); await shot('group'); await go('/g/flat/balances'); await shot('balances'); await go('/settle'); await shot('settle-up'); await go('/pay/isha/apps'); await shot('pay-with-upi');
await go('/add?group=flat'); await p.getByLabel('Amount').fill('1000'); await p.getByLabel('Title').fill('Cooking gas'); await shot('add-expense');
await btn('Continue'); await btn('Continue'); await btn('Review split'); await shot('review-split');
// The wide picture at the top of the README.
const img = (n, y) => `<img src="data:image/png;base64,${fs.readFileSync(`${out}${n}.png`).toString('base64')}" style="width:220px;border-radius:30px;border:5px solid #0b7a24;margin-top:${y}px">`;
const logo = fs.readFileSync('src/assets/logo.svg', 'utf8'), font = 'figtree-latin.woff2', c = await (await b.newContext({ viewport: { width: 1280, height: 640 } })).newPage();
await c.setContent(`<style>@font-face{font-family:F;src:url(data:font/woff2;base64,${fs.readFileSync('src/assets/fonts/' + font).toString('base64')});font-weight:300 900}body{margin:0;width:1280px;height:640px;overflow:hidden;background:#04210f;font-family:F;color:#fff;display:flex;align-items:center}.t{padding-left:64px;width:400px;flex:none}.l svg{width:190px;height:auto}h1{font-size:54px;line-height:1.05;font-weight:300;letter-spacing:-.02em;margin:28px 0 16px}p{font-size:20px;line-height:1.5;margin:0;color:#e2f6e5}.s{display:flex;gap:16px;margin-left:36px;align-items:flex-start;height:640px}</style><div class="t"><div class="l">${logo}</div><h1>Split the bill.<br>Keep the friend.</h1><p>Shared expenses, without the awkward conversations.</p></div><div class="s">${img('dashboard', 70)}${img('group', 120)}${img('settle-up', 70)}</div>`);
await c.waitForTimeout(500); await c.screenshot({ path: 'docs/cover.png' }); await b.close();
