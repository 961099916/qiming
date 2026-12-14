<script setup lang="ts">
import { PRODUCT_DISPLAY_NAME, PRODUCT_SLUG } from "@qiming/shared";
import { computed } from "vue";
import { useRoute, useRouter } from "vue-router";
import { useSession } from "./auth/useSession";

const route = useRoute();
const router = useRouter();
const { session, isAuthenticated, isAdmin, signOut, ready } = useSession();

const showChrome = computed(() => route.name !== "login");

async function onSignOut() {
  await signOut();
  await router.push({ name: "login" });
}
</script>

<template>
  <div class="qm-page">
    <div class="qm-mountains" aria-hidden="true" />
    <div class="shell">
      <header v-if="showChrome" class="qm-glass topbar">
        <div class="brand">
          <div class="qm-seal">明</div>
          <div>
            <h1>{{ PRODUCT_DISPLAY_NAME }}</h1>
            <p class="slug">{{ PRODUCT_SLUG }} · RBAC demo</p>
          </div>
        </div>

        <nav class="nav" aria-label="主导航">
          <RouterLink to="/access">用户访问</RouterLink>
          <RouterLink v-if="isAdmin" to="/permissions">权限管理</RouterLink>
        </nav>

        <div class="session">
          <template v-if="ready && isAuthenticated">
            <span class="who">{{ session?.displayName ?? session?.email }}</span>
            <button type="button" class="qm-btn qm-btn-ghost" @click="onSignOut">退出</button>
          </template>
          <RouterLink v-else-if="ready" class="qm-btn" to="/login">登录</RouterLink>
        </div>
      </header>

      <main>
        <RouterView />
      </main>
    </div>
  </div>
</template>

<style>
@import "@qiming/ui/neo-chinese-glass.css";

* {
  box-sizing: border-box;
}

html,
body {
  margin: 0;
  min-height: 100%;
}

#app {
  min-height: 100vh;
}

.shell {
  position: relative;
  z-index: 1;
  max-width: 1080px;
  margin: 0 auto;
  padding: 28px 20px 64px;
}

.topbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 10px 14px;
  margin-bottom: 28px;
  flex-wrap: wrap;
}

.brand {
  display: flex;
  align-items: center;
  gap: 12px;
}

.brand h1 {
  margin: 0;
  font-family: var(--qm-font-serif);
  font-size: 22px;
  font-weight: 600;
  letter-spacing: 0.14em;
}

.slug {
  margin: 2px 0 0;
  color: var(--qm-muted);
  font-size: 12px;
  letter-spacing: 0.08em;
}

.nav {
  display: flex;
  gap: 6px;
  align-items: center;
}

.nav a {
  text-decoration: none;
  color: var(--qm-ink-soft);
  font-size: 13px;
  padding: 8px 14px;
  border-radius: 999px;
  transition: background 0.2s, color 0.2s;
}

.nav a.router-link-active,
.nav a:hover {
  background: var(--qm-glass-strong);
  color: var(--qm-dai);
}

.session {
  display: flex;
  align-items: center;
  gap: 10px;
}

.who {
  font-size: 13px;
  color: var(--qm-ink-soft);
}

main {
  min-height: 40vh;
}

a {
  color: var(--qm-dai);
}
</style>
