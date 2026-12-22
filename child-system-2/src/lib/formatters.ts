export function formatPrice(amount: number): string {
  if (amount === undefined || amount === null || isNaN(amount)) return '₱0';
  
  const isWhole = amount % 1 === 0;
  return new Intl.NumberFormat('en-PH', {
    style: 'currency',
    currency: 'PHP',
    minimumFractionDigits: isWhole ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(amount).replace('PHP', '₱').trim();
}

export function formatDate(dateString: string): string {
  try {
    const d = new Date(dateString);
    return new Intl.DateTimeFormat('en-PH', {
      timeZone: 'Asia/Manila',
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    }).format(d);
  } catch (e) {
    return dateString;
  }
}

export function formatDateTime(dateString: string): string {
  try {
    const d = new Date(dateString);
    return new Intl.DateTimeFormat('en-PH', {
      timeZone: 'Asia/Manila',
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    }).format(d);
  } catch (e) {
    return dateString;
  }
}

export function getManilaYear(dateInput?: string | Date): number {
  const d = dateInput ? new Date(dateInput) : new Date();
  const valid = Number.isNaN(d.getTime()) ? new Date() : d;
  const part = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Manila',
    year: 'numeric',
  })
    .formatToParts(valid)
    .find(p => p.type === 'year')?.value;
  return Number(part) || valid.getFullYear();
}

export function getAvailableYears(values: Array<number | string | undefined | null>): number[] {
  const set = new Set<number>();
  values.forEach(v => {
    if (v === undefined || v === null || v === '') return;
    if (typeof v === 'number' && Number.isFinite(v) && v > 2000 && v < 2100) {
      set.add(Math.trunc(v));
    } else if (typeof v === 'string') {
      const yr = Number(v.slice(0, 4));
      if (Number.isFinite(yr) && yr > 2000 && yr < 2100) {
        set.add(Math.trunc(yr));
      } else {
        const dt = new Date(v);
        if (!Number.isNaN(dt.getTime())) set.add(getManilaYear(dt));
      }
    }
  });
  set.add(getManilaYear());
  return Array.from(set).sort((a, b) => b - a);
}

export function formatYearRange(years: number[]): string {
  if (!years.length) return String(getManilaYear());
  const min = Math.min(...years);
  const max = Math.max(...years);
  return min === max ? String(max) : `${min}–${max}`;
}
