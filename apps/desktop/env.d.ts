/// <reference types="vite/client" />

interface QimingDesktopApi {
  product: string;
  invokeEcho(message: string): Promise<{ message: string }>;
  trellisInfo(): Promise<{ root: string; hasTrellis: boolean }>;
  getUpdaterStatus(): Promise<{ channel: string; stub: true }>;
}

interface Window {
  qiming: QimingDesktopApi;
}
