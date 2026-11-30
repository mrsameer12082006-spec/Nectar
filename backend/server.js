/**
 * =====================================================================
 * 🌱 Nectar Smart Finance &bull; Node.js & Express REST Backend
 * =====================================================================
 * All-in-one, clean, and self-contained server implementation.
 * Features:
 *   - JWT stateless authentication (Register, Login, /me)
 *   - bcrypt password hashing (10 salt rounds)
 *   - Full CRUD for Expenses, Budgets, and Recurring Subscriptions
 *   - Zero demo data: clean start with empty store
 *   - Local JSON store persistence + optional Supabase cloud integration
 * =====================================================================
 */

import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { createClient } from '@supabase/supabase-js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 5000;
const JWT_SECRET = process.env.JWT_SECRET || 'nectar_super_secret_jwt_key_2026';

// =====================================================================
// 1. DATA ACCESS LAYER (Zero Demo Data & File Persistence)
// =====================================================================
const DATA_DIR = path.join(__dirname, 'data');
const STORE_PATH = path.join(DATA_DIR, 'store.json');

if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

const DEFAULT_STORE = {
  users: [],
  expenses: [],
  budgets: {},
  recurring: []
};

function readStore() {
  try {
    if (fs.existsSync(STORE_PATH)) {
      return JSON.parse(fs.readFileSync(STORE_PATH, 'utf-8'));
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

// Optional Supabase Client
const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_KEY;
const supabase = (supabaseUrl && supabaseKey) ? createClient(supabaseUrl, supabaseKey) : null;

// =====================================================================
// 2. MIDDLEWARE PIPELINE
// =====================================================================
app.use(cors({
  origin: '*',
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

app.use(express.json());

// Terminal request logger
app.use((req, res, next) => {
  console.log(`[${new Date().toLocaleTimeString()}] ${req.method} ${req.originalUrl}`);
  next();
});

// Authentication Middleware: Verifies Bearer JWT Token
const requireAuth = (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({
      success: false,
      error: 'Authentication required. No Bearer token provided.'
    });
  }

  const token = authHeader.split(' ')[1];

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded; // { id, email, name }
    next();
  } catch (err) {
    return res.status(401).json({
      success: false,
      error: 'Invalid or expired token. Please log in again.'
    });
  }
};

// =====================================================================
// 3. ROOT & HEALTH CHECK
// =====================================================================
app.get('/', (req, res) => {
  res.json({
    status: 'online',
    project: 'Nectar Smart Finance API',
    healthCheck: '/api/health',
    version: '1.0.0'
  });
});

app.get('/api/health', (req, res) => {
  res.json({
    status: 'online',
    project: 'Nectar Smart Finance Backend',
    version: '1.0.0',
    port: PORT,
    timestamp: new Date().toISOString()
  });
});

// =====================================================================
// 4. AUTHENTICATION ROUTES (/api/auth)
// =====================================================================

// POST /api/auth/register
app.post('/api/auth/register', async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({
        success: false,
        error: 'Please provide full name, email, and password.'
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        success: false,
        error: 'Password must be at least 6 characters long.'
      });
    }

    const store = readStore();
    const existing = store.users.find(u => u.email.toLowerCase() === email.trim().toLowerCase());
    if (existing) {
      return res.status(409).json({
        success: false,
        error: 'An account with this email already exists.'
      });
    }

    // Hash password with bcrypt (10 rounds)
    const hashedPassword = await bcrypt.hash(password, 10);

    const newUser = {
      id: `usr_${Date.now()}`,
      name: name.trim(),
      email: email.trim().toLowerCase(),
      password: hashedPassword,
      createdAt: new Date().toISOString()
    };

    store.users.push(newUser);

    // Initialize default budget for the new user
    store.budgets[newUser.id] = {
      userId: newUser.id,
      monthlyLimit: 60000,
      monthlyIncome: 80000,
      categoryLimits: {
        Groceries: 15000,
        Dining: 8000,
        Housing: 25000,
        Transport: 6000,
        Utilities: 5000,
        Entertainment: 5000,
        Healthcare: 4000,
        Shopping: 7000,
        Investments: 16000,
        Miscellaneous: 4000
      },
      updatedAt: new Date().toISOString()
    };

    writeStore(store);

    // Generate JWT token
    const token = jwt.sign(
      { id: newUser.id, email: newUser.email, name: newUser.name },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    const { password: _, ...userSafe } = newUser;
    return res.status(201).json({
      success: true,
      message: 'Account registered successfully.',
      token,
      user: userSafe
    });
  } catch (err) {
    console.error('Register error:', err);
    res.status(500).json({ success: false, error: 'Internal server error during registration.' });
  }
});

// POST /api/auth/login
app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        error: 'Please provide both email and password.'
      });
    }

    const store = readStore();
    const user = store.users.find(u => u.email.toLowerCase() === email.trim().toLowerCase());

    if (!user) {
      return res.status(401).json({
        success: false,
        error: 'Invalid credentials. User not found.'
      });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        error: 'Invalid credentials. Password incorrect.'
      });
    }

    const token = jwt.sign(
      { id: user.id, email: user.email, name: user.name },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    const { password: _, ...userSafe } = user;
    return res.json({
      success: true,
      message: 'Login successful.',
      token,
      user: userSafe
    });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ success: false, error: 'Internal server error during login.' });
  }
});

// GET /api/auth/me (Protected)
app.get('/api/auth/me', requireAuth, (req, res) => {
  const store = readStore();
  const user = store.users.find(u => u.id === req.user.id);
  if (!user) {
    return res.status(404).json({ success: false, error: 'User profile not found.' });
  }
  const { password: _, ...userSafe } = user;
  res.json({ success: true, user: userSafe });
});

// =====================================================================
// 5. EXPENSES ROUTES (/api/expenses)
// =====================================================================

// GET /api/expenses (Protected)
app.get('/api/expenses', requireAuth, (req, res) => {
  const store = readStore();
  const userExpenses = store.expenses.filter(e => e.userId === req.user.id);
  res.json({ success: true, count: userExpenses.length, data: userExpenses });
});

// POST /api/expenses (Protected)
app.post('/api/expenses', requireAuth, (req, res) => {
  const { id, title, amount, category, type, paymentMethod, date, notes, isRecurring } = req.body;

  if (!title || !amount || !category) {
    return res.status(400).json({
      success: false,
      error: 'Please provide title, amount, and category.'
    });
  }

  const numAmount = parseFloat(amount);
  if (isNaN(numAmount) || numAmount <= 0) {
    return res.status(400).json({
      success: false,
      error: 'Expense amount must be a positive number.'
    });
  }

  const newExpense = {
    id: id || `exp_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
    userId: req.user.id,
    title: title.trim(),
    amount: numAmount,
    category: category.trim(),
    type: type || 'needs',
    paymentMethod: paymentMethod || 'UPI / GPay',
    date: date || new Date().toISOString().split('T')[0],
    notes: notes || '',
    isRecurring: Boolean(isRecurring),
    createdAt: new Date().toISOString()
  };

  const store = readStore();
  store.expenses.unshift(newExpense);
  writeStore(store);

  res.status(201).json({ success: true, data: newExpense });
});

// PUT /api/expenses/:id (Protected)
app.put('/api/expenses/:id', requireAuth, (req, res) => {
  const store = readStore();
  const index = store.expenses.findIndex(e => e.id === req.params.id && e.userId === req.user.id);

  if (index === -1) {
    return res.status(404).json({ success: false, error: 'Expense not found.' });
  }

  const existing = store.expenses[index];
  const updated = {
    ...existing,
    ...req.body,
    id: existing.id,
    userId: existing.userId,
    updatedAt: new Date().toISOString()
  };

  if (req.body.amount !== undefined) {
    updated.amount = parseFloat(req.body.amount) || existing.amount;
  }

  store.expenses[index] = updated;
  writeStore(store);

  res.json({ success: true, data: updated });
});

// DELETE /api/expenses/:id (Protected)
app.delete('/api/expenses/:id', requireAuth, (req, res) => {
  const store = readStore();
  const initialCount = store.expenses.length;
  store.expenses = store.expenses.filter(e => !(e.id === req.params.id && e.userId === req.user.id));

  if (store.expenses.length === initialCount) {
    return res.status(404).json({ success: false, error: 'Expense not found.' });
  }

  writeStore(store);
  res.json({ success: true, message: 'Expense deleted successfully.' });
});

// DELETE /api/expenses (Protected - Clear all user expenses)
app.delete('/api/expenses', requireAuth, (req, res) => {
  const store = readStore();
  store.expenses = store.expenses.filter(e => e.userId !== req.user.id);
  writeStore(store);
  res.json({ success: true, message: 'All expenses cleared.' });
});

// =====================================================================
// 6. BUDGET ROUTES (/api/budget)
// =====================================================================

// GET /api/budget (Protected)
app.get('/api/budget', requireAuth, (req, res) => {
  const store = readStore();
  const budget = store.budgets[req.user.id] || {
    userId: req.user.id,
    monthlyLimit: 60000,
    monthlyIncome: 80000,
    categoryLimits: {}
  };
  res.json({ success: true, data: budget });
});

// PUT /api/budget (Protected)
app.put('/api/budget', requireAuth, (req, res) => {
  const store = readStore();
  const current = store.budgets[req.user.id] || { userId: req.user.id };

  const updated = {
    ...current,
    ...req.body,
    userId: req.user.id,
    updatedAt: new Date().toISOString()
  };

  store.budgets[req.user.id] = updated;
  writeStore(store);

  res.json({ success: true, data: updated });
});

// =====================================================================
// 7. RECURRING SUBSCRIPTIONS ROUTES (/api/recurring)
// =====================================================================

// GET /api/recurring (Protected)
app.get('/api/recurring', requireAuth, (req, res) => {
  const store = readStore();
  const userSubs = store.recurring.filter(r => r.userId === req.user.id);
  res.json({ success: true, count: userSubs.length, data: userSubs });
});

// POST /api/recurring (Protected)
app.post('/api/recurring', requireAuth, (req, res) => {
  const { title, amount, category, frequency, dueDay, autoDebit } = req.body;

  if (!title || !amount) {
    return res.status(400).json({ success: false, error: 'Title and amount are required.' });
  }

  const newSub = {
    id: `rec_${Date.now()}`,
    userId: req.user.id,
    title: title.trim(),
    amount: parseFloat(amount),
    category: category || 'Utilities',
    frequency: frequency || 'monthly',
    dueDay: parseInt(dueDay, 10) || 1,
    autoDebit: Boolean(autoDebit),
    isActive: true,
    createdAt: new Date().toISOString()
  };

  const store = readStore();
  store.recurring.push(newSub);
  writeStore(store);

  res.status(201).json({ success: true, data: newSub });
});

// DELETE /api/recurring/:id (Protected)
app.delete('/api/recurring/:id', requireAuth, (req, res) => {
  const store = readStore();
  const initialLength = store.recurring.length;
  store.recurring = store.recurring.filter(r => !(r.id === req.params.id && r.userId === req.user.id));

  if (store.recurring.length === initialLength) {
    return res.status(404).json({ success: false, error: 'Subscription not found.' });
  }

  writeStore(store);
  res.json({ success: true, message: 'Subscription removed.' });
});

// =====================================================================
// 8. 404 & GLOBAL ERROR HANDLING
// =====================================================================
app.use((req, res) => {
  res.status(404).json({
    success: false,
    error: `Route ${req.method} ${req.originalUrl} not found.`
  });
});

app.use((err, req, res, next) => {
  console.error('[Global Error Catch]:', err.stack || err.message);
  res.status(500).json({
    success: false,
    error: 'An internal server error occurred.'
  });
});

// =====================================================================
// 9. START SERVER
// =====================================================================
app.listen(PORT, () => {
  console.log(`
  🌱 ===================================================
  🚀 Nectar Smart Finance API is live on port ${PORT}
  📍 URL:     http://localhost:${PORT}
  🏥 Health:  http://localhost:${PORT}/api/health
  🔐 Auth:    http://localhost:${PORT}/api/auth
  💰 Data:    http://localhost:${PORT}/api/expenses
  ===================================================
  `);
});
