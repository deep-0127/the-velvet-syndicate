import { createClient, type SupabaseClient } from '@supabase/supabase-js';

// Public client-side Supabase publishable credentials (safe for browser bundles, protected by RLS).
// Ensures GitHub -> Vercel auto-deploys work even when dashboard env vars are not manually re-entered.
const DEFAULT_SUPABASE_URL = 'https://hifgfyinwopgsbbopsvc.supabase.co';
const DEFAULT_SUPABASE_PUBLISHABLE_KEY =
  'sb_publishable_RZjHRGF00Ouukc9KRTb9eg_EjSTE-yN';

const SUPABASE_URL =
  process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() || DEFAULT_SUPABASE_URL;
const SUPABASE_KEY =
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim() ||
  DEFAULT_SUPABASE_PUBLISHABLE_KEY;

let cachedClient: SupabaseClient | null = null;

export function isSupabaseConfigured(): boolean {
  return Boolean(SUPABASE_URL && SUPABASE_KEY);
}

export function getSupabaseClient(): SupabaseClient | null {
  if (!isSupabaseConfigured()) return null;
  if (!cachedClient) {
    cachedClient = createClient(SUPABASE_URL, SUPABASE_KEY);
  }
  return cachedClient;
}
