# Pennywise — Personal Finance Tracker

A clean, accessible, and responsive **Income & Expense Tracker** built with semantic **HTML5**, **CSS3**, and **Vanilla JavaScript (ES6+)** with `localStorage` persistence.

---

## 1. Project Overview

**Pennywise** helps individuals record daily income and expenses, monitor their net balance in real time, analyze category-wise spending habits, and export financial records to CSV—all directly in the browser without requiring a backend server.

## 2. Problem Statement

Managing personal finances across spreadsheets or paper notes is error-prone and makes it difficult to see real-time cash flow or identify top spending categories. Pennywise solves this by providing an intuitive, zero-setup web dashboard that persists data locally.

## 3. Objectives

- Provide fast, validated entry for income and expense transactions.
- Automatically calculate Total Income, Total Expenses, and Current Balance.
- Support editing, deleting (with confirmation), searching, filtering, and sorting.
- Persist all user data and theme preferences across browser sessions using `localStorage`.
- Deliver a responsive, accessible UI following WCAG-friendly practices.

## 4. Features

### Core Features
- **Add, Edit & Delete Transactions**: Modal-based form with mode switching, pre-populated edit fields, and an accessible delete confirmation dialog.
- **Real-Time Summary Cards**: Dynamically computed Total Income, Total Expenses, and Current Balance with positive/negative visual indicators.
- **Search, Filter & Sort**: Search by description/category; filter by type (All/Income/Expense), category, or date range (All Time, This Month, Last Month, Custom Range); sort by newest, oldest, highest, or lowest amount.
- **Empty & Filtered-Empty States**: Custom SVG illustrations and clear call-to-action buttons.
- **Toast Notifications**: Non-blocking, `aria-live` feedback for all actions and validation errors.

### Bonus Features
- **Dark / Light Mode**: Warm-neutral light theme and deep charcoal-green dark theme persisted in `localStorage`.
- **Category-Wise Analytics**: Cash flow ratio bar, largest income/expense category callouts, and interactive Expense/Income category breakdown bars.
- **CSV Export**: Exports all transactions with proper comma/quote escaping and spreadsheet formula-injection protection.
- **Currency Display & Live Conversion**: Defaults to Indian Rupees (`INR ₹`) using `Intl.NumberFormat('en-IN')`, with optional live conversion to `USD`, `EUR`, or `GBP` via `fetch()` and `async/await` (with graceful offline fallback).

## 5. Technologies Used

- **HTML5**: Semantic landmarks (`<header>`, `<nav>`, `<main>`, `<section>`, `<article>`, `<footer>`), ARIA attributes, and accessible modal dialogs.
- **CSS3**: Custom properties (CSS variables), CSS Grid, Flexbox, media queries, and `prefers-reduced-motion` support.
- **Vanilla JavaScript (ES6+)**: Modular functions, `const`/`let`, arrow functions, template literals, destructuring, `map()`, `filter()`, `reduce()`, `find()`, `sort()`, and `localStorage`.

## 6. Project Folder Structure

```text
guvi-1/
├── index.html          # Semantic HTML5 application structure
├── style.css           # Warm-neutral design system, dark mode & responsive styles
├── script.js           # Modular ES6+ state, CRUD, analytics, CSV & localStorage logic
├── favicon.svg         # Custom Pennywise vector favicon
├── .nojekyll            # Ensures GitHub Pages serves static files directly
├── .gitignore          # Git ignore rules
├── assets/
│   └── screenshots/    # Application screenshots
└── README.md           # Project documentation
```

## 7. Application Screenshots

### Desktop Dashboard (Light Mode)
![Pennywise Light Mode Dashboard](assets/screenshots/dashboard-light.png)

### Desktop Dashboard (Dark Mode)
![Pennywise Dark Mode Dashboard](assets/screenshots/dashboard-dark.png)

### Add Transaction Modal
![Pennywise Add Transaction Modal](assets/screenshots/add-transaction-modal.png)

## 8. How to Run Locally

1. Clone or download this repository.
2. Open `index.html` directly in any modern web browser (Chrome, Edge, Firefox, Safari).
   - No build step, package manager, or backend server is required.

## 8. How Transaction Management & `localStorage` Work

- All transactions are stored in `localStorage` under `pennywise_transactions_v1` as a JSON array of objects (`id`, `description`, `amount`, `type`, `category`, `date`, `createdAt`).
- Theme preference is stored under `pennywise_theme_v1`.
- Corrupted JSON in `localStorage` is safely caught with `try/catch` without crashing the application.
- Every add, edit, or delete operation updates `localStorage` immediately and triggers a centralized `renderDashboard()` update.

## 9. Calculations & Validation Rules

- **Total Income**: Sum of all transactions where `type === 'income'`.
- **Total Expenses**: Sum of all transactions where `type === 'expense'`.
- **Current Balance**: `Total Income - Total Expenses`.
- **Validation**:
  - **Description**: Required, non-empty after trimming whitespace.
  - **Amount**: Required, finite positive number `> 0`.
  - **Date**: Required, valid calendar date (defaults to today).
  - **Category**: Required, dynamically populated based on selected type.

## 10. Responsive Design

- **Desktop (1440px+) & Laptop (1024px–1366px)**: 3-column summary grid, 2-column analytics grid, full horizontal filter bar.
- **Tablet (768px–960px)**: Stacked summary and analytics grids.
- **Mobile (375px–430px)**: Collapsible mobile navigation menu, compact action buttons, and stacked transaction cards with zero horizontal overflow.

## 11. Repository & Deployment (GitHub Pages)

- **GitHub Repository**: [https://github.com/Sharvani-G/Pennywise](https://github.com/Sharvani-G/Pennywise)
- **Live GitHub Pages URL**: [https://sharvani-g.github.io/Pennywise/](https://sharvani-g.github.io/Pennywise/) *(enable in Settings → Pages → `main` / `/ (root)`)*

### How to Deploy
1. Open the repository on GitHub: **Settings → Pages**.
2. Under **Build and deployment**, select **Deploy from a branch** (`main` / `/ (root)`).
3. Save and open the live URL once the deployment completes.

## 12. AI Assistance Disclosure

AI tools were used for design ideation, implementation assistance, debugging, and documentation support. The submitted code has been reviewed and verified by the project author.
