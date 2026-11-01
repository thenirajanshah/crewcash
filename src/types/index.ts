export type SplitType = 'EQUAL' | 'EXACT' | 'PERCENTAGE' | 'SHARES';

export type ExpenseCategory =
  | 'food'
  | 'travel'
  | 'stay'
  | 'groceries'
  | 'entertainment'
  | 'utilities'
  | 'shopping'
  | 'general';

export interface CategoryInfo {
  id: ExpenseCategory;
  label: string;
  icon: string;
  color: string;
}

export interface Member {
  id: string;
  name: string;
  email?: string;
  upiId?: string;
  avatarColor?: string;
  userId?: string;
  role?: string;
}

export interface ExpensePayer {
  memberId: string;
  amountInSubunits: number;
}

export interface ExpenseParticipant {
  memberId: string;
  amountInSubunits: number;
  rawValue?: number; // e.g., 2 shares, 33.33%, or exact amount entered
}

export interface Expense {
  id: string;
  groupId: string;
  title: string;
  amountInSubunits: number;
  currency: string;
  date: string; // ISO date YYYY-MM-DD
  category: ExpenseCategory;
  payers: ExpensePayer[];
  splitType: SplitType;
  participants: ExpenseParticipant[];
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Settlement {
  id: string;
  groupId: string;
  fromMemberId: string;
  toMemberId: string;
  amountInSubunits: number;
  currency: string;
  date: string;
  notes?: string;
  createdAt: string;
}

export type ActivityType =
  | 'EXPENSE_ADDED'
  | 'EXPENSE_UPDATED'
  | 'EXPENSE_DELETED'
  | 'SETTLEMENT_RECORDED'
  | 'SETTLEMENT_DELETED'
  | 'MEMBER_ADDED'
  | 'MEMBER_REMOVED'
  | 'GROUP_CREATED'
  | 'GROUP_UPDATED';

export interface Activity {
  id: string;
  groupId: string;
  type: ActivityType;
  title: string;
  description: string;
  timestamp: string;
}

export interface Group {
  id: string;
  name: string;
  description?: string;
  currency: string;
  inviteCode?: string;
  createdBy?: string;
  members: Member[];
  createdAt: string;
  updatedAt: string;
}

export interface GroupInvitePreview {
  id: string;
  name: string;
  description?: string;
  memberCount: number;
}

export interface AuthUser {
  id: string;
  email?: string;
  name?: string;
}

export interface MemberBalance {
  memberId: string;
  paidTotal: number;
  owedTotal: number;
  netBalance: number; // positive = owed money, negative = owes money
}

export interface DebtTransfer {
  fromMemberId: string;
  toMemberId: string;
  amountInSubunits: number;
}

export interface CurrencyConfig {
  code: string;
  symbol: string;
  name: string;
  subunitName: string;
  subunitsPerUnit: number;
}
