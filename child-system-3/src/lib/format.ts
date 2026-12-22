export function formatCurrency(amount: number): string {
  return `₱${Math.round(amount).toLocaleString('en-PH')}`;
}

export function formatCompactCurrency(amount: number): string {
  if (amount >= 1_000_000) {
    const m = (amount / 1_000_000).toFixed(1).replace(/\.0$/, '');
    return `₱${m}M`;
  }
  if (amount >= 1_000) {
    const k = (amount / 1_000).toFixed(1).replace(/\.0$/, '');
    return `₱${k}k`;
  }
  return `₱${Math.round(amount)}`;
}
