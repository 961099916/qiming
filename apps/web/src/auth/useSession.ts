import type { AuthSession } from "@qiming/auth";
import type { PermissionCode, RbacRoleSlug } from "@qiming/shared";
import { computed, ref } from "vue";
import { authClient } from "./client";

const session = ref<AuthSession | null>(null);
const permissions = ref<PermissionCode[]>([]);
const roles = ref<RbacRoleSlug[]>([]);
const ready = ref(false);
const loading = ref(false);

async function refresh(): Promise<void> {
  loading.value = true;
  try {
    const next = await authClient.getSession();
    session.value = next;
    if (next) {
      permissions.value = await authClient.getMyPermissions();
      roles.value = await authClient.getMyRoles();
    } else {
      permissions.value = [];
      roles.value = [];
    }
  } finally {
    loading.value = false;
    ready.value = true;
  }
}

async function signIn(email: string, password: string): Promise<void> {
  loading.value = true;
  try {
    session.value = await authClient.signIn({ email, password });
    permissions.value = await authClient.getMyPermissions();
    roles.value = await authClient.getMyRoles();
  } finally {
    loading.value = false;
    ready.value = true;
  }
}

async function signOut(): Promise<void> {
  await authClient.signOut();
  session.value = null;
  permissions.value = [];
  roles.value = [];
}

function hasPermission(code: PermissionCode): boolean {
  return permissions.value.includes(code);
}

const isAuthenticated = computed(() => session.value !== null);
const isAdmin = computed(() => hasPermission("perm.manage"));

let bootstrapped = false;

async function ensureBootstrapped(): Promise<void> {
  if (bootstrapped) return;
  bootstrapped = true;
  await refresh();
}

export function useSession() {
  void ensureBootstrapped();
  return {
    session,
    permissions,
    roles,
    ready,
    loading,
    isAuthenticated,
    isAdmin,
    refresh,
    signIn,
    signOut,
    hasPermission,
    authClient,
  };
}
