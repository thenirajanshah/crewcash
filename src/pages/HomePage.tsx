import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { GroupCard } from '../components/group/GroupCard';
import { CreateGroupModal } from '../components/group/CreateGroupModal';
import { Button } from '../components/common/Button';
import { EmptyState } from '../components/common/EmptyState';
import { formatCurrency } from '../utils/currency';
import { calculateGroupBalances } from '../utils/debts';
import { Plus, Sparkles, TrendingUp, TrendingDown, Layers } from 'lucide-react';

export const HomePage: React.FC = () => {
  const { groups, expenses, settlements, currentUserId, createGroup } = useApp();
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);

  // Compute total user balance across all groups
  let totalOwedToUser = 0;
  let totalUserOwes = 0;

  groups.forEach((g) => {
    const gExpenses = expenses.filter((e) => e.groupId === g.id);
    const gSettlements = settlements.filter((s) => s.groupId === g.id);
    const balances = calculateGroupBalances(g.members, gExpenses, gSettlements);
    const net = balances.get(currentUserId)?.netBalance || 0;
    if (net > 0) {
      totalOwedToUser += net;
    } else if (net < 0) {
      totalUserOwes += Math.abs(net);
    }
  });

  const netTotal = totalOwedToUser - totalUserOwes;

  return (
    <div className="space-y-6">
      {/* Top Welcome / Hero Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-indigo-600 via-indigo-700 to-violet-800 text-white p-6 sm:p-8 shadow-xl shadow-indigo-500/10">
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 backdrop-blur-md text-xs font-semibold tracking-wide text-indigo-100 mb-3">
              <Sparkles className="h-3.5 w-3.5 text-amber-300" />
              <span>Smart Bill Splitting & Debt Minimizer</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight">
              Shared Expenses Made Simple
            </h1>
            <p className="text-indigo-100/80 text-xs sm:text-sm max-w-md mt-1 leading-relaxed">
              Track trips, apartment bills and group nights out. Settle up in minimum payments.
            </p>
          </div>

          {/* Quick Balance Summary Box */}
          <div className="bg-white/10 backdrop-blur-md rounded-2xl p-4 sm:p-5 border border-white/20 shrink-0 min-w-[200px]">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-indigo-200 block mb-1">
              Your Net Balance
            </span>
            <div className="text-2xl font-black">
              {netTotal > 0 ? (
                <span className="text-emerald-300">+{formatCurrency(netTotal, 'INR')}</span>
              ) : netTotal < 0 ? (
                <span className="text-rose-300">-{formatCurrency(Math.abs(netTotal), 'INR')}</span>
              ) : (
                <span className="text-indigo-100">{formatCurrency(0, 'INR')}</span>
              )}
            </div>
            <div className="flex items-center gap-3 mt-2 text-[11px] text-indigo-200">
              <span className="flex items-center gap-1 text-emerald-300">
                <TrendingUp className="h-3 w-3" />
                +{formatCurrency(totalOwedToUser, 'INR', { hideDecimalsIfZero: true })}
              </span>
              <span>•</span>
              <span className="flex items-center gap-1 text-rose-300">
                <TrendingDown className="h-3 w-3" />
                -{formatCurrency(totalUserOwes, 'INR', { hideDecimalsIfZero: true })}
              </span>
            </div>
          </div>
        </div>

        {/* Ambient background decoration */}
        <div className="absolute -right-8 -bottom-12 w-64 h-64 bg-indigo-500/20 rounded-full blur-2xl pointer-events-none" />
      </div>

      {/* Header and Groups List */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-lg font-black text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <Layers className="h-5 w-5 text-indigo-500" />
              Your Groups
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {groups.length} active {groups.length === 1 ? 'group' : 'groups'}
            </p>
          </div>

          <Button
            onClick={() => setIsCreateModalOpen(true)}
            icon={<Plus className="h-4 w-4" />}
          >
            New Group
          </Button>
        </div>

        {groups.length === 0 ? (
          <EmptyState
            icon="🏖️"
            title="No groups created yet"
            description="Create your first group for a trip, flat roommates, or friends dinner."
            actionLabel="+ Create First Group"
            onAction={() => setIsCreateModalOpen(true)}
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {groups.map((group) => (
              <GroupCard
                key={group.id}
                group={group}
                expenses={expenses}
                settlements={settlements}
                currentUserId={currentUserId}
              />
            ))}
          </div>
        )}
      </div>

      {/* Create Group Modal */}
      <CreateGroupModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        onSubmit={async (name, description, currency, members) => {
          await createGroup(name, description, currency, members);
        }}
      />
    </div>
  );
};
