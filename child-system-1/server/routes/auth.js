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

  if (lockedUntil) {
    await logAuditEvent({
      userId: cleanEmail,
      role: 'customer',
      action: 'ACCOUNT_LOCKED',
      target: 'security',
      ip,
      success: false,
      details: `Customer locked for 15 minutes after ${nextCount} failed strikes: ${cleanEmail}`,
    });
  }

  return {
    failedCount: nextCount,
    attemptsLeft: Math.max(0, LOCKOUT_MAX_STRIKES - nextCount),
    lockedUntil,
  };
}

async function clearStrikes(cleanEmail) {
  await supabaseAdmin.from('login_attempts').delete().eq('email', cleanEmail);
}

// 1. Customer Registration (Role strictly forced to 'customer' in app_metadata)
router.post('/register', async (req, res) => {
  try {
    const { email, password, full_name, phone } = req.body;

    if (!email || !password || password.length < 15) {
      return res.status(400).json({ error: 'Valid email and password (minimum 15 characters) required.' });
    }

    const cleanEmail = email.toLowerCase().trim();
    const cleanName = full_name?.trim() || 'Atelier Customer';

    const { data: created, error: createErr } = await supabaseAdmin.auth.admin.createUser({
      email: cleanEmail,
      password,
      email_confirm: true,
      app_metadata: {
        role: 'customer',
        organization_id: 2,
      },
      user_metadata: {
        full_name: cleanName,
        phone: phone || '',
      },
    });

    if (createErr) {
      return res.status(400).json({ error: createErr.message || 'Unable to create account.' });
    }

    // Sign in right away to issue a real Supabase session
    const { data: signedIn, error: signInErr } = await supabasePublicAuth.auth.signInWithPassword({
      email: cleanEmail,
      password,
    });

    if (signedIn?.session?.access_token) {
      res.cookie('pop_customer_session', signedIn.session.access_token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        maxAge: 7 * 24 * 60 * 60 * 1000,
      });
    }

    await logAuditEvent({
      userId: created.user.id,
      role: 'customer',
      action: 'CUSTOMER_REGISTERED',
      target: 'auth',
      ip: req.ip,
      userAgent: req.get('user-agent'),
      success: true,
      details: `Registered customer ${cleanEmail}`,
    });

    return res.status(201).json({
      message: 'Account created successfully',
      user: {
        id: created.user.id,
        user_id: created.user.id,
        email: cleanEmail,
        full_name: cleanName,
        phone: phone || '',
        role: 'customer',
        organization_id: 2,
        is_active: true,
        is_banned: false,
        email_verified: true,
        two_factor_enabled: false,
      },
      session: signedIn?.session || null,
      token: signedIn?.session?.access_token || null,
      signInError: signInErr?.message || null,
    });
  } catch (err) {
    console.error('Registration error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// 2. Customer Login (Server-side strike/lockout + Supabase Auth)
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    const cleanEmail = email ? email.toLowerCase().trim() : '';

    if (!cleanEmail || !password) {
      return res.status(400).json({ error: 'Invalid email or password.' });
    }

    const strike = await getStrikeRecord(cleanEmail);
    if (strike?.locked_until && new Date(strike.locked_until).getTime() > Date.now()) {
      const minutesLeft = Math.ceil((new Date(strike.locked_until).getTime() - Date.now()) / 60000);
      return res.status(423).json({
        error: `Account temporarily locked after 5 failed attempts. Retry in ${minutesLeft} minute(s).`,
      });
    }

    const { data, error } = await supabasePublicAuth.auth.signInWithPassword({
      email: cleanEmail,
      password,
    });

    if (error || !data?.user || !data?.session) {
      const result = await recordFailureStrike(cleanEmail, req.ip);
      return res.status(401).json({
        error: 'Invalid email or password.',
        attemptsLeft: result.attemptsLeft,
      });
    }

    const role = data.user.app_metadata?.role || 'customer';
    if (role !== 'customer') {
      return res.status(403).json({ error: 'Staff accounts must sign in via internal staff portal.' });
    }

    await clearStrikes(cleanEmail);

    const { data: profile } = await supabaseAdmin
      .from('profiles')
      .select('*')
      .eq('id', data.user.id)
      .maybeSingle();

    await supabaseAdmin
      .from('profiles')
      .update({ last_login_at: new Date().toISOString() })
      .eq('id', data.user.id);

    res.cookie('pop_customer_session', data.session.access_token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    await logAuditEvent({
      userId: data.user.id,
      role: 'customer',
      action: 'CUSTOMER_LOGIN',
      target: 'auth',
      ip: req.ip,
      userAgent: req.get('user-agent'),
      success: true,
      details: `Signed in ${cleanEmail}`,
    });

    return res.json({
      message: 'Login successful',
      user: {
        id: data.user.id,
        user_id: data.user.id,
        email: cleanEmail,
        full_name: profile?.full_name || data.user.user_metadata?.full_name || 'Atelier Customer',
        phone: profile?.phone || data.user.user_metadata?.phone || '',
        role: 'customer',
        organization_id: profile?.organization_id || 2,
        is_active: true,
        is_banned: false,
        email_verified: true,
        two_factor_enabled: false,
      },
      session: data.session,
      token: data.session.access_token,
    });
  } catch (err) {
    console.error('Customer login error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// 3. Customer Logout
router.post('/logout', (req, res) => {
  res.clearCookie('pop_customer_session');
  return res.json({ message: 'Logged out successfully' });
});

// 4. Customer Me
router.get('/me', requireAuth('customer'), (req, res) => {
  return res.json({ user: req.user });
});

// 5. Customer Forgot Password (Supabase Auth reset email)
router.post('/forgot-password', async (req, res) => {
  const { email } = req.body;
  if (!email) return res.status(400).json({ error: 'Email required' });

  const cleanEmail = email.toLowerCase().trim();
  try {
    await supabasePublicAuth.auth.resetPasswordForEmail(cleanEmail, {
      redirectTo: `${process.env.WEB_URL || 'http://localhost:5173'}/login`,
    });
  } catch (err) {
    console.error('Reset dispatch error:', err);
  }

  return res.json({
    message: 'If that email address is registered, a Supabase password reset link has been sent.',
  });
});

export default router;
