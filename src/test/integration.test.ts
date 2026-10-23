import { describe, it, expect } from 'vitest';
import { Group, Expense, Settlement, Member } from '../types';
import { calculateEqualSplit, calculateExactSplit, calculatePercentageSplit, calculateSharesSplit } from '../utils/splits';
import { calculateGroupBalances, simplifyDebts } from '../utils/debts';

describe('End-to-End Workflow Integration', () => {
  it('handles group creation, all 4 split types, balances, and full settlement cycle', () => {
    // 1. Setup a group with 4 members
    const members: Member[] = [
      { id: 'm_rahul', name: 'Rahul', upiId: 'rahul@okaxis' },
      { id: 'm_priya', name: 'Priya', upiId: 'priya@okhdfc' },
      { id: 'm_amit', name: 'Amit', upiId: 'amit@paytm' },
      { id: 'm_sneha', name: 'Sneha', upiId: 'sneha@icici' },
    ];

    const group: Group = {
      id: 'grp_test_trip',
      name: 'Manali Roadtrip 🏔️',
      currency: 'INR',
      members,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    expect(group.members).toHaveLength(4);

    const expenses: Expense[] = [];

    // 2. Expense 1: EQUAL split with uneven remainder
    // ₹100.00 (10000 paise) split 3 ways between Rahul, Priya, Amit
    const split1 = calculateEqualSplit(10000, ['m_rahul', 'm_priya', 'm_amit']);
    expect(split1.valid).toBe(true);
    expect(split1.shares['m_rahul']).toBe(3334);
    expect(split1.shares['m_priya']).toBe(3333);
    expect(split1.shares['m_amit']).toBe(3333);

    expenses.push({
      id: 'e1',
      groupId: group.id,
      title: 'Toll & Snacks',
      amountInSubunits: 10000,
      currency: 'INR',
      date: '2026-10-23',
      category: 'travel',
      payers: [{ memberId: 'm_rahul', amountInSubunits: 10000 }],
      splitType: 'EQUAL',
      participants: [
        { memberId: 'm_rahul', amountInSubunits: split1.shares['m_rahul'] },
        { memberId: 'm_priya', amountInSubunits: split1.shares['m_priya'] },
        { memberId: 'm_amit', amountInSubunits: split1.shares['m_amit'] },
      ],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });

    // 3. Expense 2: EXACT split
    // ₹150.00 (15000 paise): Priya pays, Rahul owes 5000, Priya owes 6000, Sneha owes 4000
    const split2 = calculateExactSplit(15000, {
      m_rahul: 5000,
      m_priya: 6000,
      m_sneha: 4000,
    });
    expect(split2.valid).toBe(true);

    expenses.push({
      id: 'e2',
      groupId: group.id,
      title: 'Cafe Lunch',
      amountInSubunits: 15000,
      currency: 'INR',
      date: '2026-10-23',
      category: 'food',
      payers: [{ memberId: 'm_priya', amountInSubunits: 15000 }],
      splitType: 'EXACT',
      participants: [
        { memberId: 'm_rahul', amountInSubunits: 5000, rawValue: 50 },
        { memberId: 'm_priya', amountInSubunits: 6000, rawValue: 60 },
        { memberId: 'm_sneha', amountInSubunits: 4000, rawValue: 40 },
      ],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });

    // 4. Expense 3: PERCENTAGE split
    // ₹200.00 (20000 paise): Amit pays. Rahul 50%, Priya 25%, Sneha 25%
    const split3 = calculatePercentageSplit(20000, {
      m_rahul: 50,
      m_priya: 25,
      m_sneha: 25,
    });
    expect(split3.valid).toBe(true);
    expect(split3.shares['m_rahul']).toBe(10000);
    expect(split3.shares['m_priya']).toBe(5000);
    expect(split3.shares['m_sneha']).toBe(5000);

    expenses.push({
      id: 'e3',
      groupId: group.id,
      title: 'Hotel Stay Deposit',
      amountInSubunits: 20000,
      currency: 'INR',
      date: '2026-10-23',
      category: 'stay',
      payers: [{ memberId: 'm_amit', amountInSubunits: 20000 }],
      splitType: 'PERCENTAGE',
      participants: [
        { memberId: 'm_rahul', amountInSubunits: 10000, rawValue: 50 },
        { memberId: 'm_priya', amountInSubunits: 5000, rawValue: 25 },
        { memberId: 'm_sneha', amountInSubunits: 5000, rawValue: 25 },
      ],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });

    // 5. Expense 4: SHARES split
    // ₹300.00 (30000 paise): Rahul pays 20000, Sneha pays 10000 (MULTI-PAYER!)
    // Split: Priya 2 shares, Sneha 1 share (total 3 shares -> 20000 and 10000)
    const split4 = calculateSharesSplit(30000, {
      m_priya: 2,
      m_sneha: 1,
    });
    expect(split4.valid).toBe(true);
    expect(split4.shares['m_priya']).toBe(20000);
    expect(split4.shares['m_sneha']).toBe(10000);

    expenses.push({
      id: 'e4',
      groupId: group.id,
      title: 'River Rafting',
      amountInSubunits: 30000,
      currency: 'INR',
      date: '2026-10-23',
      category: 'entertainment',
      payers: [
        { memberId: 'm_rahul', amountInSubunits: 20000 },
        { memberId: 'm_sneha', amountInSubunits: 10000 },
      ],
      splitType: 'SHARES',
      participants: [
        { memberId: 'm_priya', amountInSubunits: 20000, rawValue: 2 },
        { memberId: 'm_sneha', amountInSubunits: 10000, rawValue: 1 },
      ],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });

    // 6. Check Balances
    const initialBalances = calculateGroupBalances(members, expenses, []);

    // Sum of all net balances MUST be 0 (zero-sum invariant)
    let netSum = 0;
    initialBalances.forEach((b) => (netSum += b.netBalance));
    expect(netSum).toBe(0);

    // Let's verify specific balances:
    // Rahul: paid (10000 + 20000 = 30000), owed (3334 + 5000 + 10000 = 18334) -> net +11666
    expect(initialBalances.get('m_rahul')?.netBalance).toBe(11666);

    // Priya: paid (15000), owed (3333 + 6000 + 5000 + 20000 = 34333) -> net -19333
    expect(initialBalances.get('m_priya')?.netBalance).toBe(-19333);

    // Amit: paid (20000), owed (3333) -> net +16667
    expect(initialBalances.get('m_amit')?.netBalance).toBe(16667);

    // Sneha: paid (10000), owed (4000 + 5000 + 10000 = 19000) -> net -9000
    expect(initialBalances.get('m_sneha')?.netBalance).toBe(-9000);

    // Verify 11666 - 19333 + 16667 - 9000 = 0
    expect(11666 - 19333 + 16667 - 9000).toBe(0);

    // 7. Simplify debts
    const netRecord: Record<string, number> = {};
    initialBalances.forEach((b, id) => (netRecord[id] = b.netBalance));
    const transfers = simplifyDebts(netRecord);

    // Debtors are Priya (19333) and Sneha (9000) -> Total debt 28333
    // Creditors are Amit (16667) and Rahul (11666) -> Total credit 28333
    // Greedy transfers will produce at most 3 transfers (N - 1)
    expect(transfers.length).toBeLessThanOrEqual(3);

    const totalTransferred = transfers.reduce((sum, t) => sum + t.amountInSubunits, 0);
    expect(totalTransferred).toBe(28333);

    // 8. Execute all transfers as settlements
    const settlements: Settlement[] = transfers.map((t, idx) => ({
      id: `set_${idx}`,
      groupId: group.id,
      fromMemberId: t.fromMemberId,
      toMemberId: t.toMemberId,
      amountInSubunits: t.amountInSubunits,
      currency: 'INR',
      date: '2026-10-23',
      createdAt: new Date().toISOString(),
    }));

    // 9. Recalculate balances after settlements
    const finalBalances = calculateGroupBalances(members, expenses, settlements);

    members.forEach((m) => {
      expect(finalBalances.get(m.id)?.netBalance).toBe(0);
    });

    const finalNetRecord: Record<string, number> = {};
    finalBalances.forEach((b, id) => (finalNetRecord[id] = b.netBalance));
    const finalTransfers = simplifyDebts(finalNetRecord);

    // All debts settled!
    expect(finalTransfers).toHaveLength(0);
  });
});
