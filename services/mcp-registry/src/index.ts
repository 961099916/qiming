import { healthPayload, PRODUCT_SLUG } from "@qiming/shared";

export interface Env {}

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8" },
  });
}

/** Catalog metadata only — Workers do not execute MCP tools. */
const CATALOG = [
  {
    id: "example-echo",
    name: "Example Echo",
    version: "0.1.0",
    permissions: [] as string[],
    description: "Phase-1 controlled example; echoes input; no shell/FS/net.",
  },
];

export default {
  async fetch(request: Request, _env: Env): Promise<Response> {
    const url = new URL(request.url);

    if (url.pathname === "/health") {
      return json(healthPayload("mcp-registry"));
    }

    if (url.pathname === "/v1/components" && request.method === "GET") {
      return json({ product: PRODUCT_SLUG, components: CATALOG });
    }

    return json({ error: "not_found", product: PRODUCT_SLUG }, 404);
  },
};
