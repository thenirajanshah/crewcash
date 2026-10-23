import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { Group, Expense, Settlement, Activity, Member } from '../types';
import { storage } from '../services/storage';

interface Toast {
  id: string;
  type: 'success' | 'error' | 'info';
  message: string;
}

interface AppContextType {
  groups: Group[];
  expenses: Expense[];
  settlements: Settlement[];
  activities: Activity[];
  currentUserId: string;
  isDarkMode: boolean;
  isLoading: boolean;
  toasts: Toast[];
  showToast: (message: string, type?: 'success' | 'error' | 'info') => void;
  removeToast: (id: string) => void;
  toggleDarkMode: () => void;
  setCurrentUser: (id: string) => Promise<void>;
  refreshData: () => Promise<void>;

  // Group actions
  createGroup: (name: string, description: string, currency: string, initialMembers: { name: string; upiId?: string }[]) => Promise<Group>;
  updateGroup: (group: Group) => Promise<void>;
  deleteGroup: (groupId: string) => Promise<void>;
  addMemberToGroup: (groupId: string, name: string, upiId?: string) => Promise<Member>;
  removeMemberFromGroup: (groupId: string, memberId: string) => Promise<void>;

  // Expense actions
  createExpense: (expense: Omit<Expense, 'id' | 'createdAt' | 'updatedAt'>) => Promise<Expense>;
  updateExpense: (expense: Expense) => Promise<Expense>;
  deleteExpense: (expenseId: string) => Promise<void>;

  // Settlement actions
  recordSettlement: (
    groupId: string,
    fromMemberId: string,
    toMemberId: string,
    amountInSubunits: number,
    notes?: string
  ) => Promise<Settlement>;
  deleteSettlement: (settlementId: string) => Promise<void>;

  // Demo reset
  resetDemoData: () => Promise<void>;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

const AVATAR_COLORS = [
  'bg-indigo-500',
  'bg-emerald-500',
  'bg-rose-500',
  'bg-amber-500',
  'bg-purple-500',
  'bg-sky-500',
  'bg-teal-500',
  'bg-fuchsia-500',
];

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [groups, setGroups] = useState<Group[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [settlements, setSettlements] = useState<Settlement[]>([]);
  const [activities, setActivities] = useState<Activity[]>([]);
  const [currentUserId, setCurrentUserIdState] = useState<string>('mem_rahul');
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [isDarkMode, setIsDarkMode] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      const stored = localStorage.getItem('crewcash_dark_mode');
      if (stored !== null) return stored === 'true';
      return window.matchMedia('(prefers-color-scheme: dark)').matches;
    }
    return false;
  });

  const showToast = useCallback((message: string, type: 'success' | 'error' | 'info' = 'success') => {
    const id = `toast_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      removeToast(id);
    }, 4000);
  }, []);

  const removeToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Sync dark mode class
  useEffect(() => {
    if (isDarkMode) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('crewcash_dark_mode', 'true');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('crewcash_dark_mode', 'false');
    }
  }, [isDarkMode]);

  const toggleDarkMode = () => {
    setIsDarkMode((prev) => !prev);
  };

  const refreshData = useCallback(async () => {
    try {
      setIsLoading(true);
      const [g, e, s, a, u] = await Promise.all([
        storage.getGroups(),
        storage.getExpenses(),
        storage.getSettlements(),
        storage.getActivities(),
        storage.getCurrentUserId(),
      ]);
      setGroups(g);
      setExpenses(e);
      setSettlements(s);
      setActivities(a);
      setCurrentUserIdState(u);
    } catch (err) {
      console.error('Failed to load data from storage:', err);
      showToast('Error loading data', 'error');
    } finally {
      setIsLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    refreshData();
  }, [refreshData]);

  const setCurrentUser = async (id: string) => {
    await storage.setCurrentUserId(id);
    setCurrentUserIdState(id);
    showToast('Switched current profile', 'info');
  };

  // Group operations
  const createGroup = async (
    name: string,
    description: string,
    currency: string,
    initialMembers: { name: string; upiId?: string }[]
  ): Promise<Group> => {
    const groupId = `grp_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    const members: Member[] = initialMembers.map((m, index) => ({
      id: index === 0 ? currentUserId : `mem_${Date.now()}_${index}`,
      name: m.name.trim(),
      upiId: m.upiId?.trim() || undefined,
      avatarColor: AVATAR_COLORS[index % AVATAR_COLORS.length],
    }));

    // If current user is not in the list, ensure they are added
    if (!members.some((m) => m.id === currentUserId)) {
      members.unshift({
        id: currentUserId,
        name: 'You',
        avatarColor: AVATAR_COLORS[0],
      });
    }

    const newGroup: Group = {
      id: groupId,
      name: name.trim(),
      description: description.trim() || undefined,
      currency,
      members,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    await storage.saveGroup(newGroup);
    await storage.addActivity({
      groupId,
      type: 'GROUP_CREATED',
      title: 'Group Created',
      description: `Created new group "${newGroup.name}" with ${members.length} members`,
    });

    await refreshData();
    showToast(`Created group "${newGroup.name}"!`);
    return newGroup;
  };

  const updateGroup = async (group: Group): Promise<void> => {
    await storage.saveGroup(group);
    await storage.addActivity({
      groupId: group.id,
      type: 'GROUP_UPDATED',
      title: 'Group Updated',
      description: `Updated group settings for "${group.name}"`,
    });
    await refreshData();
    showToast('Group details updated');
  };

  const deleteGroup = async (groupId: string): Promise<void> => {
    const grp = groups.find((g) => g.id === groupId);
    await storage.deleteGroup(groupId);
    await refreshData();
    showToast(`Deleted group "${grp?.name || ''}"`);
  };

  const addMemberToGroup = async (groupId: string, name: string, upiId?: string): Promise<Member> => {
    const group = groups.find((g) => g.id === groupId);
    if (!group) throw new Error('Group not found');

    const newMember: Member = {
      id: `mem_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      name: name.trim(),
      upiId: upiId?.trim() || undefined,
      avatarColor: AVATAR_COLORS[group.members.length % AVATAR_COLORS.length],
    };

    const updatedGroup: Group = {
      ...group,
      members: [...group.members, newMember],
      updatedAt: new Date().toISOString(),
    };

    await storage.saveGroup(updatedGroup);
    await storage.addActivity({
      groupId,
      type: 'MEMBER_ADDED',
      title: 'Member Added',
      description: `Added "${newMember.name}" to the group`,
    });

    await refreshData();
    showToast(`Added ${newMember.name} to ${group.name}`);
    return newMember;
  };

  const removeMemberFromGroup = async (groupId: string, memberId: string): Promise<void> => {
    const group = groups.find((g) => g.id === groupId);
    if (!group) throw new Error('Group not found');

    // Check if member is part of any active expenses in this group
    const groupExpenses = expenses.filter((e) => e.groupId === groupId);
    const hasExpenses = groupExpenses.some(
      (e) =>
        e.payers.some((p) => p.memberId === memberId) ||
        e.participants.some((p) => p.memberId === memberId)
    );

    if (hasExpenses) {
      throw new Error('Cannot remove a member who has recorded expenses. Settle or delete their expenses first.');
    }

    const memberToRemove = group.members.find((m) => m.id === memberId);
    const updatedGroup: Group = {
      ...group,
      members: group.members.filter((m) => m.id !== memberId),
      updatedAt: new Date().toISOString(),
    };

    await storage.saveGroup(updatedGroup);
    await storage.addActivity({
      groupId,
      type: 'MEMBER_REMOVED',
      title: 'Member Removed',
      description: `Removed "${memberToRemove?.name || 'Member'}" from the group`,
    });

    await refreshData();
    showToast('Member removed from group');
  };

  // Expense operations
  const createExpense = async (
    expenseData: Omit<Expense, 'id' | 'createdAt' | 'updatedAt'>
  ): Promise<Expense> => {
    const id = `exp_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    const newExpense: Expense = {
      ...expenseData,
      id,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    await storage.saveExpense(newExpense);

    const group = groups.find((g) => g.id === newExpense.groupId);
    const payerNames = newExpense.payers
      .map((p) => group?.members.find((m) => m.id === p.memberId)?.name || 'Someone')
      .join(', ');

    await storage.addActivity({
      groupId: newExpense.groupId,
      type: 'EXPENSE_ADDED',
      title: 'Expense Added',
      description: `${payerNames} added "${newExpense.title}"`,
    });

    await refreshData();
    showToast(`Expense "${newExpense.title}" added!`);
    return newExpense;
  };

  const updateExpense = async (expense: Expense): Promise<Expense> => {
    const updated = await storage.saveExpense(expense);
    await storage.addActivity({
      groupId: expense.groupId,
      type: 'EXPENSE_UPDATED',
      title: 'Expense Updated',
      description: `Updated details for "${expense.title}"`,
    });
    await refreshData();
    showToast(`Updated "${expense.title}"`);
    return updated;
  };

  const deleteExpense = async (expenseId: string): Promise<void> => {
    const exp = expenses.find((e) => e.id === expenseId);
    if (!exp) return;

    await storage.deleteExpense(expenseId);
    await storage.addActivity({
      groupId: exp.groupId,
      type: 'EXPENSE_DELETED',
      title: 'Expense Deleted',
      description: `Deleted "${exp.title}"`,
    });
    await refreshData();
    showToast('Expense deleted');
  };

  // Settlement operations
  const recordSettlement = async (
    groupId: string,
    fromMemberId: string,
    toMemberId: string,
    amountInSubunits: number,
    notes?: string
  ): Promise<Settlement> => {
    const group = groups.find((g) => g.id === groupId);
    const currency = group?.currency || 'INR';
    const id = `set_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;

    const newSettlement: Settlement = {
      id,
      groupId,
      fromMemberId,
      toMemberId,
      amountInSubunits,
      currency,
      date: new Date().toISOString().split('T')[0],
      notes,
      createdAt: new Date().toISOString(),
    };

    await storage.saveSettlement(newSettlement);

    const fromName = group?.members.find((m) => m.id === fromMemberId)?.name || 'Someone';
    const toName = group?.members.find((m) => m.id === toMemberId)?.name || 'Someone';

    await storage.addActivity({
      groupId,
      type: 'SETTLEMENT_RECORDED',
      title: 'Payment Recorded',
      description: `${fromName} paid ${toName}`,
    });

    await refreshData();
    showToast(`Payment recorded: ${fromName} paid ${toName}!`);
    return newSettlement;
  };

  const deleteSettlement = async (settlementId: string): Promise<void> => {
    const st = settlements.find((s) => s.id === settlementId);
    if (!st) return;

    await storage.deleteSettlement(settlementId);
    await storage.addActivity({
      groupId: st.groupId,
      type: 'SETTLEMENT_DELETED',
      title: 'Settlement Deleted',
      description: 'A previously recorded payment was removed',
    });
    await refreshData();
    showToast('Settlement deleted');
  };

  const resetDemoData = async () => {
    await storage.resetToDemo();
    await refreshData();
    showToast('Reset to demo data!');
  };

  return (
    <AppContext.Provider
      value={{
        groups,
        expenses,
        settlements,
        activities,
        currentUserId,
        isDarkMode,
        isLoading,
        toasts,
        showToast,
        removeToast,
        toggleDarkMode,
        setCurrentUser,
        refreshData,
        createGroup,
        updateGroup,
        deleteGroup,
        addMemberToGroup,
        removeMemberFromGroup,
        createExpense,
        updateExpense,
        deleteExpense,
        recordSettlement,
        deleteSettlement,
        resetDemoData,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = (): AppContextType => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
};
