<script setup lang="ts">
import { createAuthClientStub } from "@qiming/auth";
import { onMounted, ref } from "vue";

const sessionLabel = ref("checking…");

onMounted(async () => {
  const auth = createAuthClientStub({
    supabaseUrl: import.meta.env.VITE_SUPABASE_URL || "",
    supabaseAnonKey: import.meta.env.VITE_SUPABASE_ANON_KEY || "",
  });
  const session = await auth.getSession();
  sessionLabel.value = session ? `signed in as ${session.userId}` : "signed out (auth stub)";
});
</script>

<template>
  <section>
    <p>
      Multi-tenant auth skeleton: <strong>{{ sessionLabel }}</strong>
    </p>
    <p>
      Phase-1 sandbox uses <strong>controlled MCP tools only</strong> — no arbitrary local shell
      or code execution.
    </p>
  </section>
</template>
