import { createClient, type SupabaseClient } from '@supabase/supabase-js';

/**
 * Server-only Supabase admin client.
 * Uses SUPABASE_SECRET_KEY — NEVER import in client components.
 */
export function getSupabaseAdminClient(): SupabaseClient {
  if (typeof window !== 'undefined') {
    throw new Error('supabase-admin must never be imported in browser code.');
  }

  const url =
    process.env.NEXT_PUBLIC_SUPABASE_URL ||
    process.env.VITE_SUPABASE_URL ||
    'https://sfehxngzioipdluwqlyd.supabase.co';
  const secretKey = process.env.SUPABASE_SECRET_KEY;

  if (!secretKey || secretKey.startsWith('<')) {
    throw new Error('SUPABASE_SECRET_KEY is not configured in .env');
  }

  return createClient(url, secretKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}
