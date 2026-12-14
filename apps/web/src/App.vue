<script setup lang="ts">
import { formatShellBanner } from "@qiming/ui";
import { PRODUCT_SLUG } from "@qiming/shared";

const banner = formatShellBanner("web empty shell");
</script>

<template>
  <div class="shell">
    <header>
      <h1>{{ banner }}</h1>
      <p class="slug">{{ PRODUCT_SLUG }} · Phase-1 scaffold</p>
    </header>
    <main>
      <RouterView />
    </main>
  </div>
</template>

<style>
:root {
  color-scheme: light;
  --ink: #1a1f2e;
  --muted: #5c6578;
  --bg: #f3f0e8;
  --accent: #2f6f5e;
  font-family: "IBM Plex Sans", "Noto Sans SC", sans-serif;
}
body {
  margin: 0;
  background:
    radial-gradient(circle at 10% 0%, #dfece6 0%, transparent 45%),
    radial-gradient(circle at 90% 10%, #e8dfd2 0%, transparent 40%),
    var(--bg);
  color: var(--ink);
  min-height: 100vh;
}
.shell {
  max-width: 720px;
  margin: 0 auto;
  padding: 3rem 1.5rem;
}
header h1 {
  font-size: 2rem;
  letter-spacing: 0.02em;
  margin: 0 0 0.35rem;
}
.slug {
  color: var(--muted);
  margin: 0 0 2rem;
}
a {
  color: var(--accent);
}
</style>
