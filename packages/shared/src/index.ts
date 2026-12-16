/** Shared types and constants for 启明 (qiming). */

export const PRODUCT_DISPLAY_NAME = "启明";
export const PRODUCT_SLUG = "qiming";

export type TenantId = string & { readonly __brand: "TenantId" };
export type UserId = string & { readonly __brand: "UserId" };

/** Legacy coarse membership on tenant_members (kept for Phase-1 draft). */
export type TenantRole = "owner" | "admin" | "member";

/** Classic RBAC role slug (tenant-scoped). */
export type RbacRoleSlug = "admin" | "member" | (string & {});

/** Permission codes used by route guards and RLS helpers. */
export type PermissionCode = "perm.manage" | "user.access" | (string & {});

export interface TenantRef {
  id: TenantId;
  slug: string;
  displayName: string;
}

export interface RbacRole {
  id: string;
  tenantId: TenantId;
  slug: RbacRoleSlug;
  displayName: string;
  description?: string;
  /** Seeded system roles (e.g. admin) cannot be deleted. */
  isSystem?: boolean;
}

/** Role ↔ permission binding row for admin UI checkboxes. */
export interface RolePermissionBinding {
  roleId: string;
  roleSlug: RbacRoleSlug;
  permissionId: string;
  permissionCode: PermissionCode;
}

export interface RbacPermission {
  id: string;
  code: PermissionCode;
  displayName: string;
  description?: string;
}

export interface UserRoleAssignment {
  userId: UserId;
  email: string;
  displayName: string;
  roleSlugs: RbacRoleSlug[];
}

export interface HealthResponse {
  ok: true;
  service: string;
  product: typeof PRODUCT_SLUG;
  version: string;
}

export function healthPayload(service: string, version = "0.1.0"): HealthResponse {
  return { ok: true, service, product: PRODUCT_SLUG, version };
}

export function asTenantId(value: string): TenantId {
  return value as TenantId;
}

export function asUserId(value: string): UserId {
  return value as UserId;
}
