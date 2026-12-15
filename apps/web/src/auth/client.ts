import { createAuthClient, type AuthClient, type AuthMode } from "@qiming/auth";

/** Production default: supabase. Mock only when VITE_AUTH_MODE=mock (unsafe). */
const mode = (import.meta.env.VITE_AUTH_MODE as AuthMode | undefined) ?? "supabase";

export const authClient: AuthClient = createAuthClient({
  mode,
  supabaseUrl: import.meta.env.VITE_SUPABASE_URL || "",
  supabaseAnonKey: import.meta.env.VITE_SUPABASE_ANON_KEY || "",
});
