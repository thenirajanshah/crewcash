import { DataStore } from './types';
import { Group, Expense, Settlement, Activity } from '../../types';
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

  async saveGroup(group: Group): Promise<Group> {
    const groups = await this.getGroups();
    const index = groups.findIndex((g) => g.id === group.id);
    if (index >= 0) {
      groups[index] = { ...group, updatedAt: new Date().toISOString() };
    } else {
      groups.push({
        ...group,
        createdAt: group.createdAt || new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });
    }
    localStorage.setItem(KEYS.GROUPS, JSON.stringify(groups));
    return group;
  }

  async deleteGroup(id: string): Promise<void> {
    const groups = await this.getGroups();
    const filtered = groups.filter((g) => g.id !== id);
    localStorage.setItem(KEYS.GROUPS, JSON.stringify(filtered));

    // Cascade delete expenses, settlements, activities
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
    // Keep last 100 activities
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
