/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_AUTH_MODE: string;
  readonly VITE_SUPABASE_URL: string;
  readonly VITE_SUPABASE_ANON_KEY: string;
  readonly VITE_QIMING_API_URL: string;
  readonly VITE_QIMING_AUTH_URL: string;
  readonly VITE_QIMING_AI_GATEWAY_URL: string;
  readonly VITE_QIMING_MCP_REGISTRY_URL: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
