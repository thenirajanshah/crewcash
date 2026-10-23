export interface SplitCalculationResult {
  valid: boolean;
  shares: Record<string, number>; // memberId -> amount in subunits
  error?: string;
  differenceInSubunits?: number;
}

/**
 * Distribute integer subunits equally among members.
 * Fairly distributes rounding remainder 1 subunit at a time.
 * Example: 10000 paise / 3 = [3334, 3333, 3333] -> sum = 10000 paise.
 */
export function calculateEqualSplit(
  totalInSubunits: number,
  memberIds: string[]
): SplitCalculationResult {
  if (memberIds.length === 0) {
    return { valid: false, shares: {}, error: 'At least one participant is required' };
  }

  if (totalInSubunits <= 0) {
    const zeroShares: Record<string, number> = {};
    memberIds.forEach((id) => (zeroShares[id] = 0));
    return { valid: true, shares: zeroShares };
  }

  const count = memberIds.length;
  const baseShare = Math.floor(totalInSubunits / count);
  const remainder = totalInSubunits - baseShare * count;

  const shares: Record<string, number> = {};
  memberIds.forEach((id, index) => {
    // Distribute remainder 1 subunit at a time to the first 'remainder' members
    shares[id] = baseShare + (index < remainder ? 1 : 0);
  });

  return { valid: true, shares };
}

/**
 * Validate and calculate exact split.
 * Each member is assigned an explicit subunit amount.
 */
export function calculateExactSplit(
  totalInSubunits: number,
  exactAmounts: Record<string, number>
): SplitCalculationResult {
  const memberIds = Object.keys(exactAmounts);
  if (memberIds.length === 0) {
    return { valid: false, shares: {}, error: 'No participants selected' };
  }

  let allocatedSum = 0;
  for (const id of memberIds) {
    const amt = exactAmounts[id] || 0;
    if (amt < 0) {
      return { valid: false, shares: exactAmounts, error: 'Amounts cannot be negative' };
    }
    allocatedSum += amt;
  }

  const diff = totalInSubunits - allocatedSum;
  if (diff !== 0) {
    return {
      valid: false,
      shares: exactAmounts,
      differenceInSubunits: diff,
      error: `Amounts sum to ${allocatedSum}, which does not match total ${totalInSubunits} (difference: ${diff})`,
    };
  }

  return { valid: true, shares: exactAmounts };
}

/**
 * Calculate percentage split using Hamilton / Largest Remainder method.
 * Validates that percentages sum to 100% (within 0.05% tolerance for decimal inputs).
 * Distributes remainder subunits to the members with largest fractional parts.
 */
export function calculatePercentageSplit(
  totalInSubunits: number,
  percentages: Record<string, number>
): SplitCalculationResult {
  const memberIds = Object.keys(percentages);
  if (memberIds.length === 0) {
    return { valid: false, shares: {}, error: 'No participants selected' };
  }

  let totalPercentage = 0;
  for (const id of memberIds) {
    const pct = percentages[id] || 0;
    if (pct < 0) {
      return { valid: false, shares: {}, error: 'Percentages cannot be negative' };
    }
    totalPercentage += pct;
  }

  // Allow small rounding tolerance for 100% (e.g. 33.33 + 33.33 + 33.34 = 100)
  if (Math.abs(totalPercentage - 100) > 0.05) {
    return {
      valid: false,
      shares: {},
      error: `Percentages sum to ${totalPercentage.toFixed(2)}%, but must equal 100%`,
    };
  }

  if (totalInSubunits === 0) {
    const zeroShares: Record<string, number> = {};
    memberIds.forEach((id) => (zeroShares[id] = 0));
    return { valid: true, shares: zeroShares };
  }

  // Calculate unrounded amounts and fractional parts
  const items = memberIds.map((id) => {
    const rawAmount = (totalInSubunits * (percentages[id] || 0)) / totalPercentage;
    const integerPart = Math.floor(rawAmount);
    const fraction = rawAmount - integerPart;
    return { id, integerPart, fraction };
  });

  const allocatedSubunits = items.reduce((sum, item) => sum + item.integerPart, 0);
  let remainder = totalInSubunits - allocatedSubunits;

  // Sort descending by fraction to distribute remaining subunits fairly
  items.sort((a, b) => b.fraction - a.fraction);

  const shares: Record<string, number> = {};
  items.forEach((item) => {
    let extra = 0;
    if (remainder > 0) {
      extra = 1;
      remainder--;
    }
    shares[item.id] = item.integerPart + extra;
  });

  return { valid: true, shares };
}

/**
 * Calculate split by shares (e.g. Person A: 2 shares, Person B: 1 share).
 * Distributes remainder subunits using Hamilton largest remainder method.
 */
export function calculateSharesSplit(
  totalInSubunits: number,
  sharesInput: Record<string, number>
): SplitCalculationResult {
  const memberIds = Object.keys(sharesInput);
  if (memberIds.length === 0) {
    return { valid: false, shares: {}, error: 'No participants selected' };
  }

  let totalSharesCount = 0;
  for (const id of memberIds) {
    const s = sharesInput[id] || 0;
    if (s < 0) {
      return { valid: false, shares: {}, error: 'Shares cannot be negative' };
    }
    totalSharesCount += s;
  }

  if (totalSharesCount <= 0) {
    return { valid: false, shares: {}, error: 'Total shares must be greater than zero' };
  }

  if (totalInSubunits === 0) {
    const zeroShares: Record<string, number> = {};
    memberIds.forEach((id) => (zeroShares[id] = 0));
    return { valid: true, shares: zeroShares };
  }

  const items = memberIds.map((id) => {
    const shareCount = sharesInput[id] || 0;
    const rawAmount = (totalInSubunits * shareCount) / totalSharesCount;
    const integerPart = Math.floor(rawAmount);
    const fraction = rawAmount - integerPart;
    return { id, integerPart, fraction };
  });

  const allocatedSubunits = items.reduce((sum, item) => sum + item.integerPart, 0);
  let remainder = totalInSubunits - allocatedSubunits;

  items.sort((a, b) => b.fraction - a.fraction);

  const finalShares: Record<string, number> = {};
  items.forEach((item) => {
    let extra = 0;
    if (remainder > 0) {
      extra = 1;
      remainder--;
    }
    finalShares[item.id] = item.integerPart + extra;
  });

  return { valid: true, shares: finalShares };
}
