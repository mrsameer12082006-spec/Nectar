import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.join(__dirname, '..', 'data');
const STORE_PATH = path.join(DATA_DIR, 'store.json');

// Ensure data folder exists
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

// Clean production initial data structure (ZERO demo data)
const DEFAULT_STORE = {
  users: [],
  expenses: [],
  budgets: {},
  recurring: []
};

function readStore() {
  try {
    if (fs.existsSync(STORE_PATH)) {
      const content = fs.readFileSync(STORE_PATH, 'utf-8');
      return JSON.parse(content);
    }
  } catch (err) {
    console.error('Error reading store.json, reinitializing:', err);
  }
  writeStore(DEFAULT_STORE);
  return DEFAULT_STORE;
}

function writeStore(data) {
  try {
    fs.writeFileSync(STORE_PATH, JSON.stringify(data, null, 2), 'utf-8');
  } catch (err) {
    console.error('Error writing to store.json:', err);
  }
}

// Optional Supabase Cloud client integration
const supabaseUrl = process.env.SUPABASE_URL || 'https://jjrdtfqzakwdqhyjduhe.supabase.co';
const supabaseKey = process.env.SUPABASE_KEY || 'sb_publishable_paJog2Wp0c3ng-LmXSO9Dg_L1Dg-PTh';

export const supabase = (supabaseUrl && supabaseKey) 
  ? createClient(supabaseUrl, supabaseKey) 
  : null;

/**
 * Clean Unified Database Interface
 */
export const db = {
  // --- USERS ---
  findUserByEmail(email) {
    const store = readStore();
    return store.users.find(u => u.email.toLowerCase() === email.toLowerCase());
  },

  findUserById(id) {
    const store = readStore();
    return store.users.find(u => u.id === id);
  },

  createUser(userData) {
    const store = readStore();
    const newUser = {
      id: userData.id || `usr_${Date.now()}`,
      name: userData.name,
      email: userData.email,
      password: userData.password, // bcrypt hashed
      createdAt: new Date().toISOString()
    };
    store.users.push(newUser);
    writeStore(store);
    return newUser;
  },

  // --- EXPENSES (Filtered by User ID) ---
  getExpenses(userId) {
    const store = readStore();
    return store.expenses
      .filter(e => e.userId === userId)
      .sort((a, b) => new Date(b.date) - new Date(a.date));
  },

  createExpense(expenseData) {
    const store = readStore();
    const newExpense = {
      id: `exp_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      userId: expenseData.userId,
      title: expenseData.title,
      amount: Number(expenseData.amount),
      category: expenseData.category,
      type: expenseData.type, // 'needs' | 'wants' | 'savings'
      paymentMethod: expenseData.paymentMethod || 'UPI / GPay',
      date: expenseData.date || new Date().toISOString().split('T')[0],
      notes: expenseData.notes || '',
      createdAt: new Date().toISOString()
    };
    store.expenses.push(newExpense);
    writeStore(store);
    return newExpense;
  },

  updateExpense(id, userId, updates) {
    const store = readStore();
    const index = store.expenses.findIndex(e => e.id === id && e.userId === userId);
    if (index === -1) return null;

    store.expenses[index] = {
      ...store.expenses[index],
      ...updates,
      updatedAt: new Date().toISOString()
    };
    writeStore(store);
    return store.expenses[index];
  },

  deleteExpense(id, userId) {
    const store = readStore();
    const initialLength = store.expenses.length;
    store.expenses = store.expenses.filter(e => !(e.id === id && e.userId === userId));
    const wasDeleted = store.expenses.length < initialLength;
    if (wasDeleted) writeStore(store);
    return wasDeleted;
  },

  // --- BUDGETS ---
  getBudget(userId) {
    const store = readStore();
    return store.budgets[userId] || {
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
  },

  saveBudget(userId, budgetData) {
    const store = readStore();
    store.budgets[userId] = {
      monthlyLimit: Number(budgetData.monthlyLimit) || 60000,
      monthlyIncome: Number(budgetData.monthlyIncome) || 80000,
      categoryLimits: budgetData.categoryLimits || {},
      updatedAt: new Date().toISOString()
    };
    writeStore(store);
    return store.budgets[userId];
  },

  // --- RECURRING REMINDERS ---
  getRecurring(userId) {
    const store = readStore();
    return store.recurring.filter(r => r.userId === userId);
  },

  createRecurring(userId, data) {
    const store = readStore();
    const item = {
      id: `rec_${Date.now()}`,
      userId,
      title: data.title,
      amount: Number(data.amount),
      category: data.category,
      frequency: data.frequency || 'monthly',
      dueDay: Number(data.dueDay) || 1,
      isActive: data.isActive !== false,
      createdAt: new Date().toISOString()
    };
    store.recurring.push(item);
    writeStore(store);
    return item;
  },

  deleteRecurring(id, userId) {
    const store = readStore();
    const initial = store.recurring.length;
    store.recurring = store.recurring.filter(r => !(r.id === id && r.userId === userId));
    const deleted = store.recurring.length < initial;
    if (deleted) writeStore(store);
    return deleted;
  }
};
