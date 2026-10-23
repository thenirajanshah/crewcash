import React, { useState, useMemo } from 'react';
import { Expense, Group, ExpenseCategory } from '../../types';
import { ExpenseCard } from './ExpenseCard';
import { EmptyState } from '../common/EmptyState';
import { Search, Filter, Plus } from 'lucide-react';
import { CATEGORIES, formatCurrency } from '../../utils/currency';

interface ExpenseListProps {
  expenses: Expense[];
  group: Group;
  currentUserId: string;
  onAddExpense: () => void;
  onEditExpense: (expense: Expense) => void;
  onDeleteExpense: (expenseId: string) => Promise<void>;
}

export const ExpenseList: React.FC<ExpenseListProps> = ({
  expenses,
  group,
  currentUserId,
  onAddExpense,
  onEditExpense,
  onDeleteExpense,
}) => {
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<ExpenseCategory | 'ALL'>('ALL');

  const filteredExpenses = useMemo(() => {
    return expenses
      .filter((e) => {
        const matchesSearch =
          e.title.toLowerCase().includes(search.toLowerCase()) ||
          (e.notes && e.notes.toLowerCase().includes(search.toLowerCase()));
        const matchesCategory = selectedCategory === 'ALL' || e.category === selectedCategory;
        return matchesSearch && matchesCategory;
      })
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [expenses, search, selectedCategory]);

  const totalSpent = useMemo(() => {
    return expenses.reduce((sum, e) => sum + e.amountInSubunits, 0);
  }, [expenses]);

  return (
    <div className="space-y-4">
      {/* Search & Filter Bar */}
      <div className="flex flex-col sm:flex-row gap-2.5 items-stretch sm:items-center justify-between">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search expenses by title or note..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        {/* Category Filter Dropdown */}
        <div className="flex items-center gap-1.5 shrink-0 overflow-x-auto pb-1 sm:pb-0">
          <Filter className="h-3.5 w-3.5 text-slate-400 shrink-0 hidden sm:block" />
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value as ExpenseCategory | 'ALL')}
            className="px-2.5 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <option value="ALL">All Categories</option>
            {Object.values(CATEGORIES).map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.icon} {cat.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Expenses summary bar */}
      <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-slate-100/70 dark:bg-slate-800/50 text-xs text-slate-600 dark:text-slate-400">
        <span>
          Showing <b>{filteredExpenses.length}</b> of {expenses.length} expenses
        </span>
        <span>
          Total:{' '}
          <b className="text-slate-900 dark:text-slate-100 font-bold">
            {formatCurrency(totalSpent, group.currency)}
          </b>
        </span>
      </div>

      {/* List */}
      {filteredExpenses.length === 0 ? (
        <EmptyState
          icon="🧾"
          title={search || selectedCategory !== 'ALL' ? 'No matching expenses' : 'No expenses yet'}
          description={
            search || selectedCategory !== 'ALL'
              ? 'Try adjusting your search query or filter to see more expenses.'
              : 'Add your first expense to track bills and calculate who owes whom.'
          }
          actionLabel={search || selectedCategory !== 'ALL' ? undefined : '+ Add First Expense'}
          actionIcon={<Plus className="h-4 w-4" />}
          onAction={onAddExpense}
        />
      ) : (
        <div className="space-y-2.5">
          {filteredExpenses.map((expense) => (
            <ExpenseCard
              key={expense.id}
              expense={expense}
              group={group}
              currentUserId={currentUserId}
              onEdit={onEditExpense}
              onDelete={onDeleteExpense}
            />
          ))}
        </div>
      )}
    </div>
  );
};
