import { DataStore } from './types';
import { LocalStorageStore } from './localStorageStore';

// In the future, this can be swapped with new SupabaseStore() or new FirebaseStore()
export const storage: DataStore = new LocalStorageStore();

export * from './types';
export * from './demoData';
