import { Group, Expense } from '../types';
import { fromSubunits, CATEGORIES } from './currency';

/**
 * Escapes a string cell for CSV export according to RFC 4180
 */
function escapeCsvCell(cell: string | number | undefined | null): string {
  if (cell === undefined || cell === null) return '""';
  const str = String(cell);
  if (str.includes(',') || str.includes('"') || str.includes('\n') || str.includes('\r')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return `"${str}"`;
}

/**
 * Generates and downloads a CSV of all expenses in a group
 */
export function exportExpensesToCsv(group: Group, expenses: ExpensesWithLookups[]): void {
  const memberMap = new Map<string, string>();
  group.members.forEach((m) => memberMap.set(m.id, m.name));

  const headers = [
    'Date',
    'Title',
    'Category',
    'Currency',
    'Total Amount',
    'Paid By',
    'Split Type',
    'Participants Breakdown',
    'Notes',
  ];

  const rows: string[][] = [headers];

  // Sort expenses chronologically (newest first or oldest first)
  const sortedExpenses = [...expenses].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  sortedExpenses.forEach((exp) => {
    const formattedAmount = fromSubunits(exp.amountInSubunits, exp.currency).toFixed(2);
    const categoryLabel = CATEGORIES[exp.category]?.label || exp.category;

    // Format payers
    const payersStr = exp.payers
      .map((p) => {
        const name = memberMap.get(p.memberId) || 'Unknown';
        const amt = fromSubunits(p.amountInSubunits, exp.currency).toFixed(2);
        return `${name} (${amt})`;
      })
      .join('; ');

    // Format participants breakdown
    const participantsStr = exp.participants
      .map((p) => {
        const name = memberMap.get(p.memberId) || 'Unknown';
        const amt = fromSubunits(p.amountInSubunits, exp.currency).toFixed(2);
        return `${name}: ${amt}`;
      })
      .join('; ');

    rows.push([
      exp.date,
      exp.title,
      categoryLabel,
      exp.currency,
      formattedAmount,
      payersStr,
      exp.splitType,
      participantsStr,
      exp.notes || '',
    ]);
  });

  const csvContent = rows.map((r) => r.map(escapeCsvCell).join(',')).join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);

  const link = document.createElement('a');
  const cleanGroupName = group.name.replace(/[^a-zA-Z0-9_-]/g, '_');
  const dateStr = new Date().toISOString().split('T')[0];
  link.href = url;
  link.setAttribute('download', `Crewcash_${cleanGroupName}_${dateStr}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

type ExpensesWithLookups = Expense;
