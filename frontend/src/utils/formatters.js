/**
 * Parse backend ISO timestamps (naive UTC strings) reliably into Date objects.
 */
export function parseUtcDate(value) {
  if (!value) return null;
  const hasZone = /([zZ]|[+-]\d{2}:\d{2})$/.test(value);
  return new Date(hasZone ? value : `${value}Z`);
}

export function formatEventDate(value) {
  const date = parseUtcDate(value);
  if (!date || Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(date);
}

export function formatCurrency(amount) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(Number(amount || 0));
}

export function toLocalDateTimeInputValue(isoString) {
  const date = parseUtcDate(isoString);
  if (!date || Number.isNaN(date.getTime())) return '';
  const offsetMs = date.getTimezoneOffset() * 60000;
  return new Date(date.getTime() - offsetMs).toISOString().slice(0, 16);
}

export function isEventStarted(isoString) {
  const date = parseUtcDate(isoString);
  if (!date) return false;
  return date.getTime() <= Date.now();
}

export const CATEGORY_STYLES = {
  concert: {
    badge: 'bg-fuchsia-500/15 text-fuchsia-300 border-fuchsia-500/30',
    accent: 'from-fuchsia-500 to-indigo-500',
  },
  conference: {
    badge: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
    accent: 'from-sky-500 to-cyan-400',
  },
  sports: {
    badge: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
    accent: 'from-emerald-500 to-teal-400',
  },
  theatre: {
    badge: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
    accent: 'from-amber-500 to-orange-500',
  },
  default: {
    badge: 'bg-indigo-500/15 text-indigo-300 border-indigo-500/30',
    accent: 'from-indigo-500 to-violet-500',
  },
};

export function getCategoryStyle(category) {
  const key = (category || '').toLowerCase();
  return CATEGORY_STYLES[key] || CATEGORY_STYLES.default;
}
