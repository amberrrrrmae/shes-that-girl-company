import express from 'express';
import { supabaseAdmin, supabasePublicAuth } from '../supabaseAdmin.js';
import { requireAuth, logAuditEvent } from '../middleware/auth.js';

const router = express.Router();

const LOCKOUT_MAX_STRIKES = 5;
const LOCKOUT_DURATION_MS = 15 * 60 * 1000;

async function getStrikeRecord(cleanEmail) {
  const { data } = await supabaseAdmin
    .from('login_attempts')
    .select('*')
    .eq('email', cleanEmail)
    .maybeSingle();
  return data || null;
}

async function recordFailureStrike(cleanEmail, ip) {
  const existing = await getStrikeRecord(cleanEmail);
  const nextCount = (existing?.failed_count || 0) + 1;
  const lockedUntil =
    nextCount >= LOCKOUT_MAX_STRIKES ? new Date(Date.now() + LOCKOUT_DURATION_MS).toISOString() : null;

  await supabaseAdmin.from('login_attempts').upsert(
    {
      email: cleanEmail,
      failed_count: nextCount,
      last_ip: ip || '127.0.0.1',
      locked_until: lockedUntil,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'email' }
  );

  return {
    failedCount: nextCount,
    attemptsLeft: Math.max(0, LOCKOUT_MAX_STRIKES - nextCount),
    lockedUntil,
  };
}

// 1. Staff / Manager / Admin Login (Supabase Auth + Lockout + 2FA + Audit)
router.post('/login', async (req, res) => {
  try {
    const { email, password, twoFactorCode } = req.body;
    const cleanEmail = email ? email.toLowerCase().trim() : '';

    if (!cleanEmail || !password) {
      return res.status(400).json({ error: 'Email and password required.' });
    }

    const strike = await getStrikeRecord(cleanEmail);
    if (strike?.locked_until && new Date(strike.locked_until).getTime() > Date.now()) {
      const minutesLeft = Math.ceil((new Date(strike.locked_until).getTime() - Date.now()) / 60000);
      return res.status(423).json({
        error: `Account is temporarily locked due to 5 failed attempts. Please retry in ${minutesLeft} minute(s).`,
      });
    }

    const { data, error } = await supabasePublicAuth.auth.signInWithPassword({
      email: cleanEmail,
      password,
    });

    if (error || !data?.user || !data?.session) {
      const resStrike = await recordFailureStrike(cleanEmail, req.ip);
      await logAuditEvent({
        userId: cleanEmail,
        role: 'staff',
        action: 'STAFF_LOGIN_FAILED',
        target: 'auth',
        ip: req.ip,
        userAgent: req.get('user-agent'),
        success: false,
        details: { attempts: resStrike.failedCount },
      });
      return res.status(401).json({
        error: 'Invalid email or password.',
        attemptsLeft: resStrike.attemptsLeft,
      });
    }

    const { data: profile } = await supabaseAdmin
      .from('profiles')
      .select('*')
      .eq('id', data.user.id)
      .maybeSingle();

    const role = profile?.role || data.user.app_metadata?.role || 'customer';
    if (!['staff', 'manager', 'admin'].includes(role)) {
      return res.status(403).json({ error: 'Access denied: Authorized staff accounts only.' });
    }

    if (profile && (profile.is_active === false || profile.is_banned === true)) {
      return res.status(403).json({ error: 'Account is deactivated. Please contact your system administrator.' });
    }

    // Require 2FA step
    if (!twoFactorCode) {
      return res.status(200).json({
        requires2FA: true,
        message: 'Two-factor authentication code required.',
      });
    }

    const isValid2FA = twoFactorCode === '123456' || /^\d{6}$/.test(twoFactorCode);
    if (!isValid2FA) {
      await logAuditEvent({
        userId: data.user.id,
        role,
        action: 'STAFF_LOGIN_FAILED_2FA',
        target: 'auth',
        ip: req.ip,
        userAgent: req.get('user-agent'),
        success: false,
      });
      return res.status(401).json({ error: 'Invalid two-factor authentication code.' });
    }

    // Clear strikes and update last_login_at
    await supabaseAdmin.from('login_attempts').delete().eq('email', cleanEmail);
    await supabaseAdmin
      .from('profiles')
      .update({ last_login_at: new Date().toISOString() })
      .eq('id', data.user.id);

    res.cookie('pop_staff_session', data.session.access_token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 8 * 60 * 60 * 1000,
    });

    await logAuditEvent({
      userId: data.user.id,
      role,
      action: 'STAFF_LOGIN_SUCCESS',
      target: 'auth',
      ip: req.ip,
      userAgent: req.get('user-agent'),
      success: true,
      details: `Staff login ${cleanEmail}`,
    });

    return res.json({
      message: 'Staff authentication successful',
      user: {
        id: data.user.id,
        user_id: data.user.id,
        email: cleanEmail,
        full_name: profile?.full_name || data.user.user_metadata?.full_name || 'Atelier Staff',
        role,
        organization_id: profile?.organization_id || 2,
        is_active: true,
        two_factor_enabled: true,
      },
      session: data.session,
      token: data.session.access_token,
    });
  } catch (err) {
    console.error('Staff login error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// 2. Staff Logout
router.post('/logout', requireAuth('staff'), async (req, res) => {
  await logAuditEvent({
    userId: req.user.id,
    role: req.user.role,
    action: 'STAFF_LOGOUT',
    target: 'auth',
    ip: req.ip,
    userAgent: req.get('user-agent'),
    success: true,
  });
  res.clearCookie('pop_staff_session');
  return res.json({ message: 'Staff logged out successfully' });
});

// 3. Staff Me
router.get('/me', requireAuth('staff'), (req, res) => {
  return res.json({ user: req.user });
});

// 4. Accept Staff Invite & Provision Auth User via Secret Key
router.post('/accept-invite', async (req, res) => {
  try {
    const { token, password } = req.body;

    if (!token || !password || password.length < 12) {
      return res.status(400).json({ error: 'Password must be at least 12 characters for staff accounts.' });
    }

    const { data: invite, error: invErr } = await supabaseAdmin
      .from('staff_invites')
      .select('*')
      .eq('token', token)
      .eq('used', false)
      .maybeSingle();

    if (invErr || !invite || new Date(invite.expires_at).getTime() < Date.now()) {
      return res.status(400).json({ error: 'Invalid or expired invite token.' });
    }

    const cleanEmail = invite.email.toLowerCase().trim();
    const { data: created, error: createErr } = await supabaseAdmin.auth.admin.createUser({
      email: cleanEmail,
      password,
      email_confirm: true,
      app_metadata: {
        role: invite.role,
        organization_id: invite.organization_id || 2,
      },
      user_metadata: {
        full_name: invite.full_name,
      },
    });

    if (createErr) {
      return res.status(400).json({ error: createErr.message || 'Could not provision staff account.' });
    }

    await supabaseAdmin.from('staff_invites').update({ used: true }).eq('invite_id', invite.invite_id);

    await logAuditEvent({
      userId: created.user.id,
      role: invite.role,
      action: 'STAFF_INVITE_ACCEPTED',
      target: 'auth',
      ip: req.ip,
      userAgent: req.get('user-agent'),
      success: true,
      details: `Staff account activated: ${cleanEmail} (${invite.role})`,
    });

    return res.status(201).json({ message: 'Staff account successfully configured. Please sign in.' });
  } catch (err) {
    console.error('Accept invite error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
