import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

Deno.serve(async (request: Request) => {
  if (request.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }
  if (request.method !== "POST") {
    return new Response(JSON.stringify({ error: "Method not allowed" }), {
      status: 405, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  const authorization = request.headers.get("Authorization");
  if (!authorization) {
    return new Response(JSON.stringify({ error: "Authentication required" }), {
      status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  const url = Deno.env.get("SUPABASE_URL");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !anonKey || !serviceRoleKey) {
    return new Response(JSON.stringify({ error: "Server configuration is incomplete" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  const token = authorization.replace(/^Bearer\s+/i, '');
  const userClient = createClient(url, anonKey, {
    global: { headers: { Authorization: authorization } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: { user }, error: userError } = await userClient.auth.getUser(token);
  if (userError || !user) {
    return new Response(JSON.stringify({ error: "Invalid or expired session" }), {
      status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
  const { data: claimsData, error: claimsError } = await userClient.auth.getClaims(token);
  const authTime = Number(claimsData?.claims?.auth_time ?? 0);
  if (claimsError || !authTime || Date.now() / 1000 - authTime > 600) {
    return new Response(JSON.stringify({ error: "Reauthentication is required within the last 10 minutes" }), {
      status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  let body: { confirmation?: string };
  try {
    body = await request.json();
  } catch {
    return new Response(JSON.stringify({ error: "Invalid request body" }), {
      status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
  if (body.confirmation !== "DELETE") {
    return new Response(JSON.stringify({ error: "Explicit DELETE confirmation is required" }), {
      status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  const admin = createClient(url, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  async function removeUserFiles(bucketName: string, prefix: string): Promise<void> {
    const bucket = admin.storage.from(bucketName);
    while (true) {
      const { data: entries, error: listError } = await bucket.list(prefix, { limit: 1000 });
      if (listError) throw new Error("Could not list private user files: " + listError.message);
      if (!entries || entries.length === 0) break;

      const filePaths: string[] = [];
      for (const entry of entries) {
        const path = prefix + "/" + entry.name;
        if (entry.id === null && entry.metadata === null) {
          await removeUserFiles(bucketName, path);
        } else {
          filePaths.push(path);
        }
      }
      if (filePaths.length) {
        const { error: removeError } = await bucket.remove(filePaths);
        if (removeError) throw new Error("Could not remove private user files: " + removeError.message);
      }
      if (entries.length < 1000) break;
    }
  }

  try {
    await removeUserFiles("alltradesview-private", user.id);
    await removeUserFiles("private-user-files", user.id);
  } catch (error) {
    return new Response(JSON.stringify({ error: error instanceof Error ? error.message : "File deletion failed" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  const { error: deleteError } = await admin.auth.admin.deleteUser(user.id);
  if (deleteError) {
    return new Response(JSON.stringify({ error: "Files were removed, but account deletion failed. Contact support before retrying.", detail: deleteError.message }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  return new Response(JSON.stringify({ success: true }), {
    status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
});
