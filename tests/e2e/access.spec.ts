import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { btn, demo, heading, link, logIn, start } from './help';

const OUT = ['/', '/how', '/signup', '/phone', '/login', '/reset', '/reset/sent', '/reset/new'];
const IN = ['/start', '/groups', '/groups/new', '/join', '/g/flat', '/g/flat/balances', '/g/flat/activity', '/g/flat/invite', '/g/flat/members', '/g/flat/edit', '/g/goa', '/g/goa/balances', '/g/goa/members', '/g/movie', '/home', '/expenses', '/activity', '/notifications', '/messages', '/chat/farhan', '/chat/isha',
  '/add', '/expense/groceries', '/expense/cab', '/expense/film', '/expense/groceries/edit', '/settle', '/arrived/farhan-400', '/history', '/pay/isha', '/pay/isha/apps', '/pay/isha/did', '/pay/isha/qr', '/pay/isha/record', '/pay/isha/not-yet',
  '/profile', '/profile/edit', '/profile/character', '/profile/password', '/profile/upi', '/profile/notifications', '/profile/how', '/profile/help', '/profile/delete', '/no-such-page'];

const axe = async (p: Page, at: string) => {
  const r = await new AxeBuilder({ page: p }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice']).analyze();
  return r.violations.flatMap((v) => v.nodes.slice(0, 3).map((n) => `${at} axe ${v.id}: ${n.target.join(' ')} ${n.any[0]?.message ?? n.all[0]?.message ?? ''}`.slice(0, 260)));
};
/** Things a finger or a small screen would trip over. */
const layout = (p: Page, at: string, targets: boolean) => p.evaluate(({ at, targets }) => {
  const bad: string[] = [], phone = document.querySelector('.phone')!, main = phone.querySelector('main'), wide = document.documentElement.clientWidth;
  if (document.documentElement.scrollWidth > wide + 1) bad.push(`${at} page scrolls sideways: ${document.documentElement.scrollWidth}`);
  if (main && main.scrollWidth > main.clientWidth + 1) bad.push(`${at} main scrolls sideways: ${main.scrollWidth} of ${main.clientWidth}`);
  const seen = (e: Element) => { const s = getComputedStyle(e), r = e.getBoundingClientRect(); return s.visibility !== 'hidden' && r.width > 1 && r.height > 1 && !e.closest('.sr,[inert]') && !e.classList.contains('sr'); };
  const clipped = (e: Element) => { for (let q = e.parentElement; q && q !== phone; q = q.parentElement) if (/auto|scroll/.test(getComputedStyle(q).overflowX)) return true; return false; };
  for (const e of phone.querySelectorAll('a,button,input,select,textarea,h1,h2,h3,p,span,div')) {
    if (!seen(e)) continue; const r = e.getBoundingClientRect(), name = `<${e.tagName.toLowerCase()} ${(e.getAttribute('aria-label') || (e as HTMLElement).innerText || '').trim().replace(/\s+/g, ' ').slice(0, 40)}>`;
    if ((r.right > wide + 1 || r.left < -1) && !clipped(e)) bad.push(`${at} off the side ${Math.round(r.left)}–${Math.round(r.right)} ${name}`);
    if (targets && /^(A|BUTTON|INPUT|SELECT|TEXTAREA)$/.test(e.tagName)) {
      const after = getComputedStyle(e, '::after'), h = Math.max(r.height, after.content !== 'none' ? parseFloat(after.height) || 0 : 0), w = Math.max(r.width, after.content !== 'none' ? parseFloat(after.width) || 0 : 0);
      if (h < 43.5 || w < 43.5) bad.push(`${at} small target ${Math.round(w)}×${Math.round(h)} ${name}`);
    }
    // An amount of money may never break across lines.
    const own = [...e.childNodes].filter((n) => n.nodeType === 3 && /\d/.test(n.textContent!)); if (/\bbig\b/.test(e.className) && own.length) { const g = document.createRange(); g.selectNodeContents(e); if (new Set([...g.getClientRects()].map((q) => Math.round(q.bottom / 20))).size > 1 && e.getBoundingClientRect().height > parseFloat(getComputedStyle(e).lineHeight) * 1.5) bad.push(`${at} amount breaks ${name}`); }
    if (/^(A|BUTTON)$/.test(e.tagName) && e.scrollWidth > e.clientWidth + 2 && getComputedStyle(e).display !== 'inline') bad.push(`${at} words spill out by ${e.scrollWidth - e.clientWidth} ${name}`);
  }
  return [...new Set(bad)].slice(0, 6);
}, { at, targets });
async function tour(p: Page, paths: string[], look: (at: string) => Promise<string[]>) {
  const bad: string[] = [];
  for (const at of paths) { await p.evaluate((h) => { location.hash = h; }, at); await p.waitForTimeout(60); await p.locator('.phone main, .phone h1').first().waitFor(); const now = await p.evaluate(() => location.hash.slice(1)); if (now !== at && at !== '/no-such-page') bad.push(`${at} went to ${now}`); bad.push(...await look(at)); }
  expect(bad, bad.join('\n')).toEqual([]);
}
const parts = [0, 1, 2, 3].map((i) => IN.filter((_, j) => j % 4 === i));
for (const [i, paths] of parts.entries()) test(`automatic check, screens part ${i + 1}`, async ({ page }) => { await logIn(page); await tour(page, paths, async (at) => [...await axe(page, at), ...await layout(page, at, true)]); });
test('automatic check, the phone code screen', async ({ page }) => {
  await start(page); await page.goto('/#/signup'); await link(page, 'Continue with phone number').click(); await page.getByLabel('Mobile number').fill('9876543210'); await btn(page, 'Send code').click(); await page.getByLabel('6-digit code').fill('111111');
  const bad = [...await axe(page, 'code'), ...await layout(page, 'code', true)]; await btn(page, 'Send a new code').click(); await page.getByLabel('6-digit code').fill('482159'); await btn(page, 'Continue').last().click(); await heading(page, /What should friends call you/);
  bad.push(...await axe(page, 'profile set up'), ...await layout(page, 'profile set up', true)); expect(bad, bad.join('\n')).toEqual([]);
});
test('automatic check, before logging in', async ({ page }) => { await start(page); await tour(page, OUT, async (at) => [...await axe(page, at), ...await layout(page, at, true)]); });

/** Text twice as large, the way a phone's text size setting does it: every font grows, boxes don't. */
const bigText = (p: Page) => p.evaluate(() => { for (const e of document.querySelectorAll<HTMLElement>('[data-was]')) { [e.style.fontSize, e.style.lineHeight] = e.dataset.was!.split('|'); } const all = [...document.querySelectorAll<HTMLElement>('.phone *')].filter((e) => !e.closest('svg,.statusbar')).map((e) => { const s = getComputedStyle(e); return [e, parseFloat(s.fontSize) * 2, parseFloat(s.lineHeight) * 2] as const; }); for (const [e, f, l] of all) { e.dataset.was = e.style.fontSize + '|' + e.style.lineHeight; e.style.fontSize = f + 'px'; if (l) e.style.lineHeight = l + 'px'; } });
/** Walks through every step that needs an earlier one, and looks at each. */
async function flows(p: Page, part: 1 | 2, look: (at: string) => Promise<string[]>) {
  const bad: string[] = [], see = async (at: string) => { await p.waitForTimeout(60); bad.push(...await look(at)); };
  if (part === 1) {
  await p.goto('/#/add?group=flat'); await btn(p, 'Continue').click(); await see('add, missing'); await p.reload(); await p.getByLabel('Amount').fill('1000'); await p.getByLabel('Title').fill('Pizza'); await btn(p, 'Continue').click(); await see('who shares'); await p.getByRole('button', { name: /Farhan/ }).last().click();
  await btn(p, 'Continue').click(); await see('split equally'); await btn(p, 'Amounts').click(); await see('by amounts'); await btn(p, 'Percent').click(); await see('by percent'); await btn(p, 'Equally').click(); await btn(p, 'Review split').click(); await see('review'); await btn(p, 'Save expense').click(); await heading(p, 'Added.'); await see('added');
  await p.goto('/#/settle'); await link(p, 'Record Nikhil’s payment').click(); await see('record'); await btn(p, 'Continue').click(); await see('confirm'); await btn(p, /^Yes, record/).click(); await see('recorded');
  } else {
  await p.goto('/#/arrived/farhan-400'); await btn(p, 'No, not yet').click(); await see('not arrived');
  await p.goto('/#/pay/isha/did'); await btn(p, 'Yes, I paid ₹650').click(); await see('waiting'); await p.goto('/#/g/goa'); await see('goa waiting'); await p.goto('/#/g/goa/balances'); await see('goa balances waiting'); await p.goto('/#/history'); await see('history');
  await p.goto('/#/g/movie/members'); await btn(p, /Leave group/).click(); await p.getByRole('dialog').getByRole('button', { name: /^Leave/ }).click(); await see('left');
  await p.goto('/#/groups/new'); await p.getByLabel('Group name').fill('Hostel'); await btn(p, 'Create group').click(); await see('new group invite'); await link(p, 'Go to Hostel').click(); await see('empty group');
  await p.goto('/#/profile/delete'); await btn(p, 'Delete without settling').click(); await btn(p, 'Delete my account').click(); await see('deleted');
  }
  expect(bad, bad.join('\n')).toEqual([]);
}
for (const part of [1, 2] as const) test(`automatic check, screens inside a flow ${part}`, async ({ page }) => { await logIn(page); await flows(page, part, async (at) => [...await axe(page, at), ...await layout(page, at, true)]); });
const sizes: [string, { width: number; height: number }, boolean][] = [['320px wide', { width: 320, height: 640 }, false], ['double text size', { width: 390, height: 844 }, true]];
for (const [name, size, big] of sizes) {
  const look = (page: Page) => async (at: string) => { if (big) await bigText(page); return layout(page, at, false); };
  test(name + ', before logging in', async ({ page }) => { await page.setViewportSize(size); await start(page); await tour(page, OUT, look(page)); });
  for (const [i, paths] of parts.entries()) test(`${name}, screens part ${i + 1}`, async ({ page }) => { await page.setViewportSize(size); await logIn(page); await tour(page, paths, look(page)); });
}
for (const part of [1, 2] as const) test(`320px wide, screens inside a flow ${part}`, async ({ page }) => { await page.setViewportSize({ width: 320, height: 640 }); await logIn(page); await flows(page, part, (at) => layout(page, at, false)); });
test('sheets: checked, closed with Escape, focus goes back', async ({ page }) => {
  await logIn(page); const bad: string[] = [];
  const sheets: [string, string | RegExp][] = [['/g/flat/invite', 'Share'], ['/g/flat/members', /Options for Nikhil/], ['/g/flat/members', /Leave group/], ['/g/goa/members', /Leave group/], ['/add?group=flat', 'Add your own'], ['/expense/groceries', 'Delete expense'], ['/profile', 'Log out']];
  for (const [at, name] of sheets) {
    await page.goto('/#' + at); if (at.startsWith('/g/')) await page.locator('header').getByText(at.includes('goa') ? 'Goa trip' : 'Flat 4B').waitFor(); const b = btn(page, name).first(); if (name === 'Log out') continue; await b.focus(); await page.keyboard.press('Enter'); const d = page.getByRole('dialog'); await expect(d, at).toBeVisible();
    bad.push(...await axe(page, at + ' sheet'), ...await layout(page, at + ' sheet', true));
    for (let i = 0; i < 12; i++) await page.keyboard.press('Tab'); if (!await d.evaluate((x) => x.contains(document.activeElement))) bad.push(at + ' focus left the sheet');
    await page.keyboard.press('Escape'); await expect(d, at).toHaveCount(0); await expect(b, `${at} focus returns to ${name}`).toBeFocused();
  }
  await page.goto('/#/g/goa/members'); const leave = btn(page, /Leave group/); await page.locator('header').getByText('Goa trip').waitFor(); await leave.focus(); await page.keyboard.press('Enter'); await btn(page, 'Leave with ₹650 open').focus(); await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { name: 'Leave with ₹650 still open?' })).toBeVisible(); await page.keyboard.press('Escape'); await expect(page.getByRole('dialog')).toHaveCount(0); await expect(leave, 'focus returns after the second step').toBeFocused();
  await demo(page); bad.push(...await axe(page, 'demo panel')); await page.keyboard.press('Escape'); await expect(page.getByRole('heading', { name: 'Demo panel' })).toHaveCount(0);
  expect(bad, bad.join('\n')).toEqual([]);
});
test('an expense with the keyboard only', async ({ page }) => {
  await logIn(page); await link(page, 'Add expense').focus(); await page.keyboard.press('Enter'); await page.getByLabel('Amount').focus(); await page.keyboard.type('300'); await page.getByLabel('Title').focus(); await page.keyboard.type('Chai');
  for (const n of ['Continue', 'Continue', 'Review split', 'Save expense']) { await btn(page, n).focus(); await page.keyboard.press('Enter'); } await heading(page, 'Added.');
});
test('reduced motion: nothing moves', async ({ page }) => {
  await logIn(page); await page.goto('/#/g/flat/members'); await btn(page, /Leave group/).click();
  expect(await page.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running' && Number(a.effect?.getComputedTiming().duration) > 20).length)).toBe(0);
});
test('phone: long press on the status bar opens the demo panel', async ({ page }) => {
  await logIn(page); const b = await page.locator('.status, [data-status], .statusbar').first().boundingBox(); await page.mouse.move(b!.x + 40, b!.y + 15); await page.mouse.down(); await page.waitForTimeout(1300); await page.mouse.up(); await heading(page, 'Demo panel');
});
