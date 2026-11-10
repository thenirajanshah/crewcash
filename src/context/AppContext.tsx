import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { Group, Expense, Settlement, Activity, Member } from '../types';
import { storage } from '../services/storage';
import { supabase, isSupabaseConfigured } from '../services/supabase/client';
import {
  signInWithEmail,
  signUpWithEmail as authSignUp,
  signInWithGoogle,
  signOutUser,
  getCurrentSession,
} from '../services/supabase/auth';
import { User } from '@supabase/supabase-js';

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
  isSupabase: boolean;
  authUser: User | null;
  isAuthModalOpen: boolean;
  authModalMode: 'login' | 'signup';
  toasts: Toast[];

  // Toast actions
  showToast: (message: string, type?: 'success' | 'error' | 'info') => void;
  removeToast: (id: string) => void;
  toggleDarkMode: () => void;
  setCurrentUser: (id: string) => Promise<void>;
  refreshData: (silent?: boolean) => Promise<void>;

  // Auth actions
  openAuthModal: (mode?: 'login' | 'signup') => void;
  closeAuthModal: () => void;
  loginWithEmail: (email: string, pass: string) => Promise<void>;
  signUpWithEmail: (email: string, pass: string, name: string) => Promise<void>;
  loginWithGoogle: (redirectTo?: string) => Promise<void>;
  signOut: () => Promise<void>;

  // Group actions
  createGroup: (
    name: string,
    description: string,
    currency: string,
    initialMembers: { name: string; upiId?: string }[]
  ) => Promise<Group>;
  updateGroup: (group: Group) => Promise<void>;
  deleteGroup: (groupId: string) => Promise<void>;
  addMemberToGroup: (groupId: string, name: string, upiId?: string) => Promise<Member>;
  updateMemberUpi: (groupId: string, memberId: string, upiId: string) => Promise<void>;
  removeMemberFromGroup: (groupId: string, memberId: string) => Promise<void>;
  joinGroupViaInvite: (inviteCode: string, memberName?: string, upiId?: string) => Promise<Group>;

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

  // Supabase Auth States
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<'login' | 'signup'>('login');
  const isSupabase = isSupabaseConfigured();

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

  const refreshData = useCallback(async (silent = false) => {
    try {
      if (!silent) setIsLoading(true);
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
      if (!silent) showToast('Error loading data', 'error');
    } finally {
      if (!silent) setIsLoading(false);
    }
  }, [showToast]);

  // Supabase Session Listener
  useEffect(() => {
    if (!isSupabase || !supabase) {
      refreshData();
      return;
    }

    getCurrentSession().then(({ user }) => {
      setAuthUser(user);
      if (user) {
        setCurrentUserIdState(user.id);
      }
      refreshData();
    });

    const { data: authListener } = supabase.auth.onAuthStateChange(async (_event, session) => {
      const user = session?.user || null;
      setAuthUser(user);
      if (user) {
        setCurrentUserIdState(user.id);
      }
      await refreshData();
    });

    return () => {
      authListener.subscription.unsubscribe();
    };
  }, [isSupabase, refreshData]);

  // Supabase Realtime Subscriptions for live updates
  useEffect(() => {
    if (!isSupabase || !supabase) return;

    const client = supabase;
    let debounceTimer: ReturnType<typeof setTimeout> | null = null;
    const handleRealtimeChange = () => {
      if (debounceTimer) clearTimeout(debounceTimer);
      debounceTimer = setTimeout(() => {
        refreshData(true);
      }, 150);
    };

    const channel = client
      .channel('crewcash-realtime-all')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'expenses' },
        handleRealtimeChange
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'settlements' },
        handleRealtimeChange
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'group_members' },
        handleRealtimeChange
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'groups' },
        handleRealtimeChange
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'activities' },
        handleRealtimeChange
      )
      .subscribe();

    return () => {
      if (debounceTimer) clearTimeout(debounceTimer);
      client.removeChannel(channel);
    };
  }, [isSupabase, refreshData]);

  // Auth Operations
  const openAuthModal = (mode: 'login' | 'signup' = 'login') => {
    setAuthModalMode(mode);
    setIsAuthModalOpen(true);
  };

  const closeAuthModal = () => {
    setIsAuthModalOpen(false);
  };

  const loginWithEmail = async (email: string, pass: string) => {
    await signInWithEmail(email, pass);
    showToast('Signed in successfully!');
  };

  const signUpWithEmail = async (email: string, pass: string, name: string) => {
    await authSignUp(email, pass, name);
    showToast('Account created! Welcome to Crewcash.');
  };

  const loginWithGoogle = async (redirectTo?: string) => {
    await signInWithGoogle(redirectTo || window.location.href);
  };

  const signOut = async () => {
    await signOutUser();
    showToast('Signed out', 'info');
  };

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
    const randomCode = `${name
      .toLowerCase()
      .replace(/[^a-z0-9]/g, '-')
      .slice(0, 8)}-${Math.random().toString(36).substring(2, 6)}`;

    const currentUserName =
      authUser?.user_metadata?.full_name || authUser?.email?.split('@')[0] || 'You';

    const members: Member[] = initialMembers.map((m, index) => ({
      id: index === 0 ? currentUserId : `mem_${Date.now()}_${index}`,
      userId: index === 0 && authUser ? authUser.id : undefined,
      name: index === 0 && authUser ? currentUserName : m.name.trim(),
      upiId: m.upiId?.trim() || undefined,
      avatarColor: AVATAR_COLORS[index % AVATAR_COLORS.length],
    }));

    // Ensure current user is in the group members list
    if (!members.some((m) => m.id === currentUserId || (authUser && m.userId === authUser.id))) {
      members.unshift({
        id: currentUserId,
        userId: authUser?.id,
        name: currentUserName,
        avatarColor: AVATAR_COLORS[0],
      });
    }

    const newGroup: Group = {
      id: groupId,
      name: name.trim(),
      description: description.trim() || undefined,
      currency,
      inviteCode: randomCode,
      createdBy: authUser?.id,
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

  const updateMemberUpi = async (
    groupId: string,
    memberId: string,
    upiId: string
  ): Promise<void> => {
    const group = groups.find((g) => g.id === groupId);
    if (!group) throw new Error('Group not found');

    const cleanUpi = upiId.trim() || undefined;
    const updatedMembers = group.members.map((m) =>
      m.id === memberId ? { ...m, upiId: cleanUpi } : m
    );

    const updatedGroup: Group = {
      ...group,
      members: updatedMembers,
      updatedAt: new Date().toISOString(),
    };

    await storage.saveGroup(updatedGroup);
    await refreshData(true);
    showToast('UPI ID updated');
  };

  const removeMemberFromGroup = async (groupId: string, memberId: string): Promise<void> => {
    const group = groups.find((g) => g.id === groupId);
    if (!group) throw new Error('Group not found');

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

  const joinGroupViaInvite = async (
    inviteCode: string,
    memberName?: string,
    upiId?: string
  ): Promise<Group> => {
    const joinedGroup = await storage.joinGroupViaInvite(inviteCode, memberName, upiId);
    await refreshData();
    showToast(`Joined "${joinedGroup.name}"!`);
    return joinedGroup;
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
        isSupabase,
        authUser,
        isAuthModalOpen,
        authModalMode,
        toasts,
        showToast,
        removeToast,
        toggleDarkMode,
        setCurrentUser,
        refreshData,
        openAuthModal,
        closeAuthModal,
        loginWithEmail,
        signUpWithEmail,
        loginWithGoogle,
        signOut,
        createGroup,
        updateGroup,
        deleteGroup,
        addMemberToGroup,
        updateMemberUpi,
        removeMemberFromGroup,
        joinGroupViaInvite,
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
