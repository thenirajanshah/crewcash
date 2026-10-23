import React, { useState } from 'react';
import { DebtTransfer, Member } from '../../types';
import { formatCurrency } from '../../utils/currency';
import { generateUpiLink } from '../../utils/upi';
import { Button } from '../common/Button';
import { ArrowRight, CheckCircle2, QrCode, Copy, Check, ExternalLink } from 'lucide-react';

interface SimplifiedDebtsProps {
  transfers: DebtTransfer[];
  members: Member[];
  currency: string;
  onSettleUp: (transfer: DebtTransfer) => void;
}

export const SimplifiedDebts: React.FC<SimplifiedDebtsProps> = ({
  transfers,
  members,
  currency,
  onSettleUp,
}) => {
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);

  const memberMap = new Map<string, Member>();
  members.forEach((m) => memberMap.set(m.id, m));

  if (transfers.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center p-8 text-center rounded-2xl bg-emerald-50/60 dark:bg-emerald-950/20 border border-emerald-200/80 dark:border-emerald-900/40">
        <div className="h-12 w-12 rounded-full bg-emerald-100 dark:bg-emerald-900/50 flex items-center justify-center text-emerald-600 dark:text-emerald-400 mb-3">
          <CheckCircle2 className="h-6 w-6" />
        </div>
        <h4 className="text-base font-bold text-emerald-900 dark:text-emerald-200">
          All Settled Up! 🎉
        </h4>
        <p className="text-xs text-emerald-700 dark:text-emerald-400 mt-1 max-w-xs">
          Nobody owes anything in this group. Everyone is even!
        </p>
      </div>
    );
  }

  const handleCopyUpi = (upiUrl: string, index: number) => {
    navigator.clipboard.writeText(upiUrl);
    setCopiedIndex(index);
    setTimeout(() => setCopiedIndex(null), 2500);
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <div>
          <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100">
            Simplified Payments
          </h4>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Minimum {transfers.length} {transfers.length === 1 ? 'payment' : 'payments'} needed to settle all balances
          </p>
        </div>
      </div>

      <div className="space-y-2.5">
        {transfers.map((transfer, index) => {
          const fromMember = memberMap.get(transfer.fromMemberId);
          const toMember = memberMap.get(transfer.toMemberId);

          if (!fromMember || !toMember) return null;

          const toMemberUpi = toMember.upiId || `${toMember.name.toLowerCase().replace(/\s+/g, '')}@okaxis`;
          const upiLink = generateUpiLink({
            upiId: toMemberUpi,
            payeeName: toMember.name,
            amountInSubunits: transfer.amountInSubunits,
            currencyCode: currency,
            note: `Crewcash: ${fromMember.name} to ${toMember.name}`,
          });

          return (
            <div
              key={`${transfer.fromMemberId}_${transfer.toMemberId}_${index}`}
              className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              {/* Transfer Description */}
              <div className="flex items-center gap-3 min-w-0">
                <div className="flex items-center gap-2">
                  <div className="flex items-center justify-center h-8 w-8 rounded-full bg-slate-100 dark:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-300">
                    {fromMember.name[0]}
                  </div>
                  <span className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate max-w-[100px]">
                    {fromMember.name}
                  </span>
                </div>

                <div className="flex items-center text-slate-400 dark:text-slate-500 px-1">
                  <ArrowRight className="h-4 w-4" />
                </div>

                <div className="flex items-center gap-2">
                  <div className="flex items-center justify-center h-8 w-8 rounded-full bg-indigo-100 dark:bg-indigo-950 text-xs font-bold text-indigo-700 dark:text-indigo-300">
                    {toMember.name[0]}
                  </div>
                  <span className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate max-w-[100px]">
                    {toMember.name}
                  </span>
                </div>
              </div>

              {/* Amount & Actions */}
              <div className="flex items-center justify-between sm:justify-end gap-3 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-100 dark:border-slate-800">
                <span className="text-sm font-extrabold text-indigo-600 dark:text-indigo-400">
                  {formatCurrency(transfer.amountInSubunits, currency)}
                </span>

                <div className="flex items-center gap-1.5">
                  {/* UPI Button (Shown especially for INR, supported on mobile apps) */}
                  {currency === 'INR' && (
                    <div className="flex items-center">
                      <a
                        href={upiLink}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-violet-50 hover:bg-violet-100 text-violet-700 dark:bg-violet-950/60 dark:hover:bg-violet-900/60 dark:text-violet-300 text-xs font-semibold border border-violet-200 dark:border-violet-800 transition-colors"
                        title="Open UPI app (Google Pay, PhonePe, Paytm)"
                      >
                        <QrCode className="h-3.5 w-3.5" />
                        <span>Pay UPI</span>
                        <ExternalLink className="h-3 w-3 opacity-60" />
                      </a>

                      <button
                        type="button"
                        onClick={() => handleCopyUpi(upiLink, index)}
                        className="p-1.5 ml-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                        title="Copy UPI Payment Link"
                      >
                        {copiedIndex === index ? (
                          <Check className="h-3.5 w-3.5 text-emerald-500" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )}
                      </button>
                    </div>
                  )}

                  {/* Settle Up Button */}
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => onSettleUp(transfer)}
                  >
                    Record Payment
                  </Button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
