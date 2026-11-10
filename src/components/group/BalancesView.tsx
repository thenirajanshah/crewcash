import React from 'react';
import { Group, Expense, Settlement, DebtTransfer } from '../../types';
import { calculateGroupBalances, simplifyDebts } from '../../utils/debts';
import { formatCurrency } from '../../utils/currency';
import { createBalanceReminderWhatsAppLink } from '../../utils/whatsapp';
import { WhatsAppIcon } from '../common/WhatsAppIcon';
import { SimplifiedDebts } from './SimplifiedDebts';

interface BalancesViewProps {
  group: Group;
  expenses: Expense[];
  settlements: Settlement[];
  currentUserId: string;
  onSettleUp: (transfer?: DebtTransfer) => void;
}

export const BalancesView: React.FC<BalancesViewProps> = ({
  group,
  expenses,
  settlements,
  currentUserId,
  onSettleUp,
}) => {
  const balanceMap = calculateGroupBalances(group.members, expenses, settlements);

  // Convert to Map for debt simplification
  const netBalancesRecord: Record<string, number> = {};
  balanceMap.forEach((val, key) => {
    netBalancesRecord[key] = val.netBalance;
  });

  const simplifiedTransfers = simplifyDebts(netBalancesRecord);

  const handleRemindMember = (memberName: string, owedAmount: number) => {
    const url = createBalanceReminderWhatsAppLink({
      memberName,
      amountStr: formatCurrency(Math.abs(owedAmount), group.currency),
      groupName: group.name,
    });
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="space-y-6">
      {/* Simplified Debts Box */}
      <SimplifiedDebts
        transfers={simplifiedTransfers}
        members={group.members}
        currency={group.currency}
        groupId={group.id}
        groupName={group.name}
        onSettleUp={(t) => onSettleUp(t)}
      />

      {/* Member Balances Breakdown Table */}
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <div>
            <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              Individual Member Balances
            </h4>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Total paid vs total share for each member
            </p>
          </div>
        </div>

        <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
          {group.members.map((member) => {
            const b = balanceMap.get(member.id) || {
              paidTotal: 0,
              owedTotal: 0,
              netBalance: 0,
            };

            const isUser = member.id === currentUserId;

            return (
              <div
                key={member.id}
                className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/50 dark:hover:bg-slate-850/30 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <div
                    className={`h-9 w-9 rounded-full ${
                      member.avatarColor || 'bg-indigo-500'
                    } flex items-center justify-center text-white font-bold text-xs shadow-sm`}
                  >
                    {member.name[0]}
                  </div>

                  <div>
                    <h5 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                      {member.name}
                      {isUser && (
                        <span className="text-[10px] font-semibold uppercase tracking-wider px-1.5 py-0.5 rounded-md bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300">
                          You
                        </span>
                      )}
                    </h5>
                    {member.upiId && (
                      <span className="text-[11px] text-slate-400">UPI: {member.upiId}</span>
                    )}
                  </div>
                </div>

                {/* Amounts Breakdown */}
                <div className="flex items-center justify-between sm:justify-end gap-5 text-xs pl-12 sm:pl-0 flex-wrap">
                  <div className="text-right">
                    <span className="text-[10px] text-slate-400 block uppercase">Paid</span>
                    <span className="font-semibold text-slate-700 dark:text-slate-300">
                      {formatCurrency(b.paidTotal, group.currency)}
                    </span>
                  </div>

                  <div className="text-right">
                    <span className="text-[10px] text-slate-400 block uppercase">Share</span>
                    <span className="font-semibold text-slate-700 dark:text-slate-300">
                      {formatCurrency(b.owedTotal, group.currency)}
                    </span>
                  </div>

                  <div className="text-right min-w-[90px]">
                    <span className="text-[10px] text-slate-400 block uppercase">Net</span>
                    {b.netBalance > 0 ? (
                      <span className="font-extrabold text-emerald-600 dark:text-emerald-400">
                        +{formatCurrency(b.netBalance, group.currency)}
                      </span>
                    ) : b.netBalance < 0 ? (
                      <span className="font-extrabold text-rose-600 dark:text-rose-400">
                        -{formatCurrency(Math.abs(b.netBalance), group.currency)}
                      </span>
                    ) : (
                      <span className="font-semibold text-slate-400">
                        {formatCurrency(0, group.currency)}
                      </span>
                    )}
                  </div>

                  {/* Remind on WhatsApp for members who owe money */}
                  {b.netBalance < 0 && (
                    <button
                      type="button"
                      onClick={() => handleRemindMember(member.name, b.netBalance)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:hover:bg-emerald-900/60 dark:text-emerald-300 text-xs font-semibold border border-emerald-200 dark:border-emerald-800 transition-colors shrink-0"
                      title={`Remind ${member.name} on WhatsApp`}
                    >
                      <WhatsAppIcon className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                      <span>Remind</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
