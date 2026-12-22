import express from 'express';
import { supabaseAdmin } from '../supabaseAdmin.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

const router = express.Router();

// Customer Orders with strict ownership verification
router.get('/orders', requireAuth('customer'), requireRole('customer'), async (req, res) => {
  const { data, error } = await supabaseAdmin
    .from('orders')
    .select('*, order_items(*)')
    .or(`user_id.eq.${req.user.id},customer_email.ilike.${req.user.email}`)
    .order('created_at', { ascending: false });

  if (error) return res.status(500).json({ error: error.message });
  return res.json({ orders: data || [] });
});

// Customer Profile with strict ownership verification
router.get('/profile', requireAuth('customer'), requireRole('customer'), async (req, res) => {
  const [{ data: profile }, { data: customer }] = await Promise.all([
    supabaseAdmin.from('profiles').select('*').eq('id', req.user.id).maybeSingle(),
    supabaseAdmin.from('customers').select('*').eq('user_id', req.user.id).maybeSingle(),
  ]);

  if (!profile) {
    return res.status(404).json({ error: 'Customer not found' });
  }

  return res.json({
    user: {
      id: profile.id,
      email: profile.email,
      full_name: profile.full_name,
      phone: profile.phone || '',
      role: profile.role,
      organization_id: profile.organization_id || 2,
      created_at: profile.created_at,
    },
    customer: customer || null,
  });
});

// Update Customer Profile
router.patch('/profile', requireAuth('customer'), requireRole('customer'), async (req, res) => {
  const { full_name, phone, city, province, street_address, bio, birthday } = req.body;

  const { data: updatedProfile, error } = await supabaseAdmin
    .from('profiles')
    .update({
      full_name: full_name?.trim() || req.user.full_name,
      phone: phone ?? req.user.phone ?? '',
    })
    .eq('id', req.user.id)
    .select()
    .single();

  if (error) return res.status(500).json({ error: error.message });

  await supabaseAdmin
    .from('customers')
    .update({
      full_name: updatedProfile.full_name,
      phone: updatedProfile.phone,
      ...(city !== undefined ? { city } : {}),
      ...(province !== undefined ? { province } : {}),
      ...(street_address !== undefined ? { street_address } : {}),
      ...(bio !== undefined ? { bio } : {}),
      ...(birthday !== undefined ? { birthday: birthday || null } : {}),
    })
    .eq('user_id', req.user.id);

  return res.json({
    message: 'Profile updated successfully',
    user: updatedProfile,
  });
});

export default router;
