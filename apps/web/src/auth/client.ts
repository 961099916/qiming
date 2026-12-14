import { createAuthClient, type AuthClient, type AuthMode } from "@qiming/auth";

const mode = (import.meta.env.VITE_AUTH_MODE as AuthMode | undefined) ?? "mock";

export const authClient: AuthClient = createAuthClient({
  mode,
  supabaseUrl: import.meta.env.VITE_SUPABASE_URL || "",
  supabaseAnonKey: import.meta.env.VITE_SUPABASE_ANON_KEY || "",
});
