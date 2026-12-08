import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const headers = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const respond = (body: Record<string, unknown>, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...headers, "Content-Type": "application/json" } });

Deno.serve(async (request: Request) => {
  if (request.method === "OPTIONS") return new Response("ok", { headers });
  if (request.method !== "POST") return respond({ error: "Method not allowed" }, 405);
  const authorization = request.headers.get("Authorization");
  if (!authorization) return respond({ error: "Authentication required" }, 401);
  const url = Deno.env.get("SUPABASE_URL");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !anonKey || !serviceRoleKey) return respond({ error: "Server configuration is incomplete" }, 500);

  const token = authorization.replace(/^Bearer\s+/i, "");
  const userClient = createClient(url, anonKey, {
    global: { headers: { Authorization: authorization } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: { user }, error: userError } = await userClient.auth.getUser(token);
  if (userError || !user) return respond({ error: "Invalid or expired session" }, 401);
  const { data: claims, error: claimsError } = await userClient.auth.getClaims(token);
  const authTime = Number(claims?.claims?.auth_time ?? 0);
  if (claimsError || !authTime || Date.now() / 1000 - authTime > 600) {
    return respond({ error: "Please reauthenticate within the last 10 minutes before deleting a trading account" }, 401);
  }

  let body: { accountId?: string; confirmation?: string };
  try { body = await request.json(); } catch { return respond({ error: "Invalid request body" }, 400); }
  const accountId = String(body.accountId || "");
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(accountId)) {
    return respond({ error: "A valid trading account ID is required" }, 400);
  }
  if (body.confirmation !== "DELETE") return respond({ error: "Type DELETE to confirm permanent deletion" }, 400);

  const admin = createClient(url, serviceRoleKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data: account, error: accountError } = await admin.from("trading_accounts")
    .select("id,name,user_id").eq("id", accountId).eq("user_id", user.id).maybeSingle();
  if (accountError) return respond({ error: "Could not verify account ownership: " + accountError.message }, 500);
  if (!account) return respond({ error: "Trading account not found" }, 404);

  const { data: firms, error: firmError } = await admin.from("prop_firm_accounts")
    .select("id").eq("trading_account_id", accountId).eq("user_id", user.id);
  if (firmError) return respond({ error: "Could not inspect linked firm records: " + firmError.message }, 500);
  const firmIds = (firms || []).map(item => item.id);

  const tradeIds: string[] = [];
  for (let offset = 0; offset < 50000; offset += 1000) {
    const { data: trades, error: tradeError } = await admin.from("trades")
      .select("id").eq("trading_account_id", accountId).eq("user_id", user.id)
      .order("opened_at", { ascending: true }).order("id", { ascending: true }).range(offset, offset + 999);
    if (tradeError) return respond({ error: "Could not inspect linked trades: " + tradeError.message }, 500);
    tradeIds.push(...(trades || []).map(item => item.id));
    if (!trades || trades.length < 1000) break;
  }
  const paths: string[] = [];

  if (tradeIds.length) {
    const journalIds: string[] = [];
    for (let offset = 0; offset < tradeIds.length; offset += 500) {
      const batch = tradeIds.slice(offset, offset + 500);
      for (let page = 0; page < 50000; page += 1000) {
        const { data: linkedJournals, error: journalError } = await admin.from("journals")
          .select("id").eq("user_id", user.id).in("trade_id", batch).order("id", { ascending: true }).range(page, page + 999);
        if (journalError) return respond({ error: "Could not inspect trade journal records: " + journalError.message }, 500);
        journalIds.push(...(linkedJournals || []).map(item => item.id));
        if (!linkedJournals || linkedJournals.length < 1000) break;
      }
      for (let page = 0; page < 50000; page += 1000) {
        const { data, error } = await admin.from("trade_attachments").select("storage_path")
          .eq("user_id", user.id).in("trade_id", batch).order("id", { ascending: true }).range(page, page + 999);
        if (error) return respond({ error: "Could not inspect screenshot records: " + error.message }, 500);
        paths.push(...(data || []).map(item => item.storage_path).filter(Boolean));
        if (!data || data.length < 1000) break;
      }
    }
    for (let offset = 0; offset < journalIds.length; offset += 500) {
      const batch = journalIds.slice(offset, offset + 500);
      for (let page = 0; page < 50000; page += 1000) {
        const { data, error } = await admin.from("trade_attachments").select("storage_path")
          .eq("user_id", user.id).in("journal_id", batch).order("id", { ascending: true }).range(page, page + 999);
        if (error) return respond({ error: "Could not inspect journal attachment records: " + error.message }, 500);
        paths.push(...(data || []).map(item => item.storage_path).filter(Boolean));
        if (!data || data.length < 1000) break;
      }
    }
  }
  if (firmIds.length) {
    const { data, error } = await admin.from("certificates").select("storage_path")
      .eq("user_id", user.id).in("prop_firm_account_id", firmIds);
    if (error) return respond({ error: "Could not inspect certificate files: " + error.message }, 500);
    paths.push(...(data || []).map(item => item.storage_path).filter(Boolean));
  }

  // Remove private objects before committing the relational deletion. If storage cleanup fails,
  // database records remain intact and the user can retry without creating orphaned rows.
  const uniquePaths = [...new Set(paths)];
  for (let offset = 0; offset < uniquePaths.length; offset += 100) {
    const { error } = await admin.storage.from("alltradesview-private").remove(uniquePaths.slice(offset, offset + 100));
    if (error) return respond({ error: "Could not remove linked private files; no database records were deleted: " + error.message }, 500);
  }

  const { data, error: deleteError } = await admin.rpc("delete_trading_account_records", {
    p_user_id: user.id, p_account_id: accountId,
  });
  if (deleteError) return respond({ error: "Private files were removed, but the account records could not be deleted. Contact support before retrying.", detail: deleteError.message }, 500);
  return respond({ success: true, accountName: account.name, result: data });
});
