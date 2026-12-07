import type { SupabaseClient } from '@supabase/supabase-js';
export type DailyReview = { id: string; user_id: string; trading_account_id: string; review_date: string; what_went_well: string | null; mistakes: string | null; psychology_state: string | null; plan_for_tomorrow: string | null; notes: string | null };
export async function loadDailyReview(client: SupabaseClient, accountId: string, date: string) {
  const { data, error } = await client.from('daily_reviews').select('*').eq('trading_account_id', accountId).eq('review_date', date).maybeSingle();
  if (error) throw error;
  return data as DailyReview | null;
}
export async function saveDailyReview(client: SupabaseClient, input: Omit<DailyReview, 'id'>) {
  const { data, error } = await client.from('daily_reviews').upsert(input, { onConflict: 'trading_account_id,review_date' }).select('*').single();
  if (error) throw error;
  return data as DailyReview;
}
