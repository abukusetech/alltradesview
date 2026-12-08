import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '../../types/database';
export type AccountSnapshot = Database['public']['Tables']['account_snapshots']['Row'];
export async function saveAccountSnapshot(client: SupabaseClient<Database>, snapshot: Omit<AccountSnapshot, 'id' | 'recorded_at' | 'notes'> & { notes?: string | null }) {
  const { data, error } = await client.from('account_snapshots').insert(snapshot).select('*').single();
  if (error) throw error;
  return data;
}
export async function loadAccountSnapshots(client: SupabaseClient<Database>, accountId: string, limit = 500) {
  const { data, error } = await client.from('account_snapshots').select('*').eq('trading_account_id', accountId).order('snapshot_date', { ascending: true }).order('recorded_at', { ascending: true }).limit(limit);
  if (error) throw error;
  return data;
}
