import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import {
  DEFAULT_EARN_RATE_PESO,
  POINTS_CAP,
  REDEEM_POINTS_COST,
  computeAdminAdjustment,
  computeCappedEarn,
  computePurchasePoints,
  computeTier,
} from '@/lib/points';

const SUPABASE_URL =
  process.env.NEXT_PUBLIC_SUPABASE_URL ||
  process.env.VITE_SUPABASE_URL ||
  'https://sfehxngzioipdluwqlyd.supabase.co';

const SUPABASE_KEY =
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
  process.env.SUPABASE_SECRET_KEY ||
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
  'sb_publishable_BI5ji2morNRf21haTdCLQA_xJ56XMrR';

function getServerSupabase() {
  return createClient(SUPABASE_URL, SUPABASE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

// Per-instance idempotency cache so repeat clicks / retries never double-deduct or double-credit.
const processedKeys = new Map<string, Record<string, unknown>>();

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const action = String(body?.action || '');
    const email = String(body?.email || '').trim().toLowerCase();
    const name = String(body?.name || email.split('@')[0] || 'Client').trim();
    const idempotencyKey = body?.idempotencyKey ? String(body.idempotencyKey).trim() : '';

    if (!email || !email.includes('@')) {
      return NextResponse.json({ ok: false, error: 'Valid email required.' }, { status: 400 });
    }

    if (idempotencyKey && processedKeys.has(idempotencyKey)) {
      return NextResponse.json({
        ...(processedKeys.get(idempotencyKey) as Record<string, unknown>),
        duplicate: true,
      });
    }

    const db = getServerSupabase();

    // Load authoritative balance from DB if reachable, falling back to provided balance
    let dbBalance: number | null = null;
    try {
      const { data } = await db
        .from('customer_rewards')
        .select('points')
        .ilike('email', email)
        .maybeSingle();
      if (data && typeof data.points === 'number') {
        dbBalance = data.points;
      }
    } catch {
      // continue with provided balance
    }

    const currentBalance =
      dbBalance !== null
        ? dbBalance
        : Math.max(0, Math.floor(Number(body?.currentPoints) || 0));

    // Also check DB rewards_ledger idempotency if column exists
    if (idempotencyKey) {
      try {
        const { data: existingLed } = await db
          .from('rewards_ledger')
          .select('id, delta, balance_after, reason')
          .eq('id', `rl-idem-${idempotencyKey}`)
          .maybeSingle();
        if (existingLed) {
          const dupPayload = {
            ok: true,
            duplicate: true,
            deducted: existingLed.delta < 0 ? Math.abs(existingLed.delta) : 0,
            credited: existingLed.delta > 0 ? existingLed.delta : 0,
            nextBalance: existingLed.balance_after,
            ledgerEntry: existingLed,
          };
          processedKeys.set(idempotencyKey, dupPayload);
          return NextResponse.json(dupPayload);
        }
      } catch {
        // ledger idempotency check best-effort
      }
    }

    const now = new Date().toISOString();
    const ledgerId = idempotencyKey ? `rl-idem-${idempotencyKey}` : `rl-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

    let appliedDelta = 0;
    let nextBalance = currentBalance;
    let reason = '';
    let createdBy = 'system';
    let paused = false;
    let aboveCapPreserved = false;

    if (action === 'redeem') {
      const cost = REDEEM_POINTS_COST;
      const productSlug = String(body?.productSlug || '');
      const orderNumber = String(body?.orderNumber || 'CHECKOUT');

      if (!productSlug) {
        return NextResponse.json({ ok: false, error: 'Eligible product required for 500-point redemption.' }, { status: 400 });
      }
      if (currentBalance < cost) {
        return NextResponse.json(
          {
            ok: false,
            error: `Insufficient Atelier Points (${currentBalance} / ${cost} points).`,
            currentBalance,
            required: cost,
          },
          { status: 400 }
        );
      }

      // Check product stock in DB if available
      try {
        const { data: prod } = await db
          .from('products')
          .select('id, stock, status')
          .eq('slug', productSlug)
          .maybeSingle();
        if (prod && (prod.status === 'draft' || (typeof prod.stock === 'number' && prod.stock < 1))) {
          return NextResponse.json(
            { ok: false, error: 'Selected item is out of stock or unavailable for redemption.' },
            { status: 400 }
          );
        }
      } catch {
        // allow when product lookup unavailable
      }

      appliedDelta = -cost;
      nextBalance = Math.max(0, currentBalance - cost);
      reason = `Redeemed ${cost} Atelier Points on ${orderNumber} (1x ${body?.productName || productSlug})`;
      createdBy = email;
    } else if (action === 'earn') {
      const earnRatePeso = Math.max(1, Number(body?.earnRatePeso) || DEFAULT_EARN_RATE_PESO);
      const earnableAmount = Math.max(0, Number(body?.earnableAmount) || 0);
      const rawEarn =
        typeof body?.rawPoints === 'number'
          ? Math.max(0, Math.floor(body.rawPoints))
          : computePurchasePoints(earnableAmount, earnRatePeso);
      const orderNumber = String(body?.orderNumber || 'ORDER');

      const res = computeCappedEarn(currentBalance, rawEarn, POINTS_CAP);
      appliedDelta = res.credited;
      nextBalance = res.nextBalance;
      paused = res.paused;
      aboveCapPreserved = res.aboveCapPreserved;

      reason =
        res.credited > 0
          ? res.capped
            ? `Earned on ${orderNumber} (capped at ${POINTS_CAP} / ${POINTS_CAP} points)`
            : `Earned on ${orderNumber}`
          : res.aboveCapPreserved
          ? `Earnings paused (${currentBalance} pts preserved above ${POINTS_CAP}-pt cap)`
          : `Earnings paused (already at ${POINTS_CAP} / ${POINTS_CAP} points)`;
    } else if (action === 'reverse') {
      const restorePts = Math.max(0, Math.floor(Number(body?.points) || REDEEM_POINTS_COST));
      const orderNumber = String(body?.orderNumber || 'ORDER');
      // Cancellation reversals restore redeemed points in full and stay visible in ledger
      appliedDelta = restorePts;
      nextBalance = currentBalance + restorePts;
      reason = `Cancellation reversal (+${restorePts} pts) for order ${orderNumber}`;
      createdBy = String(body?.actorEmail || 'studio');
    } else if (action === 'adjust') {
      const rawDelta = Math.trunc(Number(body?.delta) || 0);
      const adj = computeAdminAdjustment(currentBalance, rawDelta, POINTS_CAP);
      appliedDelta = adj.appliedDelta;
      nextBalance = adj.nextBalance;
      paused = adj.paused;
      aboveCapPreserved = adj.aboveCapPreserved;
      const baseReason = String(body?.reason || 'Manual studio adjustment').trim();
      reason =
        rawDelta > 0 && adj.appliedDelta < rawDelta
          ? adj.appliedDelta === 0
            ? `${baseReason} (earnings paused — at/above ${POINTS_CAP} cap)`
            : `${baseReason} (capped at ${POINTS_CAP} / ${POINTS_CAP} points; +${adj.appliedDelta} of +${rawDelta})`
          : baseReason;
      createdBy = String(body?.actorEmail || 'jadericsaldua.fitte@stg.ph');
    } else {
      return NextResponse.json({ ok: false, error: `Unknown action: ${action}` }, { status: 400 });
    }

    const tier = computeTier(nextBalance);
    const rewardRow = {
      email,
      name,
      tier,
      points: nextBalance,
      updated_at: now,
    };

    const ledgerEntry = {
      id: ledgerId,
      customer_email: email,
      delta: appliedDelta,
      balance_after: nextBalance,
      reason,
      created_by: createdBy,
      created_at: now,
    };

    let persisted = false;
    try {
      const { error: rErr } = await db.from('customer_rewards').upsert(rewardRow, { onConflict: 'email' });
      const { error: lErr } = await db.from('rewards_ledger').upsert(ledgerEntry, { onConflict: 'id', ignoreDuplicates: true });
      persisted = !rErr && !lErr;
    } catch {
      persisted = false;
    }

    const payload = {
      ok: true,
      action,
      previousBalance: currentBalance,
      credited: appliedDelta > 0 ? appliedDelta : 0,
      deducted: appliedDelta < 0 ? Math.abs(appliedDelta) : 0,
      appliedDelta,
      nextBalance,
      cap: POINTS_CAP,
      tier,
      paused,
      aboveCapPreserved,
      persisted,
      reward: rewardRow,
      ledgerEntry,
    };

    if (idempotencyKey) {
      processedKeys.set(idempotencyKey, payload);
    }

    return NextResponse.json(payload);
  } catch (err: unknown) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : 'Points operation failed.' },
      { status: 500 }
    );
  }
}
