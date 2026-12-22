import { createClient } from '@supabase/supabase-js';

function sendJson(res, status, payload) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json');
  res.end(JSON.stringify(payload));
}

function getAdminClient() {
  const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SECRET_KEY;
  if (!supabaseUrl || !serviceKey) return null;
  return createClient(supabaseUrl, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}

async function getAuthenticatedUser(admin, req) {
  const authHeader = req.headers?.authorization || req.headers?.Authorization || '';
  const match = /^Bearer\s+(.+)$/i.exec(String(authHeader));
  if (!match) return null;
  const { data, error } = await admin.auth.getUser(match[1].trim());
  if (error || !data?.user?.email) return null;
  return data.user;
}

function toPublicReview(row) {
  // Never expose user_email, user_id, or order_number publicly
  return {
    id: row.id,
    product_id: row.product_id,
    reviewer_name: row.reviewer_name || 'Verified Buyer',
    variant: row.variant || '',
    rating: Number(row.rating),
    comment: row.comment || '',
    verified_purchase: Boolean(row.verified_purchase),
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

async function recalcProductRating(admin, productId) {
  const { data: pubRows, error } = await admin
    .from('product_reviews')
    .select('rating')
    .eq('product_id', String(productId))
    .eq('status', 'published');
  if (error) return { average: 0, count: 0 };

  const count = (pubRows || []).length;
  const average =
    count > 0
      ? Number(((pubRows.reduce((sum, r) => sum + Number(r.rating || 0), 0)) / count).toFixed(1))
      : 0;

  await admin
    .from('products')
    .update({ rating: average, review_count: count })
    .eq('id', String(productId));

  return { average, count };
}

export default async function handler(req, res) {
  const admin = getAdminClient();
  if (!admin) {
    return sendJson(res, 500, { error: 'Review service is not configured.' });
  }

  const urlObj = new URL(req.url || '/', 'http://localhost');

  if (req.method === 'GET') {
    const productId = urlObj.searchParams.get('productId');
    const mine = urlObj.searchParams.get('mine') === 'true';
    const orderNumber = urlObj.searchParams.get('orderNumber');
    const adminProductId = urlObj.searchParams.get('adminProductId');

    // Public PDP ratings & paginated comments
    if (productId) {
      const limit = Math.min(50, Math.max(1, Number(urlObj.searchParams.get('limit') || 5)));
      const offset = Math.max(0, Number(urlObj.searchParams.get('offset') || 0));

      const { data: allPublished, error } = await admin
        .from('product_reviews')
        .select('id, product_id, reviewer_name, variant, rating, comment, verified_purchase, created_at, updated_at')
        .eq('product_id', String(productId))
        .eq('status', 'published')
        .order('created_at', { ascending: false });

      if (error) {
        return sendJson(res, 500, { error: error.message });
      }

      const rows = allPublished || [];
      const count = rows.length;
      const average =
        count > 0
          ? Number(((rows.reduce((s, r) => s + Number(r.rating || 0), 0)) / count).toFixed(1))
          : 0;

      // Comments list includes only written comments (star-only ratings still count in average & total)
      const withComments = rows.filter(r => Boolean((r.comment || '').trim()));
      const page = withComments.slice(offset, offset + limit).map(toPublicReview);
      return sendJson(res, 200, {
        average,
        count,
        commentCount: withComments.length,
        reviews: page,
        hasMore: offset + limit < withComments.length,
      });
    }

    // Authenticated customer's own reviews for a delivered order
    if (mine && orderNumber) {
      const user = await getAuthenticatedUser(admin, req);
      if (!user) return sendJson(res, 401, { error: 'Please sign in to view your reviews.' });
      const cleanEmail = user.email.toLowerCase();

      const { data, error } = await admin
        .from('product_reviews')
        .select('id, product_id, order_number, reviewer_name, variant, rating, comment, status, created_at, updated_at')
        .ilike('user_email', cleanEmail)
        .eq('order_number', String(orderNumber));

      if (error) return sendJson(res, 500, { error: error.message });
      return sendJson(res, 200, { reviews: data || [] });
    }

    // Manager/Admin catalog review viewer (includes published, pending, hidden)
    if (adminProductId) {
      const user = await getAuthenticatedUser(admin, req);
      if (!user) return sendJson(res, 401, { error: 'Authentication required.' });

      const cleanEmail = user.email.toLowerCase();
      const { data: profile } = await admin
        .from('customers')
        .select('role')
        .ilike('email', cleanEmail)
        .maybeSingle();
      const role = String(profile?.role || user.user_metadata?.role || '').toLowerCase();
      if (role !== 'admin' && role !== 'manager') {
        return sendJson(res, 403, { error: 'Manager or Admin access required.' });
      }

      const { data, error } = await admin
        .from('product_reviews')
        .select('id, product_id, reviewer_name, variant, rating, comment, status, verified_purchase, created_at, updated_at')
        .eq('product_id', String(adminProductId))
        .order('created_at', { ascending: false });

      if (error) return sendJson(res, 500, { error: error.message });
      const rows = data || [];
      const pub = rows.filter(r => r.status === 'published');
      const count = pub.length;
      const average =
        count > 0
          ? Number(((pub.reduce((s, r) => s + Number(r.rating || 0), 0)) / count).toFixed(1))
          : 0;

      return sendJson(res, 200, { average, count, reviews: rows });
    }

    return sendJson(res, 400, { error: 'Missing required query parameter.' });
  }

  if (req.method === 'POST') {
    const user = await getAuthenticatedUser(admin, req);
    if (!user) return sendJson(res, 401, { error: 'Please sign in to submit a review.' });
    const cleanEmail = user.email.toLowerCase();

    let body = req.body;
    if (typeof body === 'string') {
      try {
        body = JSON.parse(body);
      } catch {
        return sendJson(res, 400, { error: 'Invalid JSON request body.' });
      }
    }

    const orderNumber = String(body?.orderNumber || '').trim();
    const productId = String(body?.productId || '').trim();
    const rating = Number(body?.rating);
    const comment = String(body?.comment || '').trim().slice(0, 1500);

    if (!orderNumber || !productId) {
      return sendJson(res, 400, { error: 'Order number and product ID are required.' });
    }
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      return sendJson(res, 400, { error: 'Please select a star rating from 1 to 5.' });
    }

    // Verify ownership, delivery completion, and purchased item membership server-side
    const { data: order, error: ordErr } = await admin
      .from('orders')
      .select('order_number, user_email, customer_name, status, items')
      .eq('order_number', orderNumber)
      .maybeSingle();

    if (ordErr || !order) {
      return sendJson(res, 404, { error: 'Order not found.' });
    }
    if (String(order.user_email || '').toLowerCase() !== cleanEmail) {
      return sendJson(res, 403, { error: 'You can only review products from your own orders.' });
    }
    if (order.status !== 'Delivered') {
      return sendJson(res, 400, { error: 'Reviews are available only after delivery is completed.' });
    }

    const items = Array.isArray(order.items) ? order.items : [];
    const matchedItem = items.find(i => String(i.product_id) === productId);
    if (!matchedItem) {
      return sendJson(res, 400, { error: 'This product was not found in the selected order.' });
    }

    // Public reviewer display name (never email)
    const { data: profile } = await admin
      .from('customers')
      .select('full_name')
      .ilike('email', cleanEmail)
      .maybeSingle();
    const fullName = String(profile?.full_name || order.customer_name || user.user_metadata?.full_name || '').trim();
    const reviewerName = fullName
      ? fullName.split(/\s+/).length > 1
        ? `${fullName.split(/\s+/)[0]} ${fullName.split(/\s+/).slice(-1)[0][0]}.`
        : fullName
      : 'Verified Buyer';

    const variant = String(matchedItem.variant || body?.variant || '').trim();

    const { data: saved, error: saveErr } = await admin
      .from('product_reviews')
      .upsert(
        {
          product_id: productId,
          order_number: orderNumber,
          user_id: user.id,
          user_email: cleanEmail,
          reviewer_name: reviewerName,
          variant,
          rating,
          comment,
          status: 'published',
          verified_purchase: true,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'user_email,order_number,product_id' }
      )
      .select('id, product_id, order_number, reviewer_name, variant, rating, comment, status, verified_purchase, created_at, updated_at')
      .single();

    if (saveErr) {
      return sendJson(res, 500, { error: saveErr.message || 'Could not save review.' });
    }

    const summary = await recalcProductRating(admin, productId);
    return sendJson(res, 200, {
      review: saved,
      average: summary.average,
      count: summary.count,
    });
  }

  return sendJson(res, 405, { error: 'Method not allowed' });
}
