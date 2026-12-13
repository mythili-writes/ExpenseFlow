const Budget = require("../models/Budget");
const Transaction = require("../models/Transaction");

const round2 = (n) => Math.round((Number(n) || 0) * 100) / 100;

// Get budgets for the logged-in user, enriched with real spend.
// Optional ?month=&year= scopes both the budgets and their spend window;
// without them every budget is returned with spent computed for its own month.
const getBudgets = async (req, res) => {
  try {
    const monthParam = req.query.month;
    const yearParam = req.query.year;

    if (monthParam !== undefined || yearParam !== undefined) {
      const month = Number(monthParam);
      const year = Number(yearParam);
      if (!Number.isInteger(month) || month < 1 || month > 12 || !Number.isInteger(year)) {
        return res.status(400).json({ message: "month must be 1-12 and year must be a valid integer" });
      }
    }

    const filter = { userId: req.user.id };
    if (monthParam !== undefined) filter.month = Number(monthParam);
    if (yearParam !== undefined) filter.year = Number(yearParam);

    const budgets = await Budget.find(filter).sort({ year: -1, month: -1 }).lean();

    // One aggregation over the months covered by these budgets, grouped by
    // category + month + year, then matched to each budget in memory.
    const spentByKey = new Map();
    if (budgets.length) {
      groups: {
        const windows = new Map();
        for (const b of budgets) {
          const key = `${b.year}-${b.month}`;
          if (!windows.has(key)) windows.set(key, { year: b.year, month: b.month, categories: new Set() });
          windows.get(key).categories.add(b.category);
        }

        const orClauses = [...windows.values()].map((w) => ({
          category: { $in: [...w.categories] },
          date: { $gte: new Date(w.year, w.month - 1, 1), $lt: new Date(w.year, w.month, 1) },
        }));

        const rows = await Transaction.aggregate([
          {
            $match: {
              userId: Transaction.db.base.Types.ObjectId.createFromHexString(String(req.user.id)),
              type: "expense",
              $or: orClauses,
            },
          },
          {
            $group: {
              _id: {
                category: "$category",
                month: { $month: "$date" },
                year: { $year: "$date" },
              },
              total: { $sum: "$amount" },
            },
          },
        ]);

        for (const row of rows) {
          spentByKey.set(`${row._id.category}|${row._id.month}|${row._id.year}`, Number(row.total) || 0);
        }
      }
    }

    const enriched = budgets.map((b) => {
      const spent = round2(spentByKey.get(`${b.category}|${b.month}|${b.year}`) || 0);
      const limit = round2(b.monthlyLimit);
      return {
        ...b,
        spent,
        remaining: round2(limit - spent),
        utilizationPct: limit > 0 ? round2((spent / limit) * 100) : null,
      };
    });

    const totalLimit = round2(enriched.reduce((s, b) => s + round2(b.monthlyLimit), 0));
    const totalSpent = round2(enriched.reduce((s, b) => s + b.spent, 0));
    const summary = {
      totalLimit,
      totalSpent,
      totalRemaining: round2(totalLimit - totalSpent),
      utilizationPct: totalLimit > 0 ? round2((totalSpent / totalLimit) * 100) : null,
    };

    res.status(200).json({ budgets: enriched, summary });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Get a single budget by ID
const getBudgetById = async (req, res) => {
  try {
    const budget = await Budget.findOne({
      _id: req.params.id,
      userId: req.user.id
    });

    if (!budget) {
      return res.status(404).json({ message: "Budget not found" });
    }

    res.status(200).json(budget);
  } catch (error) {
    if (error.name === "CastError") {
      return res.status(400).json({ message: "Invalid budget ID" });
    }
    res.status(500).json({ message: error.message });
  }
};

// Create a new budget
const createBudget = async (req, res) => {
  try {
    const { category, monthlyLimit, month, year } = req.body;

    if (!category || monthlyLimit === undefined || month === undefined || year === undefined) {
      return res.status(400).json({ message: "Please provide all required fields: category, monthlyLimit, month, year" });
    }

    if (!Number.isFinite(Number(monthlyLimit)) || Number(monthlyLimit) <= 0) {
      return res.status(400).json({ message: "Monthly limit must be a number greater than zero" });
    }

    if (!Number.isInteger(Number(month)) || month < 1 || month > 12) {
      return res.status(400).json({ message: "Month must be an integer between 1 and 12" });
    }

    if (!Number.isInteger(Number(year)) || year < 2000) {
      return res.status(400).json({ message: "Year must be a valid integer" });
    }

    // Check if budget already exists for this category, month, and year
    const existingBudget = await Budget.findOne({
      userId: req.user.id,
      category,
      month,
      year
    });

    if (existingBudget) {
      return res.status(409).json({ message: "A budget already exists for this category, month, and year" });
    }

    const budget = await Budget.create({
      userId: req.user.id,
      category,
      monthlyLimit: Number(monthlyLimit),
      month,
      year
    });

    res.status(201).json({
      message: "Budget created successfully",
      budget
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ message: "A budget already exists for this category, month, and year" });
    }
    if (error.name === "ValidationError") {
      return res.status(400).json({ message: error.message });
    }
    res.status(500).json({ message: error.message });
  }
};

// Update a budget
const updateBudget = async (req, res) => {
  try {
    const budget = await Budget.findOne({
      _id: req.params.id,
      userId: req.user.id
    });

    if (!budget) {
      return res.status(404).json({ message: "Budget not found" });
    }

    const allowedFields = ["category", "monthlyLimit", "month", "year"];

    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        budget[field] = req.body[field];
      }
    }

    // Validate updated values
    if (budget.monthlyLimit !== undefined && (!Number.isFinite(Number(budget.monthlyLimit)) || Number(budget.monthlyLimit) <= 0)) {
      return res.status(400).json({ message: "Monthly limit must be a number greater than zero" });
    }

    if (budget.month !== undefined && (!Number.isInteger(Number(budget.month)) || budget.month < 1 || budget.month > 12)) {
      return res.status(400).json({ message: "Month must be an integer between 1 and 12" });
    }

    if (budget.year !== undefined && (!Number.isInteger(Number(budget.year)) || budget.year < 2000)) {
      return res.status(400).json({ message: "Year must be a valid integer" });
    }

    // Check for duplicate after update (if category/month/year changed)
    if (req.body.category || req.body.month || req.body.year) {
      const duplicate = await Budget.findOne({
        _id: { $ne: budget._id },
        userId: req.user.id,
        category: budget.category,
        month: budget.month,
        year: budget.year
      });

      if (duplicate) {
        return res.status(409).json({ message: "A budget already exists for this category, month, and year" });
      }
    }

    await budget.save();

    res.status(200).json({
      message: "Budget updated successfully",
      budget
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ message: "A budget already exists for this category, month, and year" });
    }
    if (error.name === "CastError") {
      return res.status(400).json({ message: "Invalid budget ID" });
    }
    if (error.name === "ValidationError") {
      return res.status(400).json({ message: error.message });
    }
    res.status(500).json({ message: error.message });
  }
};

// Delete a budget
const deleteBudget = async (req, res) => {
  try {
    const budget = await Budget.findOneAndDelete({
      _id: req.params.id,
      userId: req.user.id
    });

    if (!budget) {
      return res.status(404).json({ message: "Budget not found" });
    }

    res.status(200).json({
      message: "Budget deleted successfully"
    });
  } catch (error) {
    if (error.name === "CastError") {
      return res.status(400).json({ message: "Invalid budget ID" });
    }
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
  getBudgets,
  getBudgetById,
  createBudget,
  updateBudget,
  deleteBudget
};