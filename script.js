const ExpenseTracker = (() => {
  let expenses = JSON.parse(localStorage.getItem('expenses')) || [];
  let currentFilter = 'all';
  let currentSearch = '';

  const amountInput = document.getElementById('expense-amount');
  const descInput = document.getElementById('expense-description');
  const categorySelect = document.getElementById('expense-category');
  const filterCategory = document.getElementById('filter-category');
  const searchInput = document.getElementById('search-input');
  const form = document.getElementById('expense-form');
  const expensesList = document.getElementById('expenses-list');
  const emptyState = document.getElementById('empty-state');
  const totalIncomeEl = document.getElementById('total-income');
  const netBalanceEl = document.getElementById('net-balance');
  const clearAllBtn = document.getElementById('clear-all');
  const editExpense = document.getElementById('edit-expense');
  const editOverlay = document.getElementById('edit-overlay');
  const editAmount = document.getElementById('edit-amount');
  const editDescription = document.getElementById('edit-description');
  const editCategory = document.getElementById('edit-category');
  const saveEditBtn = document.getElementById('save-edit');
  const cancelEditBtn = document.getElementById('cancel-edit');
  const exportCsvBtn = document.getElementById('export-csv');

  const categoryColors = {
    food: { bg: 'rgba(255, 107, 107, 0.15)', color: '#ff6b6b', budget: 50 },
    transport: { bg: 'rgba(255, 193, 7, 0.15)', color: '#ffc107', budget: 100 },
    shopping: { bg: 'rgba(75, 193, 193, 0.15)', color: '#4bc0c3', budget: 200 },
    bills: { bg: 'rgba(100, 100, 255, 0.15)', color: '#64b5f6', budget: 300 },
    other: { bg: 'rgba(170, 170, 170, 0.15)', color: '#a0a0a0', budget: 0 }
  };

  // Function to calculate category totals
  function calculateCategoryTotals() {
    const totals = {};
    const allExpenses = currentFilter === 'all' ? expenses : expenses.filter(e => e.category === currentFilter);
    allExpenses.forEach(e => {
      const cat = e.category.toLowerCase();
      totals[cat] = (totals[cat] || 0) + e.amount;
    });
    return totals;
  }

  function renderExpenses() {
    // Filter by category and search
    const filtered = expenses.filter(e => {
      const matchesCategory = currentFilter === 'all' || e.category === currentFilter;
      const matchesSearch = e.description.toLowerCase().includes(currentSearch.toLowerCase());
      return matchesCategory && matchesSearch;
    });

    // Show budget warning for category
    const currentCat = filtered.length > 0 ? filtered[0].category : null;
    const catKey = currentCat ? currentCat.toLowerCase() : 'food';
    const catBudget = categoryColors[catKey]?.budget || 0;
    const catTotal = expenses.filter(e => e.category === currentCat)
      .reduce((sum, e) => sum + e.amount, 0);
    const budgetWarning = document.getElementById('budget-warning');
    if (catBudget > 0 && catTotal > catBudget) {
      budgetWarning.style.display = 'block';
    } else {
      budgetWarning.style.display = 'none';
    }

    if (filtered.length === 0) {
      emptyState.style.display = 'block';
      expensesList.innerHTML = '';
      updateSummary();
      renderCategorySummary();
      return;
    }

    emptyState.style.display = 'none';
    expensesList.innerHTML = filtered
      .map((exp, i) => {
        const realIndex = expenses.indexOf(exp);
        const catKey = exp.category.toLowerCase().replace(/\s+/g, '-');
        const colors = categoryColors[catKey] || categoryColors.other;
        return `
          <li class="expense-item" data-index="${realIndex}">
            <span class="expense-amount spent">
              -$${Math.abs(exp.amount).toFixed(2)}
            </span>
            <div class="expense-description">${exp.description}</div>
            <div class="expense-date">${new Date(exp.id).toLocaleDateString()}</div>
            <span class="expense-category category-${catKey}" style="background: ${colors.bg}; color: ${colors.color}">
              ${exp.category}
            </span>
            <button class="expense-delete" aria-label="Delete ${
              exp.description
            }" data-index="${realIndex}">×</button>
          </li>
        `;
      })
      .join('');

    // Add delete listeners
    document.querySelectorAll('.expense-delete').forEach(btn => {
      btn.addEventListener('click', handleDelete);
    });

    updateSummary();
    renderCategorySummary();
  }
    const filtered = expenses.filter(e => {
      const matchesCategory = currentFilter === 'all' || e.category === currentFilter;
      const matchesSearch = e.description.toLowerCase().includes(currentSearch.toLowerCase());
      return matchesCategory && matchesSearch;
    });

    if (filtered.length === 0) {
      emptyState.style.display = 'block';
      expensesList.innerHTML = '';
      updateSummary();
      return;
    }

    emptyState.style.display = 'none';
    expensesList.innerHTML = filtered
      .map((exp, i) => {
        const realIndex = expenses.indexOf(exp);
        const catKey = exp.category.toLowerCase().replace(/\s+/g, '-');
        const colors = categoryColors[catKey] || categoryColors.other;
        return `
          <li class="expense-item" data-index="${realIndex}">
            <span class="expense-amount spent">
              -$${Math.abs(exp.amount).toFixed(2)}
            </span>
            <div class="expense-description">${exp.description}</div>
            <span class="expense-category category-${catKey}" style="background: ${colors.bg}; color: ${colors.color}">
              ${exp.category}
            </span>
            <button class="expense-delete" aria-label="Delete ${
              exp.description
            }" data-index="${realIndex}">×</button>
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
    // Check budget warning
    const catKey = category.toLowerCase();
    const catBudget = categoryColors[catKey]?.budget || 0;
    const currentCatTotal = expenses.filter(e => e.category === category)
      .reduce((sum, e) => sum + e.amount, 0);
    if (catBudget > 0 && (currentCatTotal + amount) > catBudget) {
      // Show budget warning
      const warning = document.getElementById('budget-warning');
      warning.style.display = 'block';
      setTimeout(() => warning.style.display = 'none', 3000);
    } else {
      const warning = document.getElementById('budget-warning');
      warning.style.display = 'none';
    }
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
    const totalSpent = expenses.reduce((sum, e) => sum + e.amount, 0);
    totalIncomeEl.textContent = `$${totalSpent.toFixed(2)}`;
    netBalanceEl.textContent = expenses.length;
  }

  function save() {
    localStorage.setItem('expenses', JSON.stringify(expenses));
  }

  // Render category summary with bars
  function renderCategorySummary() {
    const totals = {};
    const allExpenses = currentFilter === 'all' ? expenses : expenses.filter(e => e.category === currentFilter);
    allExpenses.forEach(e => {
      const cat = e.category.toLowerCase();
      totals[cat] = (totals[cat] || 0) + e.amount;
    });

    const container = document.getElementById('category-summary');
    if (Object.keys(totals).length === 0) {
      container.style.display = 'none';
      return;
    }
    container.style.display = 'block';
    const barContainer = container.querySelector('.category-bars');
    barContainer.innerHTML = '';

    // Sort categories by spending
    const sorted = Object.entries(totals).sort((a, b) => b[1] - a[1]);
    const max = Math.max(...sorted.map(e => e[1]), 0);

    sorted.forEach(([cat, total]) => {
      const catKey = cat.replace(/\s+/g, '-');
      const colors = categoryColors[catKey] || categoryColors.other;
      const percentage = max ? (total / max * 100) : 0;
      const width = Math.max(percentage, 10);

      const bar = document.createElement('div');
      bar.className = 'category-bar';
      bar.innerHTML = `
        <div class="category-label">${cat.replace(/\b\w/g, c => c.toUpperCase())}</div>
        <div class="category-progress">
          <div class="category-fill" style="width: ${width}%; background: ${colors.color};"></div>
        </div>
        <div class="category-value">$${total.toFixed(2)}</div>
      `;
      barContainer.appendChild(bar);
    });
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

  // Filter by category
  filterCategory.addEventListener('change', e => {
    currentFilter = e.target.value;
    renderExpenses();
  });

  // Search expenses
  searchInput.addEventListener('input', e => {
    currentSearch = e.target.value;
    renderExpenses();
  });

  // Clear all expenses
  clearAllBtn.addEventListener('click', () => {
    if (expenses.length === 0) return;
    if (confirm('Delete all expenses? This cannot be undone.')) {
      expenses = [];
      save();
      renderExpenses();
    }
  });

  // Export to CSV
  exportCsvBtn.addEventListener('click', () => {
    if (expenses.length === 0) {
      alert('No expenses to export.');
      return;
    }
    const header = 'Amount,Description,Category\n';
    const rows = expenses.map(e =>
      `$${e.amount.toFixed(2)},"${e.description.replace(/"/g, '""')}",${e.category}`
    ).join('\n');
    const csv = header + rows;
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `expenses-${new Date().toISOString().split('T')[0]}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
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