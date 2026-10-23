import { Member, Expense, Settlement, MemberBalance, DebtTransfer } from '../types';

/**
 * Calculates each member's total paid, total owed, and net balance.
 * Net balance = paidTotal - owedTotal.
 * Positive = is owed money by group.
 * Negative = owes money to group.
 */
export function calculateGroupBalances(
  members: Member[],
  expenses: Expense[],
  settlements: Settlement[]
): Map<string, MemberBalance> {
  const balanceMap = new Map<string, MemberBalance>();

  // Initialize for all members
  members.forEach((m) => {
    balanceMap.set(m.id, {
      memberId: m.id,
      paidTotal: 0,
      owedTotal: 0,
      netBalance: 0,
    });
  });

  // Factor in expenses
  expenses.forEach((expense) => {
    // Payers: add to paidTotal
    expense.payers.forEach((payer) => {
      const b = balanceMap.get(payer.memberId);
      if (b) {
        b.paidTotal += payer.amountInSubunits;
      }
    });

    // Participants: add to owedTotal
    expense.participants.forEach((part) => {
      const b = balanceMap.get(part.memberId);
      if (b) {
        b.owedTotal += part.amountInSubunits;
      }
    });
  });

  // Factor in settlements (direct payments)
  // When person A pays person B:
  // - A paid money to the group, so A's paidTotal increases (reducing A's debt)
  // - B received money from the group, so B's owedTotal increases (reducing B's credit)
  settlements.forEach((settlement) => {
    const from = balanceMap.get(settlement.fromMemberId);
    if (from) {
      from.paidTotal += settlement.amountInSubunits;
    }

    const to = balanceMap.get(settlement.toMemberId);
    if (to) {
      to.owedTotal += settlement.amountInSubunits;
    }
  });

  // Compute final net balances
  balanceMap.forEach((b) => {
    b.netBalance = b.paidTotal - b.owedTotal;
  });

  return balanceMap;
}

/**
 * Greedy debt simplification algorithm.
 * Takes member net balances and minimizes the total number of payments needed.
 * Returns an array of transfers: { fromMemberId, toMemberId, amountInSubunits }
 */
export function simplifyDebts(
  netBalances: Map<string, number> | Record<string, number>
): DebtTransfer[] {
  interface Party {
    memberId: string;
    amount: number;
  }

  const creditors: Party[] = [];
  const debtors: Party[] = [];

  const entries: [string, number][] =
    netBalances instanceof Map
      ? Array.from(netBalances.entries())
      : Object.entries(netBalances);

  for (const [memberId, net] of entries) {
    if (net > 0) {
      creditors.push({ memberId, amount: net });
    } else if (net < 0) {
      debtors.push({ memberId, amount: -net }); // store debt as positive number
    }
  }

  // Sort descending by amount for greedy matching
  creditors.sort((a, b) => b.amount - a.amount);
  debtors.sort((a, b) => b.amount - a.amount);

  const transfers: DebtTransfer[] = [];

  let i = 0; // debtor index
  let j = 0; // creditor index

  while (i < debtors.length && j < creditors.length) {
    const debtor = debtors[i];
    const creditor = creditors[j];

    // Transfer minimum of what debtor owes and creditor is owed
    const transferAmount = Math.min(debtor.amount, creditor.amount);

    if (transferAmount > 0) {
      transfers.push({
        fromMemberId: debtor.memberId,
        toMemberId: creditor.memberId,
        amountInSubunits: transferAmount,
      });

      debtor.amount -= transferAmount;
      creditor.amount -= transferAmount;
    }

    if (debtor.amount === 0) {
      i++;
    }
    if (creditor.amount === 0) {
      j++;
    }
  }

  return transfers;
}
