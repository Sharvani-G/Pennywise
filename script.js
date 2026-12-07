'use strict';

/* ==========================================================================
   CONSTANTS & CONFIGURATION
   ========================================================================== */
const STORAGE_KEYS = {
  TRANSACTIONS: 'pennywise_transactions_v1',
  THEME: 'pennywise_theme_v1',
};

const CATEGORIES = {
  income: [
    'Salary',
    'Freelance',
    'Scholarship',
    'Business',
    'Investment',
    'Gift',
    'Other Income',
  ],
  expense: [
    'Food & Dining',
    'Transportation',
    'Shopping',
    'Education',
    'Entertainment',
    'Bills & Utilities',
    'Healthcare',
    'Travel',
    'Housing',
    'Other Expense',
  ],
};

/* ==========================================================================
   APPLICATION STATE
   ========================================================================== */
let transactions = [];
let activeChartType = 'expense';
let pendingDeleteId = null;
let isSubmitting = false;

const currencyState = {
  code: 'INR',
  rate: 1,
  date: null,
};

/* ==========================================================================
   DOM REFERENCES
   ========================================================================== */
const dom = {
  currentDateDisplay: document.getElementById('currentDateDisplay'),
  currencySelect: document.getElementById('currencySelect'),
  exchangeRateStatus: document.getElementById('exchangeRateStatus'),
  themeToggleBtn: document.getElementById('themeToggleBtn'),
  mobileMenuBtn: document.getElementById('mobileMenuBtn'),
  mobileNav: document.getElementById('mobileNav'),

  // Summary Cards
  totalIncomeValue: document.getElementById('totalIncomeValue'),
  totalExpenseValue: document.getElementById('totalExpenseValue'),
  currentBalanceValue: document.getElementById('currentBalanceValue'),
  incomeCountMeta: document.getElementById('incomeCountMeta'),
  expenseCountMeta: document.getElementById('expenseCountMeta'),
  balanceStatusMeta: document.getElementById('balanceStatusMeta'),

  // Analytics
  incomeRatioBar: document.getElementById('incomeRatioBar'),
  expenseRatioBar: document.getElementById('expenseRatioBar'),
  incomePercentText: document.getElementById('incomePercentText'),
  expensePercentText: document.getElementById('expensePercentText'),
  largestIncomeCat: document.getElementById('largestIncomeCat'),
  largestExpenseCat: document.getElementById('largestExpenseCat'),
  categoryChartContainer: document.getElementById('categoryChartContainer'),
  chartTabs: document.querySelectorAll('.tab-btn'),

  // Controls & List
  transactionCountSubtitle: document.getElementById('transactionCountSubtitle'),
  searchInput: document.getElementById('searchInput'),
  typeFilter: document.getElementById('typeFilter'),
  categoryFilter: document.getElementById('categoryFilter'),
  dateFilter: document.getElementById('dateFilter'),
  sortSelect: document.getElementById('sortSelect'),
  customDateRangeRow: document.getElementById('customDateRangeRow'),
  startDateInput: document.getElementById('startDateInput'),
  endDateInput: document.getElementById('endDateInput'),
  resetFiltersBtn: document.getElementById('resetFiltersBtn'),
  exportCsvBtn: document.getElementById('exportCsvBtn'),
  transactionList: document.getElementById('transactionList'),
  emptyState: document.getElementById('emptyState'),
  filteredEmptyState: document.getElementById('filteredEmptyState'),
  emptyAddBtn: document.getElementById('emptyAddBtn'),
  filteredResetBtn: document.getElementById('filteredResetBtn'),

  // Transaction Modal
  openAddModalBtn: document.getElementById('openAddModalBtn'),
  transactionModal: document.getElementById('transactionModal'),
  closeModalBtn: document.getElementById('closeModalBtn'),
  cancelModalBtn: document.getElementById('cancelModalBtn'),
  modalTitle: document.getElementById('modalTitle'),
  modalSubtitle: document.getElementById('modalSubtitle'),
  transactionForm: document.getElementById('transactionForm'),
  transactionIdInput: document.getElementById('transactionIdInput'),
  typeRadios: document.querySelectorAll('input[name="transactionType"]'),
  descriptionInput: document.getElementById('descriptionInput'),
  amountInput: document.getElementById('amountInput'),
  dateInput: document.getElementById('dateInput'),
  categoryInput: document.getElementById('categoryInput'),
  saveTransactionBtn: document.getElementById('saveTransactionBtn'),
  descriptionError: document.getElementById('descriptionError'),
  amountError: document.getElementById('amountError'),
  dateError: document.getElementById('dateError'),
  categoryError: document.getElementById('categoryError'),

  // Delete Modal
  deleteModal: document.getElementById('deleteModal'),
  cancelDeleteBtn: document.getElementById('cancelDeleteBtn'),
  confirmDeleteBtn: document.getElementById('confirmDeleteBtn'),

  // Toast
  toastContainer: document.getElementById('toastContainer'),
};

/* ==========================================================================
   INITIALIZATION
   ========================================================================== */
const initializeApp = () => {
  loadTheme();
  loadTransactions();
  renderCurrentDate();
  populateCategoryFilterOptions();
  bindEventListeners();
  renderDashboard();
};

const renderCurrentDate = () => {
  if (!dom.currentDateDisplay) return;
  const now = new Date();
  dom.currentDateDisplay.textContent = now.toLocaleDateString('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
};

/* ==========================================================================
   STORAGE (localStorage)
   ========================================================================== */
const loadTransactions = () => {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.TRANSACTIONS);
    if (!raw) {
      transactions = [];
      return;
    }
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      transactions = parsed.filter(
        (tx) =>
          tx &&
          typeof tx.id === 'string' &&
          typeof tx.description === 'string' &&
          typeof tx.amount === 'number' &&
          Number.isFinite(tx.amount) &&
          (tx.type === 'income' || tx.type === 'expense') &&
          typeof tx.category === 'string' &&
          typeof tx.date === 'string'
      );
    } else {
      transactions = [];
    }
  } catch (error) {
    console.error('Failed to parse stored transactions:', error);
    transactions = [];
    showToast('Stored data was corrupted and has been reset.', 'error');
  }
};

const saveTransactions = () => {
  try {
    localStorage.setItem(STORAGE_KEYS.TRANSACTIONS, JSON.stringify(transactions));
  } catch (error) {
    console.error('Failed to save transactions:', error);
    showToast('Unable to save data to localStorage.', 'error');
  }
};

const loadTheme = () => {
  const savedTheme = localStorage.getItem(STORAGE_KEYS.THEME) || 'light';
  applyTheme(savedTheme);
};

const applyTheme = (theme) => {
  const isDark = theme === 'dark';
  document.documentElement.setAttribute('data-theme', isDark ? 'dark' : 'light');
  if (dom.themeToggleBtn) {
    dom.themeToggleBtn.setAttribute('aria-pressed', String(isDark));
  }
  localStorage.setItem(STORAGE_KEYS.THEME, isDark ? 'dark' : 'light');
};

/* ==========================================================================
   CALCULATIONS
   ========================================================================== */
const calculateTotalIncome = (list = transactions) =>
  list
    .filter((tx) => tx.type === 'income')
    .reduce((sum, tx) => sum + tx.amount, 0);

const calculateTotalExpenses = (list = transactions) =>
  list
    .filter((tx) => tx.type === 'expense')
    .reduce((sum, tx) => sum + tx.amount, 0);

const calculateBalance = (list = transactions) =>
  calculateTotalIncome(list) - calculateTotalExpenses(list);

/* ==========================================================================
   UTILITIES
   ========================================================================== */
const generateTransactionId = () =>
  `tx_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

const getTodayISO = () => {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const formatCurrency = (amountInINR) => {
  const converted = amountInINR * currencyState.rate;
  const locale = currencyState.code === 'INR' ? 'en-IN' : 'en-US';
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency: currencyState.code,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(converted);
};

const formatDate = (isoDate) => {
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  const dateObj = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
  if (Number.isNaN(dateObj.getTime())) return isoDate;
  return dateObj.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
};

const showToast = (message, variant = 'info') => {
  if (!dom.toastContainer) return;
  const toast = document.createElement('div');
  toast.className = `toast toast-${variant}`;
  toast.textContent = message;
  dom.toastContainer.appendChild(toast);

  setTimeout(() => {
    toast.remove();
  }, 3500);
};

/* ==========================================================================
   VALIDATION & CRUD
   ========================================================================== */
const setFieldError = (inputEl, errorEl, message) => {
  errorEl.textContent = message;
  inputEl.classList.add('is-invalid');
  inputEl.setAttribute('aria-invalid', 'true');
};

const clearFormErrors = () => {
  [
    [dom.descriptionInput, dom.descriptionError],
    [dom.amountInput, dom.amountError],
    [dom.dateInput, dom.dateError],
    [dom.categoryInput, dom.categoryError],
  ].forEach(([inputEl, errorEl]) => {
    errorEl.textContent = '';
    inputEl.classList.remove('is-invalid');
    inputEl.removeAttribute('aria-invalid');
  });
};

const validateTransaction = ({ description, amountRaw, date, category, type }) => {
  clearFormErrors();
  let isValid = true;

  const trimmedDesc = description.trim();
  if (!trimmedDesc) {
    setFieldError(dom.descriptionInput, dom.descriptionError, 'Description is required.');
    isValid = false;
  } else if (trimmedDesc.length < 2) {
    setFieldError(dom.descriptionInput, dom.descriptionError, 'Description must be at least 2 characters.');
    isValid = false;
  } else if (trimmedDesc.length > 120) {
    setFieldError(dom.descriptionInput, dom.descriptionError, 'Description cannot exceed 120 characters.');
    isValid = false;
  }

  const trimmedAmount = String(amountRaw).trim();
  const parsedAmount = Number(trimmedAmount);
  if (!trimmedAmount || Number.isNaN(parsedAmount)) {
    setFieldError(dom.amountInput, dom.amountError, 'Please enter a valid numeric amount.');
    isValid = false;
  } else if (parsedAmount <= 0) {
    setFieldError(dom.amountInput, dom.amountError, 'Amount must be greater than 0.');
    isValid = false;
  } else if (parsedAmount > 100000000) {
    setFieldError(dom.amountInput, dom.amountError, 'Amount cannot exceed ₹10,00,00,000.');
    isValid = false;
  } else if (!/^\d+(\.\d{1,2})?$/.test(trimmedAmount)) {
    setFieldError(dom.amountInput, dom.amountError, 'Use up to 2 decimal places only.');
    isValid = false;
  }

  if (!date) {
    setFieldError(dom.dateInput, dom.dateError, 'Please select a valid date.');
    isValid = false;
  } else if (date < '2000-01-01' || date > '2099-12-31') {
    setFieldError(dom.dateInput, dom.dateError, 'Date must be between 2000-01-01 and 2099-12-31.');
    isValid = false;
  } else {
    const dateObj = new Date(date);
    if (Number.isNaN(dateObj.getTime())) {
      setFieldError(dom.dateInput, dom.dateError, 'The entered date is invalid.');
      isValid = false;
    }
  }

  const validCats = CATEGORIES[type] || [];
  if (!category || !validCats.includes(category)) {
    setFieldError(dom.categoryInput, dom.categoryError, 'Please select a valid category.');
    isValid = false;
  }

  return isValid;
};

const addTransaction = (txData) => {
  const newTx = {
    id: generateTransactionId(),
    description: txData.description.trim(),
    amount: Math.round(Number(txData.amount) * 100) / 100,
    type: txData.type,
    category: txData.category,
    date: txData.date,
    createdAt: new Date().toISOString(),
  };
  transactions.unshift(newTx);
  saveTransactions();
  renderDashboard();
  showToast('Transaction added successfully.', 'success');
};

const editTransaction = (id, updatedData) => {
  const index = transactions.findIndex((tx) => tx.id === id);
  if (index === -1) {
    showToast('Transaction not found.', 'error');
    return;
  }
  transactions[index] = {
    ...transactions[index],
    description: updatedData.description.trim(),
    amount: Math.round(Number(updatedData.amount) * 100) / 100,
    type: updatedData.type,
    category: updatedData.category,
    date: updatedData.date,
  };
  saveTransactions();
  renderDashboard();
  showToast('Transaction updated successfully.', 'success');
};

const deleteTransaction = (id) => {
  const exists = transactions.some((tx) => tx.id === id);
  if (!exists) {
    showToast('Transaction not found.', 'error');
    return;
  }
  transactions = transactions.filter((tx) => tx.id !== id);
  saveTransactions();
  renderDashboard();
  showToast('Transaction deleted successfully.', 'success');
};

/* ==========================================================================
   FILTERING, SEARCHING & SORTING
   ========================================================================== */
const getFilteredAndSortedTransactions = () => {
  const query = dom.searchInput.value.trim().toLowerCase();
  const typeVal = dom.typeFilter.value;
  const catVal = dom.categoryFilter.value;
  const dateVal = dom.dateFilter.value;
  const sortVal = dom.sortSelect.value;

  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth();

  const filtered = transactions.filter((tx) => {
    if (query) {
      const matchesDesc = tx.description.toLowerCase().includes(query);
      const matchesCat = tx.category.toLowerCase().includes(query);
      if (!matchesDesc && !matchesCat) return false;
    }

    if (typeVal !== 'all' && tx.type !== typeVal) return false;
    if (catVal !== 'all' && tx.category !== catVal) return false;

    if (dateVal !== 'all') {
      const [y, m] = tx.date.split('-').map(Number);
      if (dateVal === 'this-month') {
        if (y !== currentYear || m - 1 !== currentMonth) return false;
      } else if (dateVal === 'last-month') {
        const lastMonthDate = new Date(currentYear, currentMonth - 1, 1);
        if (y !== lastMonthDate.getFullYear() || m - 1 !== lastMonthDate.getMonth()) {
          return false;
        }
      } else if (dateVal === 'custom') {
        const start = dom.startDateInput.value;
        const end = dom.endDateInput.value;
        if (start && tx.date < start) return false;
        if (end && tx.date > end) return false;
      }
    }

    return true;
  });

  return [...filtered].sort((a, b) => {
    if (sortVal === 'newest') {
      return b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt);
    }
    if (sortVal === 'oldest') {
      return a.date.localeCompare(b.date) || a.createdAt.localeCompare(b.createdAt);
    }
    if (sortVal === 'highest') return b.amount - a.amount;
    if (sortVal === 'lowest') return a.amount - b.amount;
    return 0;
  });
};

const resetAllFilters = () => {
  dom.searchInput.value = '';
  dom.typeFilter.value = 'all';
  dom.categoryFilter.value = 'all';
  dom.dateFilter.value = 'all';
  dom.sortSelect.value = 'newest';
  dom.startDateInput.value = '';
  dom.endDateInput.value = '';
  dom.customDateRangeRow.hidden = true;
  renderTransactions();
};

/* ==========================================================================
   CENTRALIZED RENDERING
   ========================================================================== */
const renderDashboard = () => {
  renderSummaryCards();
  renderAnalytics();
  renderTransactions();
};

const renderSummaryCards = () => {
  const totalIncome = calculateTotalIncome();
  const totalExpenses = calculateTotalExpenses();
  const balance = calculateBalance();

  const incomeCount = transactions.filter((tx) => tx.type === 'income').length;
  const expenseCount = transactions.filter((tx) => tx.type === 'expense').length;

  dom.totalIncomeValue.textContent = formatCurrency(totalIncome);
  dom.totalExpenseValue.textContent = formatCurrency(totalExpenses);
  dom.currentBalanceValue.textContent = formatCurrency(balance);

  dom.incomeCountMeta.textContent = `${incomeCount} ${incomeCount === 1 ? 'entry' : 'entries'}`;
  dom.expenseCountMeta.textContent = `${expenseCount} ${expenseCount === 1 ? 'entry' : 'entries'}`;

  dom.currentBalanceValue.classList.remove('is-positive', 'is-negative');
  if (balance > 0) {
    dom.currentBalanceValue.classList.add('is-positive');
    dom.balanceStatusMeta.textContent = 'Positive net balance';
  } else if (balance < 0) {
    dom.currentBalanceValue.classList.add('is-negative');
    dom.balanceStatusMeta.textContent = 'Expenses exceed income';
  } else {
    dom.balanceStatusMeta.textContent = 'Net balance across all records';
  }
};

const renderAnalytics = () => {
  const totalIncome = calculateTotalIncome();
  const totalExpenses = calculateTotalExpenses();
  const totalVolume = totalIncome + totalExpenses;

  const incomePct = totalVolume > 0 ? Math.round((totalIncome / totalVolume) * 100) : 0;
  const expensePct = totalVolume > 0 ? 100 - incomePct : 0;

  dom.incomeRatioBar.style.width = `${totalVolume > 0 ? incomePct : 50}%`;
  dom.expenseRatioBar.style.width = `${totalVolume > 0 ? expensePct : 50}%`;
  dom.incomePercentText.textContent = `${incomePct}%`;
  dom.expensePercentText.textContent = `${expensePct}%`;

  const getTopCategory = (type) => {
    const totals = transactions
      .filter((tx) => tx.type === type)
      .reduce((acc, tx) => {
        acc[tx.category] = (acc[tx.category] || 0) + tx.amount;
        return acc;
      }, {});
    const entries = Object.entries(totals);
    if (entries.length === 0) return '—';
    const [topCat, topVal] = entries.sort((a, b) => b[1] - a[1])[0];
    return `${topCat} (${formatCurrency(topVal)})`;
  };

  dom.largestIncomeCat.textContent = getTopCategory('income');
  dom.largestExpenseCat.textContent = getTopCategory('expense');

  renderCategoryChart();
};

const renderCategoryChart = () => {
  const container = dom.categoryChartContainer;
  container.innerHTML = '';

  const filtered = transactions.filter((tx) => tx.type === activeChartType);
  if (filtered.length === 0) {
    const emptyMsg = document.createElement('p');
    emptyMsg.className = 'chart-empty-msg';
    emptyMsg.textContent = `No ${activeChartType} data available yet.`;
    container.appendChild(emptyMsg);
    return;
  }

  const totalForType = filtered.reduce((sum, tx) => sum + tx.amount, 0);
  const grouped = filtered.reduce((acc, tx) => {
    acc[tx.category] = (acc[tx.category] || 0) + tx.amount;
    return acc;
  }, {});

  const sortedCategories = Object.entries(grouped).sort((a, b) => b[1] - a[1]);

  sortedCategories.forEach(([category, amount]) => {
    const pct = totalForType > 0 ? Math.round((amount / totalForType) * 100) : 0;

    const item = document.createElement('div');
    item.className = 'cat-bar-item';

    const header = document.createElement('div');
    header.className = 'cat-bar-header';

    const nameSpan = document.createElement('span');
    nameSpan.className = 'cat-bar-name';
    nameSpan.textContent = category;

    const amountSpan = document.createElement('span');
    amountSpan.className = 'cat-bar-amount';
    amountSpan.textContent = `${formatCurrency(amount)} (${pct}%)`;

    header.append(nameSpan, amountSpan);

    const track = document.createElement('div');
    track.className = 'cat-bar-track';

    const fill = document.createElement('div');
    fill.className = `cat-bar-fill is-${activeChartType}`;
    fill.style.width = `${pct}%`;

    track.appendChild(fill);
    item.append(header, track);
    container.appendChild(item);
  });
};

const renderTransactions = () => {
  const listEl = dom.transactionList;
  listEl.innerHTML = '';

  if (transactions.length === 0) {
    dom.emptyState.hidden = false;
    dom.filteredEmptyState.hidden = true;
    dom.transactionCountSubtitle.textContent = 'Showing 0 transactions';
    return;
  }

  dom.emptyState.hidden = true;
  const visible = getFilteredAndSortedTransactions();
  dom.transactionCountSubtitle.textContent = `Showing ${visible.length} of ${transactions.length} ${
    transactions.length === 1 ? 'transaction' : 'transactions'
  }`;

  if (visible.length === 0) {
    dom.filteredEmptyState.hidden = false;
    return;
  }

  dom.filteredEmptyState.hidden = true;

  visible.forEach((tx) => {
    const item = document.createElement('article');
    item.className = 'transaction-item';
    item.dataset.id = tx.id;

    // Type icon indicator
    const indicator = document.createElement('div');
    indicator.className = `tx-type-indicator ${tx.type}`;
    indicator.setAttribute('aria-hidden', 'true');
    indicator.innerHTML =
      tx.type === 'income'
        ? '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><polyline points="23 6 13.5 15.5 8.5 10.5 1 18"></polyline><polyline points="17 6 23 6 23 12"></polyline></svg>'
        : '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><polyline points="23 18 13.5 8.5 8.5 13.5 1 6"></polyline><polyline points="17 18 23 18 23 12"></polyline></svg>';

    // Info block (XSS-safe using textContent)
    const info = document.createElement('div');
    info.className = 'tx-info';

    const desc = document.createElement('p');
    desc.className = 'tx-description';
    desc.textContent = tx.description;

    const meta = document.createElement('div');
    meta.className = 'tx-meta';

    const catBadge = document.createElement('span');
    catBadge.className = 'tx-category-badge';
    catBadge.textContent = tx.category;

    const dateSpan = document.createElement('span');
    dateSpan.textContent = formatDate(tx.date);

    meta.append(catBadge, dateSpan);
    info.append(desc, meta);

    // Amount
    const amountEl = document.createElement('div');
    amountEl.className = `tx-amount ${tx.type}`;
    const sign = tx.type === 'income' ? '+' : '-';
    amountEl.textContent = `${sign}${formatCurrency(tx.amount)}`;

    // Actions
    const actions = document.createElement('div');
    actions.className = 'tx-actions';

    const editBtn = document.createElement('button');
    editBtn.type = 'button';
    editBtn.className = 'tx-action-btn edit-btn';
    editBtn.dataset.action = 'edit';
    editBtn.dataset.id = tx.id;
    editBtn.setAttribute('aria-label', `Edit ${tx.description}`);
    editBtn.title = 'Edit';
    editBtn.innerHTML =
      '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path></svg>';

    const deleteBtn = document.createElement('button');
    deleteBtn.type = 'button';
    deleteBtn.className = 'tx-action-btn delete-btn';
    deleteBtn.dataset.action = 'delete';
    deleteBtn.dataset.id = tx.id;
    deleteBtn.setAttribute('aria-label', `Delete ${tx.description}`);
    deleteBtn.title = 'Delete';
    deleteBtn.innerHTML =
      '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>';

    actions.append(editBtn, deleteBtn);
    item.append(indicator, info, amountEl, actions);
    listEl.appendChild(item);
  });
};

/* ==========================================================================
   MODAL & FORM HANDLING
   ========================================================================== */
const populateFormCategories = (type, selectedCategory = '') => {
  dom.categoryInput.innerHTML = '';
  const list = CATEGORIES[type] || CATEGORIES.expense;
  list.forEach((cat) => {
    const option = document.createElement('option');
    option.value = cat;
    option.textContent = cat;
    if (cat === selectedCategory) option.selected = true;
    dom.categoryInput.appendChild(option);
  });
};

const populateCategoryFilterOptions = () => {
  const allCats = [...CATEGORIES.income, ...CATEGORIES.expense];
  allCats.forEach((cat) => {
    const option = document.createElement('option');
    option.value = cat;
    option.textContent = cat;
    dom.categoryFilter.appendChild(option);
  });
};

const openTransactionModal = (txToEdit = null) => {
  clearFormErrors();
  if (txToEdit) {
    dom.modalTitle.textContent = 'Edit Transaction';
    dom.modalSubtitle.textContent = 'Update the details of this transaction.';
    dom.saveTransactionBtn.textContent = 'Update Transaction';
    dom.transactionIdInput.value = txToEdit.id;
    dom.descriptionInput.value = txToEdit.description;
    dom.amountInput.value = txToEdit.amount;
    dom.dateInput.value = txToEdit.date;

    dom.typeRadios.forEach((radio) => {
      radio.checked = radio.value === txToEdit.type;
    });
    populateFormCategories(txToEdit.type, txToEdit.category);
  } else {
    dom.modalTitle.textContent = 'Add Transaction';
    dom.modalSubtitle.textContent = 'Record a new income or expense entry.';
    dom.saveTransactionBtn.textContent = 'Save Transaction';
    dom.transactionForm.reset();
    dom.transactionIdInput.value = '';
    dom.dateInput.value = getTodayISO();
    dom.typeRadios.forEach((radio) => {
      radio.checked = radio.value === 'expense';
    });
    populateFormCategories('expense');
  }

  dom.transactionModal.hidden = false;
  dom.descriptionInput.focus();
};

const closeTransactionModal = () => {
  dom.transactionModal.hidden = true;
  dom.transactionForm.reset();
  clearFormErrors();
};

const openDeleteModal = (id) => {
  pendingDeleteId = id;
  dom.deleteModal.hidden = false;
  dom.confirmDeleteBtn.focus();
};

const closeDeleteModal = () => {
  pendingDeleteId = null;
  dom.deleteModal.hidden = true;
};

/* ==========================================================================
   CSV EXPORT
   ========================================================================== */
const sanitizeCsvCell = (value) => {
  let str = String(value ?? '');
  // Prevent spreadsheet formula injection
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  str = str.replace(/\r?\n/g, ' ');
  if (str.includes(',') || str.includes('"')) {
    str = `"${str.replace(/"/g, '""')}"`;
  }
  return str;
};

const exportTransactionsToCSV = () => {
  if (transactions.length === 0) {
    showToast('No transactions available to export.', 'error');
    return;
  }

  const headers = ['ID', 'Date', 'Type', 'Category', 'Description', 'Amount (INR)'];
  const rows = transactions.map((tx) => [
    sanitizeCsvCell(tx.id),
    sanitizeCsvCell(tx.date),
    sanitizeCsvCell(tx.type),
    sanitizeCsvCell(tx.category),
    sanitizeCsvCell(tx.description),
    sanitizeCsvCell(tx.amount.toFixed(2)),
  ]);

  const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);

  const link = document.createElement('a');
  link.href = url;
  link.download = `pennywise-transactions-${getTodayISO()}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);

  showToast('CSV exported successfully.', 'success');
};

/* ==========================================================================
   CURRENCY CONVERSION (Optional Live Exchange Rate)
   ========================================================================== */
const handleCurrencyChange = async (targetCurrency) => {
  if (targetCurrency === 'INR') {
    currencyState.code = 'INR';
    currencyState.rate = 1;
    currencyState.date = null;
    dom.exchangeRateStatus.hidden = true;
    renderDashboard();
    return;
  }

  dom.exchangeRateStatus.hidden = false;
  dom.exchangeRateStatus.textContent = `Fetching ${targetCurrency} rate...`;

  try {
    const response = await fetch(`https://open.er-api.com/v6/latest/INR`);
    if (!response.ok) throw new Error('Network response was not ok');
    const data = await response.json();
    const rate = data?.rates?.[targetCurrency];
    if (!rate) throw new Error('Currency rate unavailable');

    currencyState.code = targetCurrency;
    currencyState.rate = rate;
    currencyState.date = data.time_last_update_utc
      ? new Date(data.time_last_update_utc).toLocaleDateString('en-IN')
      : getTodayISO();

    dom.exchangeRateStatus.textContent = `1 INR = ${rate.toFixed(4)} ${targetCurrency} (${currencyState.date})`;
    renderDashboard();
  } catch (error) {
    console.error('Exchange rate fetch failed:', error);
    dom.currencySelect.value = 'INR';
    currencyState.code = 'INR';
    currencyState.rate = 1;
    dom.exchangeRateStatus.hidden = true;
    showToast('Live exchange rate unavailable. Using INR.', 'error');
    renderDashboard();
  }
};

/* ==========================================================================
   EVENT LISTENERS
   ========================================================================== */
const bindEventListeners = () => {
  // Theme toggle
  dom.themeToggleBtn.addEventListener('click', () => {
    const current = document.documentElement.getAttribute('data-theme');
    applyTheme(current === 'dark' ? 'light' : 'dark');
  });

  // Mobile menu
  dom.mobileMenuBtn.addEventListener('click', () => {
    const isExpanded = dom.mobileMenuBtn.getAttribute('aria-expanded') === 'true';
    dom.mobileMenuBtn.setAttribute('aria-expanded', String(!isExpanded));
    dom.mobileNav.hidden = isExpanded;
  });

  // Currency selector
  dom.currencySelect.addEventListener('change', (e) => {
    handleCurrencyChange(e.target.value);
  });

  // Open / Close Add Modal
  dom.openAddModalBtn.addEventListener('click', () => openTransactionModal());
  dom.emptyAddBtn.addEventListener('click', () => openTransactionModal());
  dom.closeModalBtn.addEventListener('click', closeTransactionModal);
  dom.cancelModalBtn.addEventListener('click', closeTransactionModal);

  dom.transactionModal.addEventListener('click', (e) => {
    if (e.target === dom.transactionModal) closeTransactionModal();
  });

  // Update categories when transaction type changes
  dom.typeRadios.forEach((radio) => {
    radio.addEventListener('change', (e) => {
      populateFormCategories(e.target.value);
    });
  });

  // Prevent invalid numeric characters in amount input
  dom.amountInput.addEventListener('keydown', (e) => {
    if (['e', 'E', '+', '-'].includes(e.key)) {
      e.preventDefault();
    }
  });

  // Form submission
  dom.transactionForm.addEventListener('submit', (e) => {
    e.preventDefault();
    if (isSubmitting) return;

    const selectedType =
      Array.from(dom.typeRadios).find((r) => r.checked)?.value || 'expense';

    const formData = {
      description: dom.descriptionInput.value,
      amountRaw: dom.amountInput.value,
      amount: dom.amountInput.value,
      type: selectedType,
      category: dom.categoryInput.value,
      date: dom.dateInput.value,
    };

    if (!validateTransaction(formData)) {
      showToast('Please fix the highlighted form errors.', 'error');
      return;
    }

    isSubmitting = true;
    const editId = dom.transactionIdInput.value;
    if (editId) {
      editTransaction(editId, formData);
    } else {
      addTransaction(formData);
    }
    isSubmitting = false;
    closeTransactionModal();
  });

  // Event delegation for Edit & Delete buttons
  dom.transactionList.addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-action]');
    if (!btn) return;
    const { action, id } = btn.dataset;

    if (action === 'edit') {
      const tx = transactions.find((item) => item.id === id);
      if (tx) openTransactionModal(tx);
    } else if (action === 'delete') {
      openDeleteModal(id);
    }
  });

  // Delete Modal
  dom.cancelDeleteBtn.addEventListener('click', closeDeleteModal);
  dom.confirmDeleteBtn.addEventListener('click', () => {
    if (pendingDeleteId) {
      deleteTransaction(pendingDeleteId);
      closeDeleteModal();
    }
  });
  dom.deleteModal.addEventListener('click', (e) => {
    if (e.target === dom.deleteModal) closeDeleteModal();
  });

  // Escape key closes modals
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (!dom.transactionModal.hidden) closeTransactionModal();
      if (!dom.deleteModal.hidden) closeDeleteModal();
    }
  });

  // Analytics Tabs
  dom.chartTabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      dom.chartTabs.forEach((t) => {
        t.classList.remove('active');
        t.setAttribute('aria-selected', 'false');
      });
      tab.classList.add('active');
      tab.setAttribute('aria-selected', 'true');
      activeChartType = tab.dataset.chartType;
      renderCategoryChart();
    });
  });

  // Filters & Search
  dom.searchInput.addEventListener('input', renderTransactions);
  dom.typeFilter.addEventListener('change', renderTransactions);
  dom.categoryFilter.addEventListener('change', renderTransactions);
  dom.sortSelect.addEventListener('change', renderTransactions);

  dom.dateFilter.addEventListener('change', (e) => {
    dom.customDateRangeRow.hidden = e.target.value !== 'custom';
    renderTransactions();
  });

  dom.startDateInput.addEventListener('change', renderTransactions);
  dom.endDateInput.addEventListener('change', renderTransactions);

  dom.resetFiltersBtn.addEventListener('click', resetAllFilters);
  dom.filteredResetBtn.addEventListener('click', resetAllFilters);

  // CSV Export
  dom.exportCsvBtn.addEventListener('click', exportTransactionsToCSV);
};

document.addEventListener('DOMContentLoaded', initializeApp);
