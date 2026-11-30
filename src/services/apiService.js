/**
 * Nectar Smart Finance - Express Backend API Service Client
 * Connects frontend React components to the Node/Express backend at http://localhost:5000/api
 */

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
const TOKEN_KEY = 'nectar_auth_token';

// Helper to get authorization headers
const getAuthHeaders = () => {
  const token = localStorage.getItem(TOKEN_KEY);
  const headers = { 'Content-Type': 'application/json' };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  return headers;
};

// Generic request helper with error handling
async function request(endpoint, options = {}) {
  const url = `${API_BASE_URL}${endpoint}`;
  const headers = {
    ...getAuthHeaders(),
    ...(options.headers || {})
  };

  try {
    const res = await fetch(url, { ...options, headers });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || `HTTP error ${res.status}`);
    }
    return data;
  } catch (err) {
    console.warn(`[API Client] Error on ${options.method || 'GET'} ${endpoint}:`, err.message);
    throw err;
  }
}

export const apiService = {
  // ==========================================
  // 1. HEALTH & CONNECTIVITY
  // ==========================================
  async checkHealth() {
    try {
      const res = await fetch(`${API_BASE_URL}/health`);
      return await res.json();
    } catch {
      return null;
    }
  },

  // ==========================================
  // 2. AUTHENTICATION
  // ==========================================
  async register({ name, email, password }) {
    const res = await request('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ name, email, password })
    });
    if (res.token) {
      localStorage.setItem(TOKEN_KEY, res.token);
    }
    return res;
  },

  async login({ email, password }) {
    const res = await request('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password })
    });
    if (res.token) {
      localStorage.setItem(TOKEN_KEY, res.token);
    }
    return res;
  },

  async getCurrentUser() {
    return await request('/auth/me');
  },

  logout() {
    localStorage.removeItem(TOKEN_KEY);
  },

  getToken() {
    return localStorage.getItem(TOKEN_KEY);
  },

  // ==========================================
  // 3. EXPENSES CRUD
  // ==========================================
  async getExpenses() {
    const res = await request('/expenses');
    return res.data || [];
  },

  async addExpense(expense) {
    const res = await request('/expenses', {
      method: 'POST',
      body: JSON.stringify(expense)
    });
    return res.data;
  },

  async updateExpense(id, updates) {
    const res = await request(`/expenses/${id}`, {
      method: 'PUT',
      body: JSON.stringify(updates)
    });
    return res.data;
  },

  async deleteExpense(id) {
    const res = await request(`/expenses/${id}`, {
      method: 'DELETE'
    });
    return res.success;
  },

  // ==========================================
  // 4. BUDGET
  // ==========================================
  async getBudget() {
    const res = await request('/budget');
    return res.data;
  },

  async updateBudget(budget) {
    const res = await request('/budget', {
      method: 'PUT',
      body: JSON.stringify(budget)
    });
    return res.data;
  },

  // ==========================================
  // 5. RECURRING REMINDERS
  // ==========================================
  async getRecurring() {
    const res = await request('/recurring');
    return res.data || [];
  },

  async addRecurring(recurringItem) {
    const res = await request('/recurring', {
      method: 'POST',
      body: JSON.stringify(recurringItem)
    });
    return res.data;
  },

  async deleteRecurring(id) {
    const res = await request(`/recurring/${id}`, {
      method: 'DELETE'
    });
    return res.success;
  }
};

export default apiService;
