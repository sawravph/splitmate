import { describe, expect, it } from 'vitest';
import { cleanAmount, dig, inr, signed, toPaise, typedRupees } from '../../src/domain/money';
import { splitByWeight, splitEqually, sum, toHundredths } from '../../src/domain/split';

describe('money text', () => {
  it('shows rupees the Indian way, with paise only when there are any', () => {
    expect(inr(200000)).toBe('₹2,000');
    expect(inr(12345600)).toBe('₹1,23,456');
    expect(inr(33334)).toBe('₹333.34');
    expect(inr(50)).toBe('₹0.50');
    expect(signed(-65000)).toBe('−₹650');
    expect(signed(120000)).toBe('+₹1,200');
    expect(signed(0)).toBe('₹0');
    expect(dig(-65000)).toBe('650');
  });
  it('reads typed amounts exactly', () => {
    expect(toPaise('₹2,000')).toBe(200000);
    expect(toPaise('0.1')).toBe(10);
    expect(toPaise('19.99')).toBe(1999);
    expect(toPaise('1.005')).toBe(100);
    expect(toPaise('')).toBe(0);
    expect(toPaise('.')).toBe(0);
    expect(toPaise('abc')).toBe(0);
  });
  it('cleans typing', () => {
    expect(cleanAmount('12.345.6')).toBe('12.34');
    expect(cleanAmount('-5')).toBe('5');
    expect(cleanAmount('007')).toBe('7');
    expect(typedRupees('2000')).toBe('₹2,000');
    expect(typedRupees('1200.')).toBe('₹1,200.');
    expect(typedRupees('')).toBe('');
  });
});

describe('splits', () => {
  it('splits ₹2,000 between four', () => expect(splitEqually(200000, ['a', 'b', 'c', 'd'], 'a')).toEqual({ a: 50000, b: 50000, c: 50000, d: 50000 }));
  it('gives the spare paisa of ₹1,000 ÷ 3 to whoever paid', () => {
    expect(splitEqually(100000, ['a', 'b', 'c'], 'a')).toEqual({ a: 33334, b: 33333, c: 33333 });
    expect(splitEqually(100000, ['a', 'b', 'c'], 'c')).toEqual({ a: 33333, b: 33333, c: 33334 });
  });
  it('gives spare paise one at a time, and copes when the payer is not sharing', () => {
    expect(splitEqually(200, ['a', 'b', 'c'], 'b')).toEqual({ a: 67, b: 67, c: 66 });
    expect(splitEqually(100000, ['a', 'b', 'c'], 'z')).toEqual({ a: 33334, b: 33333, c: 33333 });
  });
  it('splits ₹2,000 by 40, 30, 20 and 10 percent', () => expect(splitByWeight(200000, { a: 4000, b: 3000, c: 2000, d: 1000 }, 'a')).toEqual({ a: 80000, b: 60000, c: 40000, d: 20000 }));
  it('leaves out people at zero percent', () => expect(splitByWeight(1000, { a: 10000, b: 0 })).toEqual({ a: 1000 }));
  it('reads percentages exactly', () => expect(toHundredths('33.33') * 2 + toHundredths('33.34')).toBe(10000));
  it('always adds up to the total', () => {
    let seed = 7;
    const rnd = (n: number) => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed % n; };
    for (let i = 0; i < 20000; i++) {
      const who = Array.from({ length: 1 + rnd(12) }, (_, k) => 'p' + k), total = 1 + rnd(100000000), payer = 'p' + rnd(14);
      const eq = splitEqually(total, who, payer);
      expect(sum(eq)).toBe(total);
      expect(Math.max(...Object.values(eq)) - Math.min(...Object.values(eq))).toBeLessThanOrEqual(1);
      expect(sum(splitByWeight(total, Object.fromEntries(who.map((p) => [p, 1 + rnd(9999)])), payer))).toBe(total);
    }
  });
});
