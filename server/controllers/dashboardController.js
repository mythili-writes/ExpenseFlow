const Transaction = require("../models/Transaction");
const Budget = require("../models/Budget");

const round2 = (n) => Math.round((Number(n) || 0) * 100) / 100;

// Percentage change previous -> current. null when previous is 0/missing
// so the client shows "—" instead of a fabricated value.
const pctChange = (current, previous) => {
  const cur = Number(current || 0);
  const prev = Number(previous || 0);
  if (!Number.isFinite(cur) || !Number.isFinite(prev) || prev === 0) return null;
  return round2(((cur - prev) / Math.abs(prev)) * 100);
};

// Aggregate income/expense totals for one [start, end) window.
const totalsForWindow = async (userId, start, end) => {
  const rows = await Transaction.aggregate([
    {
      $match: {
        userId: Transaction.db.base.Types.ObjectId.createFromHexString(
          String(userId)
        ),
        date: { $gte: start, $lt: end },
      },
    },
    { $group: { _id: "$type", total: { $sum: "$amount" } } },
  ]);

  let income = 0;
  let expenses = 0;
  for (const row of rows) {
    if (row._id === "income") income = Number(row.total) || 0;
    else if (row._id === "expense") expenses = Number(row.total) || 0;
  }
  return { income: round2(income), expenses: round2(expenses) };
};

// Get dashboard summary: current month vs previous month, all-time balance,
// savings metrics and this month's budget utilisation. All real data only.
const getDashboard = async (req, res) => {
  try {
    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth(); // 0-11

    const startOfMonth = new Date(year, month, 1);
    const startOfNextMonth = new Date(year, month + 1, 1);
    const startOfPrevMonth = new Date(year, month - 1, 1);

    const [current, previous] = await Promise.all([
      totalsForWindow(req.user.id, startOfMonth, startOfNextMonth),
      totalsForWindow(req.user.id, startOfPrevMonth, startOfMonth),
    ]);

    // All-time totals for Total Balance + overall transaction count.
    const allTimeRows = await Transaction.aggregate([
      {
        $match: {
          userId: Transaction.db.base.Types.ObjectId.createFromHexString(
            String(req.user.id)
          ),
        },
      },
      { $group: { _id: "$type", total: { $sum: "$amount" }, count: { $sum: 1 } } },
    ]);

    let allIncome = 0;
    let allExpenses = 0;
    let totalTransactionCount = 0;
    for (const row of allTimeRows) {
      totalTransactionCount += Number(row.count) || 0;
      if (row._id === "income") allIncome = Number(row.total) || 0;
      else if (row._id === "expense") allExpenses = Number(row.total) || 0;
    }

    const monthlyIncome = current.income;
    const monthlyExpenses = current.expenses;
    const monthlySavings = round2(monthlyIncome - monthlyExpenses);
    const prevSavings = round2(previous.income - previous.expenses);
    const balance = round2(allIncome - allExpenses);
    const savingsRate =
      monthlyIncome > 0 ? round2((monthlySavings / monthlyIncome) * 100) : null;

    // This month's transaction count + latest five transactions overall.
    const [monthCount, recentTransactions] = await Promise.all([
      Transaction.countDocuments({
        userId: req.user.id,
        date: { $gte: startOfMonth, $lt: startOfNextMonth },
      }),
      Transaction.find({ userId: req.user.id }).sort({ date: -1 }).limit(5),
    ]);

    // Budget utilisation for the current month: expense spend in budgeted
    // categories vs sum of limits. null when the user has no budgets.
    const budgetsThisMonth = await Budget.find({
      userId: req.user.id,
      month: month + 1,
      year,
    });

    let budgetUtilization = null;
    if (budgetsThisMonth.length) {
      const totalLimit = budgetsThisMonth.reduce(
        (sum, b) => sum + (Number(b.monthlyLimit) || 0),
        0
      );
      const categories = [...new Set(budgetsThisMonth.map((b) => b.category))];
      const spendRows = await Transaction.aggregate([
        {
          $match: {
            userId: Transaction.db.base.Types.ObjectId.createFromHexString(
              String(req.user.id)
            ),
            type: "expense",
            category: { $in: categories },
            date: { $gte: startOfMonth, $lt: startOfNextMonth },
          },
        },
        { $group: { _id: null, total: { $sum: "$amount" } } },
      ]);
      const spent = spendRows.length ? Number(spendRows[0].total) || 0 : 0;
      budgetUtilization = {
        totalLimit: round2(totalLimit),
        totalSpent: round2(spent),
        totalRemaining: round2(totalLimit - spent),
        utilizationPct: totalLimit > 0 ? round2((spent / totalLimit) * 100) : null,
      };
    }

    res.status(200).json({
      month: month + 1,
      year,
      monthlyIncome,
      monthlyExpenses,
      balance,
      monthlySavings,
      savingsRate,
      transactionCount: monthCount,
      totalTransactionCount,
      previousMonth: {
        income: previous.income,
        expenses: previous.expenses,
        savings: prevSavings,
      },
      incomeChangePct: pctChange(monthlyIncome, previous.income),
      expenseChangePct: pctChange(monthlyExpenses, previous.expenses),
      savingsChangePct: pctChange(monthlySavings, prevSavings),
      budgetUtilization,
      recentTransactions,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
  getDashboard,
};
