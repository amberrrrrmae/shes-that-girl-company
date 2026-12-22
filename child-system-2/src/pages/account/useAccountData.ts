import { useEffect, useState, useCallback, useRef } from 'react';
import { useStore } from '../../context/StoreContext';
import { supabase } from '../../lib/supabase';
import { Order, SavedAddress, SupportTicket } from '../../types';

export interface AccountRewardsRow {
  id: string;
  user_email: string;
  type: 'earn' | 'redeem' | 'adjust' | 'expire';
  points: number;
  balance_after: number;
  order_number?: string | null;
  note: string;
  created_at: string;
}

function isUuid(value?: string | null): boolean {
  if (!value) return false;
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
}

export function useAccountData() {
  const store = useStore();
  const currentUser = store.currentUser;
  const currentUserId = currentUser?.id || '';
  const cleanEmail = currentUser?.email?.trim().toLowerCase() || '';

  const [accountOrders, setAccountOrders] = useState<Order[]>([]);
  const [rewardsLedger, setRewardsLedger] = useState<AccountRewardsRow[]>([]);
  const [accountTickets, setAccountTickets] = useState<SupportTicket[]>([]);
  const [authProvider, setAuthProvider] = useState<'google' | 'email'>('email');
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const debounceRef = useRef<number | null>(null);
  const reqSeqRef = useRef<number>(0);

  const loadAccountData = useCallback(async () => {
    const seq = ++reqSeqRef.current;
    if (!cleanEmail && !currentUserId) {
      setAccountOrders([]);
      setRewardsLedger([]);
      setAccountTickets([]);
      setLoading(false);
      setError(null);
      return;
    }

    setError(null);
    try {
      const customerQuery = isUuid(currentUserId)
        ? supabase.from('customers').select('*').eq('user_id', currentUserId).maybeSingle()
        : supabase.from('customers').select('*').ilike('email', cleanEmail).maybeSingle();

      const [ordRes, ledRes, tktRes, custRes, userRes] = await Promise.all([
        cleanEmail
          ? supabase
              .from('orders')
              .select('*')
              .ilike('user_email', cleanEmail)
              .order('placed_at', { ascending: false })
          : Promise.resolve({ data: [], error: null }),
        cleanEmail
          ? supabase
              .from('rewards_ledger')
              .select('*')
              .ilike('user_email', cleanEmail)
              .order('created_at', { ascending: false })
          : Promise.resolve({ data: [], error: null }),
        cleanEmail
          ? supabase
              .from('tickets')
              .select('*')
              .ilike('email', cleanEmail)
              .order('created_at', { ascending: false })
          : Promise.resolve({ data: [], error: null }),
        customerQuery,
        supabase.auth.getUser(),
      ]);

      // Drop stale responses if user signed out or switched accounts mid-request
      if (seq !== reqSeqRef.current) return;

      if (ordRes.error) {
        setError(ordRes.error.message || 'Unable to load your orders.');
      } else {
        const dbOrders: Order[] = (ordRes.data || []).map((o: any) => ({
          ...o,
          items: Array.isArray(o.items) ? o.items : [],
          subtotal: Number(o.subtotal || 0),
          discount: Number(o.discount || 0),
          shipping_fee: Number(o.shipping_fee || 0),
          total: Number(o.total || 0),
          points_earned: Number(o.points_earned || 0),
          points_redeemed: Number(o.points_redeemed || 0),
        }));
        setAccountOrders(dbOrders);
      }

      if (!ledRes.error && Array.isArray(ledRes.data)) {
        setRewardsLedger(ledRes.data as AccountRewardsRow[]);
      }

      if (!tktRes.error && Array.isArray(tktRes.data)) {
        setAccountTickets(
          tktRes.data.map((t: any, idx: number) => ({
            ...t,
            ticket_number: t.ticket_number || `TCK-${10030 - idx}`,
            replies: Array.isArray(t.replies) ? t.replies : [],
          })) as SupportTicket[]
        );
      }

      if (!custRes.error && custRes.data && currentUser) {
        const fresh = custRes.data;
        const freshName = (fresh.full_name || '').trim();
        const existingName = (currentUser.full_name || '').trim();
        const nextPoints = Number(fresh.points ?? currentUser.points);
        const nextSpent = Number(fresh.total_spent ?? currentUser.total_spent);
        const nextName = freshName || existingName;
        const nextPhone = fresh.phone ?? currentUser.phone;
        const nextAddresses = Array.isArray(fresh.addresses) ? fresh.addresses : currentUser.addresses;
        const changed =
          nextPoints !== currentUser.points ||
          nextSpent !== currentUser.total_spent ||
          nextName !== currentUser.full_name ||
          nextPhone !== currentUser.phone ||
          fresh.tier !== currentUser.tier ||
          JSON.stringify(nextAddresses) !== JSON.stringify(currentUser.addresses);
        if (changed) {
          store.setCurrentUser({
            ...currentUser,
            full_name: nextName,
            phone: nextPhone,
            points: nextPoints,
            total_spent: nextSpent,
            order_count: Number(fresh.order_count ?? currentUser.order_count),
            tier: fresh.tier === 'Plum' || fresh.tier === 'Rose' ? fresh.tier : 'Blush',
            segment: fresh.segment === 'VIP' || fresh.segment === 'Loyal' ? fresh.segment : 'New',
            addresses: nextAddresses,
          });
        }
      }

      const provider =
        userRes?.data?.user?.app_metadata?.provider ||
        userRes?.data?.user?.identities?.[0]?.provider;
      setAuthProvider(provider === 'google' ? 'google' : 'email');
    } catch (err: any) {
      if (seq !== reqSeqRef.current) return;
      setError(err?.message || 'Unable to sync account data.');
    } finally {
      if (seq === reqSeqRef.current) {
        setLoading(false);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cleanEmail, currentUserId]);

  // Immediately reset account-scoped view state whenever signed-in user changes
  useEffect(() => {
    setAccountOrders([]);
    setRewardsLedger([]);
    setAccountTickets([]);
    setError(null);
    setLoading(true);
    void loadAccountData();
  }, [loadAccountData]);

  // Dedicated Realtime sync strictly scoped to account view; cleaned up on unmount/sign-out
  useEffect(() => {
    if (!cleanEmail) return;
    const scheduleRefresh = () => {
      if (debounceRef.current) window.clearTimeout(debounceRef.current);
      debounceRef.current = window.setTimeout(() => {
        void loadAccountData();
      }, 250);
    };

    const channel = supabase
      .channel(`allure-account-${cleanEmail.replace(/[^a-z0-9]/g, '_')}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'orders' }, scheduleRefresh)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'customers' }, scheduleRefresh)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'rewards_ledger' }, scheduleRefresh)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'tickets' }, scheduleRefresh)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'coupons' }, scheduleRefresh)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'favorites' }, scheduleRefresh)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'products' }, scheduleRefresh)
      .subscribe();

    return () => {
      if (debounceRef.current) window.clearTimeout(debounceRef.current);
      void supabase.removeChannel(channel);
    };
  }, [cleanEmail, loadAccountData]);

  // Merge accountOrders with any newly placed orders from context (deduped by order_number, newest first)
  const mergedOrders: Order[] = (() => {
    if (!cleanEmail) return [];
    const byNum = new Map<string, Order>();
    for (const o of accountOrders) {
      if (o.user_email.toLowerCase() === cleanEmail) byNum.set(o.order_number, o);
    }
    for (const o of store.orders) {
      if (o.user_email.toLowerCase() === cleanEmail && !byNum.has(o.order_number)) {
        byNum.set(o.order_number, o);
      }
    }
    return Array.from(byNum.values()).sort(
      (a, b) => new Date(b.placed_at).getTime() - new Date(a.placed_at).getTime()
    );
  })();

  const saveProfile = async (payload: { full_name: string; phone: string }) => {
    if (!currentUser || (!cleanEmail && !currentUserId)) return { success: false, error: 'Not signed in.' };
    const cleanName = payload.full_name.trim();
    const cleanPhone = payload.phone.trim();
    if (!cleanName) return { success: false, error: 'Full name is required.' };

    const updateQuery = isUuid(currentUserId)
      ? supabase
          .from('customers')
          .update({ full_name: cleanName, phone: cleanPhone, updated_at: new Date().toISOString() })
          .eq('user_id', currentUserId)
      : supabase
          .from('customers')
          .update({ full_name: cleanName, phone: cleanPhone, updated_at: new Date().toISOString() })
          .ilike('email', cleanEmail);

    const { error: upErr } = await updateQuery;

    if (upErr) return { success: false, error: upErr.message || 'Could not save profile.' };

    store.setCurrentUser({ ...currentUser, full_name: cleanName, phone: cleanPhone });
    return { success: true };
  };

  const saveAddresses = async (nextAddresses: SavedAddress[]) => {
    if (!currentUser || (!cleanEmail && !currentUserId)) return { success: false, error: 'Not signed in.' };
    const updateQuery = isUuid(currentUserId)
      ? supabase
          .from('customers')
          .update({ addresses: nextAddresses, updated_at: new Date().toISOString() })
          .eq('user_id', currentUserId)
      : supabase
          .from('customers')
          .update({ addresses: nextAddresses, updated_at: new Date().toISOString() })
          .ilike('email', cleanEmail);

    const { error: upErr } = await updateQuery;

    if (upErr) return { success: false, error: upErr.message || 'Could not save address changes.' };

    store.setCurrentUser({ ...currentUser, addresses: nextAddresses });
    return { success: true };
  };

  const removeFavoritePersisted = async (productId: string) => {
    if (!cleanEmail) return { success: false, error: 'Not signed in.' };
    const { error: delErr } = await supabase
      .from('favorites')
      .delete()
      .ilike('user_email', cleanEmail)
      .eq('product_id', productId);

    if (delErr) {
      return { success: false, error: delErr.message || 'Could not remove favorite. Please retry.' };
    }
    if (store.isFavorite(productId)) {
      store.toggleFavorite(productId);
    }
    return { success: true };
  };

  return {
    ...store,
    accountOrders: mergedOrders,
    rewardsLedger,
    accountTickets,
    authProvider,
    authLoading: store.authLoading,
    loading,
    error,
    reloadAccountData: loadAccountData,
    saveProfile,
    saveAddresses,
    removeFavoritePersisted,
  };
}
