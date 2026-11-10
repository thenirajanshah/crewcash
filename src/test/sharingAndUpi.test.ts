import { describe, it, expect } from 'vitest';
import { generateUpiLink, isValidUpiId } from '../utils/upi';
import {
  createWhatsAppUrl,
  createGroupInviteWhatsAppLink,
  createDebtReminderWhatsAppLink,
  createBalanceReminderWhatsAppLink,
} from '../utils/whatsapp';

describe('UPI Link Generation', () => {
  it('generates a valid UPI deep link with default "Crewcash settle up" note', () => {
    const link = generateUpiLink({
      upiId: 'rohit@okaxis',
      payeeName: 'Rohit Sharma',
      amountInSubunits: 50000, // ₹500.00
      currencyCode: 'INR',
    });

    expect(link).toBe(
      'upi://pay?pa=rohit@okaxis&pn=Rohit%20Sharma&am=500.00&cu=INR&tn=Crewcash%20settle%20up'
    );
  });

  it('allows custom note overrides in UPI deep link', () => {
    const link = generateUpiLink({
      upiId: 'priya@okhdfcbank',
      payeeName: 'Priya',
      amountInSubunits: 12550, // ₹125.50
      note: 'Dinner bill split',
    });

    expect(link).toContain('pa=priya@okhdfcbank');
    expect(link).toContain('am=125.50');
    expect(link).toContain('tn=Dinner%20bill%20split');
  });

  it('validates UPI ID format accurately', () => {
    expect(isValidUpiId('user@oksbi')).toBe(true);
    expect(isValidUpiId('9876543210@paytm')).toBe(true);
    expect(isValidUpiId('john.doe@icici')).toBe(true);
    expect(isValidUpiId('invalid-upi')).toBe(false);
    expect(isValidUpiId('')).toBe(false);
  });
});

describe('WhatsApp Deep Link Helpers', () => {
  it('encodes generic WhatsApp message URLs properly', () => {
    const url = createWhatsAppUrl('Hello World & Friends!');
    expect(url).toBe('https://wa.me/?text=Hello%20World%20%26%20Friends!');
  });

  it('generates group invite WhatsApp links with group name and url', () => {
    const link = createGroupInviteWhatsAppLink('Goa Trip 2026', 'https://crewcash.app/join/goa-123');
    expect(link).toContain('https://wa.me/?text=');
    const decoded = decodeURIComponent(link.replace('https://wa.me/?text=', ''));
    expect(decoded).toContain('Goa Trip 2026');
    expect(decoded).toContain('https://crewcash.app/join/goa-123');
  });

  it('generates debt reminder WhatsApp link with debtor, creditor, amount and group', () => {
    const link = createDebtReminderWhatsAppLink({
      debtorName: 'Amit',
      creditorName: 'Sneha',
      amountStr: '₹750',
      groupName: 'Flat 402',
      upiId: 'sneha@okhdfcbank',
    });

    const decoded = decodeURIComponent(link.replace('https://wa.me/?text=', ''));
    expect(decoded).toContain('Amit');
    expect(decoded).toContain('Sneha');
    expect(decoded).toContain('₹750');
    expect(decoded).toContain('Flat 402');
    expect(decoded).toContain('sneha@okhdfcbank');
  });

  it('generates individual balance reminder WhatsApp link', () => {
    const link = createBalanceReminderWhatsAppLink({
      memberName: 'Vikram',
      amountStr: '₹1,200',
      groupName: 'Weekend Trek',
    });

    const decoded = decodeURIComponent(link.replace('https://wa.me/?text=', ''));
    expect(decoded).toContain('Vikram');
    expect(decoded).toContain('₹1,200');
    expect(decoded).toContain('Weekend Trek');
  });
});
