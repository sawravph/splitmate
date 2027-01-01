import { expect, test } from '@playwright/test';
import { btn, demo, heading, link, logIn, says, sees, signUp, start } from './help';

let errors: string[] = [];
test.afterEach(() => expect(errors).toEqual([]));

test('a new person: sign up, group, expense, settle, refresh', async ({ page }) => {
  errors = await signUp(page);
  await link(page, /Create a group/).click(); await page.getByLabel('Group name').fill('Hostel'); await btn(page, 'Create group').click(); await heading(page, 'Invite friends');
  await btn(page, 'Share').click(); await page.getByRole('dialog').getByRole('button', { name: 'Messages' }).click(); await expect(page.getByText(/Nikhil joined Hostel/)).toBeVisible({ timeout: 9000 }); await expect(page.getByText(/Meera joined Hostel/)).toBeVisible({ timeout: 9000 });
  await link(page, 'Go to Hostel').click(); await sees(page, 'No expenses yet'); await link(page, 'Add expense').first().click();
  await page.getByLabel('Amount').fill('1000'); await page.getByLabel('Title').fill('Pizza'); await btn(page, 'Continue').click(); await btn(page, 'Continue').click(); await btn(page, 'Review split').click();
  await sees(page, /spare paisa goes to whoever paid/); const t = await says(page); expect(t).toContain('₹333.34'); expect(t).toContain('+₹333.33');
  await btn(page, 'Save expense').click(); await link(page, 'Go to Hostel').click(); await page.reload(); await sees(page, 'Pizza', '+₹666.66');
  await demo(page); await page.getByRole('button', { name: /^Nikhil says/ }).click(); await page.goto('/#/settle'); await link(page, 'Check Nikhil’s payment').click(); await btn(page, 'Yes, it arrived').click();
  await sees(page, '₹333.33 received.', 'He has paid you back in full.'); await page.goto('/#/g/' + (await page.evaluate(() => JSON.parse(localStorage.getItem('splitmate:data')!).state.worlds.own.groups[0].id)) + '/balances'); expect(await says(page)).toContain('+₹333.33');
});
test('phone number, wrong code, then the right one', async ({ page }) => {
  errors = await start(page); await page.goto('/#/signup'); await link(page, 'Continue with phone number').click(); await page.getByLabel('Mobile number').fill('9876543210'); await btn(page, 'Send code').click();
  await page.getByLabel('6-digit code').fill('111111'); await sees(page, /That code isn’t right/); await btn(page, 'Send a new code').click(); await sees(page, 'New code sent.');
  await demo(page); await sees(page, '482159'); await btn(page, 'Close').click(); await page.getByLabel('6-digit code').fill('482159'); await btn(page, 'Continue').last().click(); await heading(page, /What should friends call you/);
});
test('log in: wrong password, reset, log out', async ({ page }) => {
  errors = await start(page); await page.goto('/#/login'); await page.getByLabel('Email').fill('arun@example.com'); await page.getByLabel('Password', { exact: true }).fill('nope'); await btn(page, 'Log in').click(); await sees(page, /doesn’t match/);
  await link(page, 'Reset password').click(); await btn(page, 'Send link').click(); await sees(page, /We sent a link to arun@example.com/); await link(page, 'Open email app').click(); await page.getByLabel('New password').fill('longenough'); await btn(page, 'Save and log in').click(); await sees(page, 'Your groups');
  await link(page, 'Profile').click(); await btn(page, 'Log out').click(); await heading(page, 'Welcome back');
});
test('owner hands over and leaves; data survives a refresh', async ({ page }) => {
  errors = await logIn(page); await page.goto('/#/g/flat/members'); await btn(page, /Leave group/).click(); await sees(page, 'Who should own Flat 4B after you?');
  await page.getByRole('dialog').getByRole('button', { name: /Meera/ }).or(page.getByRole('radio', { name: /Meera/ })).first().click(); await page.getByRole('dialog').getByRole('button', { name: /Leave|Hand/ }).last().click(); await sees(page, /You.ve left Flat 4B/);
  await page.goto('/#/groups'); await page.reload(); await sees(page, 'Goa trip'); expect(await says(page)).not.toContain('Flat 4B');
  await page.goto('/#/settle'); await sees(page, 'Nikhil pays you');
});
test('leave Goa with the amount open, then pay it later', async ({ page }) => {
  errors = await logIn(page); await page.goto('/#/g/goa/members'); await btn(page, /Leave group/).click(); await sees(page, 'Settle ₹650 before you leave?'); await page.getByRole('dialog').getByRole('button', { name: /open/ }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Yes, leave Goa trip' }).click(); await sees(page, /left Goa trip/); await page.goto('/#/settle'); await link(page, 'Pay Isha').click(); await btn(page, 'Pay with UPI').click(); await sees(page, 'Isha’s UPI ID is copied');
});
test('chat, search, profile and settings are kept', async ({ page }) => {
  errors = await logIn(page); await page.getByRole('link', { name: /^Messages/ }).click(); await page.getByText('Meera').first().click(); await page.getByRole('textbox').fill('Got it, thanks!'); await page.getByRole('textbox').press('Enter'); await sees(page, 'Got it, thanks!');
  await page.goto('/#/profile/edit'); await page.getByLabel('Name').fill('Arun K'); await link(page, 'Change your character').click(); await btn(page, 'Long curls').click(); await btn(page, 'Use this character').click(); await expect(page.getByLabel('Name')).toHaveValue('Arun K'); await btn(page, 'Save changes').click(); await heading(page, 'Arun K');
  await page.goto('/#/profile/upi'); await btn(page, 'Remove UPI ID').click(); await sees(page, 'No UPI ID yet'); await btn(page, 'Undo').click(); await expect(page.getByLabel('UPI ID', { exact: true })).toHaveValue('arun@examplebank');
  await page.goto('/#/profile/notifications'); await page.getByRole('switch', { name: 'Quick nudges' }).click(); await page.reload(); await expect(page.getByRole('switch', { name: 'Quick nudges' })).toHaveAttribute('aria-checked', 'false');
  await page.goto('/#/chat/meera'); await sees(page, 'Got it, thanks!');
});
test('delete the account and come back', async ({ page }) => {
  errors = await logIn(page); await page.goto('/#/profile/delete'); await sees(page, 'You owe Isha', 'Nikhil owes you', 'Farhan owes you'); await btn(page, 'Delete without settling').click(); await sees(page, 'This can’t be undone. You’ll still owe Isha ₹650, and your friends will still owe you ₹1,200.');
  await btn(page, 'Delete my account').click(); await heading(page, 'Your account is deleted.'); await link(page, 'Done').click(); await page.goto('/#/home'); await expect(page).toHaveURL(/#\/$/);
});
test('back goes where you came from', async ({ page }) => {
  errors = await logIn(page); await page.getByText('Groceries').click(); await link(page, 'Back').click(); await sees(page, 'Recent expenses');
  await page.goto('/#/g/flat'); await page.getByText('Groceries').click(); await link(page, 'Back').click(); await expect(page).toHaveURL(/#\/g\/flat$/); await page.goBack(); await expect(page).not.toHaveURL(/expense/);
});
