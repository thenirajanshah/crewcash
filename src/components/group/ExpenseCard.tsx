import React, { useState } from 'react';
import { Expense, Group } from '../../types';
import { CATEGORIES, formatCurrency } from '../../utils/currency';
import { Pencil, Trash2 } from 'lucide-react';
import { ConfirmDialog } from '../common/ConfirmDialog';

interface ExpenseCardProps {
  expense: Expense;
  group: Group;
  currentUserId: string;
  onEdit: (expense: Expense) => void;
  onDelete: (expenseId: string) => Promise<void>;
}

export const ExpenseCard: React.FC<ExpenseCardProps> = ({
  expense,
  group,
  currentUserId,
  onEdit,
  onDelete,
}) => {
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const category = CATEGORIES[expense.category] || CATEGORIES.general;

  // Member lookup
  const memberMap = new Map<string, string>();
  group.members.forEach((m) => memberMap.set(m.id, m.name));

  // Determine payer summary
  let payerSummary = '';
  if (expense.payers.length === 1) {
    const p = expense.payers[0];
    const name = p.memberId === currentUserId ? 'You' : memberMap.get(p.memberId) || 'Someone';
    payerSummary = `${name} paid`;
  } else {
    payerSummary = `${expense.payers.length} people paid`;
  }

  // Current user's participation
  const userParticipant = expense.participants.find((p) => p.memberId === currentUserId);
  const userPayer = expense.payers.find((p) => p.memberId === currentUserId);

  const handleDelete = async () => {
    try {
      setIsDeleting(true);
      await onDelete(expense.id);
      setShowDeleteConfirm(false);
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <>
      <div className="flex items-center justify-between p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-sm hover:border-slate-300 dark:hover:border-slate-700 transition-colors">
        <div className="flex items-center gap-3.5 min-w-0">
          {/* Category Icon */}
          <div
            className={`h-11 w-11 rounded-2xl flex items-center justify-center text-xl shrink-0 ${category.color}`}
          >
            {category.icon}
          </div>

          <div className="min-w-0">
            <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
              {expense.title}
            </h4>
            <div className="flex items-center gap-2 mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              <span className="font-medium text-slate-700 dark:text-slate-300">{payerSummary}</span>
              <span>•</span>
              <span>{expense.date}</span>
              <span>•</span>
              <span className="px-1.5 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-[10px] uppercase font-bold tracking-wider text-slate-600 dark:text-slate-400">
                {expense.splitType}
              </span>
            </div>
            {expense.notes && (
              <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-0.5 truncate">
                {expense.notes}
              </p>
            )}
          </div>
        </div>

        {/* Amount & Actions */}
        <div className="flex items-center gap-4 shrink-0 pl-2">
          <div className="text-right">
            <p className="text-sm font-extrabold text-slate-900 dark:text-slate-100">
              {formatCurrency(expense.amountInSubunits, expense.currency)}
            </p>
            {userParticipant ? (
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Your share:{' '}
                <span className="font-semibold text-slate-700 dark:text-slate-300">
                  {formatCurrency(userParticipant.amountInSubunits, expense.currency)}
                </span>
              </p>
            ) : userPayer ? (
              <p className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium">
                You lent {formatCurrency(userPayer.amountInSubunits, expense.currency)}
              </p>
            ) : (
              <p className="text-[11px] text-slate-400">Not involved</p>
            )}
          </div>

          {/* Edit / Delete Buttons */}
          <div className="flex items-center gap-1">
            <button
              onClick={() => onEdit(expense)}
              className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              title="Edit expense"
            >
              <Pencil className="h-4 w-4" />
            </button>
            <button
              onClick={() => setShowDeleteConfirm(true)}
              className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              title="Delete expense"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      <ConfirmDialog
        isOpen={showDeleteConfirm}
        onClose={() => setShowDeleteConfirm(false)}
        onConfirm={handleDelete}
        title="Delete Expense"
        message={`Are you sure you want to delete "${expense.title}"? This will recalculate all group balances.`}
        confirmLabel="Delete Expense"
        isLoading={isDeleting}
      />
    </>
  );
};
