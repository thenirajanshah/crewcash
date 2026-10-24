import { DataStore } from './types';
import { LocalStorageStore } from './localStorageStore';
import { SupabaseStore } from './supabaseStore';
import { isSupabaseConfigured } from '../supabase/client';

export const storage: DataStore = isSupabaseConfigured()
  ? new SupabaseStore()
  : new LocalStorageStore();

export * from './types';
export * from './demoData';
export { isSupabaseConfigured };
