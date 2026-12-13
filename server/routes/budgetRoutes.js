const express = require("express");
const router = express.Router();

const protect = require("../middleware/authMiddleware");

const {
  getBudgets,
  getBudgetById,
  createBudget,
  updateBudget,
  deleteBudget
} = require("../controllers/budgetController");

router.use(protect);

router.get("/", getBudgets);
router.get("/:id", getBudgetById);
router.post("/", createBudget);
router.put("/:id", updateBudget);
router.delete("/:id", deleteBudget);

module.exports = router;
