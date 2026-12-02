import { createClient } from "npm:@supabase/supabase-js@2";

const SUPABASE_URL =
    Deno.env.get("SUPABASE_URL") ?? "";

const SUPABASE_ANON_KEY =
    Deno.env.get("SUPABASE_ANON_KEY") ?? "";

const SUPABASE_SERVICE_ROLE_KEY =
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";


const corsHeaders = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers":
        "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods":
        "POST, OPTIONS"
};


function jsonResponse(
    body: unknown,
    status = 200
) {

    return new Response(
        JSON.stringify(body),
        {
            status,
            headers: {
                ...corsHeaders,
                "Content-Type":
                    "application/json"
            }
        }
    );

}


Deno.serve(
    async function (req) {

        if (
            req.method === "OPTIONS"
        ) {

            return new Response(
                "ok",
                {
                    headers:
                        corsHeaders
                }
            );

        }


        if (
            req.method !== "POST"
        ) {

            return jsonResponse(
                {
                    error:
                        "Method not allowed"
                },
                405
            );

        }


        if (
            !SUPABASE_URL ||
            !SUPABASE_ANON_KEY ||
            !SUPABASE_SERVICE_ROLE_KEY
        ) {

            return jsonResponse(
                {
                    error:
                        "Server configuration is incomplete"
                },
                500
            );

        }


        const authHeader =
            req.headers.get(
                "Authorization"
            );


        if (
            !authHeader ||
            !authHeader.startsWith(
                "Bearer "
            )
        ) {

            return jsonResponse(
                {
                    error:
                        "Authentication required"
                },
                401
            );

        }


        const accessToken =
            authHeader.substring(7);


        const authClient =
            createClient(
                SUPABASE_URL,
                SUPABASE_ANON_KEY,
                {
                    auth: {
                        autoRefreshToken:
                            false,

                        persistSession:
                            false
                    }
                }
            );


        const {
            data: {
                user
            },
            error:
                userError
        } =
            await authClient.auth.getUser(
                accessToken
            );


        if (
            userError ||
            !user
        ) {

            return jsonResponse(
                {
                    error:
                        "Invalid or expired session"
                },
                401
            );

        }


        // Authorize against the admin allowlist using the verified JWT.
        // This query is subject to losoja_admins RLS and uses the real user.id.
        const membershipClient = createClient(
            SUPABASE_URL,
            SUPABASE_ANON_KEY,
            {
                global: {
                    headers: { Authorization: `Bearer ${accessToken}` }
                },
                auth: { autoRefreshToken: false, persistSession: false }
            }
        );
        const { data: adminRecord, error: adminCheckError } = await membershipClient
            .from("losoja_admins")
            .select("user_id")
            .eq("user_id", user.id)
            .maybeSingle();

        if (adminCheckError || !adminRecord) {
            return jsonResponse(
                { error: "Administrator access required" },
                403
            );
        }


        const adminClient =
            createClient(
                SUPABASE_URL,
                SUPABASE_SERVICE_ROLE_KEY,
                {
                    auth: {
                        autoRefreshToken:
                            false,

                        persistSession:
                            false
                    }
                }
            );


        let body;

        try {

            body =
                await req.json();

        } catch {

            return jsonResponse(
                {
                    error:
                        "Invalid JSON request"
                },
                400
            );

        }


        const action =
            body?.action;


        /* =================================================
           LIST DISPUTED ESCROWS
        ================================================= */

        if (
            action === "list"
        ) {

            const {
                data,
                error
            } =
                await adminClient
                    .from(
                        "escrow_transactions"
                    )
                    .select(
                        "id,reference,buyer_id,seller_id,amount,currency,status,description,created_at,updated_at,funded_at,shipped_at,delivered_at,disputed_at,dispute_reason,resolved_at,released_at"
                    )
                    .eq(
                        "status",
                        "disputed"
                    )
                    .order(
                        "created_at",
                        {
                            ascending:
                                false
                        }
                    );


            if (error) {

                console.error(
                    "LosOja admin escrow list error:",
                    error
                );

                return jsonResponse(
                    {
                        error:
                            "Unable to load disputed escrows"
                    },
                    500
                );

            }


            return jsonResponse(
                {
                    success:
                        true,

                    escrows:
                        data || []
                }
            );

        }


        /* =================================================
           RESOLVE DISPUTE
        ================================================= */

        if (
            action === "resolve"
        ) {

            const escrowId =
                String(
                    body?.escrow_id ||
                    ""
                ).trim();


            const resolution =
                String(
                    body?.resolution ||
                    ""
                ).trim().toLowerCase();


            if (
                !escrowId
            ) {

                return jsonResponse(
                    {
                        error:
                            "Escrow ID is required"
                    },
                    400
                );

            }


            if (
                resolution !== "released" &&
                resolution !== "refunded"
            ) {

                return jsonResponse(
                    {
                        error:
                            "Resolution must be released or refunded"
                    },
                    400
                );

            }


            const {
                data,
                error
            } =
                await adminClient.rpc(
                    "resolve_escrow_dispute",
                    {
                        p_escrow_id:
                            escrowId,

                        p_resolution:
                            resolution
                    }
                );


            if (error) {

                console.error(
                    "LosOja dispute resolution error:",
                    error
                );

                return jsonResponse(
                    {
                        error:
                            error.message ||
                            "Unable to resolve dispute"
                    },
                    400
                );

            }


            return jsonResponse(
                {
                    success:
                        true,

                    resolution:
                        resolution,

                    escrow:
                        data
                }
            );

        }


        return jsonResponse(
            {
                error:
                    "Unknown action"
            },
            400
        );

    }
);