import { getDatabase } from '../config/database.js';

const MONTH_NAMES = /\b(january|february|march|april|may|june|july|august|september|october|november|december|jan|feb|mar|apr|jun|jul|aug|sep|sept|oct|nov|dec)\b/gi;

function normalizeTitle(title) {
  return title
    .toLowerCase()
    .replace(MONTH_NAMES, ' ')
    .replace(/\b(monthly|payment|bill|invoice)\b/g, ' ')
    .replace(/\b20\d{2}\b/g, ' ')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .replace(/\s+/g, ' ');
}

function toLocalDate(dateString) {
  const [year, month, day] = dateString.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  return Number.isNaN(date.getTime()) ? null : date;
}

function formatLocalDate(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function addMonthClamped(date) {
  const year = date.getFullYear();
  const month = date.getMonth() + 1;
  const day = date.getDate();
  const firstOfNextMonth = new Date(year, month, 1);
  const lastDay = new Date(year, month + 1, 0).getDate();
  firstOfNextMonth.setDate(Math.min(day, lastDay));
  return firstOfNextMonth;
}

export const recurringService = {
  detectRecurring(userId) {
    const db = getDatabase();
    const expenses = db.prepare('SELECT title, amount, category, date FROM expenses WHERE user_id = ?').all(userId);

    const groups = new Map();

    expenses.forEach((expense) => {
      const normalizedTitle = normalizeTitle(expense.title || '');
      const amount = Number(expense.amount);
      const date = toLocalDate(expense.date || '');
      if (!normalizedTitle || !date || !Number.isFinite(amount) || amount <= 0) return;

      const key = `${expense.category || 'Other'}:${normalizedTitle}`;
      const group = groups.get(key) || { key, title: expense.title, category: expense.category || 'Other', entries: [] };
      group.entries.push({ amount, date });
      groups.set(key, group);
    });

    return Array.from(groups.values()).flatMap((group) => {
      const entries = group.entries.sort((a, b) => a.date - b.date);
      const monthKeys = new Set(entries.map(({ date }) => `${date.getFullYear()}-${date.getMonth()}`));
      if (monthKeys.size < 2) return [];

      const amounts = entries.map(({ amount }) => amount);
      const averageAmount = amounts.reduce((sum, amount) => sum + amount, 0) / amounts.length;
      if ((Math.max(...amounts) - Math.min(...amounts)) / averageAmount > 0.15) return [];

      const monthlyCadence = entries.slice(1).every((entry, index) => {
        const previous = entries[index].date;
        const dayGap = (entry.date - previous) / 86400000;
        const monthGap = (entry.date.getFullYear() - previous.getFullYear()) * 12 + entry.date.getMonth() - previous.getMonth();
        return monthGap >= 1 && monthGap <= 2 && dayGap >= 25 && dayGap <= 66;
      });
      if (!monthlyCadence) return [];

      const lastDate = entries[entries.length - 1].date;
      return [{
        key: group.key,
        title: group.title,
        category: group.category,
        amount: Math.round(averageAmount * 100) / 100,
        dayOfMonth: lastDate.getDate(),
        nextDue: formatLocalDate(addMonthClamped(lastDate)),
        occurrences: entries.length,
      }];
    });
  },

  getReminders(userId) {
    const db = getDatabase();
    const rows = db.prepare('SELECT key, title, category, amount, day_of_month FROM recurring_reminders WHERE user_id = ?').all(userId);
    return rows.map(r => ({
      key: r.key,
      title: r.title,
      category: r.category,
      amount: Number(r.amount),
      dayOfMonth: r.day_of_month
    }));
  },

  addReminder(userId, reminder) {
    const db = getDatabase();
    const key = reminder.key;
    const title = reminder.title;
    const category = reminder.category || 'Other';
    const amount = parseFloat(reminder.amount) || 0;
    const dayOfMonth = parseInt(reminder.dayOfMonth, 10) || 1;

    db.prepare(`
      INSERT INTO recurring_reminders (user_id, key, title, category, amount, day_of_month)
      VALUES (?, ?, ?, ?, ?, ?)
      ON CONFLICT(user_id, key) DO UPDATE SET
        title = excluded.title,
        category = excluded.category,
        amount = excluded.amount,
        day_of_month = excluded.day_of_month
    `).run(userId, key, title, category, amount, dayOfMonth);

    return this.getReminders(userId);
  },

  removeReminder(userId, key) {
    const db = getDatabase();
    db.prepare('DELETE FROM recurring_reminders WHERE user_id = ? AND key = ?').run(userId, key);
    return this.getReminders(userId);
  }
};
