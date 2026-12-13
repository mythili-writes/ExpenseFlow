const Transaction = require("../models/Transaction");

const round2 = (n) => Math.round((Number(n) || 0) * 100) / 100;

const parseDateParam = (value) => {
  if (!value) return null;
  // Accept YYYY-MM-DD (and any Date-parseable value); reject garbage.
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? undefined : date;
};

// GET /api/analytics?from=YYYY-MM-DD&to=YYYY-MM-DD
// Defaults to the last 6 months (inclusive). All figures are aggregated
// from the user's own transactions — nothing is fabricated.
const getAnalytics = async (req, res) => {
  try {
    const now = new Date();
    const defaultTo = new Date(now.getFullYear(), now.getMonth() + 1, 1);
    const defaultFrom = new Date(now.getFullYear(), now.getMonth() - 5, 1);

    const parsedFrom = req.query.from ? parseDateParam(req.query.from) : defaultFrom;
    const parsedTo = req.query.to ? parseDateParam(req.query.to) : defaultTo;

    if (parsedFrom === undefined || parsedTo === undefined) {
      return res.status(400).json({ message: "Invalid date. Use YYYY-MM-DD for from and to." });
    }

    // `to` is inclusive of the whole day given (or the month given).
    const toExclusive = new Date(parsedTo);
    if (!req.query.to || /^\d{4}-\d{2}-\d{2}$/.test(String(req.query.to))) {
      toExclusive.setDate(toExclusive.getDate() + 1);
      toExclusive.setHours(0, 0, 0, 0);
    }

    const from = new Date(parsedFrom);
    from.setHours(0, 0, 0, 0);
    if (toExclusive < from) {
      return res.status(400).json({ message: "`to` must be on or after `from`." });
    }

    const userObjectId = Transaction.db.base.Types.ObjectId.createFromHexString(String(req.user.id));
    const match = { userId: userObjectId, date: { $gte: from, $lt: toExclusive } };

    // Monthly series (income, expenses, savings, savings %) across the range.
    const monthlyRows = await Transaction.aggregate([
      { $match: match },
      {
        $group: {
          _id: {
            year: { $year: "$date" },
            month: { $month: "$date" },
            type: "$type",
          },
          total: { $sum: "$amount" },
        },
      },
      { $sort: { "_id.year": 1, "_id.month": 1 } },
    ]);

    // Expense-by-category totals with share %.
    const categoryRows = await Transaction.aggregate([
      { $match: { ...match, type: "expense" } },
      { $group: { _id: "$category", total: { $sum: "$amount" } } },
      { $sort: { total: -1 } },
    ]);

    // Build a series covering every month in range (zero-filled) so the
    // client chart is continuous even for months with no transactions.
    const byMonth = new Map();
    for (const row of monthlyRows) {
      const key = `${row._id.year}-${row._id.month}`;
      if (!byMonth.has(key)) {
        byMonth.set(key, {
          year: row._id.year,
          month: row._id.month,
          label: new Date(row._id.year, row._id.month - 1, 1).toLocaleDateString("en-IN", {
            month: "short",
            year: "numeric",
          }),
          income: 0,
          expenses: 0,
          savings: 0,
          savingsPct: null,
        });
      }
      const entry = byMonth.get(key);
      if (row._id.type === "income") entry.income = round2(row.total);
      else entry.expenses = round2(row.total);
    }

    const monthly = [];
    const cursor = new Date(from.getFullYear(), from.getMonth(), 1);
    const lastMonth = new Date(toExclusive.getFullYear(), toExclusive.getMonth() - 1, 1);
    while (cursor <= lastMonth) {
      const key = `${cursor.getFullYear()}-${cursor.getMonth() + 1}`;
      const entry = byMonth.get(key) || {
        year: cursor.getFullYear(),
        month: cursor.getMonth() + 1,
        label: cursor.toLocaleDateString("en-IN", { month: "short", year: "numeric" }),
        income: 0,
        expenses: 0,
        savings: 0,
        savingsPct: null,
      };
      entry.savings = round2(entry.income - entry.expenses);
      entry.savingsPct = entry.income > 0 ? round2((entry.savings / entry.income) * 100) : null;
      monthly.push(entry);
      cursor.setMonth(cursor.getMonth() + 1);
    }

    const totalExpensesByCategory = categoryRows.reduce((s, r) => s + (Number(r.total) || 0), 0);
    const expensesByCategory = categoryRows.map((r) => {
      const total = round2(r.total);
      return {
        category: r._id,
        total,
        sharePct: totalExpensesByCategory > 0 ? round2((total / totalExpensesByCategory) * 100) : null,
      };
    });

    const totals = monthly.reduce(
      (acc, m) => ({ income: acc.income + m.income, expenses: acc.expenses + m.expenses }),
      { income: 0, expenses: 0 }
    );
    const savings = round2(totals.income - totals.expenses);

    res.status(200).json({
      from: from.toISOString(),
      to: toExclusive.toISOString(),
      monthly,
      expensesByCategory,
      totals: {
        income: round2(totals.income),
        expenses: round2(totals.expenses),
        savings,
        savingsRate: totals.income > 0 ? round2((savings / totals.income) * 100) : null,
        incomeToExpenseRatio: totals.expenses > 0 ? round2(totals.income / totals.expenses) : null,
      },
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = { getAnalytics };
