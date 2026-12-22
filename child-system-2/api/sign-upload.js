import { createClient } from '@supabase/supabase-js';

const BUCKET = 'product-images';
const MAX_SIZE_BYTES = 5 * 1024 * 1024;
const ALLOWED_TYPES = new Map([
  ['image/jpeg', 'jpg'],
  ['image/png', 'png'],
  ['image/webp', 'webp'],
  ['image/gif', 'gif'],
]);

function sendJson(res, status, payload) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json');
  res.end(JSON.stringify(payload));
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return sendJson(res, 405, { error: 'Method not allowed' });
  }

  const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SECRET_KEY;
  if (!supabaseUrl || !serviceKey) {
    return sendJson(res, 500, { error: 'Storage signing service is not configured.' });
  }

  const authHeader = req.headers?.authorization || req.headers?.Authorization || '';
  const tokenMatch = /^Bearer\s+(.+)$/i.exec(String(authHeader));
  if (!tokenMatch) {
    return sendJson(res, 401, { error: 'Missing Authorization Bearer token.' });
  }
  const jwt = tokenMatch[1].trim();

  const admin = createClient(supabaseUrl, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  const { data: userData, error: userErr } = await admin.auth.getUser(jwt);
  if (userErr || !userData?.user?.email) {
    return sendJson(res, 401, { error: 'Invalid or expired authentication session.' });
  }

  const email = userData.user.email.toLowerCase();
  const { data: profile } = await admin
    .from('customers')
    .select('role')
    .eq('email', email)
    .maybeSingle();

  const metaRole = String(userData.user.user_metadata?.role || '').toLowerCase();
  const dbRole = String(profile?.role || '').toLowerCase();
  const isAuthorized =
    dbRole === 'admin' || dbRole === 'manager' || metaRole === 'admin' || metaRole === 'manager';

  if (!isAuthorized) {
    return sendJson(res, 403, { error: 'Only managers and administrators can upload product images.' });
  }

  let body = req.body;
  if (typeof body === 'string') {
    try {
      body = JSON.parse(body);
    } catch {
      return sendJson(res, 400, { error: 'Invalid JSON request body.' });
    }
  }
  if (!body || typeof body !== 'object') {
    return sendJson(res, 400, { error: 'Missing request payload.' });
  }

  const contentType = String(body.contentType || '').toLowerCase();
  const ext = ALLOWED_TYPES.get(contentType);
  if (!ext) {
    return sendJson(res, 400, {
      error: `Unsupported image type (${contentType || 'unknown'}). Allowed: JPEG, PNG, WebP, GIF.`,
    });
  }

  const size = Number(body.size || 0);
  if (!Number.isFinite(size) || size <= 0 || size > MAX_SIZE_BYTES) {
    return sendJson(res, 400, {
      error: 'Image size must be between 1 byte and 5 MB.',
    });
  }

  const safeId = String(body.productId || 'new')
    .replace(/[^a-zA-Z0-9_-]/g, '_')
    .slice(0, 64) || 'new';
  const rand = Math.random().toString(36).slice(2, 8);
  const path = `products/${safeId}/${Date.now()}-${rand}.${ext}`;

  const { data: signedData, error: signErr } = await admin.storage
    .from(BUCKET)
    .createSignedUploadUrl(path);

  if (signErr || !signedData?.token) {
    return sendJson(res, 500, {
      error: signErr?.message || 'Failed to create signed upload URL.',
    });
  }

  const { data: pubData } = admin.storage.from(BUCKET).getPublicUrl(path);

  return sendJson(res, 200, {
    path,
    token: signedData.token,
    publicUrl: pubData?.publicUrl || `${supabaseUrl}/storage/v1/object/public/${BUCKET}/${path}`,
  });
}
