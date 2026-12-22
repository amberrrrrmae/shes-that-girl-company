import dotenv from 'dotenv';
import { createClient } from '@supabase/supabase-js';
import { createRemoteJWKSet, jwtVerify } from 'jose';

dotenv.config();

const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_SECRET_KEY = process.env.SUPABASE_SECRET_KEY;
const SUPABASE_PUBLISHABLE_KEY = process.env.SUPABASE_PUBLISHABLE_KEY;
const SUPABASE_JWKS_URL =
  process.env.SUPABASE_JWKS_URL || `${SUPABASE_URL}/auth/v1/.well-known/jwks.json`;

if (!SUPABASE_URL || !SUPABASE_SECRET_KEY) {
  console.warn('[Supabase Admin] Missing SUPABASE_URL or SUPABASE_SECRET_KEY in environment.');
}

// Privileged admin client (used ONLY in backend routes/scripts, never in frontend)
export const supabaseAdmin = createClient(SUPABASE_URL || '', SUPABASE_SECRET_KEY || '', {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
  },
});

// Server-side public auth client for user password sign-in checks
export const supabasePublicAuth = createClient(
  SUPABASE_URL || '',
  SUPABASE_PUBLISHABLE_KEY || SUPABASE_SECRET_KEY || '',
  {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  }
);

const jwks = SUPABASE_JWKS_URL ? createRemoteJWKSet(new URL(SUPABASE_JWKS_URL)) : null;

export async function verifySupabaseJwt(token) {
  if (!token) return null;
  if (jwks) {
    try {
      const { payload } = await jwtVerify(token, jwks, {
        issuer: `${SUPABASE_URL}/auth/v1`,
      });
      if (payload?.sub) {
        return {
          id: payload.sub,
          email: payload.email,
          app_metadata: payload.app_metadata || {},
          user_metadata: payload.user_metadata || {},
        };
      }
    } catch {
      // Fall back to Supabase Auth getUser for HS256 / opaque verification
    }
  }
  const { data, error } = await supabaseAdmin.auth.getUser(token);
  if (error || !data?.user) return null;
  return data.user;
}
