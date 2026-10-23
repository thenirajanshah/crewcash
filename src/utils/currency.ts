import { CurrencyConfig, CategoryInfo, ExpenseCategory } from '../types';

export const SUPPORTED_CURRENCIES: Record<string, CurrencyConfig> = {
  INR: {
    code: 'INR',
    symbol: '₹',
    name: 'Indian Rupee',
    subunitName: 'paise',
    subunitsPerUnit: 100,
  },
  USD: {
    code: 'USD',
    symbol: '$',
    name: 'US Dollar',
    subunitName: 'cents',
    subunitsPerUnit: 100,
  },
  EUR: {
    code: 'EUR',
    symbol: '€',
    name: 'Euro',
    subunitName: 'cents',
    subunitsPerUnit: 100,
  },
  GBP: {
    code: 'GBP',
    symbol: '£',
    name: 'British Pound',
    subunitName: 'pence',
    subunitsPerUnit: 100,
  },
  AED: {
    code: 'AED',
    symbol: 'AED ',
    name: 'UAE Dirham',
    subunitName: 'fils',
    subunitsPerUnit: 100,
  },
};

export const DEFAULT_CURRENCY = 'INR';

/**
 * Parses user input (string or number like "100.50") into integer subunits (e.g. 10050 paise)
 */
export function toSubunits(amount: number | string, currencyCode: string = DEFAULT_CURRENCY): number {
  if (typeof amount === 'number') {
    if (isNaN(amount)) return 0;
    const config = SUPPORTED_CURRENCIES[currencyCode] || SUPPORTED_CURRENCIES[DEFAULT_CURRENCY];
    return Math.round(amount * config.subunitsPerUnit);
  }

  const clean = amount.trim().replace(/,/g, '');
  if (!clean) return 0;
  const num = parseFloat(clean);
  if (isNaN(num)) return 0;

  const config = SUPPORTED_CURRENCIES[currencyCode] || SUPPORTED_CURRENCIES[DEFAULT_CURRENCY];
  return Math.round(num * config.subunitsPerUnit);
}

/**
 * Converts integer subunits back to a float number (e.g. 10050 -> 100.5)
 */
export function fromSubunits(subunits: number, currencyCode: string = DEFAULT_CURRENCY): number {
  const config = SUPPORTED_CURRENCIES[currencyCode] || SUPPORTED_CURRENCIES[DEFAULT_CURRENCY];
  return subunits / config.subunitsPerUnit;
}

/**
 * Formats integer subunits into a friendly currency string (e.g. ₹1,450.00)
 */
export function formatCurrency(
  subunits: number,
  currencyCode: string = DEFAULT_CURRENCY,
  options?: { showSign?: boolean; hideDecimalsIfZero?: boolean }
): string {
  const config = SUPPORTED_CURRENCIES[currencyCode] || SUPPORTED_CURRENCIES[DEFAULT_CURRENCY];
  const absSubunits = Math.abs(subunits);
  const units = absSubunits / config.subunitsPerUnit;

  let formattedNumber: string;
  if (currencyCode === 'INR') {
    // Indian numbering format (e.g., 1,00,000.00)
    formattedNumber = units.toLocaleString('en-IN', {
      minimumFractionDigits: options?.hideDecimalsIfZero && absSubunits % 100 === 0 ? 0 : 2,
      maximumFractionDigits: 2,
    });
  } else {
    formattedNumber = units.toLocaleString('en-US', {
      minimumFractionDigits: options?.hideDecimalsIfZero && absSubunits % 100 === 0 ? 0 : 2,
      maximumFractionDigits: 2,
    });
  }

  const sign = subunits < 0 ? '-' : options?.showSign && subunits > 0 ? '+' : '';
  return `${sign}${config.symbol}${formattedNumber}`;
}

export const CATEGORIES: Record<ExpenseCategory, CategoryInfo> = {
  food: {
    id: 'food',
    label: 'Food & Drinks',
    icon: '🍔',
    color: 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300',
  },
  travel: {
    id: 'travel',
    label: 'Travel & Transport',
    icon: '🚕',
    color: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300',
  },
  stay: {
    id: 'stay',
    label: 'Stay & Hotels',
    icon: '🏨',
    color: 'bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-300',
  },
  groceries: {
    id: 'groceries',
    label: 'Groceries & Supplies',
    icon: '🛒',
    color: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-300',
  },
  entertainment: {
    id: 'entertainment',
    label: 'Entertainment',
    icon: '🎉',
    color: 'bg-pink-100 text-pink-800 dark:bg-pink-900/30 dark:text-pink-300',
  },
  utilities: {
    id: 'utilities',
    label: 'Bills & Utilities',
    icon: '⚡',
    color: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-300',
  },
  shopping: {
    id: 'shopping',
    label: 'Shopping',
    icon: '🛍️',
    color: 'bg-indigo-100 text-indigo-800 dark:bg-indigo-900/30 dark:text-indigo-300',
  },
  general: {
    id: 'general',
    label: 'General / Other',
    icon: '🏷️',
    color: 'bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-300',
  },
};
