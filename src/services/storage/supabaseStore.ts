import { DataStore } from './types';
import { Group, GroupInvitePreview, Expense, Settlement, Activity, Member } from '../../types';
import { supabase } from '../supabase/client';

export class SupabaseStore implements DataStore {
  readonly backendType = 'supabase' as const;

  private get client() {
    if (!supabase) {
      throw new Error('Supabase client is not configured');
    }
    return supabase;
  }

  // Current User
  async getCurrentUserId(): Promise<string> {
    const { data } = await this.client.auth.getUser();
    return data.user?.id || 'anonymous';
  }

  async setCurrentUserId(): Promise<void> {
    // In Supabase mode, current user is dictated by active auth session
  }

  // Groups
  async getGroups(): Promise<Group[]> {
    const { data: groupsData, error: groupsError } = await this.client
      .from('groups')
      .select('*, group_members(*)');

    if (groupsError) {
      console.error('Error fetching groups from Supabase:', groupsError);
      return [];
    }

    return (groupsData || []).map((g: any) => this.mapGroup(g));
  }

  async getGroup(id: string): Promise<Group | null> {
    const { data, error } = await this.client
      .from('groups')
      .select('*, group_members(*)')
      .eq('id', id)
      .maybeSingle();

    if (error || !data) return null;
    return this.mapGroup(data);
  }

  async getGroupByInviteCode(inviteCode: string): Promise<Group | null> {
    const { data, error } = await this.client
      .from('groups')
      .select('*, group_members(*)')
      .eq('invite_code', inviteCode.trim())
      .maybeSingle();

    if (error || !data) return null;
    return this.mapGroup(data);
  }

  async getGroupInvitePreview(inviteCode: string): Promise<GroupInvitePreview | null> {
    const cleanCode = inviteCode.trim();

    // Call SECURITY DEFINER RPC granted to anon and authenticated
    const { data, error } = await this.client.rpc('get_group_by_invite_code', {
      code: cleanCode,
    });

    if (!error && data) {
      const row = Array.isArray(data) ? data[0] : data;
      if (row && row.id) {
        return {
          id: row.id,
          name: row.name,
          description: row.description || undefined,
          memberCount: Number(row.member_count || 0),
        };
      }
    }

    if (error) {
      console.warn('RPC get_group_by_invite_code notice/fallback:', error.message);
    }

    // Fallback: if already authenticated, try standard table select
    const fallbackGroup = await this.getGroupByInviteCode(cleanCode);
    if (fallbackGroup) {
      return {
        id: fallbackGroup.id,
        name: fallbackGroup.name,
        description: fallbackGroup.description,
        memberCount: fallbackGroup.members.length,
      };
    }

    return null;
  }

  async joinGroupByInviteCode(
    code: string,
    memberName?: string,
    upi?: string
  ): Promise<Group> {
    const cleanCode = code.trim();

    // Call SECURITY DEFINER RPC granted to authenticated
    const { data: rpcGroup, error: rpcError } = await this.client.rpc('join_group_by_invite_code', {
      code: cleanCode,
      member_name: memberName?.trim() || null,
      upi: upi?.trim() || null,
    });

    if (rpcError) {
      console.warn('RPC join_group_by_invite_code error, attempting fallback:', rpcError.message);
      // Fallback 1: legacy RPC join_group_via_invite
      const { data: legacyGroup, error: legacyError } = await this.client.rpc('join_group_via_invite', {
        invite_code_param: cleanCode,
        member_name_param: memberName || null,
        upi_id_param: upi || null,
      });

      if (!legacyError && legacyGroup) {
        const reloaded = await this.getGroup(legacyGroup.id);
        return reloaded || (legacyGroup as Group);
      }

      // Fallback 2: direct insert if group can be queried
      const group = await this.getGroupByInviteCode(cleanCode);
      if (!group) throw new Error(rpcError.message || 'Invalid invite code or group not found');

      const user = (await this.client.auth.getUser()).data.user;
      if (!user) throw new Error('You must be logged in to join this group');

      const existing = group.members.find((m) => m.userId === user.id);
      if (existing) return group;

      const newMemberId = `mem_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
      const { error: insErr } = await this.client.from('group_members').insert({
        id: newMemberId,
        group_id: group.id,
        user_id: user.id,
        name: memberName?.trim() || user.user_metadata?.full_name || 'Friend',
        upi_id: upi?.trim() || null,
      });

      if (insErr) throw insErr;
      const reloaded = await this.getGroup(group.id);
      return reloaded || group;
    }

    const reloaded = await this.getGroup(rpcGroup.id);
    return reloaded || (rpcGroup as Group);
  }

  async joinGroupViaInvite(
    inviteCode: string,
    memberName?: string,
    upiId?: string
  ): Promise<Group> {
    return this.joinGroupByInviteCode(inviteCode, memberName, upiId);
  }

  async saveGroup(group: Group): Promise<Group> {
    const user = (await this.client.auth.getUser()).data.user;

    const groupPayload = {
      id: group.id,
      name: group.name,
      description: group.description || null,
      currency: group.currency || 'INR',
      invite_code:
        group.inviteCode ||
        `${group.name.toLowerCase().replace(/[^a-z0-9]/g, '-').slice(0, 8)}-${Math.random().toString(36).substring(2, 6)}`,
      created_by: group.createdBy || user?.id || null,
      updated_at: new Date().toISOString(),
    };

    const { error: groupError } = await this.client
      .from('groups')
      .upsert(groupPayload, { onConflict: 'id' });

    if (groupError) throw groupError;

    // Upsert members
    if (group.members && group.members.length > 0) {
      const memberPayloads = group.members.map((m) => ({
        id: m.id,
        group_id: group.id,
        user_id: m.userId || (m.id === user?.id ? user?.id : null),
        name: m.name,
        email: m.email || null,
        upi_id: m.upiId || null,
        avatar_color: m.avatarColor || 'bg-indigo-500',
        role: m.role || 'member',
      }));

      const { error: membersError } = await this.client
        .from('group_members')
        .upsert(memberPayloads, { onConflict: 'id' });

      if (membersError) throw membersError;
    }

    return { ...group, inviteCode: groupPayload.invite_code };
  }

  async deleteGroup(id: string): Promise<void> {
    const { error } = await this.client.from('groups').delete().eq('id', id);
    if (error) throw error;
  }

  // Expenses
  async getExpenses(groupId?: string): Promise<Expense[]> {
    let query = this.client.from('expenses').select('*');
    if (groupId) {
      query = query.eq('group_id', groupId);
    }
    const { data, error } = await query;
    if (error) {
      console.error('Error fetching expenses from Supabase:', error);
      return [];
    }

    return (data || []).map((e: any) => this.mapExpense(e));
  }

  async getExpense(id: string): Promise<Expense | null> {
    const { data, error } = await this.client
      .from('expenses')
      .select('*')
      .eq('id', id)
      .maybeSingle();

    if (error || !data) return null;
    return this.mapExpense(data);
  }

  async saveExpense(expense: Expense): Promise<Expense> {
    const user = (await this.client.auth.getUser()).data.user;

    const payload = {
      id: expense.id,
      group_id: expense.groupId,
      title: expense.title,
      amount_in_subunits: expense.amountInSubunits,
      currency: expense.currency || 'INR',
      date: expense.date,
      category: expense.category,
      split_type: expense.splitType,
      payers: expense.payers,
      participants: expense.participants,
      notes: expense.notes || null,
      created_by: user?.id || null,
      updated_at: new Date().toISOString(),
    };

    const { error } = await this.client.from('expenses').upsert(payload, { onConflict: 'id' });
    if (error) throw error;
    return expense;
  }

  async deleteExpense(id: string): Promise<void> {
    const { error } = await this.client.from('expenses').delete().eq('id', id);
    if (error) throw error;
  }

  // Settlements
  async getSettlements(groupId?: string): Promise<Settlement[]> {
    let query = this.client.from('settlements').select('*');
    if (groupId) {
      query = query.eq('group_id', groupId);
    }
    const { data, error } = await query;
    if (error) {
      console.error('Error fetching settlements from Supabase:', error);
      return [];
    }

    return (data || []).map((s: any) => this.mapSettlement(s));
  }

  async saveSettlement(settlement: Settlement): Promise<Settlement> {
    const user = (await this.client.auth.getUser()).data.user;

    const payload = {
      id: settlement.id,
      group_id: settlement.groupId,
      from_member_id: settlement.fromMemberId,
      to_member_id: settlement.toMemberId,
      amount_in_subunits: settlement.amountInSubunits,
      currency: settlement.currency || 'INR',
      date: settlement.date,
      notes: settlement.notes || null,
      created_by: user?.id || null,
    };

    const { error } = await this.client.from('settlements').upsert(payload, { onConflict: 'id' });
    if (error) throw error;
    return settlement;
  }

  async deleteSettlement(id: string): Promise<void> {
    const { error } = await this.client.from('settlements').delete().eq('id', id);
    if (error) throw error;
  }

  // Activities
  async getActivities(groupId?: string): Promise<Activity[]> {
    let query = this.client.from('activities').select('*').order('created_at', { ascending: false });
    if (groupId) {
      query = query.eq('group_id', groupId);
    }
    const { data, error } = await query;
    if (error) {
      console.error('Error fetching activities from Supabase:', error);
      return [];
    }

    return (data || []).map((a: any) => ({
      id: a.id,
      groupId: a.group_id,
      type: a.type,
      title: a.title,
      description: a.description,
      timestamp: a.created_at,
    }));
  }

  async addActivity(item: Omit<Activity, 'id' | 'timestamp'>): Promise<Activity> {
    const id = `act_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    const payload = {
      id,
      group_id: item.groupId,
      type: item.type,
      title: item.title,
      description: item.description,
    };

    const { error } = await this.client.from('activities').insert(payload);
    if (error) console.warn('Could not insert activity:', error);

    return {
      ...item,
      id,
      timestamp: new Date().toISOString(),
    };
  }

  async resetToDemo(): Promise<void> {
    // No-op for Supabase mode to protect real multi-user data
  }

  async clearAll(): Promise<void> {
    // No-op for safety
  }

  // Helpers to map snake_case SQL to camelCase TypeScript
  private mapGroup(row: any): Group {
    const members: Member[] = (row.group_members || []).map((m: any) => ({
      id: m.id,
      userId: m.user_id,
      name: m.name,
      email: m.email || undefined,
      upiId: m.upi_id || undefined,
      avatarColor: m.avatar_color || 'bg-indigo-500',
      role: m.role || 'member',
    }));

    return {
      id: row.id,
      name: row.name,
      description: row.description || undefined,
      currency: row.currency || 'INR',
      inviteCode: row.invite_code,
      createdBy: row.created_by,
      members,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
  }

  private mapExpense(row: any): Expense {
    return {
      id: row.id,
      groupId: row.group_id,
      title: row.title,
      amountInSubunits: Number(row.amount_in_subunits),
      currency: row.currency,
      date: row.date,
      category: row.category,
      splitType: row.split_type,
      payers: row.payers || [],
      participants: row.participants || [],
      notes: row.notes || undefined,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
  }

  private mapSettlement(row: any): Settlement {
    return {
      id: row.id,
      groupId: row.group_id,
      fromMemberId: row.from_member_id,
      toMemberId: row.to_member_id,
      amountInSubunits: Number(row.amount_in_subunits),
      currency: row.currency,
      date: row.date,
      notes: row.notes || undefined,
      createdAt: row.created_at,
    };
  }
}
