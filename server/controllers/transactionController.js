const mongoose = require("mongoose");
const Transaction = require("../models/Transaction");

const round2 = (n) => Math.round((Number(n) || 0) * 100) / 100;

const escapeRegex = (value) => String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// Get transactions for the logged-in user with optional search/filter/sort.
// Query: ?search= ?type=income|expense ?category= ?from=YYYY-MM-DD ?to=
//        ?sort=date|amount ?order=asc|desc
// Returns { transactions, totals: { income, expenses, count } } for the
// filtered set. Every query stays scoped to req.user.id.
const getTransactions = async (req, res) => {
  try {
    const filter = { userId: req.user.id };

    if (req.query.search && String(req.query.search).trim()) {
      filter.title = { $regex: escapeRegex(String(req.query.search).trim()), $options: "i" };
    }

    if (req.query.type) {
      if (!["income", "expense"].includes(req.query.type)) {
        return res.status(400).json({ message: "type must be income or expense" });
      }
      filter.type = req.query.type;
    }

    if (req.query.category) {
      filter.category = String(req.query.category);
    }

    if (req.query.from || req.query.to) {
      filter.date = {};
      if (req.query.from) {
        const from = new Date(req.query.from);
        if (Number.isNaN(from.getTime())) {
          return res.status(400).json({ message: "Invalid from date. Use YYYY-MM-DD." });
        }
        from.setHours(0, 0, 0, 0);
        filter.date.$gte = from;
      }
      if (req.query.to) {
        const to = new Date(req.query.to);
        if (Number.isNaN(to.getTime())) {
          return res.status(400).json({ message: "Invalid to date. Use YYYY-MM-DD." });
        }
        if (/^\d{4}-\d{2}-\d{2}$/.test(String(req.query.to))) {
          to.setDate(to.getDate() + 1);
          to.setHours(0, 0, 0, 0);
          filter.date.$lt = to;
        } else {
          filter.date.$lte = to;
        }
      }
    }

    const sortField = ["date", "amount"].includes(req.query.sort) ? req.query.sort : "date";
    const order = req.query.order === "asc" ? 1 : -1;
    const sort = { [sortField]: order };

    const transactions = await Transaction.find(filter).sort(sort);

    // Totals for the filtered set (computed from the same documents).
    let income = 0;
    let expenses = 0;
    for (const t of transactions) {
      if (t.type === "income") income += Number(t.amount) || 0;
      else if (t.type === "expense") expenses += Number(t.amount) || 0;
    }

    res.status(200).json({
      transactions,
      totals: { income: round2(income), expenses: round2(expenses), count: transactions.length },
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Add a new transaction
const addTransaction = async (req, res) => {
  try {
    const {
      title,
      amount,
      type,
      category,
      date,
      description
    } = req.body;

    if (!String(title || "").trim() || !category || !["income", "expense"].includes(type)) {
      return res.status(400).json({
        message: "Please provide valid transaction details"
      });
    }

    if (
      amount === undefined ||
      !Number.isFinite(Number(amount)) ||
      Number(amount) <= 0
    ) {
      return res.status(400).json({
        message: "Amount must be greater than zero"
      });
    }

    if (date !== undefined && date !== "") {
      const parsed = new Date(date);
      if (Number.isNaN(parsed.getTime())) {
        return res.status(400).json({ message: "Please provide a valid date" });
      }
    }

    const transaction = await Transaction.create({
      userId: req.user.id,
      title: String(title).trim(),
      amount: Number(amount),
      type,
      category,
      date: date || new Date(),
      description
    });

    res.status(201).json({
      message: "Transaction added successfully",
      transaction
    });
  } catch (error) {
    if (error.name === "ValidationError" || error.name === "CastError") {
      return res.status(400).json({ message: error.message });
    }
    res.status(500).json({ message: error.message });
  }
};

// Update a transaction
const updateTransaction = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid transaction ID" });
    }

    const transaction = await Transaction.findOne({
      _id: req.params.id,
      userId: req.user.id
    });

    if (!transaction) {
      return res.status(404).json({
        message: "Transaction not found"
      });
    }

    const allowedFields = [
      "title",
      "amount",
      "type",
      "category",
      "date",
      "description"
    ];

    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        transaction[field] = req.body[field];
      }
    }

    if (
      !String(transaction.title || "").trim() ||
      !transaction.category ||
      !["income", "expense"].includes(transaction.type) ||
      !Number.isFinite(Number(transaction.amount)) ||
      Number(transaction.amount) <= 0
    ) {
      return res.status(400).json({
        message: "Please provide valid transaction details"
      });
    }

    if (req.body.date !== undefined) {
      const parsed = new Date(transaction.date);
      if (Number.isNaN(parsed.getTime())) {
        return res.status(400).json({ message: "Please provide a valid date" });
      }
    }

    await transaction.save();

    res.status(200).json({
      message: "Transaction updated successfully",
      transaction
    });
  } catch (error) {
    if (error.name === "ValidationError" || error.name === "CastError") {
      return res.status(400).json({ message: error.message });
    }
    res.status(500).json({ message: error.message });
  }
};

// Delete a transaction
const deleteTransaction = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid transaction ID" });
    }

    const transaction = await Transaction.findOneAndDelete({
      _id: req.params.id,
      userId: req.user.id
    });

    if (!transaction) {
      return res.status(404).json({
        message: "Transaction not found"
      });
    }

    res.status(200).json({
      message: "Transaction deleted successfully"
    });
  } catch (error) {
    if (error.name === "CastError") {
      return res.status(400).json({ message: error.message });
    }
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
  getTransactions,
  addTransaction,
  updateTransaction,
  deleteTransaction
};
