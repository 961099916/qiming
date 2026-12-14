import type {
  PermissionCode,
  RbacPermission,
  RbacRole,
  RbacRoleSlug,
  TenantId,
  TenantRole,
  UserId,
  UserRoleAssignment,
} from "@qiming/shared";
import { asTenantId, asUserId } from "@qiming/shared";

/** Multi-tenant auth + classic RBAC client (mock now; Supabase later). */

export type AuthMode = "mock" | "supabase";

export interface AuthSession {
  accessToken: string;
  userId: UserId;
  email?: string;
  displayName?: string;
}

export interface TenantMembership {
  tenantId: TenantId;
  role: TenantRole;
}

export interface AuthClientConfig {
  supabaseUrl: string;
  supabaseAnonKey: string;
  /** Default `mock` for Phase-1 demos. Set `supabase` when env is wired. */
  mode?: AuthMode;
  /** localStorage key prefix for mock sessions. */
  storageKey?: string;
}

export interface SignInCredentials {
  email: string;
  password: string;
}

export interface AuthClient {
  readonly mode: AuthMode;
  getSession(): Promise<AuthSession | null>;
  signIn(credentials: SignInCredentials): Promise<AuthSession>;
  listMemberships(): Promise<TenantMembership[]>;
  /** Active tenant for API calls; must be one of listMemberships(). */
  getActiveTenantId(): TenantId | null;
  setActiveTenantId(tenantId: TenantId): void;
  signOut(): Promise<void>;
  /** Permission codes for the signed-in user in the active tenant. */
  getMyPermissions(): Promise<PermissionCode[]>;
  getMyRoles(): Promise<RbacRoleSlug[]>;
  hasPermission(code: PermissionCode): Promise<boolean>;
  /** Admin catalog: roles / permissions / assignments (mock or RLS-backed later). */
  listRoles(): Promise<RbacRole[]>;
  listPermissions(): Promise<RbacPermission[]>;
  listUserRoles(): Promise<UserRoleAssignment[]>;
}

const DEMO_TENANT_ID = asTenantId("11111111-1111-1111-1111-111111111111");

const DEMO_PERMISSIONS: RbacPermission[] = [
  {
    id: "perm-manage",
    code: "perm.manage",
    displayName: "权限管理",
    description: "管理角色与权限绑定；进入权限管理页",
  },
  {
    id: "perm-user-access",
    code: "user.access",
    displayName: "用户访问",
    description: "进入用户访问入口与可用资源",
  },
];

const DEMO_ROLES: RbacRole[] = [
  {
    id: "role-admin",
    tenantId: DEMO_TENANT_ID,
    slug: "admin",
    displayName: "管理员",
    description: "可管理角色/权限，也可访问用户资源",
  },
  {
    id: "role-member",
    tenantId: DEMO_TENANT_ID,
    slug: "member",
    displayName: "成员",
    description: "可访问用户资源，不可进权限管理",
  },
];

interface DemoUser {
  userId: UserId;
  email: string;
  password: string;
  displayName: string;
  tenantRole: TenantRole;
  roleSlugs: RbacRoleSlug[];
  permissionCodes: PermissionCode[];
}

const DEMO_USERS: DemoUser[] = [
  {
    userId: asUserId("22222222-2222-2222-2222-222222222201"),
    email: "admin@qiming.local",
    password: "admin123",
    displayName: "启明管理员",
    tenantRole: "admin",
    roleSlugs: ["admin"],
    permissionCodes: ["perm.manage", "user.access"],
  },
  {
    userId: asUserId("22222222-2222-2222-2222-222222222202"),
    email: "member@qiming.local",
    password: "member123",
    displayName: "启明成员",
    tenantRole: "member",
    roleSlugs: ["member"],
    permissionCodes: ["user.access"],
  },
];

interface StoredMockSession {
  accessToken: string;
  userId: UserId;
  email: string;
  displayName: string;
  activeTenantId: TenantId;
}

function readStorage(key: string): StoredMockSession | null {
  if (typeof localStorage === "undefined") return null;
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    return JSON.parse(raw) as StoredMockSession;
  } catch {
    return null;
  }
}

function writeStorage(key: string, value: StoredMockSession | null): void {
  if (typeof localStorage === "undefined") return;
  if (!value) {
    localStorage.removeItem(key);
    return;
  }
  localStorage.setItem(key, JSON.stringify(value));
}

function findDemoUser(userId: UserId): DemoUser | undefined {
  return DEMO_USERS.find((u) => u.userId === userId);
}

/**
 * Phase-1 demonstrable mock: local accounts, classic RBAC seed aligned with SQL migration.
 * Switch to Supabase via `createAuthClient({ mode: "supabase", ... })`.
 */
export function createMockAuthClient(config: AuthClientConfig = {
  supabaseUrl: "",
  supabaseAnonKey: "",
}): AuthClient {
  const storageKey = config.storageKey ?? "qiming.auth.mock.session";
  let stored = readStorage(storageKey);
  let activeTenant: TenantId | null = stored?.activeTenantId ?? DEMO_TENANT_ID;

  const requireUser = (): DemoUser => {
    if (!stored) throw new Error("未登录");
    const user = findDemoUser(stored.userId);
    if (!user) throw new Error("会话无效，请重新登录");
    return user;
  };

  return {
    mode: "mock",
    async getSession() {
      stored = readStorage(storageKey);
      if (!stored) return null;
      return {
        accessToken: stored.accessToken,
        userId: stored.userId,
        email: stored.email,
        displayName: stored.displayName,
      };
    },
    async signIn({ email, password }) {
      const user = DEMO_USERS.find(
        (u) => u.email.toLowerCase() === email.trim().toLowerCase() && u.password === password,
      );
      if (!user) {
        throw new Error("邮箱或密码不正确（试用 admin@qiming.local / admin123）");
      }
      stored = {
        accessToken: `mock-token-${user.userId}`,
        userId: user.userId,
        email: user.email,
        displayName: user.displayName,
        activeTenantId: DEMO_TENANT_ID,
      };
      activeTenant = DEMO_TENANT_ID;
      writeStorage(storageKey, stored);
      return {
        accessToken: stored.accessToken,
        userId: stored.userId,
        email: stored.email,
        displayName: stored.displayName,
      };
    },
    async listMemberships() {
      const user = requireUser();
      return [{ tenantId: DEMO_TENANT_ID, role: user.tenantRole }];
    },
    getActiveTenantId() {
      return activeTenant;
    },
    setActiveTenantId(tenantId) {
      activeTenant = tenantId;
      if (stored) {
        stored = { ...stored, activeTenantId: tenantId };
        writeStorage(storageKey, stored);
      }
    },
    async signOut() {
      stored = null;
      activeTenant = null;
      writeStorage(storageKey, null);
    },
    async getMyPermissions() {
      return [...requireUser().permissionCodes];
    },
    async getMyRoles() {
      return [...requireUser().roleSlugs];
    },
    async hasPermission(code) {
      return requireUser().permissionCodes.includes(code);
    },
    async listRoles() {
      requireUser();
      return DEMO_ROLES.map((r) => ({ ...r }));
    },
    async listPermissions() {
      requireUser();
      return DEMO_PERMISSIONS.map((p) => ({ ...p }));
    },
    async listUserRoles() {
      requireUser();
      return DEMO_USERS.map(
        (u): UserRoleAssignment => ({
          userId: u.userId,
          email: u.email,
          displayName: u.displayName,
          roleSlugs: [...u.roleSlugs],
        }),
      );
    },
  };
}

/**
 * @deprecated Prefer createMockAuthClient / createAuthClient. Kept for scaffold callers.
 */
export function createAuthClientStub(config: AuthClientConfig): AuthClient {
  return createMockAuthClient(config);
}

/**
 * Supabase-backed client placeholder.
 * Wire @supabase/supabase-js here when VITE_SUPABASE_* are set (see docs/rbac-auth.md).
 */
export function createSupabaseAuthClient(config: AuthClientConfig): AuthClient {
  if (!config.supabaseUrl || !config.supabaseAnonKey) {
    throw new Error(
      "Supabase Auth 需要 VITE_SUPABASE_URL 与 VITE_SUPABASE_ANON_KEY；或改用 mode=mock",
    );
  }
  // Keep type-compatible surface; real JS client lands in a follow-up once project keys exist.
  throw new Error(
    "Supabase Auth adapter 尚未接入 JS SDK。请将 VITE_AUTH_MODE=mock 演示，或按 docs/rbac-auth.md 接入。",
  );
}

/** Factory: mock (default) or supabase when mode/env requests it. */
export function createAuthClient(config: AuthClientConfig): AuthClient {
  const mode = config.mode ?? "mock";
  if (mode === "supabase") {
    return createSupabaseAuthClient(config);
  }
  return createMockAuthClient(config);
}

export function tenantHeader(tenantId: TenantId | null): Record<string, string> {
  if (!tenantId) return {};
  return { "X-Qiming-Tenant-Id": tenantId };
}

/** Demo accounts for UI hints (mock mode only). */
export const MOCK_DEMO_ACCOUNTS = [
  { email: "admin@qiming.local", password: "admin123", role: "admin" as const },
  { email: "member@qiming.local", password: "member123", role: "member" as const },
] as const;
