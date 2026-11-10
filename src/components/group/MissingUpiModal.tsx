import React, { useState } from 'react';
import { Modal } from '../common/Modal';
import { Button } from '../common/Button';
import { Member } from '../../types';
import { formatCurrency } from '../../utils/currency';
import { isValidUpiId } from '../../utils/upi';
import { WhatsAppIcon } from '../common/WhatsAppIcon';
import { createWhatsAppUrl } from '../../utils/whatsapp';
import { QrCode, AlertCircle, Save } from 'lucide-react';

interface MissingUpiModalProps {
  isOpen: boolean;
  onClose: () => void;
  recipient: Member;
  amountInSubunits: number;
  currency: string;
  groupName: string;
  onSaveUpi: (upiId: string) => Promise<void>;
  onProceedWithPayment: (upiId: string) => void;
}

export const MissingUpiModal: React.FC<MissingUpiModalProps> = ({
  isOpen,
  onClose,
  recipient,
  amountInSubunits,
  currency,
  groupName,
  onSaveUpi,
  onProceedWithPayment,
}) => {
  const [upiInput, setUpiInput] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const formattedAmount = formatCurrency(amountInSubunits, currency);

  const handleSaveAndPay = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanId = upiInput.trim();

    if (!cleanId) {
      setError('Please enter a valid UPI ID (e.g. name@oksbi)');
      return;
    }

    if (!isValidUpiId(cleanId)) {
      setError('Please enter a valid UPI ID format (e.g. mobile@upi or name@bank)');
      return;
    }

    try {
      setIsSaving(true);
      setError(null);
      await onSaveUpi(cleanId);
      onClose();
      onProceedWithPayment(cleanId);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save UPI ID');
    } finally {
      setIsSaving(false);
    }
  };

  const handleAskOnWhatsApp = () => {
    const askMessage = `Hi ${recipient.name}, I need your UPI ID to settle up ${formattedAmount} on Crewcash for "${groupName}". Could you please send it to me?`;
    window.open(createWhatsAppUrl(askMessage), '_blank', 'noopener,noreferrer');
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Add UPI ID to Pay"
      description={`Direct UPI payments require ${recipient.name}'s UPI ID.`}
      maxWidth="md"
    >
      <div className="space-y-4">
        {/* Notice Banner */}
        <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200/80 dark:border-amber-900/50 flex items-start gap-3">
          <AlertCircle className="h-5 w-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
          <div className="text-xs text-amber-900 dark:text-amber-200 space-y-1">
            <p className="font-semibold">
              {recipient.name} hasn't added a UPI ID to Crewcash yet.
            </p>
            <p className="text-amber-800 dark:text-amber-300">
              You can add their UPI ID below to pay {formattedAmount} right now, or ask them to send it to you on WhatsApp.
            </p>
          </div>
        </div>

        {/* Enter UPI Form */}
        <form onSubmit={handleSaveAndPay} className="space-y-3">
          {error && (
            <div className="p-2.5 rounded-lg bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs font-medium">
              {error}
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              Enter {recipient.name}'s UPI ID
            </label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                <QrCode className="h-4 w-4" />
              </span>
              <input
                type="text"
                placeholder="e.g. mobile@paytm or name@okaxis"
                value={upiInput}
                onChange={(e) => {
                  setUpiInput(e.target.value);
                  if (error) setError(null);
                }}
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500"
                autoFocus
              />
            </div>
            <p className="text-[11px] text-slate-400 mt-1">
              This will save to {recipient.name}'s profile so everyone in the group can use it.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row gap-2 pt-2">
            <Button
              type="submit"
              isLoading={isSaving}
              icon={<Save className="h-4 w-4" />}
              className="flex-1 justify-center"
            >
              Save & Open UPI App
            </Button>

            <button
              type="button"
              onClick={handleAskOnWhatsApp}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shadow-sm transition-colors"
              title={`Ask ${recipient.name} on WhatsApp`}
            >
              <WhatsAppIcon className="h-4 w-4" />
              <span>Ask on WhatsApp</span>
            </button>
          </div>
        </form>

        <div className="flex justify-end pt-2 border-t border-slate-100 dark:border-slate-800">
          <Button variant="secondary" size="sm" onClick={onClose}>
            Cancel
          </Button>
        </div>
      </div>
    </Modal>
  );
};
