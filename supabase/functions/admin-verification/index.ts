
import { createClient } from "npm:@supabase/supabase-js@2";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SUPABASE_ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY")!;
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get(
  "SUPABASE_SERVICE_ROLE_KEY",
)!;

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

Deno.serve(async (req) => {
  const json = (body: unknown, status = 200) =>
    new Response(JSON.stringify(body), {
      status,
      headers: {
        ...corsHeaders,
        "Content-Type": "application/json",
      },
    });

  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return json({ error: "Method not allowed" }, 405);
  }

  try {
    const authHeader = req.headers.get("Authorization");

    if (!authHeader?.startsWith("Bearer ")) {
      return json({ error: "Authentication required" }, 401);
    }

    const accessToken = authHeader.slice(7);

    const authClient = createClient(
      SUPABASE_URL,
      SUPABASE_ANON_KEY,
      {
        auth: {
          persistSession: false,
          autoRefreshToken: false,
        },
      },
    );

    const { data: userData, error: userError } =
      await authClient.auth.getUser(accessToken);

    if (userError || !userData.user) {
      return json({ error: "Invalid or expired session" }, 401);
    }

    // Verify membership against the database using the authenticated user's JWT.
    const membershipClient = createClient(
      SUPABASE_URL,
      SUPABASE_ANON_KEY,
      {
        global: { headers: { Authorization: `Bearer ${accessToken}` } },
        auth: { persistSession: false, autoRefreshToken: false },
      },
    );
    const { data: adminRecord, error: adminCheckError } = await membershipClient
      .from("losoja_admins")
      .select("user_id")
      .eq("user_id", userData.user.id)
      .maybeSingle();

    if (adminCheckError || !adminRecord) {
      return json({ error: "Administrator access required" }, 403);
    }

    const adminClient = createClient(
      SUPABASE_URL,
      SUPABASE_SERVICE_ROLE_KEY,
      {
        auth: {
          persistSession: false,
          autoRefreshToken: false,
        },
      },
    );

    const body = await req.json();
    
    if (body.action === "list") {
      const { data, error } = await adminClient
        .from("verification_requests")
        .select(
          "id, user_id, business_id, business_name, owner_name, status, created_at, review_note"
        )
        .order("created_at", { ascending: false });

      if (error) {
        console.error("List verification requests:", error.message);
        return json({
          error: "Could not load verification requests",
        }, 500);
      }

      return json({ success: true, requests: data });
    }


   
    if (body.action === "review") {
      const { id, decision, review_note } = body;

      if (
        typeof id !== "string" ||
        !["approved", "rejected"].includes(decision)
      ) {
        return json({
          error: "A valid request ID and decision are required",
        }, 400);
      }

      const { data, error } = await adminClient
        .from("verification_requests")
        .update({
          status: decision,
          review_note:
            typeof review_note === "string"
              ? review_note.trim().slice(0, 2000)
              : null,
          reviewed_by: userData.user.id,
          reviewed_at: new Date().toISOString(),
        })
        .eq("id", id)
        .eq("status", "pending")
        .select()
        .maybeSingle();

     
if (error) {
  console.error(
    "Review verification request:",
    error
  );

  return json({
    error: "Could not update verification request",
    details: error.message,
    code: error.code,
    hint: error.hint,
  }, 500);
}


      if (!data) {
        return json({
          error:
            "Verification request not found or has already been reviewed",
        }, 409);
      }

      return json({ success: true, request: data });
    }


    return json({ error: "Unknown action" }, 400);
  } catch (error) {
    console.error("admin-verification error:", error);
    return json({ error: "Internal server error" }, 500);
  }
});
