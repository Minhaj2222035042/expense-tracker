const ExpenseTracker = (() => {
  let expenses = JSON.parse(localStorage.getItem('expenses')) || [];
  let budgets = JSON.parse(localStorage.getItem('budgets')) || {
    food: 500, transport: 200, shopping: 1000, bills: 1000, other: 500
  };
  let currentFilter = 'all';
  let currentSearch = '';
  let editingIndex = -1;
  let chartType = 'monthly';
  let chart = null;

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
  const exportCsvBtn = document.getElementById('export-csv');
  const chartTypeSelect = document.getElementById('chart-type');
  const themeToggle = document.getElementById('theme-toggle');
  const budgetWarning = document.getElementById('budget-warning');

  // Edit modal elements
  const editOverlay = document.getElementById('edit-overlay');
  const editAmount = document.getElementById('edit-amount');
  const editDescription = document.getElementById('edit-description');
  const editCategory = document.getElementById('edit-category');
  const saveEditBtn = document.getElementById('save-edit');
  const cancelEditBtn = document.getElementById('cancel-edit');

  const categoryColors = {
    food: { bg: 'rgba(255, 107, 107, 0.15)', color: '#ff6b6b' },
    transport: { bg: 'rgba(255, 193, 7, 0.15)', color: '#ffc107' },
    shopping: { bg: 'rgba(75, 193, 193, 0.15)', color: '#4bc0c3' },
    bills: { bg: 'rgba(100, 100, 255, 0.15)', color: '#64b5f6' },
    other: { bg: 'rgba(170, 170, 170, 0.15)', color: '#a0a0a0' }
  };

  const categoryNames = {
    food: 'Food',
    transport: 'Transport',
    shopping: 'Shopping',
    bills: 'Bills',
    other: 'Other'
  };

  function save() {
    localStorage.setItem('expenses', JSON.stringify(expenses));
    localStorage.setItem('budgets', JSON.stringify(budgets));
  }

  function escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  }

  function getFilteredExpenses() {
    return expenses.filter(e => {
      const matchesCategory = currentFilter === 'all' || e.category === currentFilter;
      const matchesSearch = e.description.toLowerCase().includes(currentSearch.toLowerCase());
      return matchesCategory && matchesSearch;
    });
  }

  function updateSummary() {
    const totalSpent = expenses.reduce((sum, e) => sum + e.amount, 0);
    totalIncomeEl.textContent = `$${totalSpent.toFixed(2)}`;
    netBalanceEl.textContent = expenses.length;

    // Check budget warnings
    checkBudgetWarnings();
  }

  function checkBudgetWarnings() {
    let exceeded = false;
    for (const cat in budgets) {
      const catTotal = expenses
        .filter(e => e.category === cat)
        .reduce((sum, e) => sum + e.amount, 0);
      if (catTotal > budgets[cat]) {
        exceeded = true;
        break;
      }
    }
    budgetWarning.style.display = exceeded ? 'block' : 'none';
  }

  function renderCategorySummary() {
    const container = document.getElementById('category-summary');
    const barContainer = container.querySelector('.category-bars');
    if (!barContainer) return;

    const totals = {};
    expenses.forEach(e => {
      totals[e.category] = (totals[e.category] || 0) + e.amount;
    });

    if (Object.keys(totals).length === 0) {
      container.style.display = 'none';
      return;
    }

    container.style.display = 'block';
    barContainer.innerHTML = '';

    const sorted = Object.entries(totals).sort((a, b) => b[1] - a[1]);
    const max = Math.max(...sorted.map(x => x[1]), 1);

    sorted.forEach(([cat, total]) => {
      const colors = categoryColors[cat] || categoryColors.other;
      const percentage = (total / max) * 100;
      const budget = budgets[cat] || 0;
      const over = budget > 0 && total > budget;

      const bar = document.createElement('div');
      bar.className = 'category-bar';
      bar.innerHTML = `
        <div class="category-label">${categoryNames[cat] || cat}</div>
        <div class="category-progress">
          <div class="category-fill" style="width: ${Math.max(percentage, 4)}%; background: ${over ? '#ff5f57' : colors.color};"></div>
        </div>
        <div class="category-value">$${total.toFixed(2)}${budget ? ` / $${budget}` : ''}${over ? ' ⚠️' : ''}</div>
      `;
      barContainer.appendChild(bar);
    });
  }

  function renderChart() {
    const ctx = document.getElementById('expense-chart');
    if (!ctx || typeof Chart === 'undefined') return;

    let labels = [];
    let data = [];

    if (chartType === 'monthly') {
      // Last 6 months
      const months = [];
      for (let i = 5; i >= 0; i--) {
        const d = new Date();
        d.setMonth(d.getMonth() - i);
        months.push(d);
      }
      labels = months.map(d => d.toLocaleDateString('en-US', { month: 'short', year: 'numeric' }));
      data = months.map(m => {
        return expenses
          .filter(e => {
            const ed = new Date(e.id);
            return ed.getMonth() === m.getMonth() && ed.getFullYear() === m.getFullYear();
          })
          .reduce((sum, e) => sum + e.amount, 0);
      });
    } else {
      // Yearly - last 12 months as separate bars grouped by year
      const years = {};
      expenses.forEach(e => {
        const y = new Date(e.id).getFullYear().toString();
        years[y] = (years[y] || 0) + e.amount;
      });
      labels = Object.keys(years).sort();
      data = labels.map(y => years[y]);
      if (labels.length === 0) {
        const currentYear = new Date().getFullYear().toString();
        labels = [currentYear];
        data = [0];
      }
    }

    const isDark = document.body.classList.contains('theme-dark');
    const gridColor = isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)';
    const tickColor = isDark ? '#7a7a8a' : '#6b6f7f';

    if (chart) chart.destroy();

    chart = new Chart(ctx, {
      type: 'bar',
      data: {
        labels,
        datasets: [{
          label: 'Spending ($)',
          data,
          backgroundColor: chartType === 'monthly' ? '#00d4aa' : '#4bc0c3',
          borderRadius: 6,
          borderSkipped: false
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              label: (ctx) => `$${ctx.parsed.y.toFixed(2)}`
            }
          }
        },
        scales: {
          y: {
            beginAtZero: true,
            ticks: {
              color: tickColor,
              callback: v => `$${v}`
            },
            grid: { color: gridColor }
          },
          x: {
            ticks: { color: tickColor },
            grid: { display: false }
          }
        }
      }
    });
  }

  function renderExpenses() {
    const filtered = getFilteredExpenses();

    if (filtered.length === 0) {
      emptyState.style.display = 'block';
      expensesList.innerHTML = '';
    } else {
      emptyState.style.display = 'none';
      expensesList.innerHTML = filtered.map(exp => {
        const realIndex = expenses.indexOf(exp);
        const colors = categoryColors[exp.category] || categoryColors.other;
        const dateStr = new Date(exp.id).toLocaleDateString('en-US', {
          day: 'numeric', month: 'short', year: 'numeric'
        });
        return `
          <li class="expense-item" data-index="${realIndex}">
            <span class="expense-amount spent">-$${Math.abs(exp.amount).toFixed(2)}</span>
            <div>
              <div class="expense-description">${escapeHtml(exp.description)}</div>
              <span class="expense-date">${dateStr}</span>
            </div>
            <span class="expense-category" style="background: ${colors.bg}; color: ${colors.color}">${exp.category}</span>
            <span>
              <button class="expense-edit-btn" data-index="${realIndex}" aria-label="Edit expense">✏️</button>
              <button class="expense-delete" data-index="${realIndex}" aria-label="Delete expense">×</button>
            </span>
          </li>
        `;
      }).join('');

      document.querySelectorAll('.expense-delete').forEach(btn => {
        btn.addEventListener('click', handleDelete);
      });
      document.querySelectorAll('.expense-edit-btn').forEach(btn => {
        btn.addEventListener('click', handleEdit);
      });
    }

    updateSummary();
    renderCategorySummary();
    renderChart();
  }

  function handleDelete(e) {
    const idx = parseInt(e.target.dataset.index);
    if (idx >= 0) {
      expenses.splice(idx, 1);
      save();
      renderExpenses();
    }
  }

  function handleEdit(e) {
    const idx = parseInt(e.target.dataset.index);
    if (idx < 0 || idx >= expenses.length) return;
    editingIndex = idx;
    const exp = expenses[idx];

    editAmount.value = exp.amount;
    editDescription.value = exp.description;

    // Populate edit category dropdown
    editCategory.innerHTML = `
      <option value="food" ${exp.category === 'food' ? 'selected' : ''}>Food & Dining</option>
      <option value="transport" ${exp.category === 'transport' ? 'selected' : ''}>Transport</option>
      <option value="shopping" ${exp.category === 'shopping' ? 'selected' : ''}>Shopping</option>
      <option value="bills" ${exp.category === 'bills' ? 'selected' : ''}>Bills & Utilities</option>
      <option value="other" ${exp.category === 'other' ? 'selected' : ''}>Other</option>
    `;

    editOverlay.style.display = 'flex';
  }

  function closeEdit() {
    editOverlay.style.display = 'none';
    editingIndex = -1;
  }

  saveEditBtn.addEventListener('click', () => {
    if (editingIndex < 0) return;
    const amount = parseFloat(editAmount.value);
    const description = editDescription.value.trim();
    const category = editCategory.value;

    if (isNaN(amount) || amount < 0 || !description || !category) {
      alert('Please fill in all fields correctly.');
      return;
    }

    expenses[editingIndex] = {
      ...expenses[editingIndex],
      amount,
      description,
      category
    };
    save();
    closeEdit();
    renderExpenses();
  });

  cancelEditBtn.addEventListener('click', closeEdit);
  editOverlay.addEventListener('click', (e) => {
    if (e.target === editOverlay) closeEdit();
  });

  function addExpense(amount, description, category) {
    expenses.push({
      id: Date.now(),
      amount: parseFloat(amount) || 0,
      description,
      category
    });
    save();
    renderExpenses();
    checkBudgetWarnings();
  }

  // Theme toggle
  function initTheme() {
    const saved = localStorage.getItem('theme');
    if (saved === 'light') {
      document.body.classList.remove('theme-dark');
      document.body.classList.add('theme-light');
    } else {
      document.body.classList.add('theme-dark');
      document.body.classList.remove('theme-light');
    }
  }

  themeToggle.addEventListener('click', () => {
    const isDark = document.body.classList.contains('theme-dark');
    if (isDark) {
      document.body.classList.remove('theme-dark');
      document.body.classList.add('theme-light');
      localStorage.setItem('theme', 'light');
    } else {
      document.body.classList.add('theme-dark');
      document.body.classList.remove('theme-light');
      localStorage.setItem('theme', 'dark');
    }
    renderChart();
  });

  // Form submit
  form.addEventListener('submit', e => {
    e.preventDefault();
    const amount = amountInput.value;
    const description = descInput.value.trim();
    const category = categorySelect.value;
    if (!amount || !description || !category) return;
    addExpense(amount, description, category);
    form.reset();
  });

  // Filter
  filterCategory.addEventListener('change', e => {
    currentFilter = e.target.value;
    renderExpenses();
  });

  // Search
  searchInput.addEventListener('input', e => {
    currentSearch = e.target.value;
    renderExpenses();
  });

  // Chart type
  chartTypeSelect.addEventListener('change', e => {
    chartType = e.target.value;
    renderChart();
  });

  // Clear all
  clearAllBtn.addEventListener('click', () => {
    if (expenses.length === 0) return;
    if (confirm('Delete all expenses? This cannot be undone.')) {
      expenses = [];
      save();
      renderExpenses();
    }
  });

  // Export CSV
  exportCsvBtn.addEventListener('click', () => {
    if (expenses.length === 0) {
      alert('No expenses to export.');
      return;
    }
    const header = 'Amount,Description,Category,Date\n';
    const rows = expenses.map(e => {
      const date = new Date(e.id).toISOString().split('T')[0];
      return `$${e.amount.toFixed(2)},"${e.description.replace(/"/g, '""')}",${e.category},${date}`;
    }).join('\n');
    const blob = new Blob([header + rows], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `expenses-${new Date().toISOString().split('T')[0]}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  });

  // Init
  initTheme();
  renderExpenses();

  return { addExpense };
})();
