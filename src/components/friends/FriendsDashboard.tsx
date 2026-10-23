import React from 'react';
import { Group, Expense, Settlement, Member } from '../../types';
import { calculateGroupBalances, simplifyDebts } from '../../utils/debts';
import { formatCurrency } from '../../utils/currency';
import { Link } from 'react-router-dom';
import { Users, TrendingUp, TrendingDown, Scale, ChevronRight } from 'lucide-react';

interface FriendsDashboardProps {
  groups: Group[];
  expenses: Expense[];
  settlements: Settlement[];
  currentUserId: string;
}

interface FriendBalanceInfo {
  member: Member;
  sharedGroups: Group[];
  netBalance: number; // positive = they owe you, negative = you owe them
  breakdown: { group: Group; netAmount: number }[];
}

export const FriendsDashboard: React.FC<FriendsDashboardProps> = ({
  groups,
  expenses,
  settlements,
  currentUserId,
}) => {
  // Collect all unique friends across all groups
  const friendsMap = new Map<string, FriendBalanceInfo>();

  // Process group by group
  groups.forEach((group) => {
    const isUserInGroup = group.members.some((m) => m.id === currentUserId);
    if (!isUserInGroup) return;

    const groupExpenses = expenses.filter((e) => e.groupId === group.id);
    const groupSettlements = settlements.filter((s) => s.groupId === group.id);

    // Compute net balances in this group
    const balances = calculateGroupBalances(group.members, groupExpenses, groupSettlements);

    // Simplify debts to see direct obligations between people
    const netRecord: Record<string, number> = {};
    balances.forEach((v, k) => {
      netRecord[k] = v.netBalance;
    });
    const transfers = simplifyDebts(netRecord);

    // For each other member in the group
    group.members.forEach((member) => {
      if (member.id === currentUserId) return;

      if (!friendsMap.has(member.id)) {
        friendsMap.set(member.id, {
          member,
          sharedGroups: [],
          netBalance: 0,
          breakdown: [],
        });
      }

      const friendInfo = friendsMap.get(member.id)!;
      friendInfo.sharedGroups.push(group);

      // Check transfers involving current user and this friend
      let directNetInGroup = 0;
      transfers.forEach((t) => {
        // If friend pays user: friend owes user
        if (t.fromMemberId === member.id && t.toMemberId === currentUserId) {
          directNetInGroup += t.amountInSubunits;
        }
        // If user pays friend: user owes friend
        if (t.fromMemberId === currentUserId && t.toMemberId === member.id) {
          directNetInGroup -= t.amountInSubunits;
        }
      });

      friendInfo.netBalance += directNetInGroup;
      friendInfo.breakdown.push({
        group,
        netAmount: directNetInGroup,
      });
    });
  });

  const friendsList = Array.from(friendsMap.values());

  // Aggregate totals
  let totalYouAreOwed = 0;
  let totalYouOwe = 0;

  friendsList.forEach((f) => {
    if (f.netBalance > 0) {
      totalYouAreOwed += f.netBalance;
    } else if (f.netBalance < 0) {
      totalYouOwe += Math.abs(f.netBalance);
    }
  });

  const overallNet = totalYouAreOwed - totalYouOwe;

  return (
    <div className="space-y-6">
      {/* Overview Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 block mb-1">
              Overall Balance
            </span>
            <span
              className={`text-xl font-black ${
                overallNet > 0
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : overallNet < 0
                  ? 'text-rose-600 dark:text-rose-400'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              {overallNet > 0 ? '+' : ''}
              {formatCurrency(overallNet, 'INR')}
            </span>
          </div>
          <div className="h-10 w-10 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
            <Scale className="h-5 w-5" />
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-emerald-50/50 dark:bg-emerald-950/20 border border-emerald-200/60 dark:border-emerald-900/40 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-wider text-emerald-600/80 dark:text-emerald-400/80 block mb-1">
              You Are Owed
            </span>
            <span className="text-xl font-black text-emerald-600 dark:text-emerald-400">
              {formatCurrency(totalYouAreOwed, 'INR')}
            </span>
          </div>
          <div className="h-10 w-10 rounded-xl bg-emerald-100 dark:bg-emerald-900/50 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
            <TrendingUp className="h-5 w-5" />
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-rose-50/50 dark:bg-rose-950/20 border border-rose-200/60 dark:border-rose-900/40 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-wider text-rose-600/80 dark:text-rose-400/80 block mb-1">
              You Owe
            </span>
            <span className="text-xl font-black text-rose-600 dark:text-rose-400">
              {formatCurrency(totalYouOwe, 'INR')}
            </span>
          </div>
          <div className="h-10 w-10 rounded-xl bg-rose-100 dark:bg-rose-900/50 text-rose-600 dark:text-rose-400 flex items-center justify-center">
            <TrendingDown className="h-5 w-5" />
          </div>
        </div>
      </div>

      {/* Friends Breakdown List */}
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <Users className="h-4 w-4 text-indigo-500" />
              Friends Across All Groups
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Net balance with each person across all shared trips and groups
            </p>
          </div>
        </div>

        {friendsList.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-500">
            No friends found. Join or create a group with friends to track balances here.
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {friendsList.map(({ member, sharedGroups, netBalance, breakdown }) => (
              <div
                key={member.id}
                className="p-4 sm:p-5 hover:bg-slate-50/60 dark:hover:bg-slate-850/30 transition-colors"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div
                      className={`h-11 w-11 rounded-2xl ${
                        member.avatarColor || 'bg-indigo-500'
                      } flex items-center justify-center text-white font-bold text-sm shadow-sm`}
                    >
                      {member.name[0]}
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                        {member.name}
                      </h4>
                      <p className="text-xs text-slate-400 mt-0.5">
                        Shared in {sharedGroups.length}{' '}
                        {sharedGroups.length === 1 ? 'group' : 'groups'}
                        {member.upiId ? ` • UPI: ${member.upiId}` : ''}
                      </p>
                    </div>
                  </div>

                  <div className="text-right">
                    {netBalance > 0 ? (
                      <div>
                        <span className="text-[10px] uppercase font-bold text-emerald-600 dark:text-emerald-400 tracking-wider">
                          Owes you
                        </span>
                        <p className="text-base font-black text-emerald-600 dark:text-emerald-400">
                          +{formatCurrency(netBalance, 'INR')}
                        </p>
                      </div>
                    ) : netBalance < 0 ? (
                      <div>
                        <span className="text-[10px] uppercase font-bold text-rose-600 dark:text-rose-400 tracking-wider">
                          You owe
                        </span>
                        <p className="text-base font-black text-rose-600 dark:text-rose-400">
                          -{formatCurrency(Math.abs(netBalance), 'INR')}
                        </p>
                      </div>
                    ) : (
                      <div>
                        <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">
                          Settled
                        </span>
                        <p className="text-sm font-bold text-slate-500">
                          {formatCurrency(0, 'INR')}
                        </p>
                      </div>
                    )}
                  </div>
                </div>

                {/* Shared groups details preview */}
                <div className="mt-3.5 pl-14 flex items-center gap-2 flex-wrap text-xs">
                  {breakdown.map((b) => (
                    <Link
                      key={b.group.id}
                      to={`/groups/${b.group.id}`}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 transition-colors"
                    >
                      <span className="font-medium truncate max-w-[120px]">{b.group.name}</span>
                      <span
                        className={`font-bold ${
                          b.netAmount > 0
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : b.netAmount < 0
                            ? 'text-rose-600 dark:text-rose-400'
                            : 'text-slate-400'
                        }`}
                      >
                        {b.netAmount !== 0 ? formatCurrency(b.netAmount, b.group.currency) : 'Settled'}
                      </span>
                      <ChevronRight className="h-3 w-3 text-slate-400" />
                    </Link>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
