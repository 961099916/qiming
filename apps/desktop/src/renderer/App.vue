<script setup lang="ts">
import { formatShellBanner } from "@qiming/ui";
import { onMounted, ref } from "vue";

const banner = formatShellBanner("desktop empty shell");
const echoOut = ref("");
const trellis = ref("…");
const updater = ref("…");

onMounted(async () => {
  if (!window.qiming) {
    trellis.value = "preload missing";
    return;
  }
  const info = await window.qiming.trellisInfo();
  trellis.value = info.hasTrellis
    ? `Trellis detected at ${info.root}`
    : `No .trellis under ${info.root}`;
  const u = await window.qiming.getUpdaterStatus();
  updater.value = `updater stub · channel=${u.channel}`;
});

async function runEcho() {
  const result = await window.qiming.invokeEcho("hello from 启明");
  echoOut.value = JSON.stringify(result);
}
</script>

<template>
  <div class="shell">
    <h1>{{ banner }}</h1>
    <p>Controlled MCP only — example-echo tool via main-process broker.</p>
    <button type="button" @click="runEcho">Invoke example-echo</button>
    <pre v-if="echoOut">{{ echoOut }}</pre>
    <p>{{ trellis }}</p>
    <p>{{ updater }}</p>
  </div>
</template>

<style>
:root {
  font-family: "IBM Plex Sans", "Noto Sans SC", sans-serif;
  color: #1a1f2e;
  background: #f3f0e8;
}
.shell {
  padding: 2rem;
  max-width: 40rem;
}
button {
  background: #2f6f5e;
  color: #fff;
  border: 0;
  padding: 0.55rem 0.9rem;
  cursor: pointer;
}
pre {
  background: #e8efe9;
  padding: 0.75rem;
}
</style>
