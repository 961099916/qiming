import { app, BrowserWindow, ipcMain } from "electron";
import * as fs from "node:fs";
import * as path from "node:path";
import { describeTrellisProject } from "@qiming/trellis-bridge";
import { PRODUCT_SLUG } from "@qiming/shared";
import { createDesktopToolBroker, rejectShell } from "./tool-broker";

const broker = createDesktopToolBroker();

function createWindow(): void {
  const win = new BrowserWindow({
    width: 1100,
    height: 720,
    title: "启明",
    webPreferences: {
      preload: path.join(__dirname, "../preload/index.js"), // dist-electron/preload
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  const devUrl = process.env.QIMING_DESKTOP_DEV_URL;
  if (devUrl) {
    void win.loadURL(devUrl);
  } else {
    void win.loadFile(path.join(__dirname, "../../dist/renderer/index.html"));
  }
}

app.whenReady().then(() => {
  ipcMain.handle("qiming:invoke-echo", async (_evt, message: string) => {
    rejectShell(null);
    return broker.invoke("example-echo", "echo", { message });
  });

  ipcMain.handle("qiming:trellis-info", async () => {
    const root = process.cwd();
    const trellisDir = path.join(root, ".trellis");
    return describeTrellisProject({
      root,
      hasTrellisDir: fs.existsSync(trellisDir),
      hasWorkflow: fs.existsSync(path.join(trellisDir, "workflow.md")),
      hasConfig: fs.existsSync(path.join(trellisDir, "config.yaml")),
    });
  });

  ipcMain.handle("qiming:updater-status", async () => {
    // electron-updater wiring stub — feed = GitHub Releases for 961099916/qiming
    return { channel: "latest", stub: true as const, product: PRODUCT_SLUG };
  });

  createWindow();

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});
