<script setup lang="ts">
import { computed } from "vue";
import { useRoute, useRouter } from "vue-router";
import { useSession } from "../auth/useSession";

const { session, roles, permissions, hasPermission, isAdmin } = useSession();
const route = useRoute();
const router = useRouter();

const denied = computed(() =>
  typeof route.query.denied === "string" ? route.query.denied : "",
);

const resources = computed(() => [
  {
    id: "workspace",
    title: "工作台入口",
    desc: "已登录用户的默认访问面（user.access）",
    allowed: hasPermission("user.access"),
  },
  {
    id: "permissions",
    title: "权限管理",
    desc: "角色 / 权限目录（仅 perm.manage）",
    allowed: hasPermission("perm.manage"),
    to: "/permissions",
  },
  {
    id: "mcp",
    title: "受控 MCP 工具",
    desc: "Phase-1：仅 allowlist 组件，无任意 shell",
    allowed: hasPermission("user.access"),
  },
]);

function go(path?: string) {
  if (path) void router.push(path);
}
</script>

<template>
  <section class="page">
    <header class="qm-glass head">
      <div>
        <p class="eyebrow">用户访问</p>
        <h2>你好，{{ session?.displayName ?? "访客" }}</h2>
        <p class="desc">按角色可见可操作的资源入口</p>
      </div>
      <div class="meta">
        <span class="pill">角色 {{ roles.join(" / ") || "—" }}</span>
        <span class="pill soft">权限 {{ permissions.join(", ") || "—" }}</span>
      </div>
    </header>

    <p v-if="denied" class="qm-glass notice" role="status">
      当前账号缺少权限 <code>{{ denied }}</code>，已回到用户访问页。
      <template v-if="!isAdmin">请使用管理员账号登录以进入权限管理。</template>
    </p>

    <div class="cards">
      <article
        v-for="item in resources"
        :key="item.id"
        class="qm-glass card"
        :class="{ locked: !item.allowed }"
      >
        <h3>{{ item.title }}</h3>
        <p>{{ item.desc }}</p>
        <button
          v-if="item.to && item.allowed"
          type="button"
          class="qm-btn"
          @click="go(item.to)"
        >
          打开
        </button>
        <span v-else-if="!item.allowed" class="lock">不可见 / 不可操作</span>
        <span v-else class="ok">已授权</span>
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
  padding: 20px 22px;
  flex-wrap: wrap;
  align-items: flex-start;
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
  letter-spacing: 0.08em;
  font-weight: 600;
}

.desc {
  margin: 8px 0 0;
  color: var(--qm-muted);
  font-size: 14px;
}

.meta {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  justify-content: flex-end;
}

.pill {
  display: inline-block;
  padding: 6px 12px;
  border-radius: 999px;
  background: rgba(107, 203, 158, 0.22);
  border: 1px solid rgba(126, 154, 107, 0.35);
  color: var(--qm-dai);
  font-size: 12px;
}

.pill.soft {
  background: rgba(247, 243, 236, 0.55);
  border-color: var(--qm-gold-soft);
  color: var(--qm-ink-soft);
}

.notice {
  padding: 14px 16px;
  color: var(--qm-ink-soft);
  font-size: 14px;
}

.notice code {
  color: var(--qm-cinnabar);
}

.cards {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 14px;
}

.card {
  padding: 18px 18px 16px;
  display: grid;
  gap: 10px;
  align-content: start;
  min-height: 160px;
}

.card.locked {
  opacity: 0.55;
}

h3 {
  margin: 0;
  font-family: var(--qm-font-serif);
  font-size: 18px;
  letter-spacing: 0.06em;
}

.card p {
  margin: 0;
  color: var(--qm-muted);
  font-size: 13px;
  line-height: 1.5;
}

.lock,
.ok {
  font-size: 12px;
  letter-spacing: 0.06em;
  color: var(--qm-muted);
}

.ok {
  color: var(--qm-dai);
}

@media (max-width: 900px) {
  .cards {
    grid-template-columns: 1fr;
  }
}
</style>
