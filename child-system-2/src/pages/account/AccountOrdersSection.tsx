import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Package,
  Download,
  Printer,
  Truck,
  SlidersHorizontal,
  RotateCcw,
  ChevronRight,
} from 'lucide-react';
import { Order } from '../../types';
import { formatPrice } from '../../lib/formatters';
import {
  formatPhtDateTime,
  formatFulfillmentLabel,
  getManilaYearMonth,
  getReceiptMeta,
  isActiveOrder,
  isAwaitingPaymentReview,
  downloadOrderReceiptPdf,
  printOrderReceipt,
  PHT_MONTHS,
} from './receiptPdf';

interface AccountOrdersSectionProps {
  orders: Order[];
  userEmail: string;
  loading: boolean;
  onSelectOrder: (order: Order) => void;
}

const PAGE_SIZE = 6;

export const AccountOrdersSection: React.FC<AccountOrdersSectionProps> = ({
  orders,
  userEmail,
  loading,
  onSelectOrder,
}) => {
  const [view, setView] = useState<'active' | 'history'>('history');
  const [yearFilter, setYearFilter] = useState<string>('all');
  const [monthFilter, setMonthFilter] = useState<string>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [visibleCount, setVisibleCount] = useState<number>(PAGE_SIZE);
  const [receiptMsg, setReceiptMsg] = useState<string | null>(null);

  const activeOrders = useMemo(() => orders.filter(isActiveOrder), [orders]);

  // Populate year/category/status strictly from the customer's full authorized history (PHT)
  const filterOptions = useMemo(() => {
    const years = new Set<number>();
    const categories = new Set<string>();
    const statuses = new Set<string>();

    for (const o of orders) {
      const ym = getManilaYearMonth(o.placed_at);
      if (ym) years.add(ym.year);
      if (o.status) statuses.add(o.status);
      for (const it of o.items || []) {
        if (it.category && String(it.category).trim()) {
          categories.add(String(it.category).trim());
        }
      }
    }

    return {
      years: Array.from(years).sort((a, b) => b - a),
      categories: Array.from(categories).sort(),
      statuses: Array.from(statuses),
    };
  }, [orders]);

  const filteredHistory = useMemo(() => {
    return orders.filter(o => {
      const ym = getManilaYearMonth(o.placed_at);
      if (yearFilter !== 'all' && (!ym || String(ym.year) !== yearFilter)) return false;
      if (monthFilter !== 'all' && (!ym || String(ym.monthIndex) !== monthFilter)) return false;
      if (categoryFilter !== 'all') {
        const hasCat = (o.items || []).some(
          it => String(it.category || '').trim() === categoryFilter
        );
        if (!hasCat) return false;
      }
      if (statusFilter !== 'all' && o.status !== statusFilter) return false;
      return true;
    });
  }, [orders, yearFilter, monthFilter, categoryFilter, statusFilter]);

  const listSource = view === 'active' ? activeOrders : filteredHistory;
  const paginated = listSource.slice(0, visibleCount);
  const hasMore = listSource.length > visibleCount;

  const hasActiveFilters =
    yearFilter !== 'all' ||
    monthFilter !== 'all' ||
    categoryFilter !== 'all' ||
    statusFilter !== 'all';

  const clearFilters = () => {
    setYearFilter('all');
    setMonthFilter('all');
    setCategoryFilter('all');
    setStatusFilter('all');
    setVisibleCount(PAGE_SIZE);
  };

  const handleDownload = (order: Order) => {
    const res = downloadOrderReceiptPdf(order, userEmail);
    setReceiptMsg(res.success ? `Downloaded PDF for ${order.order_number}.` : res.error || 'PDF download failed.');
    setTimeout(() => setReceiptMsg(null), 3000);
  };

  const handlePrint = (order: Order) => {
    const res = printOrderReceipt(order, userEmail);
    if (!res.success) {
      setReceiptMsg(res.error || 'Could not open print view.');
      setTimeout(() => setReceiptMsg(null), 3000);
    }
  };

  if (loading && orders.length === 0) {
    return (
      <div className="space-y-4 animate-pulse">
        <div className="h-10 w-64 rounded-full bg-[#FBE4EE]/70" />
        <div className="h-40 rounded-[24px] bg-white border border-[#702044]/10" />
        <div className="h-40 rounded-[24px] bg-white border border-[#702044]/10" />
      </div>
    );
  }

  return (
    <div className="space-y-3.5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <h2 className="font-heading text-2xl font-medium text-[#702044]">
          {view === 'active' ? 'Active Orders' : 'Order History'}
        </h2>

        {/* Two Views Switcher */}
        <div className="inline-flex rounded-full border border-[#702044]/15 bg-[#FFFDF9] p-1 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => { setView('active'); setVisibleCount(PAGE_SIZE); }}
            className={`min-h-[34px] rounded-full px-3.5 font-body text-xs font-semibold active:scale-95 transition-all ${
              view === 'active' ? 'bg-[#702044] text-[#FFFDF9]' : 'text-[#702044]/72 hover:text-[#702044]'
            }`}
          >
            Active ({activeOrders.length})
          </button>
          <button
            type="button"
            onClick={() => { setView('history'); setVisibleCount(PAGE_SIZE); }}
            className={`min-h-[34px] rounded-full px-3.5 font-body text-xs font-semibold active:scale-95 transition-all ${
              view === 'history' ? 'bg-[#702044] text-[#FFFDF9]' : 'text-[#702044]/72 hover:text-[#702044]'
            }`}
          >
            History ({orders.length})
          </button>
        </div>
      </div>

      {/* Order History Filters (Desktop bar / Mobile toggle panel) */}
      {view === 'history' && orders.length > 0 && (
        <div className="rounded-[18px] border border-[#702044]/12 bg-[#FBE7F0]/75 p-3 space-y-2.5">
          <div className="flex items-center justify-between md:hidden">
            <button
              type="button"
              onClick={() => setMobileFiltersOpen(o => !o)}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-full border border-[#702044]/20 px-4 text-xs font-semibold text-[#702044]"
            >
              <SlidersHorizontal className="h-3.5 w-3.5 text-[#E86A9B]" />
              Filters {hasActiveFilters ? '(Active)' : ''}
            </button>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="text-xs font-semibold text-[#E86A9B]"
              >
                Clear filters
              </button>
            )}
          </div>

          <div
            className={`${mobileFiltersOpen ? 'grid' : 'hidden'} md:grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5 text-xs`}
          >
            <select
              aria-label="Filter by year"
              value={yearFilter}
              onChange={e => { setYearFilter(e.target.value); setVisibleCount(PAGE_SIZE); }}
              className="h-10 rounded-full border border-[#702044]/15 bg-[#FFF7FB] px-3.5 text-[#702044] focus:outline-none focus:ring-2 focus:ring-[#E86A9B]"
            >
              <option value="all">All years</option>
              {filterOptions.years.map(yr => (
                <option key={yr} value={String(yr)}>{yr}</option>
              ))}
            </select>

            <select
              aria-label="Filter by month"
              value={monthFilter}
              onChange={e => { setMonthFilter(e.target.value); setVisibleCount(PAGE_SIZE); }}
              className="h-10 rounded-full border border-[#702044]/15 bg-[#FFF7FB] px-3.5 text-[#702044] focus:outline-none focus:ring-2 focus:ring-[#E86A9B]"
            >
              <option value="all">All months</option>
              {PHT_MONTHS.map((m, idx) => (
                <option key={m} value={String(idx)}>{m}</option>
              ))}
            </select>

            <select
              aria-label="Filter by product category"
              value={categoryFilter}
              onChange={e => { setCategoryFilter(e.target.value); setVisibleCount(PAGE_SIZE); }}
              className="h-10 rounded-full border border-[#702044]/15 bg-[#FFF7FB] px-3.5 text-[#702044] focus:outline-none focus:ring-2 focus:ring-[#E86A9B]"
            >
              <option value="all">All categories</option>
              {filterOptions.categories.map(cat => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>

            <select
              aria-label="Filter by order status"
              value={statusFilter}
              onChange={e => { setStatusFilter(e.target.value); setVisibleCount(PAGE_SIZE); }}
              className="h-10 rounded-full border border-[#702044]/15 bg-[#FFF7FB] px-3.5 text-[#702044] focus:outline-none focus:ring-2 focus:ring-[#E86A9B]"
            >
              <option value="all">All statuses</option>
              {filterOptions.statuses.map(st => (
                <option key={st} value={st}>{formatFulfillmentLabel(st)}</option>
              ))}
            </select>

            <button
              type="button"
              onClick={clearFilters}
              disabled={!hasActiveFilters}
              className="inline-flex h-10 items-center justify-center gap-1.5 rounded-full border border-[#702044]/15 px-4 font-semibold text-[#702044] hover:bg-[#FBE4EE]/60 disabled:opacity-40"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Clear filters
            </button>
          </div>
        </div>
      )}

      {receiptMsg && (
        <p
          role="status"
          aria-live="polite"
          className="rounded-xl bg-[#A7B897]/25 px-4 py-2 font-body text-xs font-medium text-[#3e5231]"
        >
          {receiptMsg}
        </p>
      )}

      {/* Empty States */}
      {listSource.length === 0 ? (
        <div className="rounded-[24px] border border-[#702044]/10 bg-white px-6 py-12 text-center space-y-3">
          <Package className="mx-auto h-7 w-7 text-[#E86A9B]/70" />
          <p className="font-heading text-xl text-[#702044]">
            {view === 'active'
              ? 'No orders on the way right now'
              : hasActiveFilters
              ? 'No orders match those filters'
              : 'You have not placed an order yet'}
          </p>
          <p className="font-body text-xs text-[#702044]/65">
            {view === 'active'
              ? 'Check Order History to review past purchases and receipts.'
              : hasActiveFilters
              ? 'Try clearing a filter to see your full purchase history.'
              : 'When you order from ALLURE, your deliveries and receipts will appear here.'}
          </p>
          <div className="pt-1">
            {hasActiveFilters ? (
              <button
                type="button"
                onClick={clearFilters}
                className="rounded-full bg-[#702044] px-6 py-2.5 text-xs font-semibold text-[#FFF7FB]"
              >
                Clear filters
              </button>
            ) : (
              <Link
                to="/shop"
                className="inline-block rounded-full bg-[#702044] px-6 py-2.5 text-xs font-semibold text-[#FFF7FB]"
              >
                Start shopping
              </Link>
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {paginated.map(order => {
            const meta = getReceiptMeta(order);
            const awaiting = isAwaitingPaymentReview(order);
            const itemsCount =
              order.items_count ||
              (order.items || []).reduce((acc, i) => acc + (i.quantity || 1), 0);

            return (
              <article
                key={order.order_number}
                className="group rounded-[20px] border border-[#702044]/12 bg-[#FFFDF9] p-4 transition-all duration-200 hover:border-[#702044]/25 space-y-3"
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 border-b border-[#702044]/10 pb-3.5">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-heading text-lg font-semibold text-[#702044] break-all">
                        {order.order_number}
                      </h3>
                      <span
                        className={`rounded-full px-2.5 py-0.5 font-body text-[10.5px] font-semibold ${
                          order.status === 'Cancelled'
                            ? 'bg-[#702044]/10 text-[#702044]'
                            : order.status === 'Delivered'
                            ? 'bg-[#A7B897]/25 text-[#3e5231]'
                            : 'bg-[#FBE4EE] text-[#702044]'
                        }`}
                      >
                        {formatFulfillmentLabel(order.status)}
                      </span>
                      {order.return_status && order.return_status !== 'None' && (
                        <span className="rounded-full bg-[#E86A9B]/15 px-2.5 py-0.5 font-body text-[10.5px] font-semibold text-[#9a2a59]">
                          {order.return_status}
                        </span>
                      )}
                    </div>
                    <p className="mt-1 font-body text-xs text-[#702044]/60">
                      {formatPhtDateTime(order.placed_at) || order.placed_at} · {itemsCount}{' '}
                      {itemsCount === 1 ? 'item' : 'items'}
                    </p>
                  </div>
                  <div className="sm:text-right shrink-0">
                    <p className="font-heading text-xl font-semibold text-[#702044]">
                      {formatPrice(order.total)}
                    </p>
                    <p className="font-body text-[11px] text-[#702044]/55">{meta.label}</p>
                  </div>
                </div>

                {/* Item thumbnails */}
                <div className="flex flex-wrap items-center gap-2.5">
                  {(order.items || []).slice(0, 4).map((item, i) => (
                    <div
                      key={`${item.product_id}-${i}`}
                      className="flex items-center gap-2 rounded-xl border border-[#702044]/10 bg-[#FFF7FB] px-2.5 py-1.5 max-w-full"
                    >
                      <div className="h-9 w-9 shrink-0 overflow-hidden rounded-lg bg-[#FBE4EE]/60 flex items-center justify-center">
                        {item.image ? (
                          <img src={item.image} alt={item.name} className="h-full w-full object-cover" />
                        ) : (
                          <Package className="h-4 w-4 text-[#702044]/40" />
                        )}
                      </div>
                      <span className="font-body text-xs text-[#702044] truncate max-w-[160px]">
                        {item.name}
                      </span>
                    </div>
                  ))}
                  {(order.items || []).length > 4 && (
                    <span className="font-body text-xs text-[#702044]/55">
                      +{(order.items || []).length - 4} more
                    </span>
                  )}
                </div>

                {/* Actions */}
                <div className="flex flex-wrap items-center justify-between gap-2.5 pt-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onSelectOrder(order)}
                      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-[#702044] px-5 py-2 font-body text-xs font-semibold text-[#FFF7FB] hover:bg-[#4E122D] transition-colors"
                    >
                      {awaiting ? 'View order' : 'View details'}
                      <ChevronRight className="h-3.5 w-3.5" />
                    </button>
                    {!awaiting && order.status !== 'Cancelled' && (
                      <Link
                        to={`/track-order?ref=${encodeURIComponent(order.order_number)}&email=${encodeURIComponent(order.user_email)}`}
                        className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-[#702044]/20 bg-white px-4 py-2 font-body text-xs font-semibold text-[#702044] hover:bg-[#FBE4EE] transition-colors"
                      >
                        <Truck className="h-3.5 w-3.5 text-[#E86A9B]" />
                        Track order
                      </Link>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleDownload(order)}
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-[#702044]/15 px-3.5 py-1.5 font-body text-[11px] font-semibold text-[#702044]/80 hover:bg-[#FBE4EE]/60"
                    >
                      <Download className="h-3.5 w-3.5" />
                      Download PDF
                    </button>
                    <button
                      type="button"
                      onClick={() => handlePrint(order)}
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-[#702044]/15 px-3.5 py-1.5 font-body text-[11px] font-semibold text-[#702044]/80 hover:bg-[#FBE4EE]/60"
                    >
                      <Printer className="h-3.5 w-3.5" />
                      Print
                    </button>
                  </div>
                </div>
              </article>
            );
          })}

          {hasMore && (
            <div className="pt-2 text-center">
              <button
                type="button"
                onClick={() => setVisibleCount(c => c + PAGE_SIZE)}
                className="min-h-[44px] rounded-full border border-[#702044]/20 bg-white px-7 py-2.5 font-body text-xs font-semibold text-[#702044] hover:bg-[#FBE4EE]"
              >
                Load more orders ({listSource.length - visibleCount} remaining)
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
