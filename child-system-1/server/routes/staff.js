import express from 'express';
import { supabaseAdmin } from '../supabaseAdmin.js';
import { requireAuth, requireRole, logAuditEvent } from '../middleware/auth.js';

const router = express.Router();

// Staff Dashboard Overview (live Supabase counts)
router.get('/dashboard-data', requireAuth('staff'), requireRole('staff', 'manager', 'admin'), async (req, res) => {
  try {
    const [{ count: staffCount }, { count: auditCount }, { count: ordersCount }] = await Promise.all([
      supabaseAdmin.from('profiles').select('*', { count: 'exact', head: true }).neq('role', 'customer'),
      supabaseAdmin.from('audit_logs').select('*', { count: 'exact', head: true }),
      supabaseAdmin.from('orders').select('*', { count: 'exact', head: true }),
    ]);

    return res.json({
      user: req.user,
      stats: {
        totalStaff: staffCount || 0,
        auditEventsCount: auditCount || 0,
        ordersCount: ordersCount || 0,
        organizationId: 2,
        atelier: 'Poise on Paper Manila',
      },
    });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// Staff Account Creation via Invite (Manager or Admin ONLY)
router.post('/invite', requireAuth('staff'), requireRole('manager', 'admin'), async (req, res) => {
  try {
    const { email, full_name, role } = req.body;

    if (!email || !full_name || !role) {
      return res.status(400).json({ error: 'Email, full name, and role are required.' });
    }

    const cleanEmail = email.toLowerCase().trim();

    if (req.user.role === 'manager' && role !== 'staff') {
      return res.status(403).json({ error: 'Managers can only invite staff members.' });
    }

    if (!['staff', 'manager', 'admin'].includes(role)) {
      return res.status(400).json({ error: 'Invalid invite role.' });
    }

    const { data: existingProfile } = await supabaseAdmin
      .from('profiles')
      .select('id')
      .eq('email', cleanEmail)
      .maybeSingle();

    if (existingProfile) {
      return res.status(400).json({ error: 'A user account already exists with this email address.' });
    }

    const token = `inv_${Date.now()}_${Math.random().toString(36).slice(2, 12)}`;
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();

    const { error: insertErr } = await supabaseAdmin.from('staff_invites').insert({
      token,
      organization_id: 2,
      email: cleanEmail,
      full_name: full_name.trim(),
      role,
      created_by: req.user.id,
      expires_at: expiresAt,
      used: false,
    });

    if (insertErr) {
      return res.status(500).json({ error: insertErr.message });
    }

    await logAuditEvent({
      userId: req.user.id,
      role: req.user.role,
      action: 'STAFF_INVITE_CREATED',
      target: 'users',
      ip: req.ip,
      userAgent: req.get('user-agent'),
      success: true,
      details: `Invited ${cleanEmail} as ${role}`,
    });

    return res.status(201).json({
      message: 'Invite token generated successfully.',
      invite: {
        token,
        email: cleanEmail,
        role,
        expires_at: expiresAt,
        inviteUrl: `/staff/setup-password?token=${token}`,
      },
    });
  } catch (err) {
    console.error('Invite error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// List staff / manager / admin profiles
router.get('/users', requireAuth('staff'), requireRole('manager', 'admin'), async (req, res) => {
  const { data, error } = await supabaseAdmin
    .from('profiles')
    .select('id, email, full_name, role, is_active, is_banned, created_at, last_login_at')
    .neq('role', 'customer')
    .order('created_at', { ascending: false });

  if (error) return res.status(500).json({ error: error.message });
  return res.json({ users: data || [] });
});

// Activate / Deactivate staff account (syncs profiles + Supabase Auth ban)
router.patch('/users/:id/status', requireAuth('staff'), requireRole('manager', 'admin'), async (req, res) => {
  const { id } = req.params;
  const { is_active } = req.body;

  const { data: target } = await supabaseAdmin.from('profiles').select('*').eq('id', id).maybeSingle();
  if (!target) return res.status(404).json({ error: 'User not found' });

  if (req.user.role === 'manager' && (target.role === 'admin' || target.role === 'manager')) {
    return res.status(403).json({ error: 'Managers cannot modify other managers or administrators.' });
  }

  await supabaseAdmin
    .from('profiles')
    .update({ is_active: !!is_active, is_banned: !is_active })
    .eq('id', id);

  await supabaseAdmin.auth.admin.updateUserById(id, {
    ban_duration: is_active ? 'none' : '876000h',
  });

  await logAuditEvent({
    userId: req.user.id,
    role: req.user.role,
    action: is_active ? 'STAFF_ACTIVATED' : 'STAFF_DEACTIVATED',
    target: 'users',
    ip: req.ip,
    userAgent: req.get('user-agent'),
    success: true,
    details: `${is_active ? 'Activated' : 'Deactivated'} ${target.email}`,
  });

  return res.json({ message: `Account ${is_active ? 'activated' : 'deactivated'} successfully.` });
});

// Admin Password Reset using Secret Key
router.post('/users/:id/reset-password', requireAuth('staff'), requireRole('manager', 'admin'), async (req, res) => {
  const { id } = req.params;
  const { new_password } = req.body;

  if (!new_password || new_password.length < 12) {
    return res.status(400).json({ error: 'New password must be at least 12 characters.' });
  }

  const { data: target } = await supabaseAdmin.from('profiles').select('*').eq('id', id).maybeSingle();
  if (!target) return res.status(404).json({ error: 'User not found' });

  if (req.user.role === 'manager' && target.role === 'admin') {
    return res.status(403).json({ error: 'Managers cannot reset admin passwords.' });
  }

  const { error } = await supabaseAdmin.auth.admin.updateUserById(id, { password: new_password });
  if (error) return res.status(400).json({ error: error.message });

  await logAuditEvent({
    userId: req.user.id,
    role: req.user.role,
    action: 'ADMIN_PASSWORD_RESET',
    target: 'security',
    ip: req.ip,
    userAgent: req.get('user-agent'),
    success: true,
    details: `Reset password for ${target.email}`,
  });

  return res.json({ message: `Password updated for ${target.email}.` });
});

// Login Strikes & Lockout Management
router.get('/strikes', requireAuth('staff'), requireRole('manager', 'admin'), async (req, res) => {
  const { data, error } = await supabaseAdmin
    .from('login_attempts')
    .select('*')
    .order('updated_at', { ascending: false });
  if (error) return res.status(500).json({ error: error.message });
  return res.json({ strikes: data || [] });
});

router.post('/strikes/:email/unlock', requireAuth('staff'), requireRole('manager', 'admin'), async (req, res) => {
  const cleanEmail = decodeURIComponent(req.params.email).toLowerCase().trim();
  await supabaseAdmin.from('login_attempts').delete().eq('email', cleanEmail);
  await logAuditEvent({
    userId: req.user.id,
    role: req.user.role,
    action: 'STRIKE_LOCK_CLEARED',
    target: 'security',
    ip: req.ip,
    userAgent: req.get('user-agent'),
    success: true,
    details: `Cleared login lockout for ${cleanEmail}`,
  });
  return res.json({ message: `Unlocked ${cleanEmail}.` });
});

// View Audit Logs
router.get('/audit-logs', requireAuth('staff'), requireRole('manager', 'admin'), async (req, res) => {
  const page = parseInt(req.query.page, 10) || 1;
  const limit = parseInt(req.query.limit, 10) || 20;
  const from = (page - 1) * limit;
  const to = from + limit - 1;

  const { data, count, error } = await supabaseAdmin
    .from('audit_logs')
    .select('*', { count: 'exact' })
    .order('timestamp', { ascending: false })
    .range(from, to);

  if (error) return res.status(500).json({ error: error.message });

  return res.json({
    logs: data || [],
    page,
    totalPages: Math.ceil((count || 0) / limit),
    total: count || 0,
  });
});

export default router;
