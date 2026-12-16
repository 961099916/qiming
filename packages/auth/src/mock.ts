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

const DEMO_TENANT_ID = asTenantId("11111111-1111-1111-1111-111111111111");

const DEMO_PERMISSIONS: RbacPermission[] = [
  {
    id: "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaa0001",
    code: "perm.manage",
    displayName: "权限管理",
    description: "管理角色与权限绑定；进入权限管理页",
  },
  {
    id: "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaa0002",
    code: "user.access",
    displayName: "用户访问",
    description: "进入用户访问入口与可用资源",
  },
];

interface MutableRole extends RbacRole {
  isSystem: boolean;
}

let rolesState: MutableRole[] = [
  {
    id: "bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbb0001",
    tenantId: DEMO_TENANT_ID,
    slug: "admin",
    displayName: "管理员",
    description: "可管理角色/权限，也可访问用户资源",
    isSystem: true,
  },
  {
    id: "bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbb0002",
    tenantId: DEMO_TENANT_ID,
    slug: "member",
    displayName: "成员",
    description: "可访问用户资源，不可进权限管理",
    isSystem: false,
  },
];

/** roleId -> permissionIds */
let bindingsState = new Map<string, Set<string>>([
  ["bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbb0001", new Set(["aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaa0001", "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaa0002"])],
  ["bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbb0002", new Set(["aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaa0002"])],
]);

interface DemoUser {
  userId: UserId;
  email: string;
  password: string;
  displayName: string;
  tenantRole: TenantRole;
  roleIds: string[];
}

let usersState: DemoUser[] = [
  {
    userId: asUserId("22222222-2222-2222-2222-222222222201"),
    email: "admin@qiming.local",
    password: "admin123",
    displayName: "启明管理员",
    tenantRole: "admin",
    roleIds: ["bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbb0001"],
  },
  {
    userId: asUserId("22222222-2222-2222-2222-222222222202"),
    email: "member@qiming.local",
    password: "member123",
    displayName: "启明成员",
    tenantRole: "member",
    roleIds: ["bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbb0002"],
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

function permissionCodesForUser(user: DemoUser): PermissionCode[] {
  const codes = new Set<PermissionCode>();
  for (const roleId of user.roleIds) {
    const perms = bindingsState.get(roleId);
    if (!perms) continue;
    for (const pid of perms) {
      const p = DEMO_PERMISSIONS.find((x) => x.id === pid);
      if (p) codes.add(p.code);
    }
  }
  return [...codes];
}

function roleSlugsForUser(user: DemoUser): RbacRoleSlug[] {
  return user.roleIds
    .map((id) => rolesState.find((r) => r.id === id)?.slug)
    .filter((s): s is RbacRoleSlug => Boolean(s));
}

/**
 * Unsafe local demo client. Only enable with explicit VITE_AUTH_MODE=mock.
 */
export function createMockAuthClient(
  config: AuthClientConfig = { supabaseUrl: "", supabaseAnonKey: "" },
): AuthClient {
  const storageKey = config.storageKey ?? "qiming.auth.mock.session";
  let stored = readStorage(storageKey);
  let activeTenant: TenantId | null = stored?.activeTenantId ?? DEMO_TENANT_ID;

  const requireUser = (): DemoUser => {
    if (!stored) throw new Error("未登录");
    const user = usersState.find((u) => u.userId === stored!.userId);
    if (!user) throw new Error("会话无效，请重新登录");
    return user;
  };

  const requireManage = (): DemoUser => {
    const user = requireUser();
    if (!permissionCodesForUser(user).includes("perm.manage")) {
      throw new Error("缺少 perm.manage");
    }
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
      const user = usersState.find(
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
      return permissionCodesForUser(requireUser());
    },
    async getMyRoles() {
      return roleSlugsForUser(requireUser());
    },
    async hasPermission(code) {
      return permissionCodesForUser(requireUser()).includes(code);
    },
    async listRoles() {
      requireUser();
      return rolesState.map((r) => ({ ...r }));
    },
    async listPermissions() {
      requireUser();
      return DEMO_PERMISSIONS.map((p) => ({ ...p }));
    },
    async listRolePermissionBindings() {
      requireUser();
      const out: RolePermissionBinding[] = [];
      for (const role of rolesState) {
        const set = bindingsState.get(role.id) ?? new Set();
        for (const pid of set) {
          const perm = DEMO_PERMISSIONS.find((p) => p.id === pid);
          if (!perm) continue;
          out.push({
            roleId: role.id,
            roleSlug: role.slug,
            permissionId: perm.id,
            permissionCode: perm.code,
          });
        }
      }
      return out;
    },
    async listUserRoles() {
      requireUser();
      return usersState.map(
        (u): UserRoleAssignment => ({
          userId: u.userId,
          email: u.email,
          displayName: u.displayName,
          roleSlugs: roleSlugsForUser(u),
        }),
      );
    },
    async createRole(input: CreateRoleInput) {
      requireManage();
      const slug = input.slug.trim().toLowerCase();
      if (!slug) throw new Error("slug 不能为空");
      if (rolesState.some((r) => r.slug === slug)) throw new Error("角色 slug 已存在");
      const role: MutableRole = {
        id: `role-${crypto.randomUUID()}`,
        tenantId: DEMO_TENANT_ID,
        slug,
        displayName: input.displayName.trim(),
        description: input.description?.trim() || undefined,
        isSystem: false,
      };
      rolesState = [...rolesState, role];
      bindingsState.set(role.id, new Set());
      return { ...role };
    },
    async updateRole(roleId, input: UpdateRoleInput) {
      requireManage();
      const idx = rolesState.findIndex((r) => r.id === roleId);
      if (idx < 0) throw new Error("角色不存在");
      const next = {
        ...rolesState[idx],
        displayName: input.displayName.trim(),
        description: input.description?.trim() || undefined,
      };
      rolesState = rolesState.map((r, i) => (i === idx ? next : r));
      return { ...next };
    },
    async deleteRole(roleId) {
      requireManage();
      const role = rolesState.find((r) => r.id === roleId);
      if (!role) throw new Error("角色不存在");
      if (role.isSystem) throw new Error("不能删除系统角色");
      rolesState = rolesState.filter((r) => r.id !== roleId);
      bindingsState.delete(roleId);
      usersState = usersState.map((u) => ({
        ...u,
        roleIds: u.roleIds.filter((id) => id !== roleId),
      }));
    },
    async setRolePermission(roleSlug, permissionCode, enabled) {
      requireManage();
      const role = rolesState.find((r) => r.slug === roleSlug);
      const perm = DEMO_PERMISSIONS.find((p) => p.code === permissionCode);
      if (!role || !perm) throw new Error("角色或权限不存在");
      const set = new Set(bindingsState.get(role.id) ?? []);
      if (enabled) set.add(perm.id);
      else set.delete(perm.id);
      bindingsState.set(role.id, set);
    },
    async assignUserRole(userId, roleSlug) {
      requireManage();
      const user = usersState.find((u) => u.userId === userId);
      const role = rolesState.find((r) => r.slug === roleSlug);
      if (!user || !role) throw new Error("用户或角色不存在");
      if (!user.roleIds.includes(role.id)) {
        user.roleIds = [...user.roleIds, role.id];
      }
    },
    async revokeUserRole(userId, roleSlug) {
      requireManage();
      const user = usersState.find((u) => u.userId === userId);
      const role = rolesState.find((r) => r.slug === roleSlug);
      if (!user || !role) throw new Error("用户或角色不存在");
      user.roleIds = user.roleIds.filter((id) => id !== role.id);
    },
  };
}

/** Demo accounts for UI hints (mock mode only). */
export const MOCK_DEMO_ACCOUNTS = [
  { email: "admin@qiming.local", password: "admin123", role: "admin" as const },
  { email: "member@qiming.local", password: "member123", role: "member" as const },
] as const;

export type { AuthSession };
