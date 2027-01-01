import { expect, type Page } from '@playwright/test';
export const STORY = new Date(2026, 11, 22, 19, 0).getTime();
export const btn = (p: Page, name: string | RegExp) => p.getByRole('button', { name, exact: typeof name === 'string' });
export const link = (p: Page, name: string | RegExp) => p.getByRole('link', { name, exact: typeof name === 'string' });
export const sees = async (p: Page, ...texts: (string | RegExp)[]) => { for (const t of texts) await expect(p.getByText(t).filter({ visible: true }).first(), String(t)).toBeVisible(); };
export const heading = (p: Page, name: string | RegExp) => expect(p.getByRole('heading', { name }).first()).toBeVisible();
/** What a screen says, on one line. */
export const says = async (p: Page, sel = '.phone') => (await p.locator(sel).innerText()).replace(/\s+/g, ' ');
export async function setTime(p: Page, t: number) { await p.evaluate((x) => localStorage.setItem('splitmate:clock', JSON.stringify({ frozen: x })), t); await p.reload(); }
export async function start(p: Page) {
  const errors: string[] = []; p.on('pageerror', (e) => errors.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await p.addInitScript((t) => { if (!localStorage.getItem('splitmate:clock')) localStorage.setItem('splitmate:clock', JSON.stringify({ frozen: t })); }, STORY);
  await p.goto('/'); return errors;
}
/** Logs in to Arun's sample data. */
export async function logIn(p: Page) {
  const errors = await start(p);
  await p.goto('/#/login'); await btn(p, 'Continue with Google').click();
  await expect(p.getByText('Your groups')).toBeVisible(); return errors;
}
export async function signUp(p: Page) {
  const errors = await start(p);
  await p.goto('/#/signup'); await p.getByLabel('Email').fill('riya@example.com'); await p.getByLabel('Password', { exact: true }).fill('longenough'); await btn(p, /Create account|Continue|Sign up/).last().click();
  await p.getByLabel('Name').fill('Riya'); await btn(p, 'Continue').last().click(); await heading(p, /Who do you share with/); return errors;
}
export const demo = async (p: Page) => { await p.evaluate(() => (document.activeElement as HTMLElement)?.blur()); await p.keyboard.press('Shift+D'); await heading(p, 'Demo panel'); };
