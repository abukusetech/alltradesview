import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '../../types/database';
export type DailyReview = Database['public']['Tables']['daily_reviews']['Row'];
export async function saveDailyReview(client: SupabaseClient<Database>, review: Omit<DailyReview, 'id' | 'created_at' | 'updated_at'>) {
  const { data, error } = await client.from('daily_reviews').upsert(review, { onConflict: 'trading_account_id,review_date' }).select('*').single();
  if (error) throw error;
  return data;
}
export async function loadDailyReview(client: SupabaseClient<Database>, accountId: string, date: string) {
  const { data, error } = await client.from('daily_reviews').select('*').eq('trading_account_id', accountId).eq('review_date', date).maybeSingle();
  if (error) throw error;
  return data;
}
