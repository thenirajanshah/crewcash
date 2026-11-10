import { fromSubunits } from './currency';

export interface UpiPaymentDetails {
  upiId: string;
  payeeName: string;
  amountInSubunits: number;
  note?: string;
  currencyCode?: string;
}

/**
 * Creates a standard UPI deep link for mobile payment apps (Google Pay, PhonePe, Paytm, BHIM, etc.)
 * Format: upi://pay?pa={vpa}&pn={name}&am={amount}&cu=INR&tn={note}
 */
export function generateUpiLink(details: {
  upiId: string;
  payeeName: string;
  amountInSubunits: number;
  note?: string;
  currencyCode?: string;
}): string {
  const { upiId, payeeName, amountInSubunits, note = 'Crewcash settle up', currencyCode = 'INR' } = details;

  const amountInRupees = fromSubunits(amountInSubunits, currencyCode).toFixed(2);
  const cleanUpiId = upiId.trim();
  const cleanPayeeName = encodeURIComponent(payeeName.trim());
  const cleanNote = encodeURIComponent(note);

  return `upi://pay?pa=${cleanUpiId}&pn=${cleanPayeeName}&am=${amountInRupees}&cu=INR&tn=${cleanNote}`;
}

/**
 * Basic check if a string looks like a valid UPI VPA (e.g. name@bank or phone@bank)
 */
export function isValidUpiId(id: string): boolean {
  if (!id) return false;
  const upiRegex = /^[a-zA-Z0-9.\-_]{2,256}@[a-zA-Z]{2,64}$/;
  return upiRegex.test(id.trim());
}
