import React from 'react';
import { Link } from 'react-router-dom';
import { Group, Expense, Settlement } from '../../types';
import { calculateGroupBalances } from '../../utils/debts';
import { formatCurrency } from '../../utils/currency';
import { Users, Receipt, ChevronRight } from 'lucide-react';

interface GroupCardProps {
  group: Group;
  expenses: Expense[];
  settlements: Settlement[];
  currentUserId: string;
}

export const GroupCard: React.FC<GroupCardProps> = ({
  group,
  expenses,
  settlements,
  currentUserId,
}) => {
  const groupExpenses = expenses.filter((e) => e.groupId === group.id);
  const groupSettlements = settlements.filter((s) => s.groupId === group.id);

  const balances = calculateGroupBalances(group.members, groupExpenses, groupSettlements);
  const userBalance = balances.get(currentUserId)?.netBalance || 0;

  const totalSpent = groupExpenses.reduce((sum, e) => sum + e.amountInSubunits, 0);

  return (
    <Link
      to={`/groups/${group.id}`}
      className="group block p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-sm hover:shadow-md hover:border-indigo-300 dark:hover:border-indigo-700 transition-all duration-200"
    >
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors truncate">
              {group.name}
            </h3>
          </div>
          {group.description && (
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 line-clamp-1">
              {group.description}
            </p>
          )}

          {/* Members preview */}
          <div className="flex items-center gap-4 mt-4 text-xs text-slate-500 dark:text-slate-400">
            <div className="flex items-center gap-1.5">
              <Users className="h-3.5 w-3.5 text-slate-400" />
              <span>{group.members.length} members</span>
            </div>
            <div className="flex items-center gap-1.5">
              <Receipt className="h-3.5 w-3.5 text-slate-400" />
              <span>{groupExpenses.length} expenses</span>
            </div>
          </div>
        </div>

        {/* Right side balance badge */}
        <div className="flex flex-col items-end shrink-0">
          {userBalance > 0 ? (
            <div className="text-right">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                You are owed
              </span>
              <p className="text-base font-extrabold text-emerald-600 dark:text-emerald-400">
                {formatCurrency(userBalance, group.currency)}
              </p>
            </div>
          ) : userBalance < 0 ? (
            <div className="text-right">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-rose-600 dark:text-rose-400">
                You owe
              </span>
              <p className="text-base font-extrabold text-rose-600 dark:text-rose-400">
                {formatCurrency(Math.abs(userBalance), group.currency)}
              </p>
            </div>
          ) : (
            <div className="text-right">
              <span className="text-[11px] font-medium text-slate-400 dark:text-slate-500">
                Settled up
              </span>
              <p className="text-sm font-semibold text-slate-500 dark:text-slate-400">
                {formatCurrency(0, group.currency)}
              </p>
            </div>
          )}

          <div className="flex items-center text-xs text-slate-400 group-hover:text-indigo-500 transition-colors mt-2">
            <span>View group</span>
            <ChevronRight className="h-3.5 w-3.5 ml-0.5 group-hover:translate-x-0.5 transition-transform" />
          </div>
        </div>
      </div>

      <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-[11px] text-slate-400">
        <span>Total group spending</span>
        <span className="font-semibold text-slate-700 dark:text-slate-300">
          {formatCurrency(totalSpent, group.currency)}
        </span>
      </div>
    </Link>
  );
};
