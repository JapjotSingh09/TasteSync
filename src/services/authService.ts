import type { SupabaseClient } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';

export interface AuthService {
  /** Anonymous sign-in keeps the no-account UX while giving RLS a real auth.uid(). */
  ensureAnonymousUser(): Promise<string>;
  getUserId(): Promise<string | null>;
}

export function createAuthService(client: SupabaseClient): AuthService {
  return {
    async ensureAnonymousUser() {
      const { data, error } = await client.auth.getUser();
      if (!error && data.user) return data.user.id;

      const signIn = await client.auth.signInAnonymously();
      if (signIn.error) throw new Error(`Could not start a secure session: ${signIn.error.message}`);
      if (!signIn.data.user) throw new Error('Supabase did not return a user after anonymous sign-in.');
      return signIn.data.user.id;
    },

    async getUserId() {
      const { data } = await client.auth.getUser();
      return data.user?.id ?? null;
    },
  };
}

export const authService: AuthService | null = supabase ? createAuthService(supabase) : null;
