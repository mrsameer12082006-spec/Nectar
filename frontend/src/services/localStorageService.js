/**
 * LocalStorage Service: Mock Backend & Persistent Data Layer
 */

const STORAGE_KEYS = {
  AUTH_USER: 'nectar_auth_user',
  REGISTERED_USERS: 'nectar_users',
  EXPENSES: 'nectar_inr_expenses',
  BUDGET: 'nectar_inr_budget',
  RECURRING_REMINDERS: 'nectar_recurring_reminders',
  THEME: 'nectar_theme'
};

// Empty initial expenses - all demo dummy data removed for clean production state
export const INITIAL_EXPENSES = [];

export const DEFAULT_BUDGET = {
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

export const localStorageService = {
  // Auth
  getAuthUser() {
    try {
      const user = localStorage.getItem(STORAGE_KEYS.AUTH_USER);
      // No saved user means the visitor is logged out (no auto demo login).
      return user ? JSON.parse(user) : null;
    } catch {
      return null;
    }
  },

  setAuthUser(user) {
    if (user) {
      localStorage.setItem(STORAGE_KEYS.AUTH_USER, JSON.stringify(user));
    } else {
      localStorage.removeItem(STORAGE_KEYS.AUTH_USER);
    }
  },

  getRegisteredUsers() {
    try {
      const users = localStorage.getItem(STORAGE_KEYS.REGISTERED_USERS);
      return users ? JSON.parse(users) : [];
    } catch {
      return [];
    }
  },

  saveUser(newUser) {
    const users = this.getRegisteredUsers();
    users.push(newUser);
    localStorage.setItem(STORAGE_KEYS.REGISTERED_USERS, JSON.stringify(users));
  },

  // Expenses
  getExpenses() {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.EXPENSES);
      if (data) {
        const parsed = JSON.parse(data);
        // Clean out legacy demo items if present
        const cleaned = Array.isArray(parsed) 
          ? parsed.filter(item => !['tx-1', 'tx-2', 'tx-3', 'tx-4', 'tx-5', 'tx-6', 'tx-7', 'tx-8', 'tx-9', 'tx-10', 'tx-11', 'tx-12'].includes(item.id))
          : [];
        if (cleaned.length !== parsed.length) {
          this.saveExpenses(cleaned);
        }
        return cleaned;
      }
    } catch (e) {
      console.error(e);
    }
    this.saveExpenses([]);
    return [];
  },

  saveExpenses(expenses) {
    localStorage.setItem(STORAGE_KEYS.EXPENSES, JSON.stringify(expenses));
  },

  // Budget
  getBudget() {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.BUDGET);
      if (data) return JSON.parse(data);
    } catch (e) {
      console.error(e);
    }
    this.saveBudget(DEFAULT_BUDGET);
    return DEFAULT_BUDGET;
  },

  saveBudget(budget) {
    localStorage.setItem(STORAGE_KEYS.BUDGET, JSON.stringify(budget));
  },

  getRecurringReminders() {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.RECURRING_REMINDERS);
      const reminders = data ? JSON.parse(data) : [];
      return Array.isArray(reminders) ? reminders : [];
    } catch (error) {
      console.error(error);
      return [];
    }
  },

  saveRecurringReminders(reminders) {
    localStorage.setItem(STORAGE_KEYS.RECURRING_REMINDERS, JSON.stringify(reminders));
  },

  // Theme
  getTheme() {
    return localStorage.getItem(STORAGE_KEYS.THEME) || 'light';
  },

  saveTheme(theme) {
    localStorage.setItem(STORAGE_KEYS.THEME, theme);
  }
};