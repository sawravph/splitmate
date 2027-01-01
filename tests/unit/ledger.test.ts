import { describe, expect, it } from 'vitest';
import { debts, lockedExpenses, net, owedBetween, type Book } from '../../src/domain/ledger';
import { splitEqually } from '../../src/domain/split';
import type { Expense, Group, Payment } from '../../src/domain/types';

const group = (who: string[]): Group => ({ id: 'g', name: 'G', about: '', photo: null, owner: who[0], members: who.map((id) => ({ id, joined: 0 })), past: [], invited: [], created: 0, code: '', linkEnds: 0, categories: [] });
let n = 0;
const spend = (paidBy: string, amount: number, who: string[], at = ++n): Expense => ({ id: 'x' + at, group: 'g', title: '', category: 'Food', note: '', amount, paidBy, split: 'Equally', shares: splitEqually(amount, who, paidBy), typed: null, date: '2026-12-22', addedBy: paidBy, at, edit: null });
const pay = (from: string, to: string, amount: number, status: Payment['status'] = 'settled', at = ++n): Payment => ({ id: 'p' + at, group: 'g', from, to, amount, method: 'UPI', date: '2026-12-22', at, status, owed: amount });
const four = ['arun', 'nikhil', 'meera', 'farhan'];
const flat = (payments: Payment[] = []): Book => ({ groups: [group(four)], expenses: [spend('arun', 200000, four), spend('meera', 120000, four)], payments });

describe('balances', () => {
  it('matches the Flat 4B example', () => {
    expect(net(flat(), 'g')).toEqual({ arun: 120000, nikhil: -80000, meera: 40000, farhan: -80000 });
    expect(debts(flat(), 'g')).toEqual([
      { from: 'nikhil', to: 'arun', amount: 80000, group: 'g' }, { from: 'farhan', to: 'arun', amount: 40000, group: 'g' }, { from: 'farhan', to: 'meera', amount: 40000, group: 'g' }]);
  });
  it('keeps the rest open after a part payment', () => {
    const b = flat([pay('nikhil', 'arun', 50000)]);
    expect(owedBetween(b, 'g', 'nikhil', 'arun')).toBe(30000);
    expect(net(b, 'g').arun).toBe(70000);
  });
  it('counts a claimed payment only for the person who made it', () => {
    const b = flat([pay('farhan', 'arun', 40000, 'waiting')]);
    expect(net(b, 'g', 'arun').arun).toBe(120000);
    expect(net(b, 'g', 'farhan').farhan).toBe(-40000);
  });
  it('does not count a reopened payment for anyone', () => {
    const b = flat([pay('farhan', 'arun', 40000, 'reopened')]);
    expect(net(b, 'g', 'arun').arun).toBe(120000);
    expect(net(b, 'g', 'farhan').farhan).toBe(-80000);
  });
  it('keeps people who left in the sums', () => {
    const g = { ...group(['arun', 'isha']), past: ['kabir'] };
    const b: Book = { groups: [g], expenses: [spend('isha', 195000, ['arun', 'isha', 'kabir'])], payments: [] };
    expect(debts(b, 'g')).toHaveLength(2);
    expect(net(b, 'g').kabir).toBe(-65000);
  });
  it('locks expenses once everyone is back at zero, and only those', () => {
    const a = spend('arun', 100000, ['arun', 'nikhil'], 1), p = pay('nikhil', 'arun', 50000, 'settled', 2), c = spend('arun', 20000, ['arun', 'nikhil'], 3);
    expect([...lockedExpenses({ groups: [group(['arun', 'nikhil'])], expenses: [a, c], payments: [p] }, 'g')]).toEqual([a.id]);
    expect(lockedExpenses({ groups: [group(['arun', 'nikhil'])], expenses: [a], payments: [{ ...p, status: 'waiting' }] }, 'g').size).toBe(0);
  });
  it('always adds up to zero, and the plan always settles everyone', () => {
    let seed = 11;
    const rnd = (k: number) => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed % k; };
    for (let i = 0; i < 3000; i++) {
      const who = Array.from({ length: 2 + rnd(7) }, (_, k) => 'p' + k), any = () => who[rnd(who.length)];
      const expenses = Array.from({ length: 1 + rnd(10) }, () => spend(any(), 1 + rnd(500000), who.filter((_, k) => k === 0 || rnd(3) > 0)));
      const payments = Array.from({ length: rnd(5) }, () => { const a = any(); return pay(a, who.find((p) => p !== a)!, 1 + rnd(90000), (['settled', 'waiting', 'reopened'] as const)[rnd(3)]); });
      const book: Book = { groups: [group(who)], expenses, payments }, viewer = any(), bal = net(book, 'g', viewer);
      expect(Object.values(bal).reduce((a, x) => a + x, 0)).toBe(0);
      const plan = debts(book, 'g', viewer);
      expect(plan.length).toBeLessThan(who.length);
      plan.forEach((d) => { bal[d.from] += d.amount; bal[d.to] -= d.amount; });
      expect(Object.values(bal).every((x) => x === 0)).toBe(true);
    }
  });
});
