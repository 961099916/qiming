<script setup lang="ts">
import type { RbacPermission, RbacRole, UserRoleAssignment } from "@qiming/shared";
import { onMounted, ref } from "vue";
import { useSession } from "../auth/useSession";

const { authClient, session, roles } = useSession();
const catalogRoles = ref<RbacRole[]>([]);
const catalogPermissions = ref<RbacPermission[]>([]);
const assignments = ref<UserRoleAssignment[]>([]);
const error = ref("");
const loading = ref(true);

onMounted(async () => {
  try {
    catalogRoles.value = await authClient.listRoles();
    catalogPermissions.value = await authClient.listPermissions();
    assignments.value = await authClient.listUserRoles();
  } catch (e) {
    error.value = e instanceof Error ? e.message : "加载失败";
  } finally {
    loading.value = false;
  }
});
</script>

<template>
  <section class="page">
    <header class="qm-glass head">
      <div>
        <p class="eyebrow">仅管理员 · perm.manage</p>
        <h2>权限管理</h2>
        <p class="desc">经典 RBAC：User → Role → Permission（租户维度）</p>
      </div>
      <div class="who">
        <span>{{ session?.displayName ?? session?.email }}</span>
        <span class="pill">{{ roles.join(", ") || "—" }}</span>
      </div>
    </header>

    <p v-if="loading" class="muted">加载中…</p>
    <p v-else-if="error" class="error">{{ error }}</p>

    <div v-else class="grid">
      <article class="qm-glass panel">
        <h3>角色</h3>
        <ul>
          <li v-for="role in catalogRoles" :key="role.id">
            <strong>{{ role.displayName }}</strong>
            <code>{{ role.slug }}</code>
            <span>{{ role.description }}</span>
          </li>
        </ul>
      </article>

      <article class="qm-glass panel">
        <h3>权限</h3>
        <ul>
          <li v-for="perm in catalogPermissions" :key="perm.id">
            <strong>{{ perm.displayName }}</strong>
            <code>{{ perm.code }}</code>
            <span>{{ perm.description }}</span>
          </li>
        </ul>
      </article>

      <article class="qm-glass panel wide">
        <h3>用户 · 角色绑定</h3>
        <table>
          <thead>
            <tr>
              <th>用户</th>
              <th>邮箱</th>
              <th>角色</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="row in assignments" :key="row.userId">
              <td>{{ row.displayName }}</td>
              <td>{{ row.email }}</td>
              <td>
                <span v-for="slug in row.roleSlugs" :key="slug" class="pill">{{ slug }}</span>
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
  margin-right: 6px;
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

h3 {
  margin: 0 0 12px;
  font-family: var(--qm-font-serif);
  font-size: 18px;
  letter-spacing: 0.08em;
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

@media (max-width: 720px) {
  .grid {
    grid-template-columns: 1fr;
  }
}
</style>
