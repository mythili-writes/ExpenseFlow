# ExpenseFlow – Personal Expense Management System

\<p align="center">   A MERN Stack Application for Smarter Personal Finance Management \</p>

---

## Overview

**ExpenseFlow** is a full-stack personal finance management application designed to help users organize their income and expenses, monitor spending patterns, and manage budgets through a centralized dashboard.

Built using the **MERN stack (MongoDB, Express.js, React.js, and Node.js)**, the application provides an integrated platform for recording financial transactions, reviewing financial summaries, and tracking personal spending.

## Key Features

- **User Authentication** – Account registration and login with password hashing and JWT-based authentication.
- **Dashboard** – Consolidated financial summaries and visual insights.
- **Transaction Management** – Record and manage income and expenses.
- **Category Organization** – Classify transactions using predefined categories.
- **Budget Management** – Manage spending budgets and monitor budget utilization.
- **Financial Analytics** – Review transaction patterns through visual representations.
- **User-Specific Data** – Associate financial records with the authenticated account.

## Technology Stack

| Category          | Technologies                    |
| ----------------- | ------------------------------- |
| Frontend          | React.js, Vite, JavaScript      |
| Styling           | CSS                             |
| Backend           | Node.js, Express.js             |
| Database          | MongoDB                         |
| ODM               | Mongoose                        |
| Authentication    | JSON Web Token (JWT), bcryptjs  |
| API Communication | Axios                           |
| Charts            | Recharts                        |
| Icons             | Lucide React                    |
| Development Tools | Visual Studio Code, Git, GitHub |

## Application Architecture

ExpenseFlow follows a client-server architecture.

```text
                 USER
                   |
                   v
          REACT FRONTEND
              (Vite)
                   |
                   | HTTP Requests
                   v
           EXPRESS SERVER
              (Node.js)
                   |
                   v
        AUTHENTICATION MIDDLEWARE
                   |
                   v
          API ROUTES & CONTROLLERS
                   |
                   v
           MONGOOSE MODELS
                   |
                   v
              MONGODB
```

The React frontend communicates with the Express backend through API requests. The backend processes requests, validates authentication, and interacts with MongoDB through Mongoose.

## Project Structure

```text
ExpenseFlow/
│
├── client/
│   ├── src/
│   │   ├── components/
│   │   ├── context/
│   │   ├── lib/
│   │   ├── pages/
│   │   ├── services/
│   │   ├── App.jsx
│   │   └── main.jsx
│   └── package.json
│
├── server/
│   ├── config/
│   ├── controllers/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── .env
│   ├── server.js
│   └── package.json
│
├── CODEZERO_USAGE.md
├── PROJECT_REPORT.md
└── README.md
```

## Installation and Setup

### Prerequisites

- Node.js and npm
- MongoDB Atlas account or local MongoDB installation
- Git
- Visual Studio Code (recommended)

### 1. Clone the Repository

```bash
git clone https://github.com/mythili-writes/ExpenseFlow.git
cd ExpenseFlow
```

### 2. Backend Setup

Navigate to the server directory:

```bash
cd server
npm install
```

Create a `.env` file inside the `server` directory:

```env
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_jwt_secret
PORT=5000
```

Replace the placeholder values with your own configuration. Never upload the `.env` file to GitHub.

Start the backend using the command configured in `server/package.json`. For example:

```bash
npm run dev
```

### 3. Frontend Setup

Open another terminal and navigate to the client directory:

```bash
cd client
npm install
npm run dev
```

Open the Vite development URL:

```text
http://localhost:5173
```

The backend runs on port `5000` by default.

## API Endpoints

| Endpoint            | Purpose                              |
| ------------------- | ------------------------------------ |
| `/api/auth`         | User registration and authentication |
| `/api/transactions` | Transaction management               |
| `/api/budgets`      | Budget management                    |
| `/api/dashboard`    | Dashboard information                |
| `/api/analytics`    | Financial analytics                  |

Protected endpoints require authentication using a valid JWT bearer token.

## Security

- Passwords are hashed before storage.
- JWT-based authentication protects restricted API routes.
- Transaction records are associated with individual user accounts.
- Environment variables are used for sensitive configuration.
- Database credentials and authentication secrets must remain private.

## Testing

The following areas should be verified before release:

- User registration and login.
- Income and expense transaction operations.
- Dashboard summary updates.
- Budget creation and management.
- Analytics data display.
- User-specific data access.
- Responsive frontend layout.

## AI-Assisted Development

Code0, a Visual Studio Code extension, was used as an AI-assisted development tool during the implementation of parts of the dashboard and budget functionality.

Generated changes were reviewed and manually checked during development. Some automated plan verification checks did not pass, so the project does not claim complete automated test coverage.

Refer to [CODEZERO_USAGE.md](CODEZERO_USAGE.md) for details about AI-assisted development.

## Project Documentation

- [Project Report](PROJECT_REPORT.md)
- [Code0 Usage Report](CODEZERO_USAGE.md)

## Future Enhancements

- Transaction export to CSV and PDF.
- Recurring transaction support.
- Configurable budget notifications.
- Expanded automated testing.
- Additional financial insights and reporting.

---

## Application Screenshots

### 1. Dashboard
![ExpenseFlow Dashboard](screenshots/dashboard.png)

Displays the user's financial overview, including total balance, income, expenses, and recent financial activity.

### 2. Budget Management
![ExpenseFlow Budget Management](screenshots/budget.png)

Shows budget creation, allocated amounts, spending progress, and remaining budget for different categories.

### 3. Transaction Management
![ExpenseFlow Transactions](screenshots/transaction.png)

Displays the transaction management interface for viewing and managing income and expense records.

### 4. Transaction History
![ExpenseFlow Transaction History](screenshots/transaction_history.png)

Provides a detailed history of recorded transactions with their dates, categories, amounts, and transaction types.

### 5. Financial Analytics
![ExpenseFlow Analytics](screenshots/analytics.png)

Presents financial analytics and spending insights to help users understand their financial activity.

### 6. Analytics Charts and Visualizations
![ExpenseFlow Analytics Charts](screenshots/visuals.png)

Displays graphical representations of income, expenses, and category-wise spending through interactive charts.

---


## Developer

**Mythili R**

GitHub: [mythili-writes](https://github.com/mythili-writes)

---

\<p align="center">
&#x20; \<strong>ExpenseFlow\</strong>\<br/>
&#x20; Organize Your Expenses. Understand Your Finances.
\</p>
