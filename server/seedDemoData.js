
require("dotenv").config();

const mongoose = require("mongoose");
const connectDB = require("./config/db");
const User = require("./models/User");
const Transaction = require("./models/Transaction");

const SEED_MARKER = "EXPENSEFLOW_DEMO_MAY_DEC_2026";

const monthlyData = [
  // May 2026
  [
    [2, "Monthly Salary", 45000, "income", "Salary", "May salary"],
    [18, "Freelance Website Work", 6500, "income", "Freelance", "Website project"],
    [3, "Apartment Rent", 10000, "expense", "Rent", "Monthly rent"],
    [5, "Grocery Shopping", 2800, "expense", "Food", "Groceries"],
    [9, "Petrol", 1500, "expense", "Transport", "Fuel"],
    [14, "Electricity Bill", 1200, "expense", "Bills", "Monthly electricity"],
    [22, "Movie Night", 650, "expense", "Entertainment", "Cinema tickets"]
  ],

  // June 2026
  [
    [2, "Monthly Salary", 45000, "income", "Salary", "June salary"],
    [19, "Freelance Project", 8000, "income", "Freelance", "Design project"],
    [3, "Apartment Rent", 10000, "expense", "Rent", "Monthly rent"],
    [6, "Grocery Shopping", 3100, "expense", "Food", "Monthly groceries"],
    [11, "Bus and Cab", 1100, "expense", "Transport", "Local travel"],
    [15, "Internet and Mobile", 999, "expense", "Bills", "Monthly connection"],
    [25, "Clothing Purchase", 2200, "expense", "Shopping", "Clothes"]
  ],

  // July 2026
  [
    [2, "Monthly Salary", 45000, "income", "Salary", "July salary"],
    [20, "Freelance Project", 5500, "income", "Freelance", "Freelance work"],
    [3, "Apartment Rent", 10000, "expense", "Rent", "Monthly rent"],
    [5, "Grocery Shopping", 2900, "expense", "Food", "Groceries"],
    [10, "Petrol", 1700, "expense", "Transport", "Fuel"],
    [14, "Medical Checkup", 1300, "expense", "Health", "Health expenses"],
    [18, "Electricity Bill", 1450, "expense", "Bills", "Monthly electricity"],
    [26, "Online Course", 1800, "expense", "Education", "Learning course"]
  ],

  // August 2026
  [
    [2, "Monthly Salary", 45000, "income", "Salary", "August salary"],
    [17, "Freelance Project", 7000, "income", "Freelance", "Freelance work"],
    [3, "Apartment Rent", 10000, "expense", "Rent", "Monthly rent"],
    [6, "Grocery Shopping", 3200, "expense", "Food", "Groceries"],
    [11, "Local Transport", 1250, "expense", "Transport", "Travel expenses"],
    [15, "Water and Electricity", 1600, "expense", "Bills", "Utility bills"],
    [23, "Shopping", 2500, "expense", "Shopping", "Personal shopping"]
  ],

  // September 2026
  [
    [2, "Monthly Salary", 45000, "income", "Salary", "September salary"],
    [18, "Freelance Project", 9000, "income", "Freelance", "Freelance work"],
    [3, "Apartment Rent", 10000, "expense", "Rent", "Monthly rent"],
    [5, "Grocery Shopping", 3000, "expense", "Food", "Groceries"],
    [9, "Petrol", 1600, "expense", "Transport", "Fuel"],
    [13, "Doctor Visit", 950, "expense", "Health", "Medical expenses"],
    [19, "Internet Bill", 999, "expense", "Bills", "Internet connection"],
    [25, "Weekend Trip", 3500, "expense", "Travel", "Short trip"]
  ],

  // October 2026
  [
    [2, "Monthly Salary", 45000, "income", "Salary", "October salary"],
    [20, "Freelance Project", 6000, "income", "Freelance", "Freelance work"],
    [3, "Apartment Rent", 10000, "expense", "Rent", "Monthly rent"],
    [6, "Grocery Shopping", 3300, "expense", "Food", "Groceries"],
    [10, "Bus and Cab", 1400, "expense", "Transport", "Local travel"],
    [15, "Electricity Bill", 1350, "expense", "Bills", "Monthly electricity"],
    [24, "Festival Shopping", 4200, "expense", "Shopping", "Festival purchases"]
  ],

  // November 2026
  [
    [2, "Monthly Salary", 45000, "income", "Salary", "November salary"],
    [18, "Freelance Project", 8500, "income", "Freelance", "Freelance work"],
    [3, "Apartment Rent", 10000, "expense", "Rent", "Monthly rent"],
    [5, "Grocery Shopping", 3150, "expense", "Food", "Groceries"],
    [9, "Petrol", 1550, "expense", "Transport", "Fuel"],
    [13, "Mobile and Internet", 999, "expense", "Bills", "Monthly bills"],
    [20, "Medicine", 850, "expense", "Health", "Medical expenses"],
    [26, "Online Learning", 1500, "expense", "Education", "Course materials"]
  ],

  // December 2026
  [
    [2, "Monthly Salary", 45000, "income", "Salary", "December salary"],
    [16, "Freelance Project", 7500, "income", "Freelance", "Freelance work"],
    [3, "Apartment Rent", 10000, "expense", "Rent", "Monthly rent"],
    [5, "Grocery Shopping", 3400, "expense", "Food", "Groceries"],
    [10, "Local Transport", 1300, "expense", "Transport", "Travel expenses"],
    [14, "Electricity Bill", 1500, "expense", "Bills", "Monthly electricity"],
    [22, "Year-End Shopping", 3800, "expense", "Shopping", "Personal purchases"]
  ]
];

async function seedDemoData() {
  try {
    const email = process.argv[2]?.trim().toLowerCase();

    if (!email) {
      console.log("Usage: node seedDemoData.js your-registered-email@example.com");
      return;
    }

    await connectDB();

    const user = await User.findOne({ email });

    if (!user) {
      console.log("No registered account found with that email.");
      return;
    }

    const alreadySeeded = await Transaction.exists({
      userId: user._id,
      description: { $regex: SEED_MARKER }
    });

    if (alreadySeeded) {
      console.log("Demo data has already been added. No duplicates created.");
      return;
    }

    const transactions = [];

    monthlyData.forEach((month, monthIndex) => {
      month.forEach(([day, title, amount, type, category, note]) => {
        transactions.push({
          userId: user._id,
          title,
          amount,
          type,
          category,
          date: new Date(2026, monthIndex + 4, day),
          description: `${note} | ${SEED_MARKER}`
        });
      });
    });

    await Transaction.insertMany(transactions);

    console.log("Demo data inserted successfully!");
    console.log(`Account: ${user.email}`);
    console.log(`Total transactions: ${transactions.length}`);
    console.log("Period: May–December 2026");
  } catch (error) {
    console.error("Seeding failed:", error.message);
  } finally {
    await mongoose.disconnect();
  }
}

seedDemoData();
