import React, { useState, useEffect } from 'react';
import { Modal } from '../common/Modal';
import { Button } from '../common/Button';
import { Group, DebtTransfer } from '../../types';
import { toSubunits, fromSubunits, formatCurrency } from '../../utils/currency';
import { generateUpiLink } from '../../utils/upi';
import { ArrowRight, QrCode, ExternalLink, Check } from 'lucide-react';

interface SettleUpModalProps {
  isOpen: boolean;
  onClose: () => void;
  group: Group;
  currentUserId: string;
  initialTransfer?: DebtTransfer | null;
  onRecordPayment: (
    fromMemberId: string,
    toMemberId: string,
    amountInSubunits: number,
    notes?: string
  ) => Promise<void>;
}

export const SettleUpModal: React.FC<SettleUpModalProps> = ({
  isOpen,
  onClose,
  group,
  currentUserId,
  initialTransfer,
  onRecordPayment,
}) => {
  const [fromMemberId, setFromMemberId] = useState('');
  const [toMemberId, setToMemberId] = useState('');
  const [amountStr, setAmountStr] = useState('');
  const [notes, setNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (initialTransfer) {
      setFromMemberId(initialTransfer.fromMemberId);
      setToMemberId(initialTransfer.toMemberId);
      setAmountStr(fromSubunits(initialTransfer.amountInSubunits, group.currency).toString());
    } else {
      // Default: current user paying or being paid
      setFromMemberId(currentUserId);
      const other = group.members.find((m) => m.id !== currentUserId);
      setToMemberId(other ? other.id : '');
      setAmountStr('');
    }
    setNotes('');
    setError(null);
  }, [initialTransfer, group, currentUserId, isOpen]);

  const amountInSubunits = toSubunits(amountStr, group.currency);

  const toMember = group.members.find((m) => m.id === toMemberId);

  const upiLink =
    toMember && toMember.upiId && amountInSubunits > 0 && group.currency === 'INR'
      ? generateUpiLink({
          upiId: toMember.upiId,
          payeeName: toMember.name,
          amountInSubunits,
          currencyCode: group.currency,
          note: 'Crewcash settle up',
        })
      : null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!fromMemberId || !toMemberId) {
      setError('Please choose both payer and recipient');
      return;
    }

    if (fromMemberId === toMemberId) {
      setError('Payer and recipient cannot be the same person');
      return;
    }

    if (amountInSubunits <= 0) {
      setError('Please enter a positive settlement amount');
      return;
    }

    try {
      setIsSubmitting(true);
      await onRecordPayment(fromMemberId, toMemberId, amountInSubunits, notes.trim() || undefined);
      onClose();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to record settlement');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Record Payment / Settle Up"
      description={`Record a debt settlement between two members in ${group.name}`}
      maxWidth="md"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs font-medium">
            {error}
          </div>
        )}

        {/* Transfer diagram */}
        <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
          <div className="flex-1">
            <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider mb-1">
              Payer (Who Paid)
            </label>
            <select
              value={fromMemberId}
              onChange={(e) => setFromMemberId(e.target.value)}
              className="w-full px-2.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-bold text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500 shadow-xs"
            >
              {group.members.map((m) => (
                <option key={m.id} value={m.id} className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100">
                  {m.name} {m.id === currentUserId ? '(You)' : ''}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center text-indigo-500 dark:text-indigo-400 pt-4">
            <ArrowRight className="h-5 w-5" />
          </div>

          <div className="flex-1">
            <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider mb-1">
              Recipient (Who Got Paid)
            </label>
            <select
              value={toMemberId}
              onChange={(e) => setToMemberId(e.target.value)}
              className="w-full px-2.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-bold text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500 shadow-xs"
            >
              {group.members.map((m) => (
                <option key={m.id} value={m.id} className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100">
                  {m.name} {m.id === currentUserId ? '(You)' : ''}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Amount */}
        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
            Settlement Amount ({group.currency}) *
          </label>
          <div className="relative">
            <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400 font-bold text-sm">
              {group.currency === 'INR' ? '₹' : group.currency === 'USD' ? '$' : '•'}
            </span>
            <input
              type="number"
              step="0.01"
              min="0.01"
              required
              placeholder="0.00"
              value={amountStr}
              onChange={(e) => setAmountStr(e.target.value)}
              className="w-full pl-8 pr-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
        </div>

        {/* Optional UPI direct payment callout */}
        {upiLink && (
          <div className="p-3 rounded-xl bg-violet-50 dark:bg-violet-950/40 border border-violet-200 dark:border-violet-800/80 flex items-center justify-between gap-3">
            <div className="text-xs">
              <span className="font-bold text-violet-900 dark:text-violet-200 block">
                Pay via UPI App
              </span>
              <span className="text-[11px] text-violet-700 dark:text-violet-400">
                Pre-fills {formatCurrency(amountInSubunits, group.currency)} to {toMember?.name}
              </span>
            </div>
            <a
              href={upiLink}
              className="px-3 py-1.5 rounded-lg bg-violet-600 hover:bg-violet-700 text-white text-xs font-semibold flex items-center gap-1.5 shadow-sm transition-colors"
            >
              <QrCode className="h-3.5 w-3.5" />
              <span>Launch UPI</span>
              <ExternalLink className="h-3 w-3 opacity-70" />
            </a>
          </div>
        )}

        {/* Notes */}
        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
            Notes / Reference (Optional)
          </label>
          <input
            type="text"
            placeholder="e.g. Paid via Google Pay, Cash at hotel"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className="w-full px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        <div className="flex justify-end gap-2.5 pt-3 border-t border-slate-100 dark:border-slate-800">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" isLoading={isSubmitting} icon={<Check className="h-4 w-4" />}>
            Record Payment
          </Button>
        </div>
      </form>
    </Modal>
  );
};
