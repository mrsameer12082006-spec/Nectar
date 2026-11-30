import { getDatabase, INITIAL_EXPENSES_DATA } from '../config/database.js';

const CATEGORY_RULES = [
  { category: 'Housing', type: 'needs', pattern: /\b(rent|housing|apartment|mortgage|landlord)\b/i },
  { category: 'Groceries', type: 'needs', pattern: /\b(grocer(?:y|ies)?|supermarket|produce|pantry|market)\b/i },
  { category: 'Transport', type: 'needs', pattern: /\b(uber|taxi|transit|metro|commute|bus|train|flight|petrol|fuel)\b/i },
  { category: 'Subscriptions', type: 'wants', pattern: /\b(netflix|spotify|subscription|membership|prime video|icloud)\b/i },
  { category: 'Utilities', type: 'needs', pattern: /\b(utility|utilities|electricity|electric|wifi|internet|water bill|phone bill)\b/i },
  { category: 'Wellness', type: 'wants', pattern: /\b(gym|wellness|doctor|medical|pharmacy|health)\b/i },
  { category: 'Savings', type: 'savings', pattern: /\b(save|saving|savings|invest|investment|stock|mutual fund|sip)\b/i },
  { category: 'Shopping', type: 'wants', pattern: /\b(shopping|clothing|apparel|zara|uniqlo|amazon)\b/i },
  { category: 'Dining', type: 'wants', pattern: /\b(dining|dinner|lunch|breakfast|coffee|cafe|restaurant|food)\b/i }
];

export function suggestCategory(text) {
  const rule = CATEGORY_RULES.find(({ pattern }) => pattern.test(text));
  return rule ? { category: rule.category, type: rule.type } : null;
}

export function parseQuickText(input) {
  const amountMatch = input.match(/(?:₹|rs\.?|\$|usd)?\s*(\d[\d,]*(?:\.\d{1,2})?)/i);
  if (!amountMatch) return null;

  const amount = Number.parseFloat(amountMatch[1].replaceAll(',', ''));
  const description = input.replace(amountMatch[0], '').replace(/^\s*(for|at|on)\s+/i, '').trim();
  if (!Number.isFinite(amount) || amount <= 0 || !description) return null;

  const suggestion = suggestCategory(description);
  const title = description.charAt(0).toUpperCase() + description.slice(1);
  return {
    title,
    amount,
    category: suggestion?.category || 'Dining',
    type: suggestion?.type || 'wants'
  };
}

function formatExpense(row) {
  if (!row) return null;
  return {
    id: row.id,
    userId: row.user_id,
    title: row.title,
    amount: Number(row.amount),
    category: row.category,
    type: row.type,
    paymentMethod: row.payment_method,
    date: row.date,
    notes: row.notes || '',
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}

export const expenseService = {
  getExpenses(userId, query = {}) {
    const db = getDatabase();
    let sql = 'SELECT * FROM expenses WHERE user_id = ?';
    const params = [userId];

    if (query.q) {
      sql += ' AND (title LIKE ? OR notes LIKE ? OR payment_method LIKE ?)';
      const term = `%${query.q}%`;
      params.push(term, term, term);
    }

    if (query.category && query.category !== 'All') {
      sql += ' AND category = ?';
      params.push(query.category);
    }

    if (query.type) {
      sql += ' AND type = ?';
      params.push(query.type);
    }

    if (query.startDate) {
      sql += ' AND date >= ?';
      params.push(query.startDate);
    }

    if (query.endDate) {
      sql += ' AND date <= ?';
      params.push(query.endDate);
    }

    // Sort order
    const validSortFields = {
      date: 'date',
      amount: 'amount',
      title: 'title',
      created_at: 'created_at'
    };
    const sortField = validSortFields[query.sortField] || 'date';
    const sortOrder = query.sortOrder?.toUpperCase() === 'ASC' ? 'ASC' : 'DESC';
    sql += ` ORDER BY ${sortField} ${sortOrder}, id DESC`;

    // Pagination
    const page = parseInt(query.page, 10);
    const pageSize = parseInt(query.pageSize, 10);

    if (!isNaN(page) && page > 0 && !isNaN(pageSize) && pageSize > 0) {
      const countSql = sql.replace('SELECT * FROM', 'SELECT COUNT(*) as count FROM');
      const countResult = db.prepare(countSql).get(...params);
      const total = countResult ? countResult.count : 0;
      const totalPages = Math.ceil(total / pageSize);

      const offset = (page - 1) * pageSize;
      sql += ' LIMIT ? OFFSET ?';
      params.push(pageSize, offset);

      const rows = db.prepare(sql).all(...params);
      return {
        items: rows.map(formatExpense),
        pagination: {
          total,
          page,
          pageSize,
          totalPages
        }
      };
    }

    const rows = db.prepare(sql).all(...params);
    return rows.map(formatExpense);
  },

  getExpenseById(userId, expenseId) {
    const db = getDatabase();
    const row = db.prepare('SELECT * FROM expenses WHERE id = ? AND user_id = ?').get(expenseId, userId);
    return formatExpense(row);
  },

  createExpense(userId, data) {
    const db = getDatabase();
    const id = data.id || `tx-${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
    const title = data.title.trim();
    const amount = parseFloat(data.amount);

    let category = data.category;
    let type = data.type;

    if (!category || !type) {
      const suggestion = suggestCategory(title);
      if (!category) category = suggestion?.category || 'Dining';
      if (!type) type = suggestion?.type || 'wants';
    }

    const paymentMethod = data.paymentMethod || data.payment_method || 'Credit Card';
    const now = new Date();
    const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    const date = data.date || today;
    const notes = data.notes || '';

    const stmt = db.prepare(`
      INSERT INTO expenses (id, user_id, title, amount, category, type, payment_method, date, notes)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    stmt.run(id, userId, title, amount, category, type, paymentMethod, date, notes);

    return this.getExpenseById(userId, id);
  },

  updateExpense(userId, expenseId, data) {
    const db = getDatabase();
    const existing = db.prepare('SELECT * FROM expenses WHERE id = ? AND user_id = ?').get(expenseId, userId);

    if (!existing) {
      const err = new Error('Expense transaction not found.');
      err.statusCode = 404;
      throw err;
    }

    const title = data.title !== undefined ? data.title.trim() : existing.title;
    const amount = data.amount !== undefined ? parseFloat(data.amount) : existing.amount;
    const category = data.category !== undefined ? data.category : existing.category;
    const type = data.type !== undefined ? data.type : existing.type;
    const paymentMethod = data.paymentMethod !== undefined ? data.paymentMethod : (data.payment_method !== undefined ? data.payment_method : existing.payment_method);
    const date = data.date !== undefined ? data.date : existing.date;
    const notes = data.notes !== undefined ? data.notes : existing.notes;

    const stmt = db.prepare(`
      UPDATE expenses
      SET title = ?, amount = ?, category = ?, type = ?, payment_method = ?, date = ?, notes = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ? AND user_id = ?
    `);

    stmt.run(title, amount, category, type, paymentMethod, date, notes, expenseId, userId);

    return this.getExpenseById(userId, expenseId);
  },

  deleteExpense(userId, expenseId) {
    const db = getDatabase();
    const existing = db.prepare('SELECT id FROM expenses WHERE id = ? AND user_id = ?').get(expenseId, userId);
    if (!existing) {
      const err = new Error('Expense transaction not found.');
      err.statusCode = 404;
      throw err;
    }

    db.prepare('DELETE FROM expenses WHERE id = ? AND user_id = ?').run(expenseId, userId);
    return { success: true, id: expenseId };
  },

  quickAdd(userId, text) {
    if (!text || typeof text !== 'string') {
      const err = new Error('Input text is required for quick add.');
      err.statusCode = 400;
      throw err;
    }

    const parsed = parseQuickText(text.trim());
    if (!parsed) {
      const err = new Error('Could not parse expense. Include an amount and description, e.g. "₹450 dinner".');
      err.statusCode = 400;
      throw err;
    }

    const now = new Date();
    const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;

    return this.createExpense(userId, {
      ...parsed,
      paymentMethod: 'Credit Card',
      date: today,
      notes: 'Quick AI Parsed'
    });
  },

  resetDemoExpenses(userId) {
    const db = getDatabase();

    const resetTx = db.transaction(() => {
      db.prepare('DELETE FROM expenses WHERE user_id = ?').run(userId);

      const insert = db.prepare(`
        INSERT INTO expenses (id, user_id, title, amount, category, type, payment_method, date, notes)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);

      for (const item of INITIAL_EXPENSES_DATA) {
        insert.run(
          `tx-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
          userId,
          item.title,
          item.amount,
          item.category,
          item.type,
          item.paymentMethod,
          item.date,
          item.notes
        );
      }
    });

    resetTx();
    return this.getExpenses(userId);
  },

  clearAllExpenses(userId) {
    const db = getDatabase();
    db.prepare('DELETE FROM expenses WHERE user_id = ?').run(userId);
    return { success: true, count: 0 };
  },

  exportCSV(userId) {
    const db = getDatabase();
    const rows = db.prepare('SELECT title, amount, category, type, payment_method, date, notes FROM expenses WHERE user_id = ? ORDER BY date DESC').all(userId);

    const headers = ['Title', 'Amount', 'Category', '50/30/20 Type', 'Payment Method', 'Date', 'Notes'];
    const lines = [headers.join(',')];

    for (const r of rows) {
      const values = [
        `"${(r.title || '').replace(/"/g, '""')}"`,
        r.amount,
        `"${r.category || ''}"`,
        `"${r.type || ''}"`,
        `"${r.payment_method || ''}"`,
        `"${r.date || ''}"`,
        `"${(r.notes || '').replace(/"/g, '""')}"`
      ];
      lines.push(values.join(','));
    }

    return lines.join('\n');
  }
};
