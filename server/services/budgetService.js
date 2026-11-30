import { getDatabase, DEFAULT_BUDGET_DATA } from '../config/database.js';

function formatBudget(row) {
  if (!row) return null;
  let categoryLimits = DEFAULT_BUDGET_DATA.categoryLimits;
  try {
    categoryLimits = JSON.parse(row.category_limits);
  } catch (e) {
    // fallback
  }

  return {
    monthlyLimit: Number(row.monthly_limit),
    monthlyIncome: Number(row.monthly_income),
    categoryLimits
  };
}

export const budgetService = {
  getBudget(userId) {
    const db = getDatabase();
    let row = db.prepare('SELECT * FROM budgets WHERE user_id = ?').get(userId);

    if (!row) {
      db.prepare(`
        INSERT INTO budgets (user_id, monthly_limit, monthly_income, category_limits)
        VALUES (?, ?, ?, ?)
      `).run(
        userId,
        DEFAULT_BUDGET_DATA.monthlyLimit,
        DEFAULT_BUDGET_DATA.monthlyIncome,
        JSON.stringify(DEFAULT_BUDGET_DATA.categoryLimits)
      );
      row = db.prepare('SELECT * FROM budgets WHERE user_id = ?').get(userId);
    }

    return formatBudget(row);
  },

  updateBudget(userId, data) {
    const db = getDatabase();
    const current = this.getBudget(userId);

    const monthlyLimit = data.monthlyLimit !== undefined ? parseFloat(data.monthlyLimit) : current.monthlyLimit;
    const monthlyIncome = data.monthlyIncome !== undefined ? parseFloat(data.monthlyIncome) : current.monthlyIncome;
    const categoryLimits = data.categoryLimits !== undefined ? { ...current.categoryLimits, ...data.categoryLimits } : current.categoryLimits;

    db.prepare(`
      UPDATE budgets
      SET monthly_limit = ?, monthly_income = ?, category_limits = ?, updated_at = CURRENT_TIMESTAMP
      WHERE user_id = ?
    `).run(monthlyLimit, monthlyIncome, JSON.stringify(categoryLimits), userId);

    return {
      monthlyLimit,
      monthlyIncome,
      categoryLimits
    };
  },

  getRecommendations(userId) {
    const db = getDatabase();
    const budget = this.getBudget(userId);
    const expenses = db.prepare('SELECT category, amount, date FROM expenses WHERE user_id = ?').all(userId);

    const now = new Date();
    const currentYearMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    const daysInCurrentMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
    const dayOfMonth = Math.max(1, now.getDate());

    const monthlyTotals = new Map();

    for (const exp of expenses) {
      if (!exp.date || !exp.category) continue;
      const amount = Number(exp.amount);
      if (isNaN(amount) || amount <= 0) continue;

      const ym = exp.date.substring(0, 7);
      if (!monthlyTotals.has(ym)) {
        monthlyTotals.set(ym, new Map());
      }
      const catMap = monthlyTotals.get(ym);
      catMap.set(exp.category, (catMap.get(exp.category) || 0) + amount);
    }

    const activeMonths = Array.from(monthlyTotals.entries())
      .sort(([a], [b]) => b.localeCompare(a))
      .slice(0, 3);

    const results = [];
    const categoryLimits = budget.categoryLimits || {};

    for (const category of Object.keys(categoryLimits)) {
      const monthlySpending = activeMonths.map(([ym, catTotals]) => {
        const amount = catTotals.get(category) || 0;
        if (ym === currentYearMonth) {
          // Project full month pace
          return (amount * daysInCurrentMonth) / dayOfMonth;
        }
        return amount;
      });

      if (!monthlySpending.some(a => a > 0)) continue;

      const avgMonthlySpend = monthlySpending.reduce((sum, a) => sum + a, 0) / monthlySpending.length;
      const recommendedLimit = Math.ceil((avgMonthlySpend * 1.1) / 100) * 100;

      results.push({
        category,
        currentLimit: Number(categoryLimits[category]) || 0,
        recommendedLimit,
        averageMonthlySpend: Math.round(avgMonthlySpend * 100) / 100,
        monthsAnalyzed: monthlySpending.length
      });
    }

    return results;
  }
};
