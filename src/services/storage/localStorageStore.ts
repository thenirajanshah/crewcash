import { DataStore } from './types';
import { Group, GroupInvitePreview, Expense, Settlement, Activity, Member } from '../../types';
import {
  DEMO_GROUPS,
  DEMO_EXPENSES,
  DEMO_SETTLEMENTS,
  DEMO_ACTIVITIES,
  DEMO_USER_ID,
} from './demoData';

const KEYS = {
  GROUPS: 'crewcash_groups_v1',
  EXPENSES: 'crewcash_expenses_v1',
  SETTLEMENTS: 'crewcash_settlements_v1',
  ACTIVITIES: 'crewcash_activities_v1',
  CURRENT_USER: 'crewcash_current_user_v1',
  INITIALIZED: 'crewcash_initialized_v1',
};

export class LocalStorageStore implements DataStore {
  readonly backendType = 'localstorage' as const;

  constructor() {
    this.ensureInitialized();
  }

  private ensureInitialized(): void {
    if (typeof window === 'undefined') return;

    const initialized = localStorage.getItem(KEYS.INITIALIZED);
    if (!initialized) {
      this.seedDemoData();
    }
  }

  private seedDemoData(): void {
    localStorage.setItem(KEYS.GROUPS, JSON.stringify(DEMO_GROUPS));
    localStorage.setItem(KEYS.EXPENSES, JSON.stringify(DEMO_EXPENSES));
    localStorage.setItem(KEYS.SETTLEMENTS, JSON.stringify(DEMO_SETTLEMENTS));
    localStorage.setItem(KEYS.ACTIVITIES, JSON.stringify(DEMO_ACTIVITIES));
    localStorage.setItem(KEYS.CURRENT_USER, DEMO_USER_ID);
    localStorage.setItem(KEYS.INITIALIZED, 'true');
  }

  // Groups
  async getGroups(): Promise<Group[]> {
    const raw = localStorage.getItem(KEYS.GROUPS);
    return raw ? JSON.parse(raw) : [];
  }

  async getGroup(id: string): Promise<Group | null> {
    const groups = await this.getGroups();
    return groups.find((g) => g.id === id) || null;
  }

  async getGroupByInviteCode(inviteCode: string): Promise<Group | null> {
    const groups = await this.getGroups();
    return (
      groups.find(
        (g) =>
          g.inviteCode?.toLowerCase() === inviteCode.toLowerCase() ||
          g.id.toLowerCase() === inviteCode.toLowerCase()
      ) || null
    );
  }

  async getGroupInvitePreview(inviteCode: string): Promise<GroupInvitePreview | null> {
    const group = await this.getGroupByInviteCode(inviteCode);
    if (!group) return null;
    return {
      id: group.id,
      name: group.name,
      description: group.description,
      memberCount: group.members.length,
    };
  }

  async joinGroupByInviteCode(
    code: string,
    memberName?: string,
    upi?: string
  ): Promise<Group> {
    return this.joinGroupViaInvite(code, memberName, upi);
  }

  async joinGroupViaInvite(
    inviteCode: string,
    memberName?: string,
    upiId?: string
  ): Promise<Group> {
    const group = await this.getGroupByInviteCode(inviteCode);
    if (!group) {
      throw new Error('Group not found with this invite code');
    }

    const currentUserId = await this.getCurrentUserId();
    const existingMember = group.members.find(
      (m) => m.id === currentUserId || (m.userId && m.userId === currentUserId)
    );

    if (existingMember) {
      return group;
    }

    const newMember: Member = {
      id: currentUserId.startsWith('mem_')
        ? currentUserId
        : `mem_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      userId: currentUserId,
      name: memberName?.trim() || 'New Member',
      upiId: upiId?.trim() || undefined,
      avatarColor: 'bg-indigo-500',
    };

    const updatedGroup: Group = {
      ...group,
      members: [...group.members, newMember],
      updatedAt: new Date().toISOString(),
    };

    await this.saveGroup(updatedGroup);

    await this.addActivity({
      groupId: group.id,
      type: 'MEMBER_ADDED',
      title: 'Member Joined via Invite',
      description: `${newMember.name} joined using the group invite link`,
    });

    return updatedGroup;
  }

  async saveGroup(group: Group): Promise<Group> {
    const groups = await this.getGroups();
    const index = groups.findIndex((g) => g.id === group.id);
    const withInviteCode: Group = {
      ...group,
      inviteCode:
        group.inviteCode ||
        `${group.name
          .toLowerCase()
          .replace(/[^a-z0-9]/g, '-')
          .slice(0, 8)}-${Math.random().toString(36).substring(2, 6)}`,
    };

    if (index >= 0) {
      groups[index] = { ...withInviteCode, updatedAt: new Date().toISOString() };
    } else {
      groups.push({
        ...withInviteCode,
        createdAt: group.createdAt || new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });
    }
    localStorage.setItem(KEYS.GROUPS, JSON.stringify(groups));
    return withInviteCode;
  }

  async deleteGroup(id: string): Promise<void> {
    const groups = await this.getGroups();
    const filtered = groups.filter((g) => g.id !== id);
    localStorage.setItem(KEYS.GROUPS, JSON.stringify(filtered));

    const expenses = await this.getExpenses();
    localStorage.setItem(KEYS.EXPENSES, JSON.stringify(expenses.filter((e) => e.groupId !== id)));

    const settlements = await this.getSettlements();
    localStorage.setItem(KEYS.SETTLEMENTS, JSON.stringify(settlements.filter((s) => s.groupId !== id)));

    const activities = await this.getActivities();
    localStorage.setItem(KEYS.ACTIVITIES, JSON.stringify(activities.filter((a) => a.groupId !== id)));
  }

  // Expenses
  async getExpenses(groupId?: string): Promise<Expense[]> {
    const raw = localStorage.getItem(KEYS.EXPENSES);
    const expenses: Expense[] = raw ? JSON.parse(raw) : [];
    if (groupId) {
      return expenses.filter((e) => e.groupId === groupId);
    }
    return expenses;
  }

  async getExpense(id: string): Promise<Expense | null> {
    const expenses = await this.getExpenses();
    return expenses.find((e) => e.id === id) || null;
  }

  async saveExpense(expense: Expense): Promise<Expense> {
    const expenses = await this.getExpenses();
    const index = expenses.findIndex((e) => e.id === expense.id);
    const now = new Date().toISOString();
    const updatedExpense: Expense = {
      ...expense,
      createdAt: expense.createdAt || now,
      updatedAt: now,
    };

    if (index >= 0) {
      expenses[index] = updatedExpense;
    } else {
      expenses.push(updatedExpense);
    }
    localStorage.setItem(KEYS.EXPENSES, JSON.stringify(expenses));
    return updatedExpense;
  }

  async deleteExpense(id: string): Promise<void> {
    const expenses = await this.getExpenses();
    const filtered = expenses.filter((e) => e.id !== id);
    localStorage.setItem(KEYS.EXPENSES, JSON.stringify(filtered));
  }

  // Settlements
  async getSettlements(groupId?: string): Promise<Settlement[]> {
    const raw = localStorage.getItem(KEYS.SETTLEMENTS);
    const settlements: Settlement[] = raw ? JSON.parse(raw) : [];
    if (groupId) {
      return settlements.filter((s) => s.groupId === groupId);
    }
    return settlements;
  }

  async saveSettlement(settlement: Settlement): Promise<Settlement> {
    const settlements = await this.getSettlements();
    const index = settlements.findIndex((s) => s.id === settlement.id);
    const updated: Settlement = {
      ...settlement,
      createdAt: settlement.createdAt || new Date().toISOString(),
    };
    if (index >= 0) {
      settlements[index] = updated;
    } else {
      settlements.push(updated);
    }
    localStorage.setItem(KEYS.SETTLEMENTS, JSON.stringify(settlements));
    return updated;
  }

  async deleteSettlement(id: string): Promise<void> {
    const settlements = await this.getSettlements();
    const filtered = settlements.filter((s) => s.id !== id);
    localStorage.setItem(KEYS.SETTLEMENTS, JSON.stringify(filtered));
  }

  // Activities
  async getActivities(groupId?: string): Promise<Activity[]> {
    const raw = localStorage.getItem(KEYS.ACTIVITIES);
    const activities: Activity[] = raw ? JSON.parse(raw) : [];
    const sorted = activities.sort(
      (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
    );
    if (groupId) {
      return sorted.filter((a) => a.groupId === groupId);
    }
    return sorted;
  }

  async addActivity(item: Omit<Activity, 'id' | 'timestamp'>): Promise<Activity> {
    const activities = await this.getActivities();
    const newActivity: Activity = {
      ...item,
      id: `act_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      timestamp: new Date().toISOString(),
    };
    activities.unshift(newActivity);
    const trimmed = activities.slice(0, 100);
    localStorage.setItem(KEYS.ACTIVITIES, JSON.stringify(trimmed));
    return newActivity;
  }

  // User Profile
  async getCurrentUserId(): Promise<string> {
    return localStorage.getItem(KEYS.CURRENT_USER) || DEMO_USER_ID;
  }

  async setCurrentUserId(id: string): Promise<void> {
    localStorage.setItem(KEYS.CURRENT_USER, id);
  }

  // Demo helpers
  async resetToDemo(): Promise<void> {
    this.seedDemoData();
  }

  async clearAll(): Promise<void> {
    localStorage.removeItem(KEYS.GROUPS);
    localStorage.removeItem(KEYS.EXPENSES);
    localStorage.removeItem(KEYS.SETTLEMENTS);
    localStorage.removeItem(KEYS.ACTIVITIES);
    localStorage.setItem(KEYS.INITIALIZED, 'true');
  }
}
