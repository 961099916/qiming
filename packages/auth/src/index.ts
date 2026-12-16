import { createMockAuthClient, MOCK_DEMO_ACCOUNTS } from "./mock";
import { createSupabaseAuthClient } from "./supabase";
import type { AuthClient, AuthClientConfig, AuthMode, AuthSession } from "./types";

export type {
  AuthClient,
  AuthClientConfig,
  AuthMode,
  AuthSession,
  CreateRoleInput,
  SignInCredentials,
  TenantMembership,
  UpdateRoleInput,
} from "./types";

export { createMockAuthClient, createSupabaseAuthClient, MOCK_DEMO_ACCOUNTS };

/**
 * @deprecated Prefer createMockAuthClient / createAuthClient.
 */
export function createAuthClientStub(config: AuthClientConfig): AuthClient {
  return createMockAuthClient(config);
}

/**
 * Factory. Default mode is `supabase` (production path).
 * Mock only when mode is explicitly `"mock"` (unsafe local demo).
 */
export function createAuthClient(config: AuthClientConfig): AuthClient {
  const mode: AuthMode = config.mode ?? "supabase";
  if (mode === "mock") {
    return createMockAuthClient(config);
  }
  return createSupabaseAuthClient(config);
}

export function tenantHeader(tenantId: string | null): Record<string, string> {
  if (!tenantId) return {};
  return { "X-Qiming-Tenant-Id": tenantId };
}
