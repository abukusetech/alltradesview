import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '../../types/database';
export type AttachmentRole = 'pre-entry' | 'entry' | 'management' | 'exit' | 'post-trade' | 'annotated';
export type TradeAttachment = Database['public']['Tables']['trade_attachments']['Row'] & { signed_url?: string };
const bucket = 'alltradesview-private';
export async function uploadTradeAttachment(client: SupabaseClient<Database>, userId: string, tradeId: string, file: File, metadata: { role?: AttachmentRole; caption?: string | null; sort_order?: number }) {
  if (!['image/jpeg', 'image/png', 'image/webp', 'application/pdf'].includes(file.type)) throw new Error('Only JPG, PNG, WebP and PDF attachments are supported.');
  if (file.size > 10 * 1024 * 1024) throw new Error('Each screenshot must be 10 MB or smaller.');
  const path = userId + '/trades/' + tradeId + '/' + crypto.randomUUID() + '-' + file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
  const { error: uploadError } = await client.storage.from(bucket).upload(path, file, { contentType: file.type, upsert: false });
  if (uploadError) throw uploadError;
  const { data, error } = await client.from('trade_attachments').insert({
    user_id: userId, trade_id: tradeId, storage_path: path, file_name: file.name,
    content_type: file.type, file_size_bytes: file.size, role: metadata.role || 'annotated',
    caption: metadata.caption || null, sort_order: metadata.sort_order ?? 0,
  }).select('*').single();
  if (error) { await client.storage.from(bucket).remove([path]); throw error; }
  return data;
}
export async function listTradeAttachments(client: SupabaseClient<Database>, tradeId: string) {
  const { data, error } = await client.from('trade_attachments').select('*').eq('trade_id', tradeId).order('sort_order').order('created_at');
  if (error) throw error;
  return Promise.all((data || []).map(async item => {
    const { data: signed } = await client.storage.from(bucket).createSignedUrl(item.storage_path, 3600);
    return { ...item, signed_url: signed?.signedUrl };
  }));
}
export async function updateTradeAttachment(client: SupabaseClient<Database>, id: string, changes: Pick<TradeAttachment, 'role' | 'caption' | 'sort_order'>) {
  const { data, error } = await client.from('trade_attachments').update(changes).eq('id', id).select('*').single();
  if (error) throw error;
  return data;
}
export async function deleteTradeAttachment(client: SupabaseClient<Database>, attachment: Pick<TradeAttachment, 'id' | 'storage_path'>) {
  const { error: fileError } = await client.storage.from(bucket).remove([attachment.storage_path]);
  if (fileError) throw fileError;
  const { error } = await client.from('trade_attachments').delete().eq('id', attachment.id);
  if (error) throw error;
}
