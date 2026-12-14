import type { TenantId, TenantRole, UserId } from "@qiming/shared";

/** Multi-tenant auth skeleton (Supabase-backed later). */

export interface AuthSession {
  accessToken: string;
  userId: UserId;
  email?: string;
}

export interface TenantMembership {
  tenantId: TenantId;
  role: TenantRole;
}

export interface AuthClientConfig {
  supabaseUrl: string;
  supabaseAnonKey: string;
}

export interface AuthClient {
  getSession(): Promise<AuthSession | null>;
  listMemberships(): Promise<TenantMembership[]>;
  /** Active tenant for API calls; must be one of listMemberships(). */
  getActiveTenantId(): TenantId | null;
  setActiveTenantId(tenantId: TenantId): void;
  signOut(): Promise<void>;
}

/**
 * Local stub: no network. Replace with Supabase JS client in a later phase.
 */
export function createAuthClientStub(_config: AuthClientConfig): AuthClient {
  let activeTenant: TenantId | null = null;

  return {
    async getSession() {
      return null;
    },
    async listMemberships() {
      return [];
    },
    getActiveTenantId() {
      return activeTenant;
    },
    setActiveTenantId(tenantId: TenantId) {
      activeTenant = tenantId;
    },
    async signOut() {
      activeTenant = null;
    },
  };
}

export function tenantHeader(tenantId: TenantId | null): Record<string, string> {
  if (!tenantId) return {};
  return { "X-Qiming-Tenant-Id": tenantId };
}
