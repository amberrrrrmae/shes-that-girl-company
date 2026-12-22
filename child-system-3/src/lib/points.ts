import { RewardTier } from './types';

export const POINTS_CAP = 500;
export const REDEEM_POINTS_COST = 500;
export const DEFAULT_EARN_RATE_PESO = 100;

export const LS_REWARDS_MAP = 'fitte:customer_rewards_map';
export const LS_REWARDS_LEDGER_EXTRA = 'fitte:rewards_ledger_extra';
export const LS_REDEEMABLE_MAP = 'fitte:redeemable_product_map';

export function computeTier(points: number): RewardTier {
  const safe = Math.max(0, Math.floor(Number(points) || 0));
  if (safe >= 1200) return 'Plum';
  if (safe >= 500) return 'Rose';
  return 'Blush';
}

export function computePurchasePoints(
  earnableAmountPeso: number,
  earnRatePeso: number = DEFAULT_EARN_RATE_PESO
): number {
  const rate = Math.max(1, Number(earnRatePeso) || DEFAULT_EARN_RATE_PESO);
  const amt = Math.max(0, Number(earnableAmountPeso) || 0);
  return Math.floor(amt / rate);
}

export interface CappedEarnResult {
  credited: number;
  nextBalance: number;
  paused: boolean;
  capped: boolean;
  aboveCapPreserved: boolean;
}

export function computeCappedEarn(
  currentPoints: number,
  rawEarned: number,
  cap: number = POINTS_CAP
): CappedEarnResult {
  const safeCurrent = Math.max(0, Math.floor(Number(currentPoints) || 0));
  const safeRaw = Math.max(0, Math.floor(Number(rawEarned) || 0));
  const safeCap = Math.max(0, Math.floor(Number(cap) || POINTS_CAP));

  if (safeCurrent >= safeCap) {
    return {
      credited: 0,
      nextBalance: safeCurrent,
      paused: true,
      capped: safeRaw > 0,
      aboveCapPreserved: safeCurrent > safeCap,
    };
  }

  const room = safeCap - safeCurrent;
  const credited = Math.min(safeRaw, room);
  const nextBalance = safeCurrent + credited;
  return {
    credited,
    nextBalance,
    paused: nextBalance >= safeCap,
    capped: credited < safeRaw,
    aboveCapPreserved: false,
  };
}

export interface AdminAdjustResult {
  appliedDelta: number;
  nextBalance: number;
  paused: boolean;
  aboveCapPreserved: boolean;
}

export function computeAdminAdjustment(
  currentPoints: number,
  delta: number,
  cap: number = POINTS_CAP
): AdminAdjustResult {
  const safeCurrent = Math.max(0, Math.floor(Number(currentPoints) || 0));
  const safeDelta = Math.trunc(Number(delta) || 0);
  const safeCap = Math.max(0, Math.floor(Number(cap) || POINTS_CAP));

  if (safeDelta < 0) {
    const nextBalance = Math.max(0, safeCurrent + safeDelta);
    return {
      appliedDelta: nextBalance - safeCurrent,
      nextBalance,
      paused: nextBalance >= safeCap,
      aboveCapPreserved: nextBalance > safeCap,
    };
  }

  const earn = computeCappedEarn(safeCurrent, safeDelta, safeCap);
  return {
    appliedDelta: earn.credited,
    nextBalance: earn.nextBalance,
    paused: earn.paused,
    aboveCapPreserved: earn.aboveCapPreserved,
  };
}

export function isProductEligibleForRedemption(
  product: { id?: string; slug?: string; redeem_eligible?: boolean } | null | undefined,
  redeemableMap?: Record<string, boolean>
): boolean {
  if (!product) return false;
  if (redeemableMap) {
    if (product.slug && typeof redeemableMap[product.slug] === 'boolean') {
      return redeemableMap[product.slug];
    }
    if (product.id && typeof redeemableMap[product.id] === 'boolean') {
      return redeemableMap[product.id];
    }
  }
  if (typeof product.redeem_eligible === 'boolean') {
    return product.redeem_eligible;
  }
  return true;
}

export function buildRedemptionNoteTag(
  productName: string,
  color: string,
  size: string,
  unitPrice: number
): string {
  const variant = [color, size].filter(Boolean).join('/');
  const safePrice = Math.max(0, Math.round(Number(unitPrice) || 0));
  return `Points: -${REDEEM_POINTS_COST} pts (1x ${productName}${variant ? ` · ${variant}` : ''} · -₱${safePrice})`;
}

export interface ParsedOrderPointsMeta {
  pointsRedeemed: number;
  discount: number;
  itemLabel: string;
}

export function parseOrderPointsMeta(
  notes?: string | null,
  _orderTotal?: number
): ParsedOrderPointsMeta {
  const raw = String(notes || '');
  if (!raw) return { pointsRedeemed: 0, discount: 0, itemLabel: '' };

  const match = raw.match(/Points:\s*-?(\d+)\s*pts(?:\s*\(([^)]*)\))?/i);
  if (match) {
    const pointsRedeemed = Number(match[1]) || 0;
    const inner = match[2] || '';
    const priceMatch = inner.match(/-₱([\d,]+(?:\.\d+)?)/);
    const discount = priceMatch ? Number(priceMatch[1].replace(/,/g, '')) || 0 : 0;
    const itemLabel = inner.replace(/\s*·\s*-₱[\d,]+(?:\.\d+)?/, '').trim();
    return { pointsRedeemed, discount, itemLabel };
  }

  const legacyMatch = raw.match(/Rewards:\s*-?(\d+)\s*pts/i);
  if (legacyMatch) {
    const pts = Number(legacyMatch[1]) || 0;
    return { pointsRedeemed: pts, discount: pts, itemLabel: '' };
  }

  return { pointsRedeemed: 0, discount: 0, itemLabel: '' };
}
