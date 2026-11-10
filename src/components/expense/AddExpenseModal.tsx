import React, { useState, useEffect, useMemo } from 'react';
import { Modal } from '../common/Modal';
import { Button } from '../common/Button';
import { Group, Expense, SplitType, ExpenseCategory, ExpensePayer, ExpenseParticipant } from '../../types';
import {
  CATEGORIES,
  toSubunits,
  fromSubunits,
  formatCurrency,
} from '../../utils/currency';
import {
  calculateEqualSplit,
  calculateExactSplit,
  calculatePercentageSplit,
  calculateSharesSplit,
} from '../../utils/splits';
import { Users, AlertCircle, Check, DollarSign } from 'lucide-react';

interface AddExpenseModalProps {
  isOpen: boolean;
  onClose: () => void;
  group: Group;
  currentUserId: string;
  expenseToEdit?: Expense | null;
  onSave: (expenseData: Omit<Expense, 'id' | 'createdAt' | 'updatedAt'> | Expense) => Promise<void>;
}

export const AddExpenseModal: React.FC<AddExpenseModalProps> = ({
  isOpen,
  onClose,
  group,
  currentUserId,
  expenseToEdit,
  onSave,
}) => {
  // Form state
  const [title, setTitle] = useState('');
  const [amountStr, setAmountStr] = useState('');
  const [date, setDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [category, setCategory] = useState<ExpenseCategory>('food');
  const [notes, setNotes] = useState('');

  // Payer state
  const [isMultiPayer, setIsMultiPayer] = useState(false);
  const [singlePayerId, setSinglePayerId] = useState(currentUserId);
  const [customPayers, setCustomPayers] = useState<Record<string, string>>({});

  // Split state
  const [splitType, setSplitType] = useState<SplitType>('EQUAL');
  const [selectedParticipants, setSelectedParticipants] = useState<string[]>([]);
  const [exactInputs, setExactInputs] = useState<Record<string, string>>({});
  const [percentageInputs, setPercentageInputs] = useState<Record<string, string>>({});
  const [sharesInputs, setSharesInputs] = useState<Record<string, string>>({});

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Initialize or reset form
  useEffect(() => {
    if (expenseToEdit) {
      setTitle(expenseToEdit.title);
      setAmountStr(fromSubunits(expenseToEdit.amountInSubunits, expenseToEdit.currency).toString());
      setDate(expenseToEdit.date);
      setCategory(expenseToEdit.category);
      setNotes(expenseToEdit.notes || '');
      setSplitType(expenseToEdit.splitType);

      // Setup payers
      if (expenseToEdit.payers.length > 1) {
        setIsMultiPayer(true);
        const payersMap: Record<string, string> = {};
        expenseToEdit.payers.forEach((p) => {
          payersMap[p.memberId] = fromSubunits(p.amountInSubunits, expenseToEdit.currency).toString();
        });
        setCustomPayers(payersMap);
      } else if (expenseToEdit.payers.length === 1) {
        setIsMultiPayer(false);
        setSinglePayerId(expenseToEdit.payers[0].memberId);
      }

      // Setup participants
      const participantIds = expenseToEdit.participants.map((p) => p.memberId);
      setSelectedParticipants(participantIds);

      // Setup custom split inputs
      if (expenseToEdit.splitType === 'EXACT') {
        const exactMap: Record<string, string> = {};
        expenseToEdit.participants.forEach((p) => {
          exactMap[p.memberId] = fromSubunits(p.amountInSubunits, expenseToEdit.currency).toString();
        });
        setExactInputs(exactMap);
      } else if (expenseToEdit.splitType === 'PERCENTAGE') {
        const pctMap: Record<string, string> = {};
        expenseToEdit.participants.forEach((p) => {
          pctMap[p.memberId] = (p.rawValue ?? 0).toString();
        });
        setPercentageInputs(pctMap);
      } else if (expenseToEdit.splitType === 'SHARES') {
        const shMap: Record<string, string> = {};
        expenseToEdit.participants.forEach((p) => {
          shMap[p.memberId] = (p.rawValue ?? 1).toString();
        });
        setSharesInputs(shMap);
      }
    } else {
      // Default new expense
      setTitle('');
      setAmountStr('');
      setDate(new Date().toISOString().split('T')[0]);
      setCategory('food');
      setNotes('');
      setIsMultiPayer(false);
      setSinglePayerId(
        group.members.some((m) => m.id === currentUserId) ? currentUserId : group.members[0]?.id || ''
      );
      setCustomPayers({});
      setSplitType('EQUAL');
      setSelectedParticipants(group.members.map((m) => m.id));

      // Preset equal percentages or 1 share each
      const defaultShares: Record<string, string> = {};
      const defaultPcts: Record<string, string> = {};
      group.members.forEach((m) => {
        defaultShares[m.id] = '1';
        defaultPcts[m.id] = (100 / group.members.length).toFixed(2);
      });
      setSharesInputs(defaultShares);
      setPercentageInputs(defaultPcts);
      setExactInputs({});
    }
    setFormError(null);
  }, [expenseToEdit, group, currentUserId, isOpen]);

  const totalInSubunits = useMemo(() => {
    return toSubunits(amountStr, group.currency);
  }, [amountStr, group.currency]);

  // Validate payers
  const payerValidation = useMemo(() => {
    if (!isMultiPayer) {
      if (!singlePayerId) return { valid: false, error: 'Please choose who paid' };
      return {
        valid: true,
        payers: [{ memberId: singlePayerId, amountInSubunits: totalInSubunits }],
      };
    }

    let totalPaid = 0;
    const payersList: ExpensePayer[] = [];

    for (const member of group.members) {
      const val = customPayers[member.id];
      if (val) {
        const amt = toSubunits(val, group.currency);
        if (amt > 0) {
          payersList.push({ memberId: member.id, amountInSubunits: amt });
          totalPaid += amt;
        }
      }
    }

    if (payersList.length === 0) {
      return { valid: false, error: 'At least one person must pay' };
    }

    const diff = totalInSubunits - totalPaid;
    if (diff !== 0) {
      return {
        valid: false,
        error: `Paid amounts sum to ${formatCurrency(totalPaid, group.currency)}, must equal ${formatCurrency(totalInSubunits, group.currency)}`,
      };
    }

    return { valid: true, payers: payersList };
  }, [isMultiPayer, singlePayerId, customPayers, totalInSubunits, group]);

  // Compute live split distribution and validate
  const splitCalculation = useMemo(() => {
    if (selectedParticipants.length === 0) {
      return { valid: false, shares: {}, error: 'Select at least one participant' };
    }

    if (totalInSubunits <= 0) {
      return { valid: false, shares: {}, error: 'Enter a valid expense amount' };
    }

    if (splitType === 'EQUAL') {
      return calculateEqualSplit(totalInSubunits, selectedParticipants);
    }

    if (splitType === 'EXACT') {
      const exacts: Record<string, number> = {};
      selectedParticipants.forEach((id) => {
        exacts[id] = toSubunits(exactInputs[id] || '0', group.currency);
      });
      return calculateExactSplit(totalInSubunits, exacts);
    }

    if (splitType === 'PERCENTAGE') {
      const pcts: Record<string, number> = {};
      selectedParticipants.forEach((id) => {
        pcts[id] = parseFloat(percentageInputs[id] || '0') || 0;
      });
      return calculatePercentageSplit(totalInSubunits, pcts);
    }

    if (splitType === 'SHARES') {
      const shs: Record<string, number> = {};
      selectedParticipants.forEach((id) => {
        shs[id] = parseFloat(sharesInputs[id] || '0') || 0;
      });
      return calculateSharesSplit(totalInSubunits, shs);
    }

    return { valid: false, shares: {}, error: 'Unknown split type' };
  }, [
    splitType,
    totalInSubunits,
    selectedParticipants,
    exactInputs,
    percentageInputs,
    sharesInputs,
    group.currency,
  ]);

  const toggleParticipant = (memberId: string) => {
    if (selectedParticipants.includes(memberId)) {
      if (selectedParticipants.length === 1) return; // Keep at least one
      setSelectedParticipants(selectedParticipants.filter((id) => id !== memberId));
    } else {
      setSelectedParticipants([...selectedParticipants, memberId]);
    }
  };

  const handleSelectAllParticipants = () => {
    setSelectedParticipants(group.members.map((m) => m.id));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!title.trim()) {
      setFormError('Please enter an expense title');
      return;
    }

    if (totalInSubunits <= 0) {
      setFormError('Please enter a positive amount');
      return;
    }

    if (!payerValidation.valid) {
      setFormError(payerValidation.error || 'Payer amounts are invalid');
      return;
    }

    if (!splitCalculation.valid) {
      setFormError(splitCalculation.error || 'Split amounts are invalid');
      return;
    }

    const participants: ExpenseParticipant[] = selectedParticipants.map((memberId) => {
      let rawValue: number | undefined;
      if (splitType === 'PERCENTAGE') {
        rawValue = parseFloat(percentageInputs[memberId] || '0');
      } else if (splitType === 'SHARES') {
        rawValue = parseFloat(sharesInputs[memberId] || '1');
      } else if (splitType === 'EXACT') {
        rawValue = parseFloat(exactInputs[memberId] || '0');
      }

      return {
        memberId,
        amountInSubunits: splitCalculation.shares[memberId] || 0,
        rawValue,
      };
    });

    const expensePayload = {
      groupId: group.id,
      title: title.trim(),
      amountInSubunits: totalInSubunits,
      currency: group.currency,
      date,
      category,
      payers: payerValidation.payers!,
      splitType,
      participants,
      notes: notes.trim() || undefined,
    };

    try {
      setIsSubmitting(true);
      if (expenseToEdit) {
        await onSave({
          ...expensePayload,
          id: expenseToEdit.id,
          createdAt: expenseToEdit.createdAt,
          updatedAt: new Date().toISOString(),
        });
      } else {
        await onSave(expensePayload);
      }
      onClose();
    } catch (err: unknown) {
      setFormError(err instanceof Error ? err.message : 'Failed to save expense');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={expenseToEdit ? 'Edit Expense' : 'Add an Expense'}
      description={`Record in ${group.name}`}
      maxWidth="lg"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {formError && (
          <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs font-medium flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{formError}</span>
          </div>
        )}

        {/* Title & Amount row */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Title *
            </label>
            <input
              type="text"
              required
              placeholder="e.g. Dinner, Cab ride, Groceries"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 placeholder-slate-400"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Amount ({group.currency}) *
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
                className="w-full pl-8 pr-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500 placeholder-slate-400"
              />
            </div>
          </div>
        </div>

        {/* Date & Category row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Date
            </label>
            <input
              type="date"
              required
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Category
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as ExpenseCategory)}
              className="w-full px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500 shadow-xs"
            >
              {Object.values(CATEGORIES).map((cat) => (
                <option key={cat.id} value={cat.id} className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100">
                  {cat.icon} {cat.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Paid by section */}
        <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
              <DollarSign className="h-3.5 w-3.5 text-indigo-500 dark:text-indigo-400" />
              Paid By
            </span>
            <button
              type="button"
              onClick={() => setIsMultiPayer(!isMultiPayer)}
              className="text-[11px] font-semibold text-indigo-600 dark:text-indigo-400 hover:text-indigo-500 dark:hover:text-indigo-300 hover:underline transition-colors"
            >
              {isMultiPayer ? 'Switch to single payer' : 'Multiple payers?'}
            </button>
          </div>

          {!isMultiPayer ? (
            <select
              value={singlePayerId}
              onChange={(e) => setSinglePayerId(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-colors shadow-xs"
            >
              {group.members.map((m) => (
                <option key={m.id} value={m.id} className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100">
                  {m.name} {m.id === currentUserId ? '(You)' : ''}
                </option>
              ))}
            </select>
          ) : (
            <div className="space-y-2 mt-2">
              <p className="text-[11px] font-medium text-slate-600 dark:text-slate-300">
                Enter amount paid by each person (total must equal{' '}
                <span className="font-bold text-slate-800 dark:text-slate-100">
                  {formatCurrency(totalInSubunits, group.currency)}
                </span>
                ):
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {group.members.map((m) => (
                  <div key={m.id} className="flex items-center gap-2">
                    <span className="text-xs font-medium text-slate-700 dark:text-slate-200 flex-1 truncate">
                      {m.name}
                    </span>
                    <input
                      type="number"
                      step="0.01"
                      placeholder="0.00"
                      value={customPayers[m.id] || ''}
                      onChange={(e) =>
                        setCustomPayers({ ...customPayers, [m.id]: e.target.value })
                      }
                      className="w-24 px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 text-xs text-right font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500 shadow-xs"
                    />
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Split Section */}
        <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
              <Users className="h-3.5 w-3.5 text-indigo-500 dark:text-indigo-400" />
              Split Method
            </span>
            <button
              type="button"
              onClick={handleSelectAllParticipants}
              className="text-[11px] font-semibold text-indigo-600 dark:text-indigo-400 hover:text-indigo-500 dark:hover:text-indigo-300 hover:underline transition-colors"
            >
              Select all members
            </button>
          </div>

          {/* Split Type Selector Pills */}
          <div className="grid grid-cols-4 gap-1.5 p-1 bg-slate-200/80 dark:bg-slate-900 border border-slate-300/60 dark:border-slate-800 rounded-xl text-xs mb-3 font-semibold">
            {(['EQUAL', 'EXACT', 'PERCENTAGE', 'SHARES'] as SplitType[]).map((type) => {
              const isActive = splitType === type;
              return (
                <button
                  key={type}
                  type="button"
                  onClick={() => setSplitType(type)}
                  className={`py-1.5 px-1 rounded-lg text-center transition-all ${
                    isActive
                      ? 'bg-white dark:bg-indigo-600 text-indigo-700 dark:text-white shadow-sm font-bold border border-slate-200/60 dark:border-transparent'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100/60 dark:hover:bg-slate-800/60'
                  }`}
                >
                  {type === 'EQUAL' && '= Equal'}
                  {type === 'EXACT' && '₹ Exact'}
                  {type === 'PERCENTAGE' && '% Pct'}
                  {type === 'SHARES' && '÷ Shares'}
                </button>
              );
            })}
          </div>

          {/* Participants list with checkboxes & input values */}
          <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
            {group.members.map((member) => {
              const isSelected = selectedParticipants.includes(member.id);
              const calculatedShare = splitCalculation.shares[member.id] || 0;

              return (
                <div
                  key={member.id}
                  className={`flex items-center justify-between p-2 rounded-xl border transition-colors ${
                    isSelected
                      ? 'bg-white dark:bg-slate-900 border-indigo-200 dark:border-indigo-900/60 shadow-xs'
                      : 'bg-slate-100/70 dark:bg-slate-900/30 border-transparent opacity-60'
                  }`}
                >
                  <label className="flex items-center gap-2 cursor-pointer flex-1 min-w-0">
                    <input
                      type="checkbox"
                      checked={isSelected}
                      onChange={() => toggleParticipant(member.id)}
                      className="rounded text-indigo-600 focus:ring-indigo-500 h-4 w-4 bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-700"
                    />
                    <span
                      className={`text-xs truncate ${
                        isSelected
                          ? 'font-semibold text-slate-800 dark:text-slate-100'
                          : 'font-normal text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      {member.name} {member.id === currentUserId ? '(You)' : ''}
                    </span>
                  </label>

                  {/* Input field depending on split type */}
                  {isSelected && (
                    <div className="flex items-center gap-2">
                      {splitType === 'EXACT' && (
                        <div className="relative">
                          <input
                            type="number"
                            step="0.01"
                            placeholder="0.00"
                            value={exactInputs[member.id] || ''}
                            onChange={(e) =>
                              setExactInputs({
                                ...exactInputs,
                                [member.id]: e.target.value,
                              })
                            }
                            className="w-24 px-2 py-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 text-xs text-right font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500 shadow-xs"
                          />
                        </div>
                      )}

                      {splitType === 'PERCENTAGE' && (
                        <div className="flex items-center gap-1">
                          <input
                            type="number"
                            step="0.1"
                            min="0"
                            max="100"
                            placeholder="0"
                            value={percentageInputs[member.id] || ''}
                            onChange={(e) =>
                              setPercentageInputs({
                                ...percentageInputs,
                                [member.id]: e.target.value,
                              })
                            }
                            className="w-16 px-2 py-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 text-xs text-right font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500 shadow-xs"
                          />
                          <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">%</span>
                        </div>
                      )}

                      {splitType === 'SHARES' && (
                        <div className="flex items-center gap-1">
                          <input
                            type="number"
                            step="1"
                            min="1"
                            placeholder="1"
                            value={sharesInputs[member.id] || ''}
                            onChange={(e) =>
                              setSharesInputs({
                                ...sharesInputs,
                                [member.id]: e.target.value,
                              })
                            }
                            className="w-16 px-2 py-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 text-xs text-right font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500 shadow-xs"
                          />
                          <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">shares</span>
                        </div>
                      )}

                      {/* Calculated amount pill */}
                      <span className="text-xs font-bold text-slate-800 dark:text-slate-100 min-w-[70px] text-right">
                        {formatCurrency(calculatedShare, group.currency)}
                      </span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Validation banner for splits */}
          {!splitCalculation.valid && splitCalculation.error && (
            <p className="mt-2 text-xs text-rose-600 dark:text-rose-400 font-medium">
              ⚠️ {splitCalculation.error}
            </p>
          )}
        </div>

        {/* Notes (Optional) */}
        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
            Notes / Location / Tag (Optional)
          </label>
          <input
            type="text"
            placeholder="e.g. Near Baga beach, Bill ref #4021"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className="w-full px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500 placeholder-slate-400"
          />
        </div>

        {/* Buttons */}
        <div className="flex justify-end gap-2.5 pt-3 border-t border-slate-100 dark:border-slate-800">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button
            type="submit"
            isLoading={isSubmitting}
            icon={<Check className="h-4 w-4" />}
          >
            {expenseToEdit ? 'Save Changes' : 'Record Expense'}
          </Button>
        </div>
      </form>
    </Modal>
  );
};
