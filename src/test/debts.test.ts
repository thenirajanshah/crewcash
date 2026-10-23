import { describe, it, expect } from 'vitest';
import { calculateGroupBalances, simplifyDebts } from '../utils/debts';
import { Member, Expense, Settlement } from '../types';

describe('Balances and Debt Simplification', () => {
  const members: Member[] = [
    { id: 'm1', name: 'Alice' },
    { id: 'm2', name: 'Bob' },
    { id: 'm3', name: 'Charlie' },
  ];

  it('calculates net balances for single payer and equal split', () => {
    // Alice paid ₹300 (30000 paise) for Alice, Bob, Charlie (10000 each)
    const expenses: Expense[] = [
      {
        id: 'e1',
        groupId: 'g1',
        title: 'Dinner',
        amountInSubunits: 30000,
        currency: 'INR',
        date: '2026-10-23',
        category: 'food',
        payers: [{ memberId: 'm1', amountInSubunits: 30000 }],
        splitType: 'EQUAL',
        participants: [
          { memberId: 'm1', amountInSubunits: 10000 },
          { memberId: 'm2', amountInSubunits: 10000 },
          { memberId: 'm3', amountInSubunits: 10000 },
        ],
        createdAt: '2026-10-23T10:00:00Z',
        updatedAt: '2026-10-23T10:00:00Z',
      },
    ];

    const balances = calculateGroupBalances(members, expenses, []);

    // Alice paid 30000, owes 10000 -> net +20000 (owed)
    expect(balances.get('m1')?.netBalance).toBe(20000);
    // Bob paid 0, owes 10000 -> net -10000 (owes)
    expect(balances.get('m2')?.netBalance).toBe(-10000);
    // Charlie paid 0, owes 10000 -> net -10000 (owes)
    expect(balances.get('m3')?.netBalance).toBe(-10000);

    // Sum of net balances must be 0
    let sum = 0;
    balances.forEach((b) => (sum += b.netBalance));
    expect(sum).toBe(0);

    // Simplify debts
    const transfers = simplifyDebts(new Map([
      ['m1', 20000],
      ['m2', -10000],
      ['m3', -10000],
    ]));

    expect(transfers).toHaveLength(2);
    expect(transfers).toEqual(
      expect.arrayContaining([
        { fromMemberId: 'm2', toMemberId: 'm1', amountInSubunits: 10000 },
        { fromMemberId: 'm3', toMemberId: 'm1', amountInSubunits: 10000 },
      ])
    );
  });

  it('handles multiple payers in a single expense', () => {
    // ₹1000 (100000 paise) bill: Alice pays 60000, Bob pays 40000
    // Split equally among Alice, Bob, Charlie (33334, 33333, 33333)
    const expenses: Expense[] = [
      {
        id: 'e2',
        groupId: 'g1',
        title: 'Cab Rental',
        amountInSubunits: 100000,
        currency: 'INR',
        date: '2026-10-23',
        category: 'travel',
        payers: [
          { memberId: 'm1', amountInSubunits: 60000 },
          { memberId: 'm2', amountInSubunits: 40000 },
        ],
        splitType: 'EQUAL',
        participants: [
          { memberId: 'm1', amountInSubunits: 33334 },
          { memberId: 'm2', amountInSubunits: 33333 },
          { memberId: 'm3', amountInSubunits: 33333 },
        ],
        createdAt: '2026-10-23T11:00:00Z',
        updatedAt: '2026-10-23T11:00:00Z',
      },
    ];

    const balances = calculateGroupBalances(members, expenses, []);

    // Alice: paid 60000, owed 33334 -> net +26666
    expect(balances.get('m1')?.netBalance).toBe(26666);
    // Bob: paid 40000, owed 33333 -> net +6667
    expect(balances.get('m2')?.netBalance).toBe(6667);
    // Charlie: paid 0, owed 33333 -> net -33333
    expect(balances.get('m3')?.netBalance).toBe(-33333);

    // Sum is exactly 0: 26666 + 6667 - 33333 = 0
    let sum = 0;
    balances.forEach((b) => (sum += b.netBalance));
    expect(sum).toBe(0);

    const transfers = simplifyDebts(new Map([
      ['m1', 26666],
      ['m2', 6667],
      ['m3', -33333],
    ]));

    // Charlie owes 33333: should pay Alice 26666 and Bob 6667
    expect(transfers).toHaveLength(2);
    expect(transfers).toEqual(
      expect.arrayContaining([
        { fromMemberId: 'm3', toMemberId: 'm1', amountInSubunits: 26666 },
        { fromMemberId: 'm3', toMemberId: 'm2', amountInSubunits: 6667 },
      ])
    );
  });

  it('verifies a settled group ends at zero net balance', () => {
    // Alice paid 30000 for Alice, Bob, Charlie (10000 each)
    const expenses: Expense[] = [
      {
        id: 'e1',
        groupId: 'g1',
        title: 'Lunch',
        amountInSubunits: 30000,
        currency: 'INR',
        date: '2026-10-23',
        category: 'food',
        payers: [{ memberId: 'm1', amountInSubunits: 30000 }],
        splitType: 'EQUAL',
        participants: [
          { memberId: 'm1', amountInSubunits: 10000 },
          { memberId: 'm2', amountInSubunits: 10000 },
          { memberId: 'm3', amountInSubunits: 10000 },
        ],
        createdAt: '2026-10-23T10:00:00Z',
        updatedAt: '2026-10-23T10:00:00Z',
      },
    ];

    // Bob settles up ₹100 to Alice, Charlie settles up ₹100 to Alice
    const settlements: Settlement[] = [
      {
        id: 's1',
        groupId: 'g1',
        fromMemberId: 'm2',
        toMemberId: 'm1',
        amountInSubunits: 10000,
        currency: 'INR',
        date: '2026-10-23',
        createdAt: '2026-10-23T12:00:00Z',
      },
      {
        id: 's2',
        groupId: 'g1',
        fromMemberId: 'm3',
        toMemberId: 'm1',
        amountInSubunits: 10000,
        currency: 'INR',
        date: '2026-10-23',
        createdAt: '2026-10-23T13:00:00Z',
      },
    ];

    const balances = calculateGroupBalances(members, expenses, settlements);

    expect(balances.get('m1')?.netBalance).toBe(0);
    expect(balances.get('m2')?.netBalance).toBe(0);
    expect(balances.get('m3')?.netBalance).toBe(0);

    const transfers = simplifyDebts(new Map([
      ['m1', 0],
      ['m2', 0],
      ['m3', 0],
    ]));

    expect(transfers).toHaveLength(0);
  });
});
