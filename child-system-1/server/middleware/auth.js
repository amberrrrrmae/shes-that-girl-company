import { supabaseAdmin, verifySupabaseJwt } from '../supabaseAdmin.js';

export function requireAuth(expectedAudience = 'customer') {
  return async (req, res, next) => {
    const cookieName = expectedAudience === 'staff' ? 'pop_staff_session' : 'pop_customer_session';

    let token = null;
    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer ')) {
      token = req.headers.authorization.split(' ')[1];
    } else if (req.cookies?.[cookieName]) {
      token = req.cookies[cookieName];
    }

    if (!token) {
      return res.status(401).json({ error: 'Unauthorized: Authentication required.' });
    }

    try {
      const authUser = await verifySupabaseJwt(token);
      if (!authUser) {
        return res.status(401).json({ error: 'Unauthorized: Invalid or expired Supabase session.' });
      }

      // Fetch authoritative profile from Supabase public.profiles
      const { data: profile, error: profError } = await supabaseAdmin
        .from('profiles')
        .select('*')
        .eq('id', authUser.id)
        .maybeSingle();

      const role = profile?.role || authUser.app_metadata?.role || 'customer';
      const isActive = profile ? profile.is_active !== false : true;
      const isBanned = profile ? profile.is_banned === true : false;

      if (!isActive || isBanned) {
        return res.status(403).json({
          error: 'Forbidden: Account is deactivated or suspended. Contact an administrator.',
        });
      }

      if (expectedAudience === 'staff' && !['staff', 'manager', 'admin'].includes(role)) {
        return res.status(403).json({ error: 'Forbidden: Staff clearance required.' });
      }

      req.user = {
        id: authUser.id,
        email: profile?.email || authUser.email,
        full_name: profile?.full_name || authUser.user_metadata?.full_name || 'Atelier User',
        phone: profile?.phone || authUser.user_metadata?.phone || '',
        role,
        organization_id: profile?.organization_id || authUser.app_metadata?.organization_id || 2,
        is_active: isActive,
        two_factor_enabled: profile?.two_factor_enabled ?? (role !== 'customer'),
        profileError: profError?.message || null,
      };

      next();
    } catch (err) {
      console.error('[requireAuth] Error:', err);
      return res.status(401).json({ error: 'Unauthorized: Token verification failed.' });
    }
  };
}

export function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Unauthorized: Authentication required.' });
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        error: `Forbidden: Access requires one of [${allowedRoles.join(', ')}]. Your role is '${req.user.role}'.`,
      });
    }

    next();
  };
}

export async function logAuditEvent({ userId, role, action, target, ip, userAgent, success, details }) {
  try {
    const entry = {
      audit_id: `aud_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
      organization_id: 2,
      user_id: String(userId || 'anonymous'),
      user_name: String(userId || 'System'),
      user_role: role || 'guest',
      action,
      module: target || 'system',
      ip_address: ip || '127.0.0.1',
      user_agent: userAgent || 'unknown',
      timestamp: new Date().toISOString(),
      details: typeof details === 'string' ? details : JSON.stringify({ success: !!success, ...(details || {}) }),
    };
    await supabaseAdmin.from('audit_logs').insert(entry);
  } catch (err) {
    console.error('Audit log write error:', err?.message || err);
  }
}
