import type { SupabaseClient } from '@supabase/supabase-js';
export type AccountSnapshot = { id: string; user_id: string; trading_account_id: string; snapshot_date: string; balance: number; equity: number; recorded_at: string; notes: string | null };
export async function saveAccountSnapshot(client: SupabaseClient, input: Omit<AccountSnapshot, 'id' | 'recorded_at'>) {
  const { data, error } = await client.from('account_snapshots').insert(input).select('*').single();
  if (error) throw error;
  return data as AccountSnapshot;
}
export async function loadAccountSnapshots(client: SupabaseClient, accountId: string) {
  const { data, error } = await client.from('account_snapshots').select('*').eq('trading_account_id', accountId).order('recorded_at', { ascending: true });
  if (error) throw error;
  return (data || []) as AccountSnapshot[];
}
