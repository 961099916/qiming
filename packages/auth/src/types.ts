import type {
  PermissionCode,
  RbacPermission,
  RbacRole,
  RbacRoleSlug,
  RolePermissionBinding,
  TenantId,
  TenantRole,
  UserId,
  UserRoleAssignment,
} from "@qiming/shared";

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
  /**
   * Production default is `supabase`.
   * `mock` is unsafe demo-only — set explicitly via VITE_AUTH_MODE=mock.
   */
  mode?: AuthMode;
  /** localStorage key prefix for mock sessions. */
  storageKey?: string;
}

export interface SignInCredentials {
  email: string;
  password: string;
}

export interface CreateRoleInput {
  slug: string;
  displayName: string;
  description?: string;
}

export interface UpdateRoleInput {
  displayName: string;
  description?: string;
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
  /** Permission codes for the signed-in user in the active tenant (live DB/RPC). */
  getMyPermissions(): Promise<PermissionCode[]>;
  getMyRoles(): Promise<RbacRoleSlug[]>;
  hasPermission(code: PermissionCode): Promise<boolean>;
  /** Admin catalog */
  listRoles(): Promise<RbacRole[]>;
  listPermissions(): Promise<RbacPermission[]>;
  listRolePermissionBindings(): Promise<RolePermissionBinding[]>;
  listUserRoles(): Promise<UserRoleAssignment[]>;
  createRole(input: CreateRoleInput): Promise<RbacRole>;
  updateRole(roleId: string, input: UpdateRoleInput): Promise<RbacRole>;
  deleteRole(roleId: string): Promise<void>;
  setRolePermission(roleSlug: string, permissionCode: PermissionCode, enabled: boolean): Promise<void>;
  assignUserRole(userId: UserId, roleSlug: RbacRoleSlug): Promise<void>;
  revokeUserRole(userId: UserId, roleSlug: RbacRoleSlug): Promise<void>;
}
