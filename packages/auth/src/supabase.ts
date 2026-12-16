import { createClient, type Session, type SupabaseClient } from "@supabase/supabase-js";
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
import { asTenantId, asUserId } from "@qiming/shared";
import type {
  AuthClient,
  AuthClientConfig,
  AuthSession,
  CreateRoleInput,
  UpdateRoleInput,
} from "./types";

const ACTIVE_TENANT_KEY = "qiming.auth.activeTenantId";

interface DbRole {
  id: string;
  tenant_id: string;
  slug: string;
  display_name: string;
  description: string | null;
  is_system?: boolean;
}

interface DbPermission {
  id: string;
  code: string;
  display_name: string;
  description: string | null;
}

interface DbRolePermission {
  role_id: string;
  permission_id: string;
  roles?: { slug: string; tenant_id: string } | { slug: string; tenant_id: string }[] | null;
  permissions?: { code: string } | { code: string }[] | null;
}

interface DbTenantMember {
  tenant_id: string;
  role: TenantRole;
}

interface RpcMemberRow {
  user_id: string;
  email: string;
  display_name: string;
  role_slugs: string[] | null;
}

function mapRole(row: DbRole): RbacRole {
  return {
    id: row.id,
    tenantId: asTenantId(row.tenant_id),
    slug: row.slug,
    displayName: row.display_name,
    description: row.description ?? undefined,
    isSystem: Boolean(row.is_system),
  };
}

function mapPermission(row: DbPermission): RbacPermission {
  return {
    id: row.id,
    code: row.code as PermissionCode,
    displayName: row.display_name,
    description: row.description ?? undefined,
  };
}

function sessionFromSupabase(session: Session | null): AuthSession | null {
  if (!session?.user) return null;
  const meta = session.user.user_metadata as { display_name?: string } | undefined;
  return {
    accessToken: session.access_token,
    userId: asUserId(session.user.id),
    email: session.user.email ?? undefined,
    displayName: meta?.display_name ?? session.user.email ?? undefined,
  };
}

function readActiveTenant(): TenantId | null {
  if (typeof localStorage === "undefined") return null;
  const raw = localStorage.getItem(ACTIVE_TENANT_KEY);
  return raw ? asTenantId(raw) : null;
}

function writeActiveTenant(tenantId: TenantId | null): void {
  if (typeof localStorage === "undefined") return;
  if (!tenantId) localStorage.removeItem(ACTIVE_TENANT_KEY);
  else localStorage.setItem(ACTIVE_TENANT_KEY, tenantId);
}

function throwFromError(error: { message: string } | null, fallback: string): never {
  throw new Error(error?.message || fallback);
}

/**
 * Real Supabase Auth + PostgREST/RPC client.
 * Authorization never reads user_metadata; roles/permissions come from DB/RPC
 * (JWT app_metadata.qiming_rbac is informative only).
 */
export function createSupabaseAuthClient(config: AuthClientConfig): AuthClient {
  if (!config.supabaseUrl || !config.supabaseAnonKey) {
    throw new Error(
      "Supabase Auth 需要 VITE_SUPABASE_URL 与 VITE_SUPABASE_ANON_KEY；本地请先 supabase start，或显式设置 VITE_AUTH_MODE=mock（不安全）",
    );
  }

  const supabase: SupabaseClient = createClient(config.supabaseUrl, config.supabaseAnonKey, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
  });

  let activeTenant: TenantId | null = readActiveTenant();

  const requireTenant = (): TenantId => {
    if (!activeTenant) throw new Error("未选择租户；请先登录");
    return activeTenant;
  };

  const ensureActiveTenant = async (): Promise<TenantId | null> => {
    const { data, error } = await supabase
      .from("tenant_members")
      .select("tenant_id, role")
      .returns<DbTenantMember[]>();
    if (error) throwFromError(error, "读取租户成员失败");
    const rows = data ?? [];
    if (rows.length === 0) {
      activeTenant = null;
      writeActiveTenant(null);
      return null;
    }
    if (!activeTenant || !rows.some((r) => r.tenant_id === activeTenant)) {
      activeTenant = asTenantId(rows[0].tenant_id);
      writeActiveTenant(activeTenant);
    }
    return activeTenant;
  };

  const loadMyPermissions = async (): Promise<PermissionCode[]> => {
    const tenantId = requireTenant();
    const uid = (await supabase.auth.getUser()).data.user?.id;
    if (!uid) return [];
    const { data: ur, error: urErr } = await supabase
      .from("user_roles")
      .select("role_id")
      .eq("tenant_id", tenantId)
      .eq("user_id", uid);
    if (urErr) throwFromError(urErr, "读取角色失败");
    const roleIds = (ur ?? []).map((r: { role_id: string }) => r.role_id);
    if (roleIds.length === 0) return [];
    const { data: rp, error: rpErr } = await supabase
      .from("role_permissions")
      .select("permission_id")
      .in("role_id", roleIds);
    if (rpErr) throwFromError(rpErr, "读取角色权限失败");
    const permIds = [...new Set((rp ?? []).map((r: { permission_id: string }) => r.permission_id))];
    if (permIds.length === 0) return [];
    const { data: perms, error: pErr } = await supabase
      .from("permissions")
      .select("code")
      .in("id", permIds);
    if (pErr) throwFromError(pErr, "读取权限失败");
    return (perms ?? []).map((p: { code: string }) => p.code as PermissionCode);
  };

  return {
    mode: "supabase",
    async getSession() {
      const { data, error } = await supabase.auth.getSession();
      if (error) throwFromError(error, "读取会话失败");
      const session = sessionFromSupabase(data.session);
      if (session) await ensureActiveTenant();
      return session;
    },
    async signIn({ email, password }) {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (error) throwFromError(error, "登录失败");
      const session = sessionFromSupabase(data.session);
      if (!session) throw new Error("登录失败：无会话");
      await ensureActiveTenant();
      return session;
    },
    async listMemberships() {
      const { data, error } = await supabase
        .from("tenant_members")
        .select("tenant_id, role")
        .returns<DbTenantMember[]>();
      if (error) throwFromError(error, "读取租户失败");
      return (data ?? []).map((row) => ({
        tenantId: asTenantId(row.tenant_id),
        role: row.role,
      }));
    },
    getActiveTenantId() {
      return activeTenant;
    },
    setActiveTenantId(tenantId) {
      activeTenant = tenantId;
      writeActiveTenant(tenantId);
    },
    async signOut() {
      const { error } = await supabase.auth.signOut();
      if (error) throwFromError(error, "退出失败");
      activeTenant = null;
      writeActiveTenant(null);
    },
    async getMyPermissions() {
      return loadMyPermissions();
    },
    async getMyRoles() {
      const tenantId = requireTenant();
      const uid = (await supabase.auth.getUser()).data.user?.id;
      if (!uid) return [];
      const { data, error } = await supabase
        .from("user_roles")
        .select("roles(slug)")
        .eq("tenant_id", tenantId)
        .eq("user_id", uid);
      if (error) throwFromError(error, "读取角色失败");
      const slugs: RbacRoleSlug[] = [];
      for (const row of data ?? []) {
        const roles = (row as { roles: { slug: string } | { slug: string }[] | null }).roles;
        if (!roles) continue;
        if (Array.isArray(roles)) {
          for (const r of roles) slugs.push(r.slug);
        } else {
          slugs.push(roles.slug);
        }
      }
      return slugs;
    },
    async hasPermission(code) {
      const tenantId = requireTenant();
      const { data, error } = await supabase.rpc("authorize", {
        p_tenant: tenantId,
        p_permission: code,
      });
      if (error) {
        const mine = await loadMyPermissions();
        return mine.includes(code);
      }
      return Boolean(data);
    },
    async listRoles() {
      const tenantId = requireTenant();
      const { data, error } = await supabase
        .from("roles")
        .select("id, tenant_id, slug, display_name, description, is_system")
        .eq("tenant_id", tenantId)
        .order("slug")
        .returns<DbRole[]>();
      if (error) throwFromError(error, "读取角色目录失败");
      return (data ?? []).map(mapRole);
    },
    async listPermissions() {
      const { data, error } = await supabase
        .from("permissions")
        .select("id, code, display_name, description")
        .order("code")
        .returns<DbPermission[]>();
      if (error) throwFromError(error, "读取权限目录失败");
      return (data ?? []).map(mapPermission);
    },
    async listRolePermissionBindings() {
      const tenantId = requireTenant();
      const { data, error } = await supabase
        .from("role_permissions")
        .select("role_id, permission_id, roles!inner(slug, tenant_id), permissions!inner(code)")
        .eq("roles.tenant_id", tenantId)
        .returns<DbRolePermission[]>();
      if (error) throwFromError(error, "读取角色权限绑定失败");
      const out: RolePermissionBinding[] = [];
      for (const row of data ?? []) {
        const roles = row.roles;
        const perms = row.permissions;
        const role = Array.isArray(roles) ? roles[0] : roles;
        const perm = Array.isArray(perms) ? perms[0] : perms;
        if (!role || !perm) continue;
        out.push({
          roleId: row.role_id,
          roleSlug: role.slug,
          permissionId: row.permission_id,
          permissionCode: perm.code as PermissionCode,
        });
      }
      return out;
    },
    async listUserRoles() {
      const tenantId = requireTenant();
      const { data, error } = await supabase.rpc("list_tenant_rbac_members", {
        p_tenant: tenantId,
      });
      if (error) throwFromError(error, "读取用户角色失败");
      return ((data as RpcMemberRow[] | null) ?? []).map(
        (row): UserRoleAssignment => ({
          userId: asUserId(row.user_id),
          email: row.email,
          displayName: row.display_name,
          roleSlugs: (row.role_slugs ?? []) as RbacRoleSlug[],
        }),
      );
    },
    async createRole(input: CreateRoleInput) {
      const tenantId = requireTenant();
      const slug = input.slug.trim().toLowerCase();
      if (!/^[a-z0-9][a-z0-9_-]*$/.test(slug)) {
        throw new Error("slug 仅允许小写字母、数字、-、_");
      }
      const { data, error } = await supabase
        .from("roles")
        .insert({
          tenant_id: tenantId,
          slug,
          display_name: input.displayName.trim(),
          description: input.description?.trim() || null,
          is_system: false,
        })
        .select("id, tenant_id, slug, display_name, description, is_system")
        .single();
      if (error) throwFromError(error, "创建角色失败");
      return mapRole(data as DbRole);
    },
    async updateRole(roleId, input: UpdateRoleInput) {
      const { data, error } = await supabase
        .from("roles")
        .update({
          display_name: input.displayName.trim(),
          description: input.description?.trim() || null,
        })
        .eq("id", roleId)
        .select("id, tenant_id, slug, display_name, description, is_system")
        .single();
      if (error) throwFromError(error, "更新角色失败");
      return mapRole(data as DbRole);
    },
    async deleteRole(roleId) {
      const { error } = await supabase.from("roles").delete().eq("id", roleId);
      if (error) throwFromError(error, "删除角色失败");
    },
    async setRolePermission(roleSlug, permissionCode, enabled) {
      const tenantId = requireTenant();
      const { error } = await supabase.rpc("set_role_permission", {
        p_tenant: tenantId,
        p_role_slug: roleSlug,
        p_permission_code: permissionCode,
        p_enabled: enabled,
      });
      if (error) throwFromError(error, "更新角色权限失败");
    },
    async assignUserRole(userId: UserId, roleSlug: RbacRoleSlug) {
      const tenantId = requireTenant();
      const { error } = await supabase.rpc("assign_user_role", {
        p_tenant: tenantId,
        p_user: userId,
        p_role_slug: roleSlug,
      });
      if (error) throwFromError(error, "分配角色失败");
    },
    async revokeUserRole(userId: UserId, roleSlug: RbacRoleSlug) {
      const tenantId = requireTenant();
      const { error } = await supabase.rpc("revoke_user_role", {
        p_tenant: tenantId,
        p_user: userId,
        p_role_slug: roleSlug,
      });
      if (error) throwFromError(error, "撤销角色失败");
    },
  };
}
