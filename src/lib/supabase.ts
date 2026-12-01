import { createClient } from '@supabase/supabase-js';
import type { SupabaseClient } from '@supabase/supabase-js';

// Optional chaining keeps these modules importable in plain Node tests,
// where Vite's `import.meta.env` does not exist.
const url = import.meta.env?.VITE_SUPABASE_URL?.trim() ?? '';
const anonKey = import.meta.env?.VITE_SUPABASE_ANON_KEY?.trim() ?? '';

/**
 * Cloud mode is opt-in: the app stays a fully working local demo when either
 * variable is missing. Only the publishable anon key is ever read here — a
 * service-role key must never be placed in a VITE_ variable.
 */
export const isCloudMode = Boolean(url && anonKey);

export const supabase: SupabaseClient | null = isCloudMode
  ? createClient(url, anonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: false,
      },
    })
  : null;

/** Returns the configured client or throws with an actionable message. */
export function requireSupabase(): SupabaseClient {
  if (!supabase) {
    throw new Error(
      'Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to .env.local, or use local demo mode.',
    );
  }
  return supabase;
}
