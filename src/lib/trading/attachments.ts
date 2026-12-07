import type { SupabaseClient } from '@supabase/supabase-js';
export type AttachmentRole = 'before' | 'during' | 'after' | 'general';
export type TradeAttachment = {
  id: string; trade_id: string; storage_path: string; file_name: string;
  content_type: string | null; file_size_bytes: number | null; role: AttachmentRole;
  caption: string | null; sort_order: number; created_at: string; signed_url?: string;
};
const BUCKET = 'alltradesview-private';
export async function listTradeAttachments(client: SupabaseClient, tradeId: string): Promise<TradeAttachment[]> {
  const { data, error } = await client.from('trade_attachments').select('*').eq('trade_id', tradeId).order('sort_order').order('created_at');
  if (error) throw error;
  return Promise.all((data || []).map(async (row: TradeAttachment) => {
    const { data: signed, error: signError } = await client.storage.from(BUCKET).createSignedUrl(row.storage_path, 3600);
    if (signError) throw signError;
    return { ...row, signed_url: signed?.signedUrl };
  }));
}
export async function updateTradeAttachment(client: SupabaseClient, id: string, changes: Pick<TradeAttachment, 'role' | 'caption' | 'sort_order'>) {
  const { error } = await client.from('trade_attachments').update(changes).eq('id', id);
  if (error) throw error;
}
export async function deleteTradeAttachment(client: SupabaseClient, item: TradeAttachment) {
  const { error: fileError } = await client.storage.from(BUCKET).remove([item.storage_path]);
  if (fileError) throw fileError;
  const { error } = await client.from('trade_attachments').delete().eq('id', item.id);
  if (error) throw error;
}
