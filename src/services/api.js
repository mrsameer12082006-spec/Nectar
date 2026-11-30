/**
 * Nectar Frontend API Service
 * Seamlessly interfaces with the Express/SQLite backend with offline fallback.
 */

import { localStorageService, INITIAL_EXPENSES, DEFAULT_BUDGET } from './localStorageService';

const TOKEN_KEY = 'nectar_auth_token';

export const tokenStorage = {
  get: () => {
    try {
      return localStorage.getItem(TOKEN_KEY) || null;
    } catch {
      return null;
    }
  },
  set: (token) => {
    try {
      if (token) localStorage.setItem(TOKEN_KEY, token);
      else localStorage.removeItem(TOKEN_KEY);
    } catch {
      // ignore
    }
  },
  clear: () => {
    try {
      localStorage.removeItem(TOKEN_KEY);
    } catch {
      // ignore
    }
  }
};

async function apiRequest(endpoint, options = {}) {
  const token = tokenStorage.get();
  const headers = {
    'Content-Type': 'application/json',
    ...(token && { Authorization: `Bearer ${token}` }),
    ...options.headers
  };

  const config = {
    ...options,
    headers
  };

  if (config.body && typeof config.body === 'object' && !(config.body instanceof FormData)) {
    config.body = JSON.stringify(config.body);
  }

  const url = endpoint.startsWith('http') ? endpoint : `/api${endpoint}`;

  try {
    const response = await fetch(url, config);

    // If 401 Unauthorized, handle token clearance
    if (response.status === 401) {
      tokenStorage.clear();
    }

    const data = await response.json().catch(() => null);

    if (!response.ok) {
      const errorMsg = data?.error || `Request failed with status ${response.status}`;
      const error = new Error(errorMsg);
      error.status = response.status;
      error.data = data;
      throw error;
    }

    return data;
  } catch (error) {
    // If network failed (e.g. backend server not running), rethrow for caller or fallback
    throw error;
  }
}

// Auth API
export const authApi = {
  async register({ name, email, password, income }) {
    try {
      const res = await apiRequest('/auth/register', {
        method: 'POST',
        body: { name, email, password, income }
      });
      if (res.data?.token) {
        tokenStorage.set(res.data.token);
      }
      return res.data;
    } catch (err) {
      // Fallback to local storage if offline
      const user = {
        id: `usr_${Date.now()}`,
        name: name.trim(),
        email: email.trim(),
        avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80'
      };
      localStorageService.saveUser(user);
      localStorageService.setAuthUser(user);
      return { user, token: 'local_fallback_token' };
    }
  },

  async login({ email, password }) {
    try {
      const res = await apiRequest('/auth/login', {
        method: 'POST',
        body: { email, password }
      });
      if (res.data?.token) {
        tokenStorage.set(res.data.token);
      }
      return res.data;
    } catch (err) {
      // Fallback for offline demo login
      if (email === 'alex@nectar.com') {
        const user = {
          id: 'usr_demo_alex',
          name: 'Alex Morgan',
          email: 'alex@nectar.com',
          avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80'
        };
        localStorageService.setAuthUser(user);
        return { user, token: 'local_fallback_token' };
      }
      throw err;
    }
  },

  async demoLogin() {
    try {
      const res = await apiRequest('/auth/demo', { method: 'POST' });
      if (res.data?.token) {
        tokenStorage.set(res.data.token);
      }
      return res.data;
    } catch {
      const user = {
        id: 'usr_demo_alex',
        name: 'Alex Morgan',
        email: 'alex@nectar.com',
        avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80'
      };
      localStorageService.setAuthUser(user);
      return { user, token: 'local_fallback_token' };
    }
  },

  async getMe() {
    try {
      const res = await apiRequest('/auth/me');
      return res.data?.user;
    } catch {
      return localStorageService.getAuthUser();
    }
  },

  logout() {
    tokenStorage.clear();
    localStorageService.setAuthUser(null);
  }
};

// Expenses API
export const expenseApi = {
  async getExpenses(filters = {}) {
    try {
      const params = new URLSearchParams();
      if (filters.search) params.append('q', filters.search);
      if (filters.category && filters.category !== 'All') params.append('category', filters.category);
      if (filters.startDate) params.append('startDate', filters.startDate);
      if (filters.endDate) params.append('endDate', filters.endDate);
      if (filters.sort?.field) params.append('sortField', filters.sort.field);
      if (filters.sort?.order) params.append('sortOrder', filters.sort.order);

      const query = params.toString() ? `?${params.toString()}` : '';
      const res = await apiRequest(`/expenses${query}`);
      return res.data;
    } catch {
      return localStorageService.getExpenses();
    }
  },

  async createExpense(expense) {
    try {
      const res = await apiRequest('/expenses', {
        method: 'POST',
        body: expense
      });
      return res.data;
    } catch {
      return expense;
    }
  },

  async updateExpense(id, expense) {
    try {
      const res = await apiRequest(`/expenses/${id}`, {
        method: 'PUT',
        body: expense
      });
      return res.data;
    } catch {
      return expense;
    }
  },

  async deleteExpense(id) {
    try {
      const res = await apiRequest(`/expenses/${id}`, {
        method: 'DELETE'
      });
      return res.data;
    } catch {
      return { success: true, id };
    }
  },

  async quickAdd(text) {
    try {
      const res = await apiRequest('/expenses/quick-add', {
        method: 'POST',
        body: { text }
      });
      return res.data;
    } catch {
      return null;
    }
  },

  async resetDemo() {
    try {
      const res = await apiRequest('/expenses/reset-demo', { method: 'POST' });
      return res.data;
    } catch {
      return INITIAL_EXPENSES;
    }
  },

  async clearAll() {
    try {
      await apiRequest('/expenses/clear-all', { method: 'DELETE' });
      return [];
    } catch {
      return [];
    }
  }
};

// Budget API
export const budgetApi = {
  async getBudget() {
    try {
      const res = await apiRequest('/budget');
      return res.data;
    } catch {
      return localStorageService.getBudget();
    }
  },

  async updateBudget(budget) {
    try {
      const res = await apiRequest('/budget', {
        method: 'PUT',
        body: budget
      });
      return res.data;
    } catch {
      return budget;
    }
  },

  async getRecommendations() {
    try {
      const res = await apiRequest('/budget/recommendations');
      return res.data;
    } catch {
      return [];
    }
  }
};

// Analytics API
export const analyticsApi = {
  async getSummary() {
    try {
      const res = await apiRequest('/analytics/summary');
      return res.data;
    } catch {
      return null;
    }
  },

  async getCategoryDistribution() {
    try {
      const res = await apiRequest('/analytics/category-distribution');
      return res.data;
    } catch {
      return [];
    }
  },

  async getDailyTrend() {
    try {
      const res = await apiRequest('/analytics/daily-trend');
      return res.data;
    } catch {
      return [];
    }
  }
};

// Recurring API
export const recurringApi = {
  async getReminders() {
    try {
      const res = await apiRequest('/recurring/reminders');
      return res.data;
    } catch {
      return localStorageService.getRecurringReminders();
    }
  },

  async addReminder(reminder) {
    try {
      const res = await apiRequest('/recurring/reminders', {
        method: 'POST',
        body: reminder
      });
      return res.data;
    } catch {
      return [];
    }
  },

  async removeReminder(key) {
    try {
      const res = await apiRequest(`/recurring/reminders/${encodeURIComponent(key)}`, {
        method: 'DELETE'
      });
      return res.data;
    } catch {
      return [];
    }
  }
};
