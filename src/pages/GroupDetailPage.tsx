import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { GroupHeader } from '../components/group/GroupHeader';
import { ExpenseList } from '../components/group/ExpenseList';
import { BalancesView } from '../components/group/BalancesView';
import { ActivityFeed } from '../components/group/ActivityFeed';
import { AddExpenseModal } from '../components/expense/AddExpenseModal';
import { SettleUpModal } from '../components/settlement/SettleUpModal';
import { EditGroupModal } from '../components/group/EditGroupModal';
import { AddMemberModal } from '../components/group/AddMemberModal';
import { Expense, DebtTransfer } from '../types';
import { Receipt, Scale, Clock, Plus } from 'lucide-react';

type Tab = 'EXPENSES' | 'BALANCES' | 'ACTIVITY';

export const GroupDetailPage: React.FC = () => {
  const { groupId } = useParams<{ groupId: string }>();
  const navigate = useNavigate();

  const {
    groups,
    expenses,
    settlements,
    activities,
    currentUserId,
    updateGroup,
    deleteGroup,
    addMemberToGroup,
    removeMemberFromGroup,
    createExpense,
    updateExpense,
    deleteExpense,
    recordSettlement,
  } = useApp();

  const [activeTab, setActiveTab] = useState<Tab>('EXPENSES');

  // Modals state
  const [isExpenseModalOpen, setIsExpenseModalOpen] = useState(false);
  const [expenseToEdit, setExpenseToEdit] = useState<Expense | null>(null);

  const [isSettleModalOpen, setIsSettleModalOpen] = useState(false);
  const [selectedTransfer, setSelectedTransfer] = useState<DebtTransfer | null>(null);

  const [isEditGroupModalOpen, setIsEditGroupModalOpen] = useState(false);
  const [isAddMemberModalOpen, setIsAddMemberModalOpen] = useState(false);

  const group = groups.find((g) => g.id === groupId);

  if (!group) {
    return (
      <div className="p-12 text-center">
        <h2 className="text-xl font-bold mb-2">Group not found</h2>
        <p className="text-sm text-slate-500 mb-4">
          The group you are looking for does not exist or was deleted.
        </p>
        <button
          onClick={() => navigate('/')}
          className="px-4 py-2 bg-indigo-600 text-white rounded-xl text-sm font-semibold"
        >
          Back to Groups
        </button>
      </div>
    );
  }

  const groupExpenses = expenses.filter((e) => e.groupId === group.id);
  const groupSettlements = settlements.filter((s) => s.groupId === group.id);
  const groupActivities = activities.filter((a) => a.groupId === group.id);

  const handleOpenAddExpense = () => {
    setExpenseToEdit(null);
    setIsExpenseModalOpen(true);
  };

  const handleEditExpense = (exp: Expense) => {
    setExpenseToEdit(exp);
    setIsExpenseModalOpen(true);
  };

  const handleOpenSettleUp = (transfer?: DebtTransfer) => {
    setSelectedTransfer(transfer || null);
    setIsSettleModalOpen(true);
  };

  const handleDeleteGroup = async () => {
    await deleteGroup(group.id);
    navigate('/');
  };

  return (
    <div className="space-y-6 pb-24">
      {/* Group Header */}
      <GroupHeader
        group={group}
        expenses={groupExpenses}
        currentUserId={currentUserId}
        onEditGroup={() => setIsEditGroupModalOpen(true)}
        onDeleteGroup={handleDeleteGroup}
        onAddMember={() => setIsAddMemberModalOpen(true)}
        onRemoveMember={async (memberId) => {
          await removeMemberFromGroup(group.id, memberId);
        }}
      />

      {/* Tabs */}
      <div className="border-b border-slate-200 dark:border-slate-800">
        <div className="flex gap-6 text-sm font-bold">
          <button
            onClick={() => setActiveTab('EXPENSES')}
            className={`pb-3 border-b-2 flex items-center gap-2 transition-all ${
              activeTab === 'EXPENSES'
                ? 'border-indigo-600 text-indigo-600 dark:border-indigo-400 dark:text-indigo-400'
                : 'border-transparent text-slate-500 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            <Receipt className="h-4 w-4" />
            <span>Expenses</span>
            <span className="px-1.5 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-[11px] text-slate-600 dark:text-slate-400">
              {groupExpenses.length}
            </span>
          </button>

          <button
            onClick={() => setActiveTab('BALANCES')}
            className={`pb-3 border-b-2 flex items-center gap-2 transition-all ${
              activeTab === 'BALANCES'
                ? 'border-indigo-600 text-indigo-600 dark:border-indigo-400 dark:text-indigo-400'
                : 'border-transparent text-slate-500 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            <Scale className="h-4 w-4" />
            <span>Balances & Settle</span>
          </button>

          <button
            onClick={() => setActiveTab('ACTIVITY')}
            className={`pb-3 border-b-2 flex items-center gap-2 transition-all ${
              activeTab === 'ACTIVITY'
                ? 'border-indigo-600 text-indigo-600 dark:border-indigo-400 dark:text-indigo-400'
                : 'border-transparent text-slate-500 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            <Clock className="h-4 w-4" />
            <span>Activity</span>
            <span className="px-1.5 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-[11px] text-slate-600 dark:text-slate-400">
              {groupActivities.length}
            </span>
          </button>
        </div>
      </div>

      {/* Tab Content */}
      <div>
        {activeTab === 'EXPENSES' && (
          <ExpenseList
            expenses={groupExpenses}
            group={group}
            currentUserId={currentUserId}
            onAddExpense={handleOpenAddExpense}
            onEditExpense={handleEditExpense}
            onDeleteExpense={deleteExpense}
          />
        )}

        {activeTab === 'BALANCES' && (
          <BalancesView
            group={group}
            expenses={groupExpenses}
            settlements={groupSettlements}
            currentUserId={currentUserId}
            onSettleUp={handleOpenSettleUp}
          />
        )}

        {activeTab === 'ACTIVITY' && <ActivityFeed activities={groupActivities} />}
      </div>

      {/* Floating Action Button (FAB) for adding expenses */}
      <div className="fixed bottom-20 md:bottom-8 right-6 z-40">
        <button
          onClick={handleOpenAddExpense}
          className="flex items-center gap-2 px-5 py-3.5 rounded-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold shadow-lg shadow-indigo-600/30 hover:scale-105 active:scale-95 transition-all text-sm select-none"
          title="Add Expense"
        >
          <Plus className="h-5 w-5" />
          <span>Add Expense</span>
        </button>
      </div>

      {/* Modals */}
      <AddExpenseModal
        isOpen={isExpenseModalOpen}
        onClose={() => setIsExpenseModalOpen(false)}
        group={group}
        currentUserId={currentUserId}
        expenseToEdit={expenseToEdit}
        onSave={async (expenseData) => {
          if ('id' in expenseData) {
            await updateExpense(expenseData as Expense);
          } else {
            await createExpense(expenseData);
          }
        }}
      />

      <SettleUpModal
        isOpen={isSettleModalOpen}
        onClose={() => setIsSettleModalOpen(false)}
        group={group}
        currentUserId={currentUserId}
        initialTransfer={selectedTransfer}
        onRecordPayment={async (fromId, toId, amount, notes) => {
          await recordSettlement(group.id, fromId, toId, amount, notes);
        }}
      />

      <EditGroupModal
        isOpen={isEditGroupModalOpen}
        onClose={() => setIsEditGroupModalOpen(false)}
        group={group}
        onUpdate={async (updatedGroup) => {
          await updateGroup(updatedGroup);
        }}
      />

      <AddMemberModal
        isOpen={isAddMemberModalOpen}
        onClose={() => setIsAddMemberModalOpen(false)}
        groupName={group.name}
        onAdd={async (name, upiId) => {
          await addMemberToGroup(group.id, name, upiId);
        }}
      />
    </div>
  );
};
