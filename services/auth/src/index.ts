import { healthPayload, PRODUCT_SLUG } from "@qiming/shared";

export interface Env {
  SUPABASE_URL?: string;
  SUPABASE_ANON_KEY?: string;
}

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8" },
  });
}

export default {
  async fetch(request: Request, _env: Env): Promise<Response> {
    const url = new URL(request.url);

    if (url.pathname === "/health") {
      return json(healthPayload("auth"));
    }

    if (url.pathname === "/v1/session/exchange" && request.method === "POST") {
      // Skeleton: accept body, return empty session shape for clients to wire later.
      return json({
        product: PRODUCT_SLUG,
        session: null,
        memberships: [],
        message: "auth exchange stub — wire Supabase in a later phase",
      });
    }

    return json({ error: "not_found", product: PRODUCT_SLUG }, 404);
  },
};
