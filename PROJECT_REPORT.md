# EXPENSEFLOW
## Personal Expense Management System
### Project Report

---

## 1. Introduction

ExpenseFlow is a full-stack web application developed to simplify personal financial management. It provides users with a centralized platform to record income and expenses, organize transactions, monitor budgets, and review financial activity.

The application is developed using the MERN technology stack, consisting of MongoDB, Express.js, React.js, and Node.js. It follows a client-server architecture in which the frontend communicates with backend REST APIs to manage and retrieve financial information.

## 2. Problem Statement

Managing personal finances requires regularly recording income, tracking expenses, and monitoring spending against available budgets.

When financial records are maintained manually or across multiple platforms, users may find it difficult to organize transactions, understand spending patterns, and maintain an overview of their financial activities.

ExpenseFlow addresses this problem by providing an integrated application for transaction management, budget monitoring, and financial analysis.

## 3. Project Objectives

The primary objectives of ExpenseFlow are:

1. To develop a full-stack personal finance management application using the MERN stack.
2. To implement user registration and authentication.
3. To provide facilities for recording and managing income and expenses.
4. To organize financial transactions using categories.
5. To present financial summaries through a dashboard.
6. To provide budget management functionality.
7. To visualize financial activity through analytics.
8. To maintain user-specific financial records.

## 4. Scope of the Project

ExpenseFlow focuses on personal financial record management.

The application covers:

- User account registration and login.
- Income and expense transaction management.
- Transaction categorization.
- Dashboard-based financial summaries.
- Budget management.
- Financial analytics and visualizations.
- Secure access to authenticated user data.

The application is designed as a personal finance tracking solution. It does not directly connect to bank accounts, process payments, or perform money transfers.

## 5. Technology Stack

| Technology | Purpose |
|---|---|
| MongoDB | Stores user, transaction, and budget information |
| Express.js | Handles backend API requests |
| React.js | Builds the user interface |
| Node.js | Executes backend JavaScript |
| Mongoose | Provides MongoDB object modelling |
| JavaScript | Application development |
| CSS | User interface styling |
| Axios | Communicates with backend APIs |
| JWT | Provides token-based authentication |
| bcryptjs | Hashes user passwords |
| Recharts | Displays financial charts |
| Lucide React | Provides interface icons |
| Vite | Frontend development and build tooling |

## 6. System Architecture

ExpenseFlow follows a three-layer client-server architecture.

### 6.1 Presentation Layer

The presentation layer is developed using React.js and CSS. It provides the user interface for authentication, dashboard viewing, transaction management, budgets, and analytics.

### 6.2 Application Layer

The application layer uses Node.js and Express.js. It handles API requests, authentication middleware, application logic, and communication with the database.

### 6.3 Data Layer

The data layer uses MongoDB to store application information. Mongoose models define the structure and validation rules for the stored documents.

### Architecture Diagram

```text
                USER
                  |
                  v
        +-------------------+
        |   REACT FRONTEND  |
        |   (Vite + CSS)    |
        +-------------------+
                  |
             Axios API
                  |
                  v
        +-------------------+
        |   EXPRESS SERVER  |
        |     (Node.js)     |
        +-------------------+
                  |
                  v
        +-------------------+
        | AUTH MIDDLEWARE   |
        | JWT Verification  |
        +-------------------+
                  |
                  v
        +-------------------+
        | ROUTES AND        |
        | CONTROLLERS       |
        +-------------------+
                  |
                  v
        +-------------------+
        | MONGOOSE MODELS   |
        +-------------------+
                  |
                  v
        +-------------------+
        |     MONGODB       |
        +-------------------+
```

## 7. Functional Modules

### 7.1 User Authentication Module

This module manages user account registration and login.

Key responsibilities:

- Register new users.
- Validate login credentials.
- Hash passwords using bcryptjs.
- Generate JWT authentication tokens.
- Protect restricted API routes using authentication middleware.

### 7.2 Transaction Management Module

This module manages the user's financial transactions.

Each transaction contains:

- Transaction title.
- Amount.
- Transaction type (income or expense).
- Category.
- Transaction date.
- Optional description.
- Associated user account.

The module supports maintaining financial records for income and expenses.

### 7.3 Dashboard Module

The dashboard provides a consolidated view of financial activity.

It presents financial summaries and visual information derived from the user's transaction records.

### 7.4 Budget Management Module

The budget module provides functionality for managing planned spending.

It connects the budget interface with backend budget APIs and the MongoDB data layer.

### 7.5 Analytics Module

The analytics module provides visual representations of financial activity.

It helps users review transaction information and understand spending patterns through charts and summaries.

## 8. Database Design

ExpenseFlow uses MongoDB as its database and Mongoose for schema definition and database operations.

### 8.1 User Collection

| Field | Data Type | Description |
|---|---|---|
| `_id` | ObjectId | Unique user identifier |
| `name` | String | User's name |
| `email` | String | Unique email address |
| `password` | String | Hashed password |
| `createdAt` | Date | Account creation time |
| `updatedAt` | Date | Last update time |

### 8.2 Transaction Collection

| Field | Data Type | Description |
|---|---|---|
| `_id` | ObjectId | Unique transaction identifier |
| `userId` | ObjectId | Reference to the user |
| `title` | String | Transaction title |
| `amount` | Number | Transaction amount |
| `type` | String | Income or expense |
| `category` | String | Transaction category |
| `date` | Date | Transaction date |
| `description` | String | Optional transaction details |
| `createdAt` | Date | Record creation time |
| `updatedAt` | Date | Last update time |

### 8.3 Budget Collection

The Budget collection stores budget-related information using the Mongoose Budget model.

The exact fields and validation rules are defined in `server/models/Budget.js`.

## 9. API Design

The backend exposes REST API route groups for the application's main functionalities.

| API Route | Functionality |
|---|---|
| `/api/auth` | User authentication |
| `/api/transactions` | Transaction operations |
| `/api/budgets` | Budget operations |
| `/api/dashboard` | Dashboard information |
| `/api/analytics` | Analytics information |

Protected API operations require a valid authentication token. The backend uses the authenticated user's identity when accessing personal records.

## 10. Security Implementation

Security is an important consideration in ExpenseFlow.

The application uses:

- **Password Hashing:** bcryptjs is used to hash passwords before storing them.
- **JWT Authentication:** JSON Web Tokens are used for authenticated API access.
- **Protected Routes:** Authentication middleware verifies access to restricted backend routes.
- **User Association:** Transaction records are associated with their respective user IDs.
- **Environment Variables:** Sensitive configuration values are stored in environment variables rather than application source code.

Database credentials and secret keys must not be included in the public GitHub repository.

## 11. Testing and Verification

The following development checks have been performed:

| Test Area | Verification |
|---|---|
| MongoDB Connection | Successful database connection confirmed |
| Backend Startup | Server started on port 5000 |
| API Root Endpoint | API-running response received |
| Protected Dashboard API | Unauthenticated request was rejected |
| Frontend | Login page and application interface opened |

Further functional testing should cover transaction operations, budget workflows, analytics calculations, authentication flows, and user data isolation.

**Testing note:** The project has not been established as having complete automated test coverage. Some Code0 plan verification checks did not pass during development. Only verified test results should be reported in the final submission.

## 12. Limitations

- The application does not connect to external bank accounts.
- It does not support direct payment processing or money transfers.
- Financial records depend on information entered by the user.
- The project is a personal finance management prototype rather than a regulated financial service.
- Automated test coverage requires further improvement.

## 13. Future Enhancements

The following enhancements can be considered in future versions:

1. Export financial reports in CSV and PDF formats.
2. Support recurring income and expense transactions.
3. Introduce configurable budget notifications.
4. Expand financial analytics and reporting.
5. Improve automated testing and application validation.
6. Further enhance accessibility and responsive design.

## 14. Conclusion

ExpenseFlow demonstrates the development of a full-stack personal finance management application using the MERN stack.

The project integrates user authentication, transaction management, budget functionality, dashboard summaries, and financial analytics into a centralized application.

Through this implementation, practical experience was gained in frontend development, backend API integration, MongoDB database modelling, authentication, and AI-assisted software development.

The project establishes a foundation for further improvements in personal finance tracking and financial data visualization.

---

**Project:** ExpenseFlow – Personal Expense Management System  
**Development Stack:** MERN  
**Repository:** https://github.com/mythili-writes/ExpenseFlow