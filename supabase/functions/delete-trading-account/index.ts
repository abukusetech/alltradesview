import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: Record<string, unknown>, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...cors, "Content-Type": "application/json" },
  });

Deno.serve(async (request: Request) => {
  if (request.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (request.method !== "POST") return json({ error: "Method not allowed" }, 405);

  try {
    const authorization = request.headers.get("Authorization");
    if (!authorization) return json({ error: "Please sign in again and retry." }, 401);

    const url = Deno.env.get("SUPABASE_URL");
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!url || !anonKey || !serviceRoleKey) {
      return json({ error: "Account deletion is not configured on the server." }, 500);
    }

    const token = authorization.replace(/^Bearer\s+/i, "");
    const userClient = createClient(url, anonKey, {
      global: { headers: { Authorization: authorization } },
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data: { user }, error: authError } = await userClient.auth.getUser(token);
    if (authError || !user) return json({ error: "Your session has expired. Sign in again." }, 401);

    let body: { accountId?: string };
    try { body = await request.json(); }
    catch { return json({ error: "Invalid account deletion request." }, 400); }

    const accountId = String(body.accountId || "");
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(accountId)) {
      return json({ error: "A valid trading account is required." }, 400);
    }

    const admin = createClient(url, serviceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    const { data: account, error: accountError } = await admin
      .from("trading_accounts")
      .select("id,name,user_id")
      .eq("id", accountId)
      .eq("user_id", user.id)
      .maybeSingle();
    if (accountError) return json({ error: "Could not verify account ownership.", detail: accountError.message }, 500);
    if (!account) return json({ error: "This trading account was not found." }, 404);

    const { data: firms, error: firmsError } = await admin
      .from("prop_firm_accounts")
      .select("id")
      .eq("trading_account_id", accountId)
      .eq("user_id", user.id);
    if (firmsError) return json({ error: "Could not inspect linked Prop Firm records.", detail: firmsError.message }, 500);
    const firmIds = (firms || []).map(row => row.id);

    const tradeIds: string[] = [];
    for (let offset = 0; offset < 50000; offset += 1000) {
      const { data, error } = await admin.from("trades")
        .select("id")
        .eq("trading_account_id", accountId)
        .eq("user_id", user.id)
        .order("opened_at", { ascending: true })
        .range(offset, offset + 999);
      if (error) return json({ error: "Could not inspect linked trades.", detail: error.message }, 500);
      tradeIds.push(...(data || []).map(row => row.id));
      if (!data || data.length < 1000) break;
    }

    const journalIds: string[] = [];
    const storagePaths: string[] = [];
    for (let offset = 0; offset < tradeIds.length; offset += 500) {
      const batch = tradeIds.slice(offset, offset + 500);
      const { data: journals, error: journalsError } = await admin.from("journals")
        .select("id")
        .eq("user_id", user.id)
        .in("trade_id", batch);
      if (journalsError) return json({ error: "Could not inspect linked journal entries.", detail: journalsError.message }, 500);
      journalIds.push(...(journals || []).map(row => row.id));

      const { data: attachments, error: attachmentsError } = await admin.from("trade_attachments")
        .select("storage_path")
        .eq("user_id", user.id)
        .in("trade_id", batch);
      if (attachmentsError) return json({ error: "Could not inspect trade screenshots.", detail: attachmentsError.message }, 500);
      storagePaths.push(...(attachments || []).map(row => row.storage_path).filter(Boolean));
    }

    for (let offset = 0; offset < journalIds.length; offset += 500) {
      const batch = journalIds.slice(offset, offset + 500);
      const { data: attachments, error } = await admin.from("trade_attachments")
        .select("storage_path")
        .eq("user_id", user.id)
        .in("journal_id", batch);
      if (error) return json({ error: "Could not inspect journal attachments.", detail: error.message }, 500);
      storagePaths.push(...(attachments || []).map(row => row.storage_path).filter(Boolean));
    }

    if (firmIds.length) {
      const { data: certificates, error } = await admin.from("certificates")
        .select("storage_path")
        .eq("user_id", user.id)
        .in("prop_firm_account_id", firmIds);
      if (error) return json({ error: "Could not inspect linked certificates.", detail: error.message }, 500);
      storagePaths.push(...(certificates || []).map(row => row.storage_path).filter(Boolean));
    }

    const uniquePaths = [...new Set(storagePaths)];
    for (let offset = 0; offset < uniquePaths.length; offset += 100) {
      const { error } = await admin.storage.from("alltradesview-private")
        .remove(uniquePaths.slice(offset, offset + 100));
      if (error) {
        return json({
          error: "Linked private files could not be removed, so the account records were left untouched.",
          detail: error.message,
        }, 500);
      }
    }

    const { data, error: deletionError } = await admin.rpc("delete_trading_account_records", {
      p_user_id: user.id,
      p_account_id: accountId,
    });
    if (deletionError) {
      return json({
        error: "The account records could not be deleted. No other trading account was changed.",
        detail: deletionError.message,
      }, 500);
    }

    return json({ success: true, accountName: account.name, result: data });
  } catch (error) {
    return json({
      error: "Unexpected account deletion error.",
      detail: error instanceof Error ? error.message : String(error),
    }, 500);
  }
});
