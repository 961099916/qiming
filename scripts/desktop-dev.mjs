#!/usr/bin/env node
/**
 * Phase-1 desktop empty-shell dev: Vite renderer + esbuild main/preload + Electron.
 */
import { spawn } from "node:child_process";
import * as esbuild from "esbuild";
import * as path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const desktopRoot = path.resolve(__dirname, "../apps/desktop");

async function bundleElectron() {
  const common = {
    bundle: true,
    platform: "node",
    format: "cjs",
    target: "node20",
    external: ["electron"],
    sourcemap: true,
  };
  await Promise.all([
    esbuild.build({
      ...common,
      entryPoints: [path.join(desktopRoot, "src/main/index.ts")],
      outfile: path.join(desktopRoot, "dist-electron/main/index.js"),
    }),
    esbuild.build({
      ...common,
      entryPoints: [path.join(desktopRoot, "src/preload/index.ts")],
      outfile: path.join(desktopRoot, "dist-electron/preload/index.js"),
    }),
  ]);
}

await bundleElectron();

const vite = spawn("pnpm", ["exec", "vite", "--config", "vite.config.ts"], {
  cwd: desktopRoot,
  stdio: "inherit",
  shell: process.platform === "win32",
});

await new Promise((r) => setTimeout(r, 1200));

const electronBin = path.join(
  desktopRoot,
  "node_modules/electron/cli.js",
);
const electron = spawn(
  process.execPath,
  [electronBin, path.join(desktopRoot, "dist-electron/main/index.js")],
  {
    cwd: desktopRoot,
    stdio: "inherit",
    env: {
      ...process.env,
      QIMING_DESKTOP_DEV_URL: "http://127.0.0.1:5174",
    },
  },
);

function shutdown() {
  vite.kill("SIGTERM");
  electron.kill("SIGTERM");
  process.exit(0);
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);

electron.on("exit", () => {
  vite.kill("SIGTERM");
  process.exit(0);
});
