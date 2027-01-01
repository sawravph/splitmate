import { expect, test } from '@playwright/test';
import { btn, demo, link, logIn, says, sees } from './help';

test.describe('PRD section 14: the seven test tasks', () => {
  let errors: string[] = [];
  test.beforeEach(async ({ page }) => { errors = await logIn(page); });
  test.afterEach(() => expect(errors).toEqual([]));

  test('1 how you stand, without tapping', async ({ page }) => {
    const t = await says(page); expect(t).toContain('You are owed ₹1,200 By Nikhil and Farhan'); expect(t).toContain('You owe ₹650 To Isha');
  });
  test('2 why the Goa cab share changed', async ({ page }) => {
    await page.getByRole('link', { name: /^Notifications/ }).click(); await link(page, /See what changed/).click();
    await sees(page, 'Isha changed the total from ₹1,800 to ₹1,950 at 4:15 pm today. Your share went from ₹600 to ₹650.', 'Only Isha can edit or delete it.');
    await expect(link(page, 'Edit expense')).toHaveCount(0);
  });
  test('3 add 1,000 of cooking gas for all four', async ({ page }) => {
    await link(page, 'Add expense').click(); await page.getByLabel('Amount').fill('1000'); await page.getByLabel('Title').fill('Cooking gas'); await btn(page, 'Continue').click();
    await sees(page, 'Between 4 people, ₹250 each.'); await btn(page, 'Continue').click(); await sees(page, '₹1,000 of ₹1,000 assigned'); await btn(page, 'Review split').click();
    await sees(page, '₹1,000 ÷ 4 = ₹250', 'Will owe you'); await btn(page, 'Save expense').click();
    await sees(page, 'Three friends each owe you ₹250 for Cooking gas.'); const t = await says(page); expect(t).toContain('+₹1,200'); expect(t).toContain('+₹1,950');
    await link(page, 'Go to Flat 4B').click(); await page.getByText('Cooking gas').click(); await sees(page, /Other, Flat 4B/, /^Added by you/);
  });
  test('4 correct the groceries', async ({ page }) => {
    await page.getByText('Groceries').click(); await link(page, 'Edit expense').click(); await page.getByLabel('Amount').fill('2400');
    await btn(page, /^Paid by/).click(); await page.getByRole('dialog').getByRole('button', { name: 'Meera' }).click();
    const t = await says(page); expect(t).toMatch(/Each share ₹500 ₹600/); expect(t).toMatch(/Paid by You Meera/); expect(t).toMatch(/Your balance \+₹1,200 −₹900/);
    await btn(page, 'Save changes').click(); await sees(page, 'Meera paid. Your share is ₹600.', 'Edited by you just now.');
    await page.goto('/#/g/flat/activity'); await sees(page, 'You edited Groceries', /₹2,000 is now ₹2,400/);
  });
  test('5 record 500 from Nikhil', async ({ page }) => {
    await link(page, 'Settle up').click(); await link(page, 'Record Nikhil’s payment').click(); await page.getByLabel(/How much did Nikhil/).fill('500'); await sees(page, '₹300 will still be open.');
    await btn(page, 'Continue').click(); await sees(page, 'Did Nikhil pay you ₹500?', 'Still open after this'); await btn(page, 'Yes, record ₹500').click();
    await sees(page, 'Nikhil paid you ₹500 by UPI. ₹300 of his ₹800 is still open.'); expect(await says(page)).toContain('+₹1,200 You are owed Now +₹700');
    await link(page, 'View payment history').click(); await sees(page, 'Nikhil has ₹300 left', 'Part paid'); await btn(page, 'Nudge Nikhil').click(); await sees(page, 'Nudged', /quiet nudge/);
  });
  test('6 Farhan’s 400 arrived', async ({ page }) => {
    await page.getByRole('link', { name: /^Notifications/ }).click(); await page.getByRole('link', { name: /Check/ }).first().click();
    await sees(page, 'Did ₹400 from Farhan arrive?'); await btn(page, 'Yes, it arrived').click(); await sees(page, '₹400 received.', 'We’ve told Farhan it arrived.');
    await link(page, 'Done').click(); expect(await says(page)).toContain('You are owed ₹800 By Nikhil');
  });
  test('7 pay Isha for Goa', async ({ page }) => {
    await page.getByText('Goa trip').first().click(); await link(page, 'Pay Isha').click(); await sees(page, 'This settles all you owe Isha.'); await btn(page, 'Pay with UPI').click();
    await sees(page, 'Isha’s UPI ID is copied'); await link(page, /Google Pay/).click(); await sees(page, 'Did you pay Isha ₹650?'); await btn(page, 'Yes, I paid ₹650').click();
    await sees(page, 'You paid Isha ₹650 for Goa trip.', 'Waiting for Isha to check it arrived.'); await link(page, 'Go to Goa trip').click(); await sees(page, 'Waiting for Isha to check');
    await demo(page); await btn(page, 'Arrived').click(); await sees(page, 'Isha says it arrived.'); expect(await says(page)).toContain('settled');
  });
});
