// Shared formatting helpers — single source of truth for money, dates and
// percentages across every page. All financial values come from the API;
// these helpers only format, never invent numbers.

export function formatMoney(value) {
  const num = Number(value || 0);
  if (!Number.isFinite(num)) return "₹0";
  return `₹${num.toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function formatMoneyShort(value) {
  const num = Number(value || 0);
  if (!Number.isFinite(num)) return "₹0";
  return `₹${num.toLocaleString("en-IN", { maximumFractionDigits: 0 })}`;
}

export function formatDate(value) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function formatPercent(value, digits = 1) {
  if (value === null || value === undefined || !Number.isFinite(Number(value))) {
    return "—";
  }
  return `${Number(value).toFixed(digits)}%`;
}

// Percentage change from previous -> current.
// Returns null when there is no meaningful previous value (0 / missing),
// so the UI can render "—" instead of a fabricated 0% or Infinity.
export function percentChange(current, previous) {
  const cur = Number(current || 0);
  const prev = Number(previous || 0);
  if (!Number.isFinite(cur) || !Number.isFinite(prev) || prev === 0) {
    return null;
  }
  return ((cur - prev) / Math.abs(prev)) * 100;
}

// Human label for a percent-change delta, e.g. "12.4% vs last month".
export function formatDelta(pct) {
  if (pct === null || pct === undefined || !Number.isFinite(Number(pct))) {
    return "—";
  }
  const sign = Number(pct) > 0 ? "+" : "";
  return `${sign}${Number(pct).toFixed(1)}%`;
}

export function greetingForHour(date = new Date()) {
  const hour = date.getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

export function formatLongDate(date = new Date()) {
  return date.toLocaleDateString("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export function monthLabel(month, year) {
  const date = new Date(year, (month || 1) - 1, 1);
  return date.toLocaleDateString("en-IN", { month: "long", year: "numeric" });
}
