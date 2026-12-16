<script setup lang="ts">
import type {
  PermissionCode,
  RbacPermission,
  RbacRole,
  RbacRoleSlug,
  RolePermissionBinding,
  UserRoleAssignment,
} from "@qiming/shared";
import { computed, onMounted, ref } from "vue";
import { useSession } from "../auth/useSession";

const { authClient, session, roles } = useSession();
const catalogRoles = ref<RbacRole[]>([]);
const catalogPermissions = ref<RbacPermission[]>([]);
const bindings = ref<RolePermissionBinding[]>([]);
const assignments = ref<UserRoleAssignment[]>([]);
const error = ref("");
const notice = ref("");
const loading = ref(true);
const busy = ref(false);

const newSlug = ref("");
const newDisplayName = ref("");
const newDescription = ref("");
const editingId = ref<string | null>(null);
const editDisplayName = ref("");
const editDescription = ref("");

const bindingSet = computed(() => {
  const set = new Set<string>();
  for (const b of bindings.value) {
    set.add(`${b.roleSlug}::${b.permissionCode}`);
  }
  return set;
});

function isBound(roleSlug: string, code: PermissionCode): boolean {
  return bindingSet.value.has(`${roleSlug}::${code}`);
}

async function reload() {
  catalogRoles.value = await authClient.listRoles();
  catalogPermissions.value = await authClient.listPermissions();
  bindings.value = await authClient.listRolePermissionBindings();
  assignments.value = await authClient.listUserRoles();
}

async function withBusy(fn: () => Promise<void>) {
  error.value = "";
  notice.value = "";
  busy.value = true;
  try {
    await fn();
    await reload();
  } catch (e) {
    error.value = e instanceof Error ? e.message : "操作失败";
  } finally {
    busy.value = false;
  }
}

onMounted(async () => {
  try {
    await reload();
  } catch (e) {
    error.value = e instanceof Error ? e.message : "加载失败";
  } finally {
    loading.value = false;
  }
});

async function onCreateRole() {
  await withBusy(async () => {
    await authClient.createRole({
      slug: newSlug.value,
      displayName: newDisplayName.value,
      description: newDescription.value,
    });
    newSlug.value = "";
    newDisplayName.value = "";
    newDescription.value = "";
    notice.value = "角色已创建";
  });
}

function startEdit(role: RbacRole) {
  editingId.value = role.id;
  editDisplayName.value = role.displayName;
  editDescription.value = role.description ?? "";
}

async function onSaveRole(roleId: string) {
  await withBusy(async () => {
    await authClient.updateRole(roleId, {
      displayName: editDisplayName.value,
      description: editDescription.value,
    });
    editingId.value = null;
    notice.value = "角色已更新";
  });
}

async function onDeleteRole(role: RbacRole) {
  if (role.isSystem) {
    error.value = "不能删除系统角色";
    return;
  }
  if (!confirm(`确认删除角色 ${role.slug}？`)) return;
  await withBusy(async () => {
    await authClient.deleteRole(role.id);
    notice.value = "角色已删除";
  });
}

async function onTogglePermission(role: RbacRole, perm: RbacPermission, enabled: boolean) {
  await withBusy(async () => {
    await authClient.setRolePermission(role.slug, perm.code, enabled);
    notice.value = enabled ? "已绑定权限" : "已解绑权限";
  });
}

async function onToggleUserRole(user: UserRoleAssignment, roleSlug: RbacRoleSlug, enabled: boolean) {
  await withBusy(async () => {
    if (enabled) await authClient.assignUserRole(user.userId, roleSlug);
    else await authClient.revokeUserRole(user.userId, roleSlug);
    notice.value = enabled ? "已分配角色" : "已撤销角色";
  });
}
</script>

<template>
  <section class="page">
    <header class="qm-glass head">
      <div>
        <p class="eyebrow">仅管理员 · perm.manage</p>
        <h2>权限管理</h2>
        <p class="desc">经典 RBAC：User → Role → Permission（租户维度，真实 RLS / RPC）</p>
      </div>
      <div class="who">
        <span>{{ session?.displayName ?? session?.email }}</span>
        <span class="pill">{{ roles.join(", ") || "—" }}</span>
      </div>
    </header>

    <p v-if="loading" class="muted">加载中…</p>
    <p v-else-if="error" class="error" role="alert">{{ error }}</p>
    <p v-if="notice" class="ok" role="status">{{ notice }}</p>

    <div v-if="!loading" class="grid">
      <article class="qm-glass panel">
        <h3>角色</h3>
        <ul>
          <li v-for="role in catalogRoles" :key="role.id">
            <template v-if="editingId === role.id">
              <input v-model="editDisplayName" class="qm-input" placeholder="显示名" />
              <input v-model="editDescription" class="qm-input" placeholder="描述" />
              <div class="row-actions">
                <button type="button" class="qm-btn" :disabled="busy" @click="onSaveRole(role.id)">保存</button>
                <button type="button" class="qm-btn qm-btn-ghost" :disabled="busy" @click="editingId = null">取消</button>
              </div>
            </template>
            <template v-else>
              <strong>{{ role.displayName }}</strong>
              <code>{{ role.slug }}</code>
              <span>{{ role.description }}</span>
              <div class="row-actions">
                <button type="button" class="qm-btn qm-btn-ghost" :disabled="busy" @click="startEdit(role)">编辑</button>
                <button
                  type="button"
                  class="qm-btn qm-btn-ghost danger"
                  :disabled="busy || role.isSystem"
                  @click="onDeleteRole(role)"
                >
                  {{ role.isSystem ? "系统角色" : "删除" }}
                </button>
              </div>
            </template>
          </li>
        </ul>

        <form class="create" @submit.prevent="onCreateRole">
          <h4>新建角色</h4>
          <input v-model="newSlug" class="qm-input" placeholder="slug（如 editor）" required />
          <input v-model="newDisplayName" class="qm-input" placeholder="显示名" required />
          <input v-model="newDescription" class="qm-input" placeholder="描述（可选）" />
          <button class="qm-btn" type="submit" :disabled="busy">创建</button>
        </form>
      </article>

      <article class="qm-glass panel">
        <h3>权限（种子只读）</h3>
        <ul>
          <li v-for="perm in catalogPermissions" :key="perm.id">
            <strong>{{ perm.displayName }}</strong>
            <code>{{ perm.code }}</code>
            <span>{{ perm.description }}</span>
          </li>
        </ul>
      </article>

      <article class="qm-glass panel wide">
        <h3>角色 ↔ 权限</h3>
        <table>
          <thead>
            <tr>
              <th>角色</th>
              <th v-for="perm in catalogPermissions" :key="perm.id">{{ perm.code }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="role in catalogRoles" :key="role.id">
              <td>{{ role.slug }}</td>
              <td v-for="perm in catalogPermissions" :key="perm.id">
                <input
                  type="checkbox"
                  :checked="isBound(role.slug, perm.code)"
                  :disabled="busy"
                  @change="onTogglePermission(role, perm, ($event.target as HTMLInputElement).checked)"
                />
              </td>
            </tr>
          </tbody>
        </table>
      </article>

      <article class="qm-glass panel wide">
        <h3>用户 ↔ 角色</h3>
        <table>
          <thead>
            <tr>
              <th>用户</th>
              <th>邮箱</th>
              <th v-for="role in catalogRoles" :key="role.id">{{ role.slug }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="row in assignments" :key="row.userId">
              <td>{{ row.displayName }}</td>
              <td>{{ row.email }}</td>
              <td v-for="role in catalogRoles" :key="role.id">
                <input
                  type="checkbox"
                  :checked="row.roleSlugs.includes(role.slug)"
                  :disabled="busy"
                  @change="onToggleUserRole(row, role.slug, ($event.target as HTMLInputElement).checked)"
                />
              </td>
            </tr>
          </tbody>
        </table>
      </article>
    </div>
  </section>
</template>

<style scoped>
.page {
  display: grid;
  gap: 18px;
}

.head {
  display: flex;
  justify-content: space-between;
  gap: 16px;
  align-items: flex-start;
  padding: 20px 22px;
  flex-wrap: wrap;
}

.eyebrow {
  margin: 0 0 6px;
  color: var(--qm-tea);
  font-size: 12px;
  letter-spacing: 0.12em;
}

h2 {
  margin: 0;
  font-family: var(--qm-font-serif);
  font-size: 26px;
  letter-spacing: 0.1em;
  font-weight: 600;
}

.desc {
  margin: 8px 0 0;
  color: var(--qm-muted);
  font-size: 14px;
}

.who {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 8px;
  color: var(--qm-ink-soft);
  font-size: 13px;
}

.pill {
  display: inline-block;
  padding: 4px 10px;
  border-radius: 999px;
  background: rgba(107, 203, 158, 0.2);
  border: 1px solid rgba(126, 154, 107, 0.35);
  color: var(--qm-dai);
  font-size: 12px;
}

.grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 16px;
}

.panel {
  padding: 18px 20px;
}

.panel.wide {
  grid-column: 1 / -1;
}

h3,
h4 {
  margin: 0 0 12px;
  font-family: var(--qm-font-serif);
  font-size: 18px;
  letter-spacing: 0.08em;
}

h4 {
  font-size: 15px;
  margin-top: 16px;
}

ul {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  gap: 12px;
}

li {
  display: grid;
  gap: 4px;
  padding-bottom: 10px;
  border-bottom: 1px solid rgba(201, 169, 110, 0.2);
}

li span {
  color: var(--qm-muted);
  font-size: 13px;
}

code {
  width: fit-content;
  font-size: 12px;
  color: var(--qm-dai);
  background: rgba(247, 243, 236, 0.7);
  padding: 2px 8px;
  border-radius: 6px;
}

.row-actions {
  display: flex;
  gap: 8px;
  margin-top: 6px;
  flex-wrap: wrap;
}

.create {
  display: grid;
  gap: 8px;
  margin-top: 8px;
}

table {
  width: 100%;
  border-collapse: collapse;
  font-size: 14px;
}

th,
td {
  text-align: left;
  padding: 10px 8px;
  border-bottom: 1px solid rgba(201, 169, 110, 0.22);
}

th {
  color: var(--qm-muted);
  font-weight: 500;
  font-size: 12px;
  letter-spacing: 0.06em;
}

.muted {
  color: var(--qm-muted);
}

.error {
  color: var(--qm-cinnabar);
}

.ok {
  color: var(--qm-dai);
  font-size: 14px;
}

.danger {
  color: var(--qm-cinnabar);
}

@media (max-width: 720px) {
  .grid {
    grid-template-columns: 1fr;
  }
}
</style>
