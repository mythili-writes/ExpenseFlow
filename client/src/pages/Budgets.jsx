import { useCallback, useEffect, useMemo, useState } from "react";
import { Pencil, Trash2, Wallet, AlertTriangle, ShieldAlert, Target, TrendingDown, TrendingUp, Landmark, Percent } from "lucide-react";
import API, { getErrorMessage } from "../services/api";
import {
  PageHeading,
  ConfirmDialog,
  EmptyState,
  ProgressBar,
  StatCard,
  useToast,
} from "../components/ui";
import { formatMoney, formatPercent, monthLabel } from "../lib/format";
import { EXPENSE_CATEGORIES } from "../lib/categories";
import { categoryIcon, categoryColor } from "../lib/categoryMeta";

const now = new Date();

const initialForm = {
  category: "Food",
  monthlyLimit: "",
  month: now.getMonth() + 1,
  year: now.getFullYear(),
};

const MONTHS = Array.from({ length: 12 }, (_, i) => ({
  value: i + 1,
  label: new Date(2000, i).toLocaleString("en-IN", { month: "long" }),
}));

function validate(form) {
  const errors = {};
  const limit = Number(form.monthlyLimit);
  if (form.monthlyLimit === "" || !Number.isFinite(limit) || limit <= 0) {
    errors.monthlyLimit = "Monthly limit must be greater than 0.";
  }
  const month = Number(form.month);
  if (!Number.isInteger(month) || month < 1 || month > 12) {
    errors.month = "Please pick a month.";
  }
  const year = Number(form.year);
  if (!Number.isInteger(year) || year < 2000) {
    errors.year = "Please enter a valid year.";
  }
  return errors;
}

function budgetStatus(budget) {
  const pct = budget.utilizationPct;
  if (pct === null || pct === undefined) return null;
  if (pct > 100) {
    return {
      className: "budget-status-exceeded",
      label: `Exceeded by ${formatMoney(Math.abs(budget.remaining || 0))}`,
    };
  }
  if (pct >= 80) return { className: "budget-status-warning", label: "Approaching limit" };
  return { className: "budget-status-ok", label: "On track" };
}

export default function Budgets() {
  const [budgets, setBudgets] = useState([]);
  const [summary, setSummary] = useState(null);
  const [form, setForm] = useState(initialForm);
  const [fieldErrors, setFieldErrors] = useState({});
  const [editingId, setEditingId] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [pendingDelete, setPendingDelete] = useState(null);
  const [period, setPeriod] = useState({
    month: now.getMonth() + 1,
    year: now.getFullYear(),
  });
  const toast = useToast();

  const loadBudgets = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await API.get("/budgets", {
        params: { month: period.month, year: period.year },
      });
      // New shape: { budgets, summary }. Tolerate a bare array just in case.
      if (Array.isArray(data)) {
        setBudgets(data);
        setSummary(null);
      } else {
        setBudgets(data.budgets || []);
        setSummary(data.summary || null);
      }
      setError("");
    } catch (err) {
      setError(getErrorMessage(err, "Unable to load budgets."));
    } finally {
      setLoading(false);
    }
  }, [period]);

  useEffect(() => {
    loadBudgets();
  }, [loadBudgets]);

  // Years offered in the period selector: from the earliest budget year to
  // next year, collapsing to just the current year when there are no budgets.
  const yearOptions = useMemo(() => {
    const years = new Set([now.getFullYear(), period.year]);
    for (const b of budgets) years.add(b.year);
    return [...years].sort((a, b) => b - a);
  }, [budgets, period.year]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const errors = validate(form);
    setFieldErrors(errors);
    if (Object.keys(errors).length) return;

    setSaving(true);
    setError("");
    try {
      const payload = {
        category: form.category,
        monthlyLimit: Number(form.monthlyLimit),
        month: Number(form.month),
        year: Number(form.year),
      };

      if (editingId) {
        await API.put(`/budgets/${editingId}`, payload);
        toast.success("Budget updated.");
      } else {
        await API.post("/budgets", payload);
        toast.success("Budget created.");
      }

      setForm(initialForm);
      setFieldErrors({});
      setEditingId(null);
      // Jump the list to the month the budget belongs to so its utilisation shows.
      setPeriod({ month: payload.month, year: payload.year });
      loadBudgets();
    } catch (err) {
      setError(getErrorMessage(err, "Could not save budget."));
    } finally {
      setSaving(false);
    }
  };

  const editBudget = (budget) => {
    setEditingId(budget._id);
    setFieldErrors({});
    setForm({
      category: budget.category,
      monthlyLimit: budget.monthlyLimit,
      month: budget.month,
      year: budget.year,
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const cancelEdit = () => {
    setEditingId(null);
    setForm(initialForm);
    setFieldErrors({});
  };

  const deleteBudget = async () => {
    if (!pendingDelete) return;
    try {
      await API.delete(`/budgets/${pendingDelete._id}`);
      toast.success("Budget deleted.");
      if (editingId === pendingDelete._id) cancelEdit();
      setPendingDelete(null);
      loadBudgets();
    } catch (err) {
      toast.error(getErrorMessage(err, "Could not delete budget."));
      setPendingDelete(null);
    }
  };

  return (
    <div>
      <PageHeading
        title="Budgets"
        subtitle="Set monthly spending limits and track utilisation against your actual expenses."
      />

      <form className="content-card" onSubmit={handleSubmit} noValidate>
        <div className="form-card-head">
          <span className="form-head-icon" aria-hidden="true">
            <Target size={19} />
          </span>
          <div>
            <h2>{editingId ? "Edit Budget" : "Create Budget"}</h2>
            <p>Set a monthly limit for a category — utilisation tracks your real spending.</p>
          </div>
        </div>
        {error && <p className="error">{error}</p>}

        <div className="form-grid">
          <label>
            Category
            <select
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
            >
              {EXPENSE_CATEGORIES.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </label>

          <label>
            Monthly Limit (₹)
            <input
              type="number"
              min="1"
              step="0.01"
              value={form.monthlyLimit}
              onChange={(e) => setForm({ ...form, monthlyLimit: e.target.value })}
              placeholder="e.g. 5000"
            />
            {fieldErrors.monthlyLimit && (
              <span className="field-error">{fieldErrors.monthlyLimit}</span>
            )}
          </label>

          <label>
            Month
            <select
              value={form.month}
              onChange={(e) => setForm({ ...form, month: e.target.value })}
            >
              {MONTHS.map((m) => (
                <option key={m.value} value={m.value}>
                  {m.label}
                </option>
              ))}
            </select>
            {fieldErrors.month && <span className="field-error">{fieldErrors.month}</span>}
          </label>

          <label>
            Year
            <input
              type="number"
              value={form.year}
              onChange={(e) => setForm({ ...form, year: e.target.value })}
            />
            {fieldErrors.year && <span className="field-error">{fieldErrors.year}</span>}
          </label>
        </div>

        <div className="form-actions">
          <button type="submit" disabled={saving}>
            {saving ? (
              <>
                <span className="spinner" aria-hidden="true" /> Saving…
              </>
            ) : editingId ? (
              "Update Budget"
            ) : (
              "Save Budget"
            )}
          </button>
          {editingId && (
            <button type="button" className="secondary-btn" onClick={cancelEdit} disabled={saving}>
              Cancel
            </button>
          )}
        </div>
      </form>

      <div className="content-card">
        <div className="page-heading" style={{ marginBottom: 16 }}>
          <div>
            <h2 style={{ margin: 0 }}>Your Budgets</h2>
            <p className="content-card-sub" style={{ margin: "4px 0 0" }}>
              Showing {monthLabel(period.month, period.year)}. Spent is calculated
              from your expense transactions in that category and month.
            </p>
          </div>
          <div className="page-heading-actions">
            <label style={{ minWidth: 150 }}>
              Month
              <select
                value={period.month}
                onChange={(e) => setPeriod({ ...period, month: Number(e.target.value) })}
                aria-label="Budget month"
              >
                {MONTHS.map((m) => (
                  <option key={m.value} value={m.value}>
                    {m.label}
                  </option>
                ))}
              </select>
            </label>
            <label style={{ minWidth: 110 }}>
              Year
              <select
                value={period.year}
                onChange={(e) => setPeriod({ ...period, year: Number(e.target.value) })}
                aria-label="Budget year"
              >
                {yearOptions.map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>

        {summary && budgets.length ? (
          <div className="budget-summary">
            <StatCard
              label="Total limit"
              value={formatMoney(summary.totalLimit)}
              icon={Landmark}
              tint="navy"
              deltaPct={null}
              foot={<div className="stat-card-foot"><span className="stat-card-sub">Across {budgets.length} {budgets.length === 1 ? "budget" : "budgets"} this month</span></div>}
            />
            <StatCard
              label="Total spent"
              value={formatMoney(summary.totalSpent)}
              icon={TrendingDown}
              tint="rose"
              deltaPct={null}
              foot={<div className="stat-card-foot"><span className="stat-card-sub">From your expense transactions</span></div>}
            />
            <StatCard
              label="Remaining"
              value={formatMoney(summary.totalRemaining)}
              icon={Wallet}
              tint="teal"
              deltaPct={null}
              foot={<div className="stat-card-foot"><span className="stat-card-sub">Limit minus spent</span></div>}
            />
            <StatCard
              label="Overall used"
              value={formatPercent(summary.utilizationPct)}
              icon={Percent}
              tint="amber"
              deltaPct={null}
              foot={
                <div style={{ marginTop: 4 }}>
                  <ProgressBar percent={summary.utilizationPct} />
                </div>
              }
            />
          </div>
        ) : null}

        {loading ? (
          <div className="page-spinner" aria-busy="true">
            <span className="spinner spinner-light" aria-hidden="true" />
          </div>
        ) : budgets.length ? (
          <div className="budget-grid">
            {budgets.map((budget) => {
              const status = budgetStatus(budget);
              const CatIcon = categoryIcon(budget.category);
              const color = categoryColor(budget.category);
              const over = Number(budget.remaining) < 0;
              return (
                <article className="budget-card" key={budget._id}>
                  <div className="budget-row-head">
                    <div style={{ display: "flex", alignItems: "center", gap: 12, minWidth: 0 }}>
                      <span
                        className="budget-icon"
                        style={{ background: `${color}1A`, color }}
                        aria-hidden="true"
                      >
                        <CatIcon size={19} />
                      </span>
                      <div>
                        <div className="budget-category">{budget.category}</div>
                        <div className="budget-meta">
                          {monthLabel(budget.month, budget.year)} · Limit {formatMoney(budget.monthlyLimit)}
                        </div>
                      </div>
                    </div>
                    <div style={{ textAlign: "right" }}>
                      <div className="budget-pct">{formatPercent(budget.utilizationPct)}</div>
                      <div className="budget-pct-label">utilised</div>
                    </div>
                  </div>

                  <div className="budget-amounts-grid">
                    <div>
                      <span className="budget-amount-label">Spent</span>
                      <span className="budget-amount-value">{formatMoney(budget.spent)}</span>
                    </div>
                    <div>
                      <span className="budget-amount-label">Limit</span>
                      <span className="budget-amount-value">{formatMoney(budget.monthlyLimit)}</span>
                    </div>
                    <div>
                      <span className="budget-amount-label">Remaining</span>
                      <span className={`budget-amount-value${over ? " budget-amount-value-danger" : ""}`}>
                        {formatMoney(budget.remaining)}
                      </span>
                    </div>
                  </div>

                  <ProgressBar percent={budget.utilizationPct} />

                  <div className="budget-row-head" style={{ marginTop: 14, marginBottom: 0 }}>
                    {status ? (
                      <span className={`budget-status ${status.className}`}>
                        {budget.utilizationPct > 100 ? (
                          <ShieldAlert size={13} aria-hidden="true" />
                        ) : budget.utilizationPct >= 80 ? (
                          <AlertTriangle size={13} aria-hidden="true" />
                        ) : (
                          <TrendingUp size={13} aria-hidden="true" />
                        )}
                        {status.label}
                      </span>
                    ) : (
                      <span className="budget-meta">No spending data yet</span>
                    )}
                    <span className="action-btns">
                      <button
                        type="button"
                        className="icon-action-btn"
                        onClick={() => editBudget(budget)}
                        aria-label={`Edit ${budget.category} budget`}
                        title={`Edit ${budget.category} budget`}
                      >
                        <Pencil size={15} />
                      </button>
                      <button
                        type="button"
                        className="icon-action-btn icon-action-btn-danger"
                        onClick={() => setPendingDelete(budget)}
                        aria-label={`Delete ${budget.category} budget`}
                        title={`Delete ${budget.category} budget`}
                      >
                        <Trash2 size={15} />
                      </button>
                    </span>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <EmptyState
            icon={Wallet}
            title={`No budgets for ${monthLabel(period.month, period.year)}`}
            message="Create a budget above to start tracking how much of each category limit you've actually spent."
          />
        )}
      </div>

      <ConfirmDialog
        open={!!pendingDelete}
        title="Delete this budget?"
        message={
          pendingDelete
            ? `The ${pendingDelete.category} budget (${formatMoney(pendingDelete.monthlyLimit)} for ${monthLabel(pendingDelete.month, pendingDelete.year)}) will be removed. Your transactions are not affected.`
            : ""
        }
        confirmLabel="Delete"
        onConfirm={deleteBudget}
        onCancel={() => setPendingDelete(null)}
      />
    </div>
  );
}
