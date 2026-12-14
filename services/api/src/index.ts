import { healthPayload, PRODUCT_SLUG } from "@qiming/shared";

export interface Env {
  SUPABASE_URL?: string;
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
      return json(healthPayload("api"));
    }

    if (url.pathname === "/v1/tenants" && request.method === "GET") {
      // Phase-1 stub: empty list; real data from Supabase later.
      return json({ product: PRODUCT_SLUG, tenants: [] });
    }

    return json({ error: "not_found", product: PRODUCT_SLUG }, 404);
  },
};
