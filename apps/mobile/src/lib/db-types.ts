import type { Database } from '@/lib/database.types';

export type DbTables = Database['public']['Tables'];

export type DbRow<T extends keyof DbTables> = DbTables[T]['Row'];
