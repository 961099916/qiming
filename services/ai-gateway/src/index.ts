import { assertNoArbitraryShell, assertToolAllowed } from "@qiming/security-policy";
import { healthPayload, PRODUCT_SLUG } from "@qiming/shared";

export interface Env {
  /** Comma-separated MCP component ids allowed for cloud-planned sessions. */
  MCP_ALLOWLIST?: string;
}

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8" },
  });
}

function allowlistFromEnv(env: Env): Set<string> {
  const raw = env.MCP_ALLOWLIST ?? "example-echo";
  return new Set(
    raw
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean),
  );
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    if (url.pathname === "/health") {
      return json(healthPayload("ai-gateway"));
    }

    if (url.pathname === "/v1/sessions" && request.method === "POST") {
      return json({
        product: PRODUCT_SLUG,
        sessionId: null,
        message: "AI session stub — no model provider wired in Phase-1",
      });
    }

    if (url.pathname === "/v1/tool-check" && request.method === "POST") {
      try {
        const body = (await request.json()) as {
          componentId?: string;
          toolName?: string;
          permissions?: string[];
          shellCommand?: string;
        };
        assertNoArbitraryShell(body.shellCommand);
        assertToolAllowed(
          {
            componentId: body.componentId ?? "",
            toolName: body.toolName ?? "",
            permissions: (body.permissions ?? []) as never,
          },
          allowlistFromEnv(env),
        );
        return json({ ok: true, product: PRODUCT_SLUG });
      } catch (err) {
        return json(
          {
            ok: false,
            product: PRODUCT_SLUG,
            error: err instanceof Error ? err.message : "policy_denied",
          },
          403,
        );
      }
    }

    return json({ error: "not_found", product: PRODUCT_SLUG }, 404);
  },
};
