import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { AlertTriangle, CheckCircle2, Info, TrendingDown, TrendingUp, X, XCircle } from "lucide-react";
import { formatDelta, formatMoney, formatPercent } from "../lib/format";
import { categoryIcon, categoryColor } from "../lib/categoryMeta";

/* ---------------- Toast ---------------- */

const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const idRef = useRef(0);

  const dismiss = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const push = useCallback(
    (message, variant = "success") => {
      const id = ++idRef.current;
      setToasts((prev) => [...prev.slice(-3), { id, message, variant }]);
      window.setTimeout(() => dismiss(id), 4200);
    },
    [dismiss]
  );

  const toast = useMemo(
    () => ({
      success: (m) => push(m, "success"),
      error: (m) => push(m, "error"),
      info: (m) => push(m, "info"),
    }),
    [push]
  );

  return (
    <ToastContext.Provider value={toast}>
      {children}
      <div className="toast-viewport" aria-live="polite" aria-atomic="false">
        {toasts.map((t) => {
          const Icon =
            t.variant === "error" ? XCircle : t.variant === "info" ? Info : CheckCircle2;
          return (
            <div key={t.id} className={`toast toast-${t.variant}`} role="status">
              <Icon size={18} aria-hidden="true" />
              <span>{t.message}</span>
              <button
                type="button"
                className="toast-close"
                onClick={() => dismiss(t.id)}
                aria-label="Dismiss notification"
              >
                <X size={15} />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast must be used within ToastProvider");
  return ctx;
}

/* ---------------- Page heading ---------------- */

export function PageHeading({ title, subtitle, actions }) {
  return (
    <div className="page-heading">
      <div>
        <h1>{title}</h1>
        {subtitle ? <p>{subtitle}</p> : null}
      </div>
      {actions ? <div className="page-heading-actions">{actions}</div> : null}
    </div>
  );
}

/* ---------------- Stat card with delta ---------------- */

// invert=true means "down is good" (expenses). Neutral/grey when pct is null.
// tint: navy | teal | emerald | rose | amber | slate (solid soft icon tile).
// description: optional supporting line under the delta. foot: optional custom footer node.
export function StatCard({ label, value, icon: Icon, deltaPct, invert = false, tint = "teal", description, foot }) {
  const hasDelta = deltaPct !== null && deltaPct !== undefined && Number.isFinite(Number(deltaPct));
  const isUp = hasDelta && Number(deltaPct) > 0;
  const isDown = hasDelta && Number(deltaPct) < 0;
  const good = hasDelta && (invert ? isDown || Number(deltaPct) === 0 : isUp || Number(deltaPct) === 0);

  return (
    <div className="stat-card">
      <div className="stat-card-top">
        <span className="stat-card-label">{label}</span>
        {Icon ? (
          <span className={`stat-icon stat-icon-${tint}`} aria-hidden="true">
            <Icon size={19} />
          </span>
        ) : null}
      </div>
      <div className="stat-card-value">{value}</div>
      {foot ? (
        foot
      ) : (
        <div className="stat-card-foot">
          {hasDelta ? (
            <>
              <span className={`delta-badge ${good ? "delta-good" : "delta-bad"}`}>
                {isUp ? <TrendingUp size={13} /> : isDown ? <TrendingDown size={13} /> : null}
                {formatDelta(deltaPct)}
              </span>
              <span className="stat-card-sub">vs last month</span>
            </>
          ) : (
            <span className="stat-card-sub">No data last month</span>
          )}
        </div>
      )}
      {description ? <div className="stat-card-desc">{description}</div> : null}
    </div>
  );
}

/* ---------------- Category badge ---------------- */

export function CategoryBadge({ category }) {
  if (!category) return null;
  const Icon = categoryIcon(category);
  return (
    <span className="category-badge">
      <span className="cat-dot-inline" style={{ background: categoryColor(category) }} aria-hidden="true" />
      <Icon size={13} aria-hidden="true" />
      {category}
    </span>
  );
}

/* ---------------- Chart tooltips (shared by Dashboard + Analytics) ---------------- */

function tooltipColor(entry) {
  return entry?.color || entry?.payload?.fill || entry?.fill || "#0F9D8A";
}

export function MoneyTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="chart-tooltip">
      {label ? <div className="chart-tooltip-title">{label}</div> : null}
      {payload.map((entry) => (
        <div className="chart-tooltip-row" key={entry.dataKey || entry.name}>
          <span>
            <span className="legend-swatch" style={{ background: tooltipColor(entry) }} aria-hidden="true" />
            {entry.name}
          </span>
          <strong>{formatMoney(entry.value)}</strong>
        </div>
      ))}
    </div>
  );
}

export function SavingsTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  const point = payload[0]?.payload || {};
  const rows = [
    { name: "Savings", value: formatMoney(point.savings), color: "#16A36A" },
    { name: "Savings rate", value: formatPercent(point.savingsPct), color: "#172B4D" },
    { name: "Income", value: formatMoney(point.income), color: "#0F9D8A" },
    { name: "Expenses", value: formatMoney(point.expenses), color: "#E05260" },
  ];
  return (
    <div className="chart-tooltip">
      {label ? <div className="chart-tooltip-title">{label}</div> : null}
      {rows.map((row) => (
        <div className="chart-tooltip-row" key={row.name}>
          <span>
            <span className="legend-swatch" style={{ background: row.color }} aria-hidden="true" />
            {row.name}
          </span>
          <strong>{row.value}</strong>
        </div>
      ))}
    </div>
  );
}

/* ---------------- Skeleton ---------------- */

export function Skeleton({ className = "" }) {
  return <div className={`skeleton ${className}`} aria-hidden="true" />;
}

export function StatCardSkeleton() {
  return (
    <div className="stat-card" aria-hidden="true">
      <Skeleton className="sk-label" />
      <Skeleton className="sk-value" />
      <Skeleton className="sk-foot" />
    </div>
  );
}

/* ---------------- Empty state ---------------- */

export function EmptyState({ icon: Icon, title, message, action }) {
  return (
    <div className="empty-state">
      {Icon ? (
        <span className="empty-icon" aria-hidden="true">
          <Icon size={26} />
        </span>
      ) : null}
      <h3>{title}</h3>
      {message ? <p>{message}</p> : null}
      {action}
    </div>
  );
}

/* ---------------- Confirm dialog ---------------- */

export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = "Delete",
  cancelLabel = "Cancel",
  danger = true,
  onConfirm,
  onCancel,
}) {
  const confirmRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.key === "Escape") onCancel();
    };
    document.addEventListener("keydown", onKey);
    // Move focus into the dialog for keyboard users.
    const t = window.setTimeout(() => confirmRef.current?.focus(), 30);
    return () => {
      document.removeEventListener("keydown", onKey);
      window.clearTimeout(t);
    };
  }, [open, onCancel]);

  if (!open) return null;

  return (
    <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onCancel()}>
      <div
        className="modal-card"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-title"
        aria-describedby="confirm-message"
      >
        <div className="modal-icon modal-icon-danger" aria-hidden="true">
          <AlertTriangle size={22} />
        </div>
        <h2 id="confirm-title">{title}</h2>
        <p id="confirm-message">{message}</p>
        <div className="modal-actions">
          <button type="button" className="secondary-btn" onClick={onCancel}>
            {cancelLabel}
          </button>
          <button
            type="button"
            ref={confirmRef}
            className={danger ? "danger-btn-solid" : ""}
            onClick={onConfirm}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

/* ---------------- Progress bar ---------------- */

// status: "ok" | "warning" (>=80%) | "exceeded" (>100%)
export function ProgressBar({ percent }) {
  const pct = Number(percent || 0);
  const clamped = Math.max(0, Math.min(100, pct));
  const status = pct > 100 ? "exceeded" : pct >= 80 ? "warning" : "ok";
  return (
    <div
      className={`progress-track progress-${status}`}
      role="progressbar"
      aria-valuenow={Math.round(pct)}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={`Budget used ${Math.round(pct)} percent`}
    >
      <div className="progress-fill" style={{ width: `${clamped}%` }} />
    </div>
  );
}
