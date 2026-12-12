const STORAGE_KEY = "budgetBuddyData";

const state = {
  income: 0,
  budget: 0,
  expenses: []
};

const elements = {
  budgetForm: document.querySelector("#budget-form"),
  incomeInput: document.querySelector("#income-input"),
  budgetInput: document.querySelector("#budget-input"),
  budgetStatus: document.querySelector("#budget-status"),
  expenseForm: document.querySelector("#expense-form"),
  expenseName: document.querySelector("#expense-name"),
  expenseAmount: document.querySelector("#expense-amount"),
  expenseCategory: document.querySelector("#expense-category"),
  expenseDate: document.querySelector("#expense-date"),
  expenseFormMessage: document.querySelector("#expense-form-message"),
  expenseList: document.querySelector("#expense-list"),
  emptyState: document.querySelector("#empty-state"),
  categoryFilter: document.querySelector("#category-filter"),
  incomeTotal: document.querySelector("#income-total"),
  expenseTotal: document.querySelector("#expense-total"),
  balanceTotal: document.querySelector("#balance-total"),
  progressPercent: document.querySelector("#progress-percent"),
  progressBar: document.querySelector("#progress-bar"),
  progressCopy: document.querySelector("#progress-copy"),
  budgetMessage: document.querySelector("#budget-message"),
  budgetMessageDetail: document.querySelector("#budget-message-detail"),
  resetButton: document.querySelector("#reset-button"),
  menuButton: document.querySelector(".menu-button"),
  mainNav: document.querySelector(".main-nav")
};

function formatCurrency(value) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(value);
}

function loadSavedData() {
  const savedData = localStorage.getItem(STORAGE_KEY);
  if (!savedData) {
    return;
  }

  try {
    const parsedData = JSON.parse(savedData);
    state.income = Number(parsedData.income) || 0;
    state.budget = Number(parsedData.budget) || 0;
    state.expenses = Array.isArray(parsedData.expenses) ? parsedData.expenses : [];
    elements.incomeInput.value = state.income || "";
    elements.budgetInput.value = state.budget || "";
  } catch (error) {
    localStorage.removeItem(STORAGE_KEY);
  }
}

function saveData() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function calculateTotalExpenses(expenses = state.expenses) {
  return expenses.reduce((total, expense) => total + Number(expense.amount), 0);
}

function updateSummary() {
  const totalExpenses = calculateTotalExpenses();
  const balance = state.income - totalExpenses;
  elements.incomeTotal.textContent = formatCurrency(state.income);
  elements.expenseTotal.textContent = formatCurrency(totalExpenses);
  elements.balanceTotal.textContent = formatCurrency(balance);
  elements.balanceTotal.classList.toggle("negative", balance < 0);
  updateProgress(totalExpenses);
  updateBudgetMessage(balance, totalExpenses);
}

function updateProgress(totalExpenses) {
  const percentage = state.budget > 0 ? Math.round((totalExpenses / state.budget) * 100) : 0;
  const visiblePercentage = Math.min(percentage, 100);
  elements.progressPercent.textContent = `${percentage}%`;
  elements.progressBar.style.width = `${visiblePercentage}%`;
  elements.progressBar.style.backgroundColor = percentage > 100 ? "var(--accent-coral)" : "var(--accent-gold)";

  if (state.budget === 0) {
    elements.progressCopy.textContent = "Set a budget to begin tracking your progress.";
  } else if (percentage > 100) {
    elements.progressCopy.textContent = `You are ${formatCurrency(totalExpenses - state.budget)} over your monthly budget.`;
  } else {
    elements.progressCopy.textContent = `${formatCurrency(state.budget - totalExpenses)} remains in your monthly budget.`;
  }
}

function updateBudgetMessage(balance, totalExpenses) {
  if (state.income === 0 && state.budget === 0) {
    elements.budgetMessage.textContent = "Ready when you are";
    elements.budgetMessageDetail.textContent = "Add your income and monthly budget above.";
  } else if (balance < 0 || (state.budget > 0 && totalExpenses > state.budget)) {
    elements.budgetMessage.textContent = "Over budget";
    elements.budgetMessageDetail.textContent = "Review your expenses and look for an area to adjust.";
  } else if (balance === 0 || (state.budget > 0 && totalExpenses === state.budget)) {
    elements.budgetMessage.textContent = "Budget reached";
    elements.budgetMessageDetail.textContent = "You have reached your current spending limit.";
  } else {
    elements.budgetMessage.textContent = "Within budget";
    elements.budgetMessageDetail.textContent = "Nice work. You still have room in your plan.";
  }
}

function getVisibleExpenses() {
  const selectedCategory = elements.categoryFilter.value;
  if (selectedCategory === "All Categories") {
    return state.expenses;
  }
  return state.expenses.filter((expense) => expense.category === selectedCategory);
}

function displayExpenses() {
  const visibleExpenses = getVisibleExpenses();
  elements.expenseList.innerHTML = visibleExpenses.map((expense) => `
    <tr>
      <td>${escapeHtml(expense.name)}<br><small>${expense.date}</small></td>
      <td><span class="category-pill">${escapeHtml(expense.category)}</span></td>
      <td class="amount">${formatCurrency(expense.amount)}</td>
      <td><button class="delete-button" type="button" data-id="${expense.id}" aria-label="Delete ${escapeHtml(expense.name)}">Delete</button></td>
    </tr>
  `).join("");
  elements.emptyState.classList.toggle("visible", visibleExpenses.length === 0);
}

function escapeHtml(value) {
  return String(value).replace(/[&<>'"]/g, (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "'": "&#039;", '"': "&quot;" }[character]));
}

function setBudget(event) {
  event.preventDefault();
  state.income = Number(elements.incomeInput.value) || 0;
  state.budget = Number(elements.budgetInput.value) || 0;
  elements.budgetStatus.textContent = "Saved";
  saveData();
  updateSummary();
  window.setTimeout(() => { elements.budgetStatus.textContent = ""; }, 1800);
}

function addExpense(event) {
  event.preventDefault();
  const expense = {
    id: Date.now().toString(),
    name: elements.expenseName.value.trim(),
    amount: Number(elements.expenseAmount.value),
    category: elements.expenseCategory.value,
    date: elements.expenseDate.value
  };

  if (!expense.name || expense.amount <= 0 || !expense.category || !expense.date) {
    elements.expenseFormMessage.textContent = "Please complete every field.";
    return;
  }

  state.expenses.unshift(expense);
  saveData();
  displayExpenses();
  updateSummary();
  elements.expenseForm.reset();
  elements.expenseFormMessage.textContent = "Expense added.";
  window.setTimeout(() => { elements.expenseFormMessage.textContent = ""; }, 1800);
}

function deleteExpense(event) {
  const button = event.target.closest(".delete-button");
  if (!button) {
    return;
  }

  state.expenses = state.expenses.filter((expense) => expense.id !== button.dataset.id);
  saveData();
  displayExpenses();
  updateSummary();
}

function resetPlanner() {
  const confirmed = window.confirm("Reset your income, budget, and expenses?");
  if (!confirmed) {
    return;
  }

  state.income = 0;
  state.budget = 0;
  state.expenses = [];
  elements.incomeInput.value = "";
  elements.budgetInput.value = "";
  elements.categoryFilter.value = "All Categories";
  localStorage.removeItem(STORAGE_KEY);
  displayExpenses();
  updateSummary();
}

function toggleNavigation() {
  const isOpen = elements.mainNav.classList.toggle("open");
  elements.menuButton.setAttribute("aria-expanded", isOpen);
}

elements.budgetForm.addEventListener("submit", setBudget);
elements.expenseForm.addEventListener("submit", addExpense);
elements.expenseList.addEventListener("click", deleteExpense);
elements.categoryFilter.addEventListener("change", displayExpenses);
elements.resetButton.addEventListener("click", resetPlanner);
elements.menuButton.addEventListener("click", toggleNavigation);

loadSavedData();
displayExpenses();
updateSummary();
