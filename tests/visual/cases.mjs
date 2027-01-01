// Which app screen shows each of the 125 designs, and how to get there.
// who: 'out' (logged out), 'own' (a new account), 'sample' (Arun's data). prep runs in the page before the screen opens, with the app's own functions as T.
const c = (n, who, path, prep, act) => ({ n, who, path, prep, act });
const tap = (name, role = 'button', opts = {}) => (p) => p.getByRole(role, { name, ...opts }).first().click();
const type = (label, text) => (p) => p.getByLabel(label, { exact: true }).first().fill(text);
const all = (...steps) => async (p) => { for (const s of steps) await s(p); };
const phone = (T) => T.setApp({ signUp: { email: '', phone: '98765 43210', name: 'Arun', face: 'c00', upi: '' } });
const email = (T) => T.setApp({ signUp: { email: 'arun@example.com', phone: '', name: 'Arun', face: 'c00', upi: '' } });
const newFlat = (T) => { const id = T.createGroup({ name: 'Flat 4B', about: 'Rent, food and bills', photo: 'room', kind: 'Home' }); T.change((w) => { w.groups[0].code = 'flat-4b-7k2m'; w.groups[0].id = 'flat'; w.log.forEach((l) => { if (l.group === id) l.group = 'flat'; }); }); };
const someIn = (T) => { newFlat(T); T.markInvited('flat', ['nikhil', 'meera', 'farhan']); T.joinGroup('flat', 'nikhil'); T.joinGroup('flat', 'meera'); };
const allIn = (T) => { someIn(T); T.joinGroup('flat', 'farhan'); T.change((w) => { w.groups[0].members.forEach((m) => { if (m.id !== w.me) m.joined = new Date(2026, 11, m.id === 'farhan' ? 9 : 8, 12).getTime(); }); }); };
const form = (part = {}) => `(T) => { T.change((w) => { w.expenses = w.expenses.filter((x) => x.id !== 'groceries' || ${!!part.keep}); }); T.setApp({ form: { ...T.blankForm(T.world(), 'flat'), amount: '${part.amount ?? '₹2,000'}', title: '${part.title ?? 'Groceries'}', category: '${part.category ?? 'Food'}', ...${JSON.stringify(part.more ?? {})} } }); }`;
const editing = (more) => `(T) => { const x = T.world().expenses.find((e) => e.id === 'groceries'); T.setApp({ edit: { ...T.formOf(x), ...${JSON.stringify(more)} } }); }`;
const claim = (T) => T.setApp({ pay: { from: 'arun', to: 'isha', group: 'goa', amount: 65000 } });
const paidIsha = (T) => T.claimPaid({ to: 'isha', group: 'goa', amount: 65000, method: 'UPI' });
const rec = (T) => T.setApp({ pay: { from: 'nikhil', to: 'arun', group: 'flat', amount: 50000, method: 'UPI' } });
const noUpi = (T) => T.change((w) => { w.people.isha.upi = null; });

/** The steps above that use each other, as text for the page. */
export const helpers = Object.entries({ newFlat, someIn }).map(([k, fn]) => `const ${k} = ${fn}`).join(';');

export const cases = [
  c(1, 'out', '/'), c(2, 'out', '/'), c(3, 'out', '/how'), c(4, 'out', '/signup', email), c(5, 'out', '/phone', phone),
  c(6, 'out', '/code', phone, type('6-digit code', '482159')), c(7, 'out', '/code', phone, type('6-digit code', '482195')),
  c(8, 'out', '/login', null, type('Email', 'arun@example.com')), c(9, 'out', '/login', null, all(type('Email', 'arun@example.com'), type('Password', 'wrong'), tap('Log in'))),
  c(10, 'out', '/reset', email), c(11, 'out', '/reset/sent', email), c(12, 'out', '/reset/new', email, type('New password', 'flat4bgoa26')),
  c(13, 'out', '/profile-setup', email), c(14, 'out', '/character', email), c(15, 'own', '/start'),
  c(16, 'own', '/groups/new', null, all(type('Group name', 'Flat 4B'))), c(17, 'own', '/g/flat/invite?new=1', someIn), c(18, 'own', '/g/flat/invite?new=1', someIn, tap('Copy')),
  c(19, 'own', '/g/flat/invite?new=1', someIn, tap('Share')), c(20, 'own', '/g/flat/invite?new=1', allIn), c(21, 'own', '/join?link=goa-trip-9p4x'),
  c(22, 'own', '/join?link=goa-trip-9p4x', (T) => T.change((w) => { w.groups[0].linkEnds = new Date(2026, 11, 15, 12).getTime(); })), c(23, 'sample', '/join?link=goa-trip-9p4x'),
  c(24, 'own', '/groups'), c(25, 'sample', '/groups'), c(26, 'own', '/g/flat', allIn),
  c(27, 'sample', '/g/flat'), c(28, 'sample', '/g/flat/activity'), c(29, 'sample', '/g/goa'), c(30, 'sample', '/g/goa/balances'), c(31, 'sample', '/g/goa/activity'),
  c(32, 'sample', '/g/movie'), c(33, 'sample', '/g/movie/balances'), c(34, 'sample', '/g/movie/activity'),
  c(35, 'sample', '/g/flat/members'), c(36, 'sample', '/g/flat/members', null, tap(/Options for Nikhil/)), c(37, 'sample', '/g/flat/members', null, all(tap(/Options for Nikhil/), tap(/Remove/))),
  c(38, 'sample', '/g/flat/members', null, all(tap(/Options for Nikhil/), tap(/Remove/), tap(/^Remove/))), c(39, 'sample', '/g/flat/edit'),
  c(40, 'sample', '/g/flat/members', null, tap(/Leave/)), c(41, 'sample', '/left', (T) => T.leaveGroup('flat', 'nikhil')),
  c(42, 'sample', '/g/goa/members'), c(43, 'sample', '/g/goa/members', null, tap(/Options for Kabir/)), c(44, 'sample', '/chat/isha'),
  c(45, 'sample', '/g/goa/members', null, tap(/Leave/)), c(46, 'sample', '/g/goa/members', null, all(tap(/Leave/), tap(/Pay/))), c(47, 'sample', '/left', (T) => { T.claimPaid({ to: 'isha', group: 'goa', amount: 65000, method: 'UPI' }); T.leaveGroup('goa', undefined, true); }),
  c(48, 'sample', '/g/goa/members', null, all(tap(/Leave/), tap(/open/i))), c(49, 'sample', '/left', (T) => T.leaveGroup('goa')),
  c(50, 'sample', '/g/movie/members'), c(51, 'sample', '/g/movie/members', null, tap(/Leave/)), c(52, 'sample', '/left', (T) => T.leaveGroup('movie')),
  c(53, 'own', '/home'), c(54, 'own', '/messages'), c(55, 'own', '/notifications'), c(56, 'sample', '/home', null, async (p) => { await p.waitForTimeout(700); await p.evaluate(async () => (await import('/src/store/store.ts')).setApp({ loading: true })); }), c(57, 'sample', '/home'),
  c(58, 'sample', '/expenses'), c(59, 'sample', '/expenses', null, all(tap('Search expenses'), (p) => p.getByRole('searchbox').fill('goa'))), c(60, 'sample', '/expenses', null, all(tap('Search expenses'), (p) => p.getByRole('searchbox').fill('pizza'))),
  c(61, 'sample', '/notifications'), c(62, 'sample', '/messages'), c(63, 'sample', '/chat/farhan'), c(64, 'sample', '/chat/nikhil'), c(65, 'sample', '/chat/meera'), c(66, 'sample', '/chat/kabir'),
  c(67, 'sample', '/add', form()), c(68, 'sample', '/add', form(), tap(/^Date/)), c(69, 'sample', '/add', form({ amount: '₹240', title: 'Cough syrup', category: '' }), all(tap(/Add your own/), type('Name', 'Medicine'), (p) => p.locator('[role=dialog] .pic').nth(1).click())),
  c(70, 'sample', '/add', form({ amount: '₹600', title: 'Nappies', category: '' }), all(tap(/Add your own/), tap(/emoji|more|pick/i))), c(71, 'sample', '/add', form({ amount: '', title: '', category: '' }), tap('Continue')),
  c(72, 'sample', '/add/who', form()), c(73, 'sample', '/add/split', form()), c(74, 'sample', '/add/split', form({ more: { split: 'Amounts', typed: { arun: '800', nikhil: '600', meera: '400', farhan: '' } } })),
  c(75, 'sample', '/add/split', form({ more: { split: 'Percent', typed: { arun: '40', nikhil: '30', meera: '20', farhan: '5' } } })), c(76, 'sample', '/add/review', form()),
  c(77, 'sample', '/add/review', form({ amount: '₹1,000', title: 'Wi-Fi', category: 'Utilities', more: { who: ['arun', 'nikhil', 'meera'] } })), c(78, 'sample', '/add/review', form({ keep: true }), tap('Save expense')),
  c(79, 'sample', '/add/review', form().replace('T.setApp({', 'T.setApp({ demo: { offline: true, friendsJoin: true },'), tap('Save expense')),
  c(80, 'sample', '/add/done', form().replace(/}\s*$/, "; T.addExpense(T.useApp.getState().form); }")), c(81, 'sample', '/expense/groceries'),
  c(82, 'sample', '/expense/groceries/edit', editing({ amount: '₹2,400' })), c(83, 'sample', '/expense/groceries/edit', editing({ amount: '₹2,400' }), tap(/^Category/)), c(84, 'sample', '/expense/groceries/edit', editing({ amount: '₹2,400' }), tap(/^Paid by/)),
  c(85, 'sample', '/expense/groceries/edit', editing({ paidBy: 'meera', amount: '₹2,400' })), c(86, 'sample', '/expense/groceries', null, tap('Delete expense')), c(87, 'sample', '/expense/electricity'), c(88, 'sample', '/expense/cab'), c(89, 'sample', '/expense/film'),
  c(90, 'sample', '/g/flat/balances'), c(91, 'sample', '/settle'), c(92, 'sample', '/settle/record', rec), c(93, 'sample', '/settle/confirm', rec),
  c(94, 'sample', '/settle/done', (T) => T.recordReceived({ from: 'nikhil', group: 'flat', amount: 50000, method: 'UPI', date: '2026-12-22' })),
  c(95, 'sample', '/arrived/farhan-400'), c(96, 'sample', '/arrived/farhan-400/yes', (T) => T.answerClaim('farhan-400', true)), c(97, 'sample', '/arrived/farhan-400/no', (T) => T.answerClaim('farhan-400', false)),
  c(98, 'sample', '/history', (T) => { T.recordReceived({ from: 'nikhil', group: 'flat', amount: 50000, method: 'UPI', date: '2026-12-22' }); T.claimPaid({ to: 'isha', group: 'goa', amount: 65000, method: 'UPI' }); }), c(99, 'sample', '/history', (T) => { T.recordReceived({ from: 'nikhil', group: 'flat', amount: 50000, method: 'UPI', date: '2026-12-22' }); T.claimPaid({ to: 'isha', group: 'goa', amount: 65000, method: 'UPI' }); }, tap(/Nudge/)),
  c(100, 'sample', '/pay/isha'), c(101, 'sample', '/pay/isha/apps', claim), c(102, 'sample', '/pay/isha/qr', claim), c(103, 'sample', '/pay/isha/did', claim), c(104, 'sample', '/pay/isha/saved', paidIsha),
  c(105, 'sample', '/g/goa', paidIsha), c(106, 'sample', '/g/goa/balances', paidIsha), c(107, 'sample', '/g/goa/activity', paidIsha), c(108, 'sample', '/pay/isha/record'), c(109, 'sample', '/pay/isha/not-yet'),
  c(110, 'sample', '/pay/isha', noUpi), c(111, 'sample', '/pay/isha', noUpi, tap(/Ask Isha/)), c(112, 'own', '/activity'), c(113, 'sample', '/activity'),
  c(114, 'sample', '/profile'), c(115, 'sample', '/profile/edit'), c(116, 'sample', '/profile/character'), c(117, 'sample', '/profile/password', null, all(type('Current password', 'flat4bflat4b'), type('New password', 'flat4bgoa26'))),
  c(118, 'sample', '/profile/upi'), c(119, 'sample', '/profile/upi', null, tap('Remove UPI ID')), c(120, 'sample', '/profile/notifications'), c(121, 'sample', '/profile/how'), c(122, 'sample', '/profile/help'),
  c(123, 'sample', '/profile/delete'), c(124, 'sample', '/profile/delete', null, tap('Delete without settling')), c(125, 'out', '/deleted'),
];
