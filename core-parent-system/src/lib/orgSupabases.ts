import { createClient, type SupabaseClient } from '@supabase/supabase-js';

export type OrgName = 'Poise on Paper' | 'Allure' | 'Fitte';

export interface OrgClientEntry {
  org: OrgName;
  url?: string;
  client: SupabaseClient | null;
}

function makeClient(url?: string, key?: string): SupabaseClient | null {
  if (!url || !key) return null;
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
    realtime: { params: { eventsPerSecond: 4 } },
  });
}

export const ORG_CLIENTS: OrgClientEntry[] = [
  {
    org: 'Poise on Paper',
    url: import.meta.env.VITE_POISE_SUPABASE_URL,
    client: makeClient(
      import.meta.env.VITE_POISE_SUPABASE_URL,
      import.meta.env.VITE_POISE_SUPABASE_KEY
    ),
  },
  {
    org: 'Allure',
    url: import.meta.env.VITE_ALLURE_SUPABASE_URL,
    client: makeClient(
      import.meta.env.VITE_ALLURE_SUPABASE_URL,
      import.meta.env.VITE_ALLURE_SUPABASE_KEY
    ),
  },
  {
    org: 'Fitte',
    url: import.meta.env.VITE_FITTE_SUPABASE_URL,
    client: makeClient(
      import.meta.env.VITE_FITTE_SUPABASE_URL,
      import.meta.env.VITE_FITTE_SUPABASE_KEY
    ),
  },
];

export function getOrgSupabase(org: OrgName): SupabaseClient | null {
  return ORG_CLIENTS.find((c) => c.org === org)?.client || null;
}
