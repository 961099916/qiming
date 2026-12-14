#!/usr/bin/env node
import * as esbuild from "esbuild";
import * as path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const desktopRoot = path.resolve(__dirname, "../apps/desktop");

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

console.log("desktop electron bundles written to dist-electron/");
