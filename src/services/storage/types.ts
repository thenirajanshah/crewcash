import { Group, GroupInvitePreview, Expense, Settlement, Activity } from '../../types';

export interface DataStore {
  // Backend type
  backendType: 'supabase' | 'localstorage';

  // Groups
  getGroups(): Promise<Group[]>;
  getGroup(id: string): Promise<Group | null>;
  getGroupByInviteCode(inviteCode: string): Promise<Group | null>;
  getGroupInvitePreview(inviteCode: string): Promise<GroupInvitePreview | null>;
  joinGroupByInviteCode(code: string, memberName?: string, upi?: string): Promise<Group>;
  joinGroupViaInvite(inviteCode: string, memberName?: string, upiId?: string): Promise<Group>;
  saveGroup(group: Group): Promise<Group>;
  deleteGroup(id: string): Promise<void>;

  // Expenses
  getExpenses(groupId?: string): Promise<Expense[]>;
  getExpense(id: string): Promise<Expense | null>;
  saveExpense(expense: Expense): Promise<Expense>;
  deleteExpense(id: string): Promise<void>;

  // Settlements
  getSettlements(groupId?: string): Promise<Settlement[]>;
  saveSettlement(settlement: Settlement): Promise<Settlement>;
  deleteSettlement(id: string): Promise<void>;

  // Activities
  getActivities(groupId?: string): Promise<Activity[]>;
  addActivity(activity: Omit<Activity, 'id' | 'timestamp'>): Promise<Activity>;

  // Current User Identification (for friend views & "You owe / You are owed")
  getCurrentUserId(): Promise<string>;
  setCurrentUserId(id: string): Promise<void>;

  // Demo seed management
  resetToDemo(): Promise<void>;
  clearAll(): Promise<void>;
}
