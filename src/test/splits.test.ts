import { describe, it, expect } from 'vitest';
import {
  calculateEqualSplit,
  calculateExactSplit,
  calculatePercentageSplit,
  calculateSharesSplit,
} from '../utils/splits';

describe('Split Calculations', () => {
  describe('calculateEqualSplit', () => {
    it('splits uneven amounts like 100 (10000 paise) 3 ways without losing a single paisa', () => {
      // 10000 paise / 3 = 3333 with 1 remainder
      const result = calculateEqualSplit(10000, ['p1', 'p2', 'p3']);
      expect(result.valid).toBe(true);
      expect(result.shares['p1']).toBe(3334); // gets remainder
      expect(result.shares['p2']).toBe(3333);
      expect(result.shares['p3']).toBe(3333);

      const totalAllocated = Object.values(result.shares).reduce((a, b) => a + b, 0);
      expect(totalAllocated).toBe(10000);
    });

    it('splits 100 (10000 paise) 4 ways evenly', () => {
      const result = calculateEqualSplit(10000, ['p1', 'p2', 'p3', 'p4']);
      expect(result.valid).toBe(true);
      expect(result.shares['p1']).toBe(2500);
      expect(result.shares['p2']).toBe(2500);
      expect(result.shares['p3']).toBe(2500);
      expect(result.shares['p4']).toBe(2500);
    });

    it('handles remainder of 2 subunits across 3 members', () => {
      // 10001 paise / 3 = 3333 with 2 remainder
      const result = calculateEqualSplit(10001, ['a', 'b', 'c']);
      expect(result.shares['a']).toBe(3334);
      expect(result.shares['b']).toBe(3334);
      expect(result.shares['c']).toBe(3333);
      const total = Object.values(result.shares).reduce((a, b) => a + b, 0);
      expect(total).toBe(10001);
    });

    it('returns error if no participants provided', () => {
      const result = calculateEqualSplit(1000, []);
      expect(result.valid).toBe(false);
      expect(result.error).toBeDefined();
    });
  });

  describe('calculateExactSplit', () => {
    it('succeeds when exact amounts match total', () => {
      const result = calculateExactSplit(5000, {
        p1: 3000,
        p2: 2000,
      });
      expect(result.valid).toBe(true);
      expect(result.shares['p1']).toBe(3000);
      expect(result.shares['p2']).toBe(2000);
    });

    it('fails when exact amounts do not match total', () => {
      const result = calculateExactSplit(5000, {
        p1: 3000,
        p2: 1500,
      });
      expect(result.valid).toBe(false);
      expect(result.differenceInSubunits).toBe(500);
    });

    it('fails on negative amounts', () => {
      const result = calculateExactSplit(1000, {
        p1: 1200,
        p2: -200,
      });
      expect(result.valid).toBe(false);
      expect(result.error).toContain('negative');
    });
  });

  describe('calculatePercentageSplit', () => {
    it('splits percentages accurately and resolves fractional subunits', () => {
      // ₹100.00 (10000 paise) split 33.33%, 33.33%, 33.34%
      const result = calculatePercentageSplit(10000, {
        p1: 33.33,
        p2: 33.33,
        p3: 33.34,
      });
      expect(result.valid).toBe(true);
      const total = Object.values(result.shares).reduce((a, b) => a + b, 0);
      expect(total).toBe(10000);
    });

    it('splits 50-50 correctly', () => {
      const result = calculatePercentageSplit(5000, {
        a: 50,
        b: 50,
      });
      expect(result.valid).toBe(true);
      expect(result.shares['a']).toBe(2500);
      expect(result.shares['b']).toBe(2500);
    });

    it('fails if percentages do not sum to 100', () => {
      const result = calculatePercentageSplit(10000, {
        p1: 40,
        p2: 40,
      });
      expect(result.valid).toBe(false);
      expect(result.error).toContain('100%');
    });
  });

  describe('calculateSharesSplit', () => {
    it('splits based on share ratios', () => {
      // 2 shares vs 1 share of ₹300 (30000 paise) -> 20000 vs 10000
      const result = calculateSharesSplit(30000, {
        p1: 2,
        p2: 1,
      });
      expect(result.valid).toBe(true);
      expect(result.shares['p1']).toBe(20000);
      expect(result.shares['p2']).toBe(10000);
    });

    it('distributes remainder fairly for uneven shares', () => {
      // ₹100 (10000 paise) with 2 shares and 1 share:
      // p1 = 6666.666..., p2 = 3333.333...
      // p1 gets 6667, p2 gets 3333 -> sum = 10000
      const result = calculateSharesSplit(10000, {
        p1: 2,
        p2: 1,
      });
      expect(result.valid).toBe(true);
      expect(result.shares['p1']).toBe(6667);
      expect(result.shares['p2']).toBe(3333);
      const total = Object.values(result.shares).reduce((a, b) => a + b, 0);
      expect(total).toBe(10000);
    });

    it('fails if total shares is zero or negative', () => {
      const result = calculateSharesSplit(1000, {
        p1: 0,
        p2: 0,
      });
      expect(result.valid).toBe(false);
    });
  });
});
