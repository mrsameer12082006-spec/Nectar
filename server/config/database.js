import fs from 'fs';
import path from 'path';
import bcrypt from 'bcryptjs';
import Database from 'better-sqlite3';
import { config } from './env.js';

let dbInstance = null;

export const INITIAL_EXPENSES_DATA = [
  {
    id: 'tx-1',
    title: "Nature's Basket Supermarket",
    amount: 3850.00,
    category: 'Groceries',
    type: 'needs',
    paymentMethod: 'UPI / GPay',
    date: '2026-11-12',
    notes: 'Organic pantry staples & fresh produce'
  },
  {
    id: 'tx-2',
    title: 'Blue Tokai Coffee',
    amount: 280.00,
    category: 'Dining',
    type: 'wants',
    paymentMethod: 'UPI',
    date: '2026-11-13',
    notes: 'Morning oat cortado'
  },
  {
    id: 'tx-3',
    title: 'Cult.fit Gym & Wellness',
    amount: 2500.00,
    category: 'Wellness',
    type: 'wants',
    paymentMethod: 'Auto-Debit',
    date: '2026-11-01',
    notes: 'Monthly fitness pass'
  },
  {
    id: 'tx-4',
    title: 'Apartment Monthly Rent',
    amount: 28000.00,
    category: 'Housing',
    type: 'needs',
    paymentMethod: 'Net Banking',
    date: '2026-11-01',
    notes: 'November rent transfer'
  },
  {
    id: 'tx-5',
    title: 'Metro & Uber Commutes',
    amount: 650.00,
    category: 'Transport',
    type: 'needs',
    paymentMethod: 'UPI / GPay',
    date: '2026-11-08',
    notes: 'Weekly transit recharge'
  },
  {
    id: 'tx-6',
    title: 'Dinner at Social Bistro',
    amount: 2400.00,
    category: 'Dining',
    type: 'wants',
    paymentMethod: 'Credit Card',
    date: '2026-11-09',
    notes: 'Celebration dinner with team'
  },
  {
    id: 'tx-7',
    title: 'Netflix & Spotify Premium',
    amount: 649.00,
    category: 'Subscriptions',
    type: 'wants',
    paymentMethod: 'Credit Card',
    date: '2026-11-05',
    notes: 'Streaming entertainment'
  },
  {
    id: 'tx-8',
    title: 'Electricity & Gas Utility',
    amount: 2250.00,
    category: 'Utilities',
    type: 'needs',
    paymentMethod: 'Auto-Debit',
    date: '2026-11-04',
    notes: 'Monthly power & gas bill'
  },
  {
    id: 'tx-9',
    title: 'Apple iCloud & Care',
    amount: 219.00,
    category: 'Subscriptions',
    type: 'needs',
    paymentMethod: 'Apple Pay',
    date: '2026-11-03',
    notes: 'Cloud backup storage'
  },
  {
    id: 'tx-10',
    title: 'Zara / Uniqlo Autumn Apparel',
    amount: 3490.00,
    category: 'Shopping',
    type: 'wants',
    paymentMethod: 'Credit Card',
    date: '2026-11-07',
    notes: 'Workwear wardrobe'
  },
  {
    id: 'tx-11',
    title: 'Blinkit Quick Groceries',
    amount: 1450.00,
    category: 'Groceries',
    type: 'needs',
    paymentMethod: 'UPI / GPay',
    date: '2026-11-06',
    notes: 'Produce and weekly snacks'
  },
  {
    id: 'tx-12',
    title: 'High-Yield Mutual Fund / SIP',
    amount: 10000.00,
    category: 'Savings',
    type: 'savings',
    paymentMethod: 'Auto-Debit',
    date: '2026-11-01',
    notes: 'Automated wealth compound deposit'
  }
];

export const DEFAULT_BUDGET_DATA = {
  monthlyLimit: 60000,
  monthlyIncome: 80000,
  categoryLimits: {
    Housing: 30000,
    Groceries: 12000,
    Dining: 8000,
    Transport: 5000,
    Subscriptions: 2000,
    Utilities: 4000,
    Shopping: 6000,
    Wellness: 4000,
    Savings: 15000
  }
};

export function getDatabase(customPath) {
  if (dbInstance) return dbInstance;

  const targetPath = customPath || config.dbPath;

  if (targetPath !== ':memory:') {
    const dir = path.dirname(targetPath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
  }

  const db = new Database(targetPath);
  db.pragma('foreign_keys = ON');
  if (targetPath !== ':memory:') {
    db.pragma('journal_mode = WAL');
  }

  initSchema(db);
  seedDemoData(db);

  dbInstance = db;
  return dbInstance;
}

function initSchema(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE COLLATE NOCASE,
      password_hash TEXT NOT NULL,
      avatar TEXT,
      currency TEXT DEFAULT 'INR',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS budgets (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id TEXT NOT NULL UNIQUE,
      monthly_limit REAL NOT NULL DEFAULT 60000,
      monthly_income REAL NOT NULL DEFAULT 80000,
      category_limits TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS expenses (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      title TEXT NOT NULL,
      amount REAL NOT NULL,
      category TEXT NOT NULL,
      type TEXT NOT NULL CHECK(type IN ('needs', 'wants', 'savings')),
      payment_method TEXT NOT NULL,
      date TEXT NOT NULL,
      notes TEXT DEFAULT '',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_expenses_user_date ON expenses(user_id, date DESC);
    CREATE INDEX IF NOT EXISTS idx_expenses_user_category ON expenses(user_id, category);

    CREATE TABLE IF NOT EXISTS recurring_reminders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id TEXT NOT NULL,
      key TEXT NOT NULL,
      title TEXT NOT NULL,
      category TEXT NOT NULL,
      amount REAL NOT NULL,
      day_of_month INTEGER NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(user_id, key),
      FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
    );
  `);
}

function seedDemoData(db) {
  const demoEmail = 'alex@nectar.com';
  const existingUser = db.prepare('SELECT id FROM users WHERE email = ?').get(demoEmail);

  if (!existingUser) {
    const demoId = 'usr_demo_alex';
    const salt = bcrypt.genSaltSync(10);
    const passwordHash = bcrypt.hashSync('mindful123', salt);

    const insertUser = db.prepare(`
      INSERT INTO users (id, name, email, password_hash, avatar, currency)
      VALUES (?, ?, ?, ?, ?, ?)
    `);
    insertUser.run(
      demoId,
      'Alex Morgan',
      demoEmail,
      passwordHash,
      'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
      'INR'
    );

    // Seed default budget
    const insertBudget = db.prepare(`
      INSERT INTO budgets (user_id, monthly_limit, monthly_income, category_limits)
      VALUES (?, ?, ?, ?)
    `);
    insertBudget.run(
      demoId,
      DEFAULT_BUDGET_DATA.monthlyLimit,
      DEFAULT_BUDGET_DATA.monthlyIncome,
      JSON.stringify(DEFAULT_BUDGET_DATA.categoryLimits)
    );

    // Seed initial expenses
    const insertExpense = db.prepare(`
      INSERT INTO expenses (id, user_id, title, amount, category, type, payment_method, date, notes)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const insertMany = db.transaction((expenses) => {
      for (const exp of expenses) {
        insertExpense.run(
          exp.id,
          demoId,
          exp.title,
          exp.amount,
          exp.category,
          exp.type,
          exp.paymentMethod,
          exp.date,
          exp.notes
        );
      }
    });

    insertMany(INITIAL_EXPENSES_DATA);
  }
}

export function closeDatabase() {
  if (dbInstance) {
    dbInstance.close();
    dbInstance = null;
  }
}
