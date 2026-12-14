import { contextBridge, ipcRenderer } from "electron";
import { PRODUCT_SLUG } from "@qiming/shared";

contextBridge.exposeInMainWorld("qiming", {
  product: PRODUCT_SLUG,
  invokeEcho: (message: string) => ipcRenderer.invoke("qiming:invoke-echo", message),
  trellisInfo: () => ipcRenderer.invoke("qiming:trellis-info"),
  getUpdaterStatus: () => ipcRenderer.invoke("qiming:updater-status"),
});
