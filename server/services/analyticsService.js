import { getDatabase } from '../config/database.js';
import { budgetService } from './budgetService.js';

export const CATEGORY_COLORS = {
  Housing: '#054F31',
  Groceries: '#0B7443',
  Dining: '#D97706',
  Transport: '#2563EB',
  Subscriptions: '#7C3AED',
  Utilities: '#0284C7',
  Shopping: '#EA580C',
  Wellness: '#10B981',
  Savings: '#047857'
};

export const analyticsService = {
  getSummary(userId) {
    const db = getDatabase();
    const budget = budgetService.getBudget(userId);

    const now = new Date();
    const currentYear = now.getFullYear();
    const currentMonth = now.getMonth(); // 0-indexed
    const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
    const currentDay = Math.max(1, now.getDate());
    const daysRemaining = Math.max(1, daysInMonth - currentDay + 1);

    const currentMonthPrefix = `${currentYear}-${String(currentMonth + 1).padStart(2, '0')}`;
    const prevMonthDate = new Date(currentYear, currentMonth - 1, 1);
    const prevMonthPrefix = `${prevMonthDate.getFullYear()}-${String(prevMonthDate.getMonth() + 1).padStart(2, '0')}`;

    const currentExpenses = db.prepare(`
      SELECT * FROM expenses
      WHERE user_id = ? AND date LIKE ?
    `).all(userId, `${currentMonthPrefix}%`);

    const prevExpenses = db.prepare(`
      SELECT SUM(amount) as total FROM expenses
      WHERE user_id = ? AND date LIKE ?
    `).get(userId, `${prevMonthPrefix}%`);

    let totalSpending = 0;
    let needsTotal = 0;
    let wantsTotal = 0;
    let savingsTotal = 0;
    const categoryMap = {};

    for (const item of currentExpenses) {
      const amt = Number(item.amount) || 0;
      totalSpending += amt;

      if (item.type === 'needs') needsTotal += amt;
      else if (item.type === 'wants') wantsTotal += amt;
      else if (item.type === 'savings') savingsTotal += amt;

      const cat = item.category || 'Other';
      categoryMap[cat] = (categoryMap[cat] || 0) + amt;
    }

    const categoryList = Object.keys(categoryMap).map(cat => ({
      name: cat,
      value: parseFloat(categoryMap[cat].toFixed(2)),
      color: CATEGORY_COLORS[cat] || '#64748B'
    })).sort((a, b) => b.value - a.value);

    const topCategory = categoryList.length > 0 ? categoryList[0] : { name: 'None', value: 0 };

    const monthlyLimit = Number(budget.monthlyLimit) || 60000;
    const monthlyIncome = Number(budget.monthlyIncome) || 80000;
    const isBudgetExceeded = totalSpending > monthlyLimit;
    const isBudgetLimitReached = totalSpending >= monthlyLimit;
    const budgetUtilizationPercent = Math.round((totalSpending / monthlyLimit) * 100);

    // 50/30/20 target breakdown
    const needsTarget = monthlyIncome * 0.50;
    const wantsTarget = monthlyIncome * 0.30;
    const savingsTarget = monthlyIncome * 0.20;

    const remainingWants = Math.max(0, wantsTarget - wantsTotal);
    const dailySafeSpend = parseFloat((remainingWants / daysRemaining).toFixed(2));

    // MoM comparison: compare to actual previous month or fallback baseline
    const prevTotal = prevExpenses?.total ? Number(prevExpenses.total) : monthlyLimit * 0.92;
    const momChange = prevTotal > 0
      ? (((totalSpending - prevTotal) / prevTotal) * 100).toFixed(1)
      : '0.0';

    // Rule-Based Insights
    const insights = [];
    if (isBudgetExceeded) {
      insights.push({
        id: 'budget-exceeded',
        type: 'danger',
        title: 'Monthly Budget Threshold Exceeded',
        description: `Current spending of ₹${totalSpending.toLocaleString('en-IN')} is above your configured limit of ₹${monthlyLimit.toLocaleString('en-IN')}.`
      });
    } else if (budgetUtilizationPercent >= 80) {
      insights.push({
        id: 'budget-warning',
        type: 'warning',
        title: 'Budget Alert: 80%+ Consumed',
        description: `You've utilized ${budgetUtilizationPercent}% of your monthly allowance with ${daysRemaining} days left in the month.`
      });
    } else {
      insights.push({
        id: 'budget-healthy',
        type: 'success',
        title: 'Budget Pace is Healthy',
        description: `Spending velocity is currently safe. You have ₹${(monthlyLimit - totalSpending).toLocaleString('en-IN')} remaining before hitting your monthly cap.`
      });
    }

    if (topCategory.value > 0) {
      const topCatPercent = Math.round((topCategory.value / totalSpending) * 100);
      insights.push({
        id: 'top-category',
        type: 'info',
        title: `Dominant Category: ${topCategory.name}`,
        description: `${topCategory.name} accounts for ${topCatPercent}% (₹${topCategory.value.toLocaleString('en-IN')}) of total monthly expenditure.`
      });
    }

    if (savingsTotal > 0) {
      insights.push({
        id: 'savings-insight',
        type: 'success',
        title: 'Compound Wealth Growth',
        description: `You've funneled ₹${savingsTotal.toLocaleString('en-IN')} into savings and investments this month.`
      });
    }

    return {
      totalSpending: parseFloat(totalSpending.toFixed(2)),
      needsTotal: parseFloat(needsTotal.toFixed(2)),
      wantsTotal: parseFloat(wantsTotal.toFixed(2)),
      savingsTotal: parseFloat(savingsTotal.toFixed(2)),
      monthlyLimit,
      monthlyIncome,
      equilibrium: {
        needs: { actual: needsTotal, target: needsTarget, ratio: 0.50 },
        wants: { actual: wantsTotal, target: wantsTarget, ratio: 0.30 },
        savings: { actual: savingsTotal, target: savingsTarget, ratio: 0.20 }
      },
      topCategory,
      momChange,
      isBudgetExceeded,
      isBudgetLimitReached,
      budgetUtilizationPercent,
      dailySafeSpend,
      daysRemaining,
      insights
    };
  },

  getCategoryDistribution(userId) {
    const db = getDatabase();
    const now = new Date();
    const currentMonthPrefix = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;

    const rows = db.prepare(`
      SELECT category, SUM(amount) as total, COUNT(*) as count
      FROM expenses
      WHERE user_id = ? AND date LIKE ?
      GROUP BY category
      ORDER BY total DESC
    `).all(userId, `${currentMonthPrefix}%`);

    const grandTotal = rows.reduce((sum, r) => sum + Number(r.total), 0);

    return rows.map(r => ({
      name: r.category,
      value: parseFloat(Number(r.total).toFixed(2)),
      count: r.count,
      percentage: grandTotal > 0 ? Math.round((Number(r.total) / grandTotal) * 100) : 0,
      color: CATEGORY_COLORS[r.category] || '#64748B'
    }));
  },

  getDailyTrend(userId) {
    const db = getDatabase();
    const now = new Date();
    const currentYear = now.getFullYear();
    const currentMonth = now.getMonth();
    const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
    const currentMonthPrefix = `${currentYear}-${String(currentMonth + 1).padStart(2, '0')}`;

    const rows = db.prepare(`
      SELECT date, amount FROM expenses
      WHERE user_id = ? AND date LIKE ?
    `).all(userId, `${currentMonthPrefix}%`);

    const dailyMap = {};
    for (let day = 1; day <= daysInMonth; day++) {
      dailyMap[day] = 0;
    }

    for (const r of rows) {
      if (r.date) {
        const day = parseInt(r.date.split('-')[2], 10);
        if (day >= 1 && day <= daysInMonth) {
          dailyMap[day] += Number(r.amount) || 0;
        }
      }
    }

    let cumulative = 0;
    return Object.keys(dailyMap).map(day => {
      const daily = dailyMap[day];
      cumulative += daily;
      return {
        day: `Day ${day}`,
        dayNum: parseInt(day, 10),
        daily: parseFloat(daily.toFixed(2)),
        cumulative: parseFloat(cumulative.toFixed(2))
      };
    });
  }
};
