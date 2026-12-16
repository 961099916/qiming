<script setup lang="ts">
import { MOCK_DEMO_ACCOUNTS } from "@qiming/auth";
import { PRODUCT_DISPLAY_NAME } from "@qiming/shared";
import { computed, ref } from "vue";
import { useRoute, useRouter } from "vue-router";
import { useSession } from "../auth/useSession";

const email = ref("");
const password = ref("");
const error = ref("");
const { signIn, loading, authClient } = useSession();
const router = useRouter();
const route = useRoute();

const isMock = computed(() => authClient.mode === "mock");

if (isMock.value) {
  email.value = MOCK_DEMO_ACCOUNTS[0].email;
  password.value = MOCK_DEMO_ACCOUNTS[0].password;
}

async function onSubmit() {
  error.value = "";
  try {
    await signIn(email.value, password.value);
    const redirect = typeof route.query.redirect === "string" ? route.query.redirect : "/access";
    await router.replace(redirect);
  } catch (e) {
    error.value = e instanceof Error ? e.message : "登录失败";
  }
}

function fillDemo(account: (typeof MOCK_DEMO_ACCOUNTS)[number]) {
  email.value = account.email;
  password.value = account.password;
  error.value = "";
}
</script>

<template>
  <div class="login-layout">
    <section class="qm-glass login-card">
      <div class="brand-row">
        <div class="qm-seal">明</div>
        <div>
          <h1>{{ PRODUCT_DISPLAY_NAME }}</h1>
          <p class="sub">登录 · Auth mode: {{ authClient.mode }}</p>
        </div>
      </div>

      <form class="form" @submit.prevent="onSubmit">
        <label class="qm-label" for="email">邮箱</label>
        <input id="email" v-model="email" class="qm-input" type="email" autocomplete="username" required />

        <label class="qm-label" for="password">密码</label>
        <input
          id="password"
          v-model="password"
          class="qm-input"
          type="password"
          autocomplete="current-password"
          required
        />

        <p v-if="error" class="error" role="alert">{{ error }}</p>

        <button class="qm-btn submit" type="submit" :disabled="loading">
          {{ loading ? "登录中…" : "进入启明" }}
        </button>
      </form>

      <div v-if="isMock" class="demos">
        <p class="hint">演示账号（VITE_AUTH_MODE=mock · 不安全，仅本地）</p>
        <div class="demo-row">
          <button
            v-for="account in MOCK_DEMO_ACCOUNTS"
            :key="account.email"
            type="button"
            class="qm-btn qm-btn-ghost"
            @click="fillDemo(account)"
          >
            {{ account.role }}
          </button>
        </div>
      </div>
      <p v-else class="hint supabase-hint">
        使用 Supabase Auth 账号登录。本地种子：admin@qiming.local / admin123（见 docs/rbac-auth.md）
      </p>
    </section>
  </div>
</template>

<style scoped>
.login-layout {
  display: grid;
  place-items: center;
  min-height: calc(100vh - 120px);
  padding: 24px 16px;
}

.login-card {
  width: min(420px, 100%);
  padding: 28px 28px 24px;
}

.brand-row {
  display: flex;
  align-items: center;
  gap: 14px;
  margin-bottom: 24px;
}

h1 {
  margin: 0;
  font-family: var(--qm-font-serif);
  font-size: 28px;
  font-weight: 600;
  letter-spacing: 0.14em;
}

.sub {
  margin: 4px 0 0;
  color: var(--qm-muted);
  font-size: 13px;
  letter-spacing: 0.06em;
}

.form {
  display: grid;
  gap: 8px;
}

.qm-label {
  margin-top: 8px;
}

.submit {
  margin-top: 16px;
  width: 100%;
}

.error {
  margin: 8px 0 0;
  color: var(--qm-cinnabar);
  font-size: 13px;
}

.demos {
  margin-top: 22px;
  padding-top: 16px;
  border-top: 1px solid rgba(201, 169, 110, 0.28);
}

.hint {
  margin: 0 0 10px;
  color: var(--qm-muted);
  font-size: 12px;
  letter-spacing: 0.08em;
}

.supabase-hint {
  margin-top: 18px;
  line-height: 1.5;
}

.demo-row {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}
</style>
