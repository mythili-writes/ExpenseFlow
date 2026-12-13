import { useCallback, useEffect, useRef, useState } from "react";
import { Pencil, ReceiptText, Search, Trash2, Plus, PencilLine } from "lucide-react";
import API, { getErrorMessage } from "../services/api";
import {
  PageHeading,
  ConfirmDialog,
  EmptyState,
  CategoryBadge,
  useToast,
} from "../components/ui";
import { formatMoney, formatDate } from "../lib/format";
import { ALL_CATEGORIES, categoriesForType } from "../lib/categories";

const initialForm = {
  title: "",
  amount: "",
  type: "expense",
  category: "Food",
  date: new Date().toISOString().slice(0, 10),
  description: "",
};

const emptyFilters = {
  search: "",
  type: "",
  category: "",
  from: "",
  to: "",
  sort: "date",
  order: "desc",
};

function validate(form) {
  const errors = {};
  if (!form.title.trim()) errors.title = "Title is required.";
  const amount = Number(form.amount);
  if (form.amount === "" || !Number.isFinite(amount) || amount <= 0) {
    errors.amount = "Amount must be greater than 0.";
  }
  if (!form.date) errors.date = "Date is required.";
  return errors;
}

export default function Transactions() {
  const [transactions, setTransactions] = useState([]);
  const [totals, setTotals] = useState({ income: 0, expenses: 0, count: 0 });
  const [form, setForm] = useState(initialForm);
  const [fieldErrors, setFieldErrors] = useState({});
  const [editingId, setEditingId] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [filters, setFilters] = useState(emptyFilters);
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [pendingDelete, setPendingDelete] = useState(null);
  const toast = useToast();
  const requestId = useRef(0);
  const titleInputRef = useRef(null);

  // Debounce the search box so we don't query on every keystroke.
  useEffect(() => {
    const t = window.setTimeout(() => setDebouncedSearch(filters.search.trim()), 300);
    return () => window.clearTimeout(t);
  }, [filters.search]);

  const loadTransactions = useCallback(async () => {
    const id = ++requestId.current;
    setLoading(true);
    try {
      const params = {};
      if (debouncedSearch) params.search = debouncedSearch;
      if (filters.type) params.type = filters.type;
      if (filters.category) params.category = filters.category;
      if (filters.from) params.from = filters.from;
      if (filters.to) params.to = filters.to;
      params.sort = filters.sort;
      params.order = filters.order;

      const { data } = await API.get("/transactions", { params });
      if (id !== requestId.current) return; // stale response, a newer one is coming
      // New shape: { transactions, totals }. Tolerate a bare array just in case.
      if (Array.isArray(data)) {
        setTransactions(data);
        setTotals({
          income: data.filter((t) => t.type === "income").reduce((s, t) => s + Number(t.amount || 0), 0),
          expenses: data.filter((t) => t.type === "expense").reduce((s, t) => s + Number(t.amount || 0), 0),
          count: data.length,
        });
      } else {
        setTransactions(data.transactions || []);
        setTotals(data.totals || { income: 0, expenses: 0, count: (data.transactions || []).length });
      }
      setError("");
    } catch (err) {
      if (id !== requestId.current) return;
      setError(getErrorMessage(err, "Unable to load transactions."));
    } finally {
      if (id === requestId.current) setLoading(false);
    }
  }, [debouncedSearch, filters]);

  useEffect(() => {
    loadTransactions();
  }, [loadTransactions]);

  const hasFilters =
    filters.search.trim() !== "" ||
    filters.type !== "" ||
    filters.category !== "" ||
    filters.from !== "" ||
    filters.to !== "" ||
    filters.sort !== "date" ||
    filters.order !== "desc";

  const clearFilters = () => setFilters(emptyFilters);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const errors = validate(form);
    setFieldErrors(errors);
    if (Object.keys(errors).length) return;

    setSaving(true);
    setError("");
    try {
      const payload = { ...form, title: form.title.trim(), amount: Number(form.amount) };
      if (editingId) {
        await API.put(`/transactions/${editingId}`, payload);
        toast.success("Transaction updated.");
      } else {
        await API.post("/transactions", payload);
        toast.success("Transaction added.");
      }

      setForm(initialForm);
      setFieldErrors({});
      setEditingId(null);
      loadTransactions();
    } catch (err) {
      setError(getErrorMessage(err, "Could not save transaction."));
    } finally {
      setSaving(false);
    }
  };

  const editTransaction = (item) => {
    setEditingId(item._id);
    setFieldErrors({});
    setForm({
      title: item.title,
      amount: item.amount,
      type: item.type,
      category: item.category,
      date: new Date(item.date).toISOString().slice(0, 10),
      description: item.description || "",
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
    window.setTimeout(() => titleInputRef.current?.focus({ preventScroll: true }), 350);
  };

  const focusAddForm = () => {
    cancelEdit();
    window.scrollTo({ top: 0, behavior: "smooth" });
    window.setTimeout(() => titleInputRef.current?.focus({ preventScroll: true }), 350);
  };

  const cancelEdit = () => {
    setEditingId(null);
    setForm(initialForm);
    setFieldErrors({});
  };

  const deleteTransaction = async () => {
    if (!pendingDelete) return;
    try {
      await API.delete(`/transactions/${pendingDelete._id}`);
      toast.success("Transaction deleted.");
      if (editingId === pendingDelete._id) cancelEdit();
      setPendingDelete(null);
      loadTransactions();
    } catch (err) {
      toast.error(getErrorMessage(err, "Could not delete transaction."));
      setPendingDelete(null);
    }
  };

  const handleTypeChange = (type) => {
    // Keep the category valid for the new type.
    const allowed = categoriesForType(type);
    setForm((prev) => ({
      ...prev,
      type,
      category: allowed.includes(prev.category) ? prev.category : allowed[0],
    }));
  };

  return (
    <div>
      <PageHeading
        title="Transactions"
        subtitle="Search, filter and manage your income and expenses."
        actions={
          <button type="button" onClick={focusAddForm}>
            <Plus size={16} aria-hidden="true" /> Add transaction
          </button>
        }
      />

      <form className="content-card transaction-form" onSubmit={handleSubmit} noValidate>
        <div className="form-card-head">
          <span className="form-head-icon" aria-hidden="true">
            {editingId ? <PencilLine size={19} /> : <Plus size={19} />}
          </span>
          <div>
            <h2>{editingId ? "Edit Transaction" : "Add Transaction"}</h2>
            <p>
              {editingId
                ? "Update the details below and save your changes."
                : "Record income or an expense — it updates your dashboard, budgets and analytics."}
            </p>
          </div>
        </div>
        {error && <p className="error">{error}</p>}

        <div className="form-grid">
          <label>
            Title
            <input
              ref={titleInputRef}
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="e.g. Monthly salary"
            />
            {fieldErrors.title && <span className="field-error">{fieldErrors.title}</span>}
          </label>
          <label>
            Amount (₹)
            <input
              type="number"
              min="0.01"
              step="0.01"
              value={form.amount}
              onChange={(e) => setForm({ ...form, amount: e.target.value })}
              placeholder="0.00"
            />
            {fieldErrors.amount && <span className="field-error">{fieldErrors.amount}</span>}
          </label>
          <label>
            Type
            <select value={form.type} onChange={(e) => handleTypeChange(e.target.value)}>
              <option value="expense">Expense</option>
              <option value="income">Income</option>
            </select>
          </label>
          <label>
            Category
            <select
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
            >
              {categoriesForType(form.type).map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </label>
          <label>
            Date
            <input
              type="date"
              value={form.date}
              onChange={(e) => setForm({ ...form, date: e.target.value })}
            />
            {fieldErrors.date && <span className="field-error">{fieldErrors.date}</span>}
          </label>
          <label>
            Description
            <input
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Optional note"
            />
          </label>
        </div>

        <div className="form-actions">
          <button type="submit" disabled={saving}>
            {saving ? (
              <>
                <span className="spinner" aria-hidden="true" /> Saving…
              </>
            ) : editingId ? (
              "Update Transaction"
            ) : (
              "Add Transaction"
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
        <div className="card-head">
          <div>
            <h2>Transaction history</h2>
            <p className="card-subtitle">Filter by type, category or date range — totals update with your filters.</p>
          </div>
        </div>

        <div className="filter-bar">
          <label>
            Search by title
            <span className="search-field">
              <Search size={16} aria-hidden="true" />
              <input
                value={filters.search}
                onChange={(e) => setFilters({ ...filters, search: e.target.value })}
                placeholder="Search titles…"
              />
            </span>
          </label>
          <label>
            Type
            <select
              value={filters.type}
              onChange={(e) => setFilters({ ...filters, type: e.target.value })}
            >
              <option value="">All types</option>
              <option value="income">Income</option>
              <option value="expense">Expense</option>
            </select>
          </label>
          <label>
            Category
            <select
              value={filters.category}
              onChange={(e) => setFilters({ ...filters, category: e.target.value })}
            >
              <option value="">All categories</option>
              {ALL_CATEGORIES.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </label>
          <label>
            Sort by
            <select
              value={`${filters.sort}-${filters.order}`}
              onChange={(e) => {
                const [sort, order] = e.target.value.split("-");
                setFilters({ ...filters, sort, order });
              }}
            >
              <option value="date-desc">Date — newest first</option>
              <option value="date-asc">Date — oldest first</option>
              <option value="amount-desc">Amount — high to low</option>
              <option value="amount-asc">Amount — low to high</option>
            </select>
          </label>
          <label>
            From
            <input
              type="date"
              value={filters.from}
              onChange={(e) => setFilters({ ...filters, from: e.target.value })}
            />
          </label>
          <label>
            To
            <input
              type="date"
              value={filters.to}
              onChange={(e) => setFilters({ ...filters, to: e.target.value })}
            />
          </label>
        </div>

        <div className="totals-strip" aria-label="Filtered totals">
          <span className="total-chip total-chip-income">
            Income <strong>{formatMoney(totals.income)}</strong>
          </span>
          <span className="total-chip total-chip-expense">
            Expenses <strong>{formatMoney(totals.expenses)}</strong>
          </span>
          <span className="total-chip">
            <strong>{Number(totals.count || 0).toLocaleString("en-IN")}</strong>{" "}
            {totals.count === 1 ? "transaction" : "transactions"}
          </span>
          {hasFilters && (
            <button type="button" className="small-btn secondary-btn" onClick={clearFilters}>
              Clear filters
            </button>
          )}
        </div>

        {loading ? (
          <div className="page-spinner" aria-busy="true">
            <span className="spinner spinner-light" aria-hidden="true" />
          </div>
        ) : transactions.length ? (
          <div className="table-wrapper">
            <table className="transactions-table">
              <thead>
                <tr>
                  <th>Title</th>
                  <th>Category</th>
                  <th>Date</th>
                  <th>Type</th>
                  <th>Amount</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {transactions.map((item) => (
                  <tr key={item._id}>
                    <td data-label="Title">{item.title}</td>
                    <td data-label="Category">
                      <CategoryBadge category={item.category} />
                    </td>
                    <td data-label="Date">{formatDate(item.date)}</td>
                    <td data-label="Type">
                      <span className={`type-badge type-badge-${item.type}`}>{item.type}</span>
                    </td>
                    <td data-label="Amount" className={item.type}>
                      {item.type === "income" ? "+" : "-"}
                      {formatMoney(item.amount)}
                    </td>
                    <td data-label="">
                      <span className="action-btns">
                        <button
                          type="button"
                          className="icon-action-btn"
                          onClick={() => editTransaction(item)}
                          aria-label={`Edit ${item.title}`}
                          title={`Edit ${item.title}`}
                        >
                          <Pencil size={15} />
                        </button>
                        <button
                          type="button"
                          className="icon-action-btn icon-action-btn-danger"
                          onClick={() => setPendingDelete(item)}
                          aria-label={`Delete ${item.title}`}
                          title={`Delete ${item.title}`}
                        >
                          <Trash2 size={15} />
                        </button>
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState
            icon={ReceiptText}
            title={hasFilters ? "No transactions match these filters" : "No transactions yet"}
            message={
              hasFilters
                ? "Try a different search or clear the filters to see everything."
                : "Add your first income or expense using the form above."
            }
            action={
              hasFilters ? (
                <button type="button" className="secondary-btn" onClick={clearFilters}>
                  Clear filters
                </button>
              ) : null
            }
          />
        )}
      </div>

      <ConfirmDialog
        open={!!pendingDelete}
        title="Delete this transaction?"
        message={
          pendingDelete
            ? `"${pendingDelete.title}" (${formatMoney(pendingDelete.amount)}) will be permanently deleted. This cannot be undone.`
            : ""
        }
        confirmLabel="Delete"
        onConfirm={deleteTransaction}
        onCancel={() => setPendingDelete(null)}
      />
    </div>
  );
}
