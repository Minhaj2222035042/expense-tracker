const ExpenseTracker = (() => {
  let expenses = JSON.parse(localStorage.getItem('expenses')) || [];

  const amountInput = document.getElementById('expense-amount');
  const descInput = document.getElementById('expense-description');
  const categorySelect = document.getElementById('expense-category');
  const form = document.getElementById('expense-form');
  const expensesList = document.getElementById('expenses-list');
  const emptyState = document.getElementById('empty-state');
  const totalIncomeEl = document.getElementById('total-income');
  const netBalanceEl = document.getElementById('net-balance');

  const categoryColors = {
    food: { bg: 'rgba(255, 107, 107, 0.15)', color: '#ff6b6b' },
    transport: { bg: 'rgba(255, 193, 7, 0.15)', color: '#ffc107' },
    shopping: { bg: 'rgba(75, 193, 193, 0.15)', color: '#4bc0c3' },
    bills: { bg: 'rgba(100, 100, 255, 0.15)', color: '#64b5f6' },
    other: { bg: 'rgba(170, 170, 170, 0.15)', color: '#a0a0a0' }
  };

  function renderExpenses() {
    if (expenses.length === 0) {
      emptyState.style.display = 'block';
      expensesList.innerHTML = '';
      updateSummary();
      return;
    }

    emptyState.style.display = 'none';
    expensesList.innerHTML = expenses
      .map((exp, i) => {
        const catKey = exp.category.toLowerCase().replace(/\s+/g, '-');
        const colors = categoryColors[catKey] || categoryColors.other;
        const isSpent = exp.amount < 0;
        return `
          <li class="expense-item" data-index="${i}">
            <span class="expense-amount ${isSpent ? 'spent' : 'received'}">
              $${Math.abs(exp.amount).toFixed(2)}
            </span>
            <div class="expense-description">${exp.description}</div>
            <span class="expense-category category-${catKey}" style="background: ${colors.bg}; color: ${colors.color}">
              ${exp.category}
            </span>
            <button class="expense-delete" aria-label="Delete ${
              exp.description
            }" data-index="${i}">×</button>
          </li>
        `;
      })
      .join('');

    // Add delete listeners
    document.querySelectorAll('.expense-delete').forEach(btn => {
      btn.addEventListener('click', handleDelete);
    });

    updateSummary();
  }

  function handleDelete(e) {
    const idx = parseInt(e.target.dataset.index);
    // Also check the button's parent li data-index
    const li = e.target.closest('li');
    const idx2 = li ? parseInt(li.dataset.index) : idx;
    if (idx2 >= 0) {
      expenses.splice(idx2, 1);
      save();
      renderExpenses();
    }
  }

  function addExpense(amount, description, category) {
    const normalizedAmount = amount ? parseFloat(amount) : 0;
    expenses.push({
      id: Date.now(),
      amount: normalizedAmount,
      description,
      category
    });
    save();
    renderExpenses();
  }

  function updateSummary() {
    const totalSpent = expenses
      .filter(e => e.amount < 0)
      .reduce((sum, e) => sum + Math.abs(e.amount), 0);

    const totalIncome = expenses
      .filter(e => e.amount > 0)
      .reduce((sum, e) => sum + e.amount, 0);

    const netBalance = totalIncome - totalSpent;

    totalIncomeEl.textContent = `$${totalIncome.toFixed(2)}`;
    netBalanceEl.textContent = `$${netBalance.toFixed(2)}`;
  }

  function save() {
    localStorage.setItem('expenses', JSON.stringify(expenses));
  }

  // Initialize
  form.addEventListener('submit', e => {
    e.preventDefault();
    const amount = amountInput.value;
    const description = descInput.value.trim();
    const category = categorySelect.value;

    if (!description || !category) return;

    addExpense(amount, description, category);
    form.reset();
  });

  // Initial render
  renderExpenses();

  return {
    addExpense,
    remove: (id) => {
      const idx = expenses.findIndex(e => e.id === parseInt(id));
      if (idx >= 0) {
        expenses.splice(idx, 1);
        save();
        renderExpenses();
      }
    }
  };
})();