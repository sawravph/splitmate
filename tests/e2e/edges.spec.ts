import { expect, test, type Page } from '@playwright/test';
import { STORY, btn, demo, heading, link, logIn, says, sees, setTime } from './help';

test.describe('PRD section 11: every edge case', () => {
  let errors: string[] = [];
  test.beforeEach(async ({ page }) => { errors = await logIn(page); });
  test.afterEach(() => expect(errors).toEqual([]));
  const add = async (p: Page, amount: string, title: string) => { await p.goto('/#/add?group=flat'); await p.getByLabel('Amount').fill(amount); await p.getByLabel('Title').fill(title); };
  const toSplit = async (p: Page, amount: string, title: string) => { await add(p, amount, title); await btn(p, 'Continue').click(); await btn(p, 'Continue').click(); };

  test('zero or invalid amount, and no title', async ({ page }) => {
    await page.goto('/#/add'); await btn(page, 'Continue').click(); await sees(page, 'Enter an amount above ₹0.', 'Add a title so friends know what this was.');
    await page.getByLabel('Amount').fill('abc'); await btn(page, 'Continue').click(); await sees(page, 'Enter an amount above ₹0.');
  });
  test('amounts do not match the total', async ({ page }) => {
    await toSplit(page, '2000', 'Rice'); await btn(page, 'Amounts').click(); await page.getByLabel('You', { exact: true }).fill('1500'); await sees(page, '₹500 left to assign.'); await expect(btn(page, 'Review split')).toBeDisabled();
    await page.getByLabel('Nikhil', { exact: true }).fill('700'); await sees(page, '₹200 over the total. Lower a share.'); await expect(btn(page, 'Review split')).toBeDisabled();
    await page.getByLabel('Nikhil', { exact: true }).fill('500'); await btn(page, 'Review split').click(); await sees(page, 'By amounts', 'No share');
  });
  test('percent is not 100', async ({ page }) => {
    await toSplit(page, '2000', 'Rice'); await btn(page, 'Percent').click(); for (const [n, v] of [['You', '40'], ['Nikhil', '30'], ['Meera', '20']]) await page.getByLabel(n, { exact: true }).fill(v);
    await sees(page, '10% left to assign. That’s ₹200.'); await page.getByLabel('Farhan', { exact: true }).fill('10'); await btn(page, 'Review split').click(); const t = await says(page); for (const x of ['₹800', '+₹600', '+₹400', '+₹200']) expect(t).toContain(x);
  });
  test('someone does not take part', async ({ page }) => {
    await add(page, '900', 'Taxi'); await btn(page, 'Continue').click(); await page.getByRole('button', { name: /Farhan/ }).last().click(); await sees(page, 'Not included', 'Between 3 people, ₹300 each.');
    await btn(page, 'Continue').click(); await btn(page, 'Review split').click(); await sees(page, 'No share');
  });
  test('nobody left to share', async ({ page }) => {
    await add(page, '900', 'Taxi'); await btn(page, 'Continue').click(); for (const n of [/You/, /Nikhil/, /Meera/, /Farhan/]) await page.getByRole('button', { name: n }).last().click(); await sees(page, 'Choose at least one person.'); await expect(btn(page, 'Continue')).toBeDisabled();
  });
  test('a repeat expense', async ({ page }) => {
    await toSplit(page, '2000', 'Groceries'); await btn(page, 'Review split').click(); await btn(page, 'Save expense').click(); await sees(page, 'Is this a second grocery run?', 'You added it today at 6:40 pm'); await btn(page, 'Save as a new expense').click(); await heading(page, 'Added.');
  });
  test('category skipped is saved as Other; own category keeps the form', async ({ page }) => {
    await add(page, '240', 'Cough syrup'); await btn(page, 'Add your own').click(); await page.getByRole('dialog').getByLabel(/name/i).first().fill('Medicine'); await page.getByRole('dialog').getByRole('button', { name: /^(Pill|Medicine|Tablet)/ }).first().click(); await page.getByRole('dialog').getByRole('button', { name: /^Add/ }).last().click();
    await expect(page.getByLabel('Amount')).toHaveValue('₹240'); await expect(btn(page, /Medicine/)).toHaveAttribute('aria-pressed', 'true'); await btn(page, /Medicine/).click();
    await btn(page, 'Continue').click(); await btn(page, 'Continue').click(); await btn(page, 'Review split').click(); await btn(page, 'Save expense').click(); await link(page, 'Go to Flat 4B').click(); await page.getByText('Cough syrup').click(); await sees(page, /Other/);
  });
  test('owner removes a member, with undo', async ({ page }) => {
    await page.goto('/#/g/flat/members'); await btn(page, /Options for Nikhil/).click(); await page.getByRole('dialog').getByRole('button', { name: /Remove/ }).click(); await sees(page, 'Remove Nikhil from Flat 4B?'); expect(await says(page, '[role=dialog]')).toContain('₹800');
    await page.getByRole('dialog').getByRole('button', { name: /^Remove/ }).click(); await expect(btn(page, /Options for Nikhil/)).toHaveCount(0); await btn(page, 'Undo').click(); await expect(btn(page, /Options for Nikhil/)).toBeVisible();
  });
  test('an invitation runs out', async ({ page }) => {
    await page.goto('/#/g/flat'); await demo(page); await btn(page, 'Make the invite link run out').click(); await page.goto('/#/g/flat/invite'); await btn(page, 'Make a new link').click(); await sees(page, 'New link ready.', 'Copy link');
  });
  test('a member who is not the owner', async ({ page }) => {
    await page.goto('/#/g/goa/members'); await btn(page, /Options for Kabir/).click(); await sees(page, /Isha/); await expect(btn(page, /^Remove/)).toHaveCount(0); await page.keyboard.press('Escape'); await expect(page.getByRole('dialog')).toHaveCount(0);
  });
  test('search finds nothing', async ({ page }) => {
    await page.goto('/#/expenses'); await btn(page, 'Search expenses').click(); await page.getByRole('searchbox').fill('pizza'); await sees(page, /“pizza”/); await btn(page, /Clear/).last().click(); await sees(page, 'Groceries');
  });
  test('network failure keeps what was typed', async ({ page }) => {
    await demo(page); await page.getByRole('switch', { name: 'Network off' }).click(); await btn(page, 'Close').click(); await toSplit(page, '640', 'Milk'); await btn(page, 'Review split').click(); await btn(page, 'Save expense').click(); await sees(page, 'Couldn’t save.', /Your details are still here/, 'Milk');
    await demo(page); await page.getByRole('switch', { name: 'Network off' }).click(); await btn(page, 'Close').click(); await btn(page, 'Try again').click(); await heading(page, 'Added.');
  });
  test('delete explains the balance and stays in activity', async ({ page }) => {
    await page.goto('/#/expense/groceries'); await btn(page, 'Delete expense').click(); await sees(page, /Nikhil, Meera and Farhan will no longer owe you ₹500 each/); await btn(page, 'Delete expense').last().click(); await expect(page).toHaveURL(/#\/(g\/flat|home)$/); await page.goto('/#/g/flat/activity'); await sees(page, 'You deleted Groceries');
  });
  test('friend has no UPI ID', async ({ page }) => {
    await page.goto('/#/g/goa'); await demo(page); await btn(page, 'Remove Isha’s UPI ID').click(); await link(page, 'Pay Isha').click(); await sees(page, 'Isha hasn’t added her UPI ID'); await btn(page, 'Ask Isha to add it').click(); await sees(page, 'Asked Isha'); await expect(link(page, 'Record a payment')).toBeVisible();
  });
  test('came back without paying, and may have failed', async ({ page }) => {
    await page.goto('/#/pay/isha/did'); await link(page, 'Not yet').click(); await sees(page, 'Nothing saved', 'You still owe Isha ₹650. Pay whenever you’re ready.', 'Did the payment fail?'); await link(page, 'Do this later').click(); await sees(page, '₹650');
  });
  test('paid a different amount', async ({ page }) => {
    await page.goto('/#/pay/isha/did'); await link(page, 'I paid a different amount').click(); await page.getByLabel(/How much did you pay/).fill('400'); await sees(page, '₹250 will still be open.'); await btn(page, 'Cash').click(); await btn(page, 'Save payment to Isha').click();
    await sees(page, 'You paid Isha ₹400 in cash for Goa trip.'); await page.goto('/#/settle'); await sees(page, 'You pay Isha', '₹250', /Waiting for/);
  });
  test('more than they owe', async ({ page }) => {
    await page.goto('/#/pay/isha'); await page.getByLabel(/How much/).fill('700'); await sees(page, 'That’s ₹50 more than you owe. Enter ₹650 or less.'); await expect(btn(page, 'Pay with UPI')).toBeDisabled();
  });
  test('it has not arrived: reopened, and both answers are kept', async ({ page }) => {
    await page.goto('/#/arrived/farhan-400'); await btn(page, 'No, not yet').click(); await sees(page, 'Still open.', /We’ve told him it hasn’t arrived/); await page.goto('/#/g/flat/activity'); await sees(page, /Farhan paid you/, /You haven’t received Farhan’s ₹400/); await page.goto('/#/settle'); await expect(link(page, 'Record Farhan’s payment')).toBeVisible();
  });
  test('the receiver does not answer: still waiting, one reminder', async ({ page }) => {
    await page.goto('/#/g/flat'); await demo(page); await page.getByRole('button', { name: 'Nikhil', exact: true }).first().click(); await btn(page, /^Nikhil says/).click(); await page.goto('/#/notifications'); await sees(page, /Nikhil/); await page.goto('/#/home');
    await setTime(page, STORY + 2 * 86400000); await expect(page.getByRole('link', { name: /^Notifications, \d+ new|^Notifications.*new/ })).toBeVisible(); await page.goto('/#/settle'); await expect(link(page, 'Check Nikhil’s payment')).toBeVisible();
  });
  test('above the saved-QR limit', async ({ page }) => {
    await page.goto('/#/g/goa'); await demo(page); await page.getByRole('button', { name: 'Isha', exact: true }).click(); await page.getByLabel('Expense amount in rupees').fill('9000'); await btn(page, 'Add this expense as Isha').click();
    await page.goto('/#/pay/isha/qr'); await sees(page, /Saved codes only work for up to ₹2,000/, 'Copy UPI ID');
  });
});
