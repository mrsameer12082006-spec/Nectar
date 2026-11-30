import { supabase, isSupabaseConfigured } from './supabaseClient';
import { localStorageService, INITIAL_EXPENSES, DEFAULT_BUDGET } from './localStorageService';

/**
 * Supabase Data Service with Graceful LocalStorage Fallback
 * Provides complete CRUD operations for Profiles, Expenses, Budgets, and Subscriptions.
 */
export const supabaseService = {
  isConfigured: isSupabaseConfigured,

  // ==========================================
  // AUTHENTICATION
  // ==========================================
  async signUp(email, password, fullName = '') {
    if (!this.isConfigured) {
      throw new Error('Supabase credentials not configured.');
    }

    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: fullName
        }
      }
    });

    if (error) throw error;
    return data;
  },

  async signIn(email, password) {
    if (!this.isConfigured) {
      throw new Error('Supabase credentials not configured.');
    }

    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password
    });

    if (error) throw error;
    return data;
  },

  async signOut() {
    if (!this.isConfigured) return;
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
  },

  async getSession() {
    if (!this.isConfigured) return null;
    const { data: { session }, error } = await supabase.auth.getSession();
    if (error) return null;
    return session;
  },

  onAuthStateChange(callback) {
    if (!this.isConfigured) return { data: { subscription: { unsubscribe: () => {} } } };
    return supabase.auth.onAuthStateChange(callback);
  },

  // ==========================================
  // PROFILES
  // ==========================================
  async getProfile(userId) {
    if (!this.isConfigured || !userId) return null;

    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .single();

      if (error) {
        console.warn('Profile fetch warning (fallback to local):', error.message);
        return null;
      }
      return data;
    } catch (err) {
      console.error('Profile fetch error:', err);
      return null;
    }
  },

  async updateProfile(userId, updates) {
    if (!this.isConfigured || !userId) return null;

    const payload = {
      updated_at: new Date().toISOString()
    };
    if (updates.fullName !== undefined) payload.full_name = updates.fullName;
    if (updates.monthlyTakeHomeIncome !== undefined) payload.monthly_take_home_income = updates.monthlyTakeHomeIncome;
    if (updates.currency !== undefined) payload.currency = updates.currency;
    if (updates.avatarUrl !== undefined) payload.avatar_url = updates.avatarUrl;

    const { data, error } = await supabase
      .from('profiles')
      .update(payload)
      .eq('id', userId)
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  // ==========================================
  // EXPENSES
  // ==========================================
  async getExpenses(userId) {
    if (!this.isConfigured || !userId) {
      return localStorageService.getExpenses();
    }

    try {
      const { data, error } = await supabase
        .from('expenses')
        .select('*')
        .eq('user_id', userId)
        .order('date', { ascending: false });

      if (error) {
        console.warn('Supabase expenses fetch returned error, falling back to local storage:', error.message);
        return localStorageService.getExpenses();
      }

      if (!data || data.length === 0) {
        return [];
      }

      // Map snake_case DB columns to frontend camelCase
      return data.map(item => ({
        id: item.id,
        title: item.title,
        amount: Number(item.amount),
        category: item.category,
        type: item.type,
        paymentMethod: item.payment_method,
        date: item.date,
        notes: item.notes || ''
      }));
    } catch (err) {
      console.error('getExpenses error, using local fallback:', err);
      return localStorageService.getExpenses();
    }
  },

  async addExpense(expense, userId) {
    // Keep local storage in sync
    const currentLocal = localStorageService.getExpenses();
    const nextLocal = [expense, ...currentLocal.filter(e => e.id !== expense.id)];
    localStorageService.saveExpenses(nextLocal);

    if (!this.isConfigured || !userId) {
      return expense;
    }

    try {
      const dbPayload = {
        user_id: userId,
        title: expense.title,
        amount: expense.amount,
        category: expense.category,
        type: expense.type,
        payment_method: expense.paymentMethod,
        date: expense.date,
        notes: expense.notes || null
      };

      // Only pass ID if it's a valid UUID
      const isUUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(expense.id);
      if (isUUID) {
        dbPayload.id = expense.id;
      }

      const { data, error } = await supabase
        .from('expenses')
        .insert(dbPayload)
        .select()
        .single();

      if (error) {
        console.warn('Supabase addExpense warning (persisted locally):', error.message);
        return expense;
      }

      return {
        id: data.id,
        title: data.title,
        amount: Number(data.amount),
        category: data.category,
        type: data.type,
        paymentMethod: data.payment_method,
        date: data.date,
        notes: data.notes || ''
      };
    } catch (err) {
      console.error('addExpense network error:', err);
      return expense;
    }
  },

  async updateExpense(id, updates) {
    // Local sync
    const currentLocal = localStorageService.getExpenses();
    const updatedLocal = currentLocal.map(item => item.id === id ? { ...item, ...updates } : item);
    localStorageService.saveExpenses(updatedLocal);

    if (!this.isConfigured) return updates;

    try {
      const dbPayload = {
        updated_at: new Date().toISOString()
      };
      if (updates.title !== undefined) dbPayload.title = updates.title;
      if (updates.amount !== undefined) dbPayload.amount = updates.amount;
      if (updates.category !== undefined) dbPayload.category = updates.category;
      if (updates.type !== undefined) dbPayload.type = updates.type;
      if (updates.paymentMethod !== undefined) dbPayload.payment_method = updates.paymentMethod;
      if (updates.date !== undefined) dbPayload.date = updates.date;
      if (updates.notes !== undefined) dbPayload.notes = updates.notes;

      const { data, error } = await supabase
        .from('expenses')
        .update(dbPayload)
        .eq('id', id)
        .select()
        .single();

      if (error) {
        console.warn('Supabase updateExpense warning (updated locally):', error.message);
        return updates;
      }

      return {
        id: data.id,
        title: data.title,
        amount: Number(data.amount),
        category: data.category,
        type: data.type,
        paymentMethod: data.payment_method,
        date: data.date,
        notes: data.notes || ''
      };
    } catch (err) {
      console.error('updateExpense error:', err);
      return updates;
    }
  },

  async deleteExpense(id) {
    // Local sync
    const currentLocal = localStorageService.getExpenses();
    const filtered = currentLocal.filter(item => item.id !== id);
    localStorageService.saveExpenses(filtered);

    if (!this.isConfigured) return true;

    try {
      const { error } = await supabase
        .from('expenses')
        .delete()
        .eq('id', id);

      if (error) {
        console.warn('Supabase deleteExpense warning (deleted locally):', error.message);
      }
      return true;
    } catch (err) {
      console.error('deleteExpense error:', err);
      return true;
    }
  },

  // ==========================================
  // BUDGET
  // ==========================================
  async getBudget(userId) {
    if (!this.isConfigured || !userId) {
      return localStorageService.getBudget();
    }

    try {
      const { data, error } = await supabase
        .from('budgets')
        .select('*')
        .eq('user_id', userId)
        .single();

      if (error || !data) {
        return localStorageService.getBudget();
      }

      return {
        monthlyLimit: Number(data.monthly_limit),
        monthlyIncome: Number(data.monthly_income),
        categoryLimits: data.category_limits || DEFAULT_BUDGET.categoryLimits
      };
    } catch (err) {
      return localStorageService.getBudget();
    }
  },

  async saveBudget(budget, userId) {
    localStorageService.saveBudget(budget);

    if (!this.isConfigured || !userId) return budget;

    try {
      const dbPayload = {
        user_id: userId,
        monthly_limit: budget.monthlyLimit,
        monthly_income: budget.monthlyIncome,
        category_limits: budget.categoryLimits,
        updated_at: new Date().toISOString()
      };

      const { data, error } = await supabase
        .from('budgets')
        .upsert(dbPayload, { onConflict: 'user_id' })
        .select()
        .single();

      if (error) {
        console.warn('Supabase saveBudget warning:', error.message);
      }
      return budget;
    } catch (err) {
      console.error('saveBudget error:', err);
      return budget;
    }
  },

  // ==========================================
  // SYNC UTILITY (Migrate Local Data -> Supabase)
  // ==========================================
  async syncLocalDataToSupabase(userId) {
    if (!this.isConfigured || !userId) {
      throw new Error('Supabase connection or user ID missing.');
    }

    const localExpenses = localStorageService.getExpenses();
    const localBudget = localStorageService.getBudget();

    let syncedCount = 0;

    // 1. Sync Budget
    if (localBudget) {
      await this.saveBudget(localBudget, userId);
    }

    // 2. Sync Expenses
    if (localExpenses && localExpenses.length > 0) {
      const rows = localExpenses.map(item => ({
        user_id: userId,
        title: item.title,
        amount: item.amount,
        category: item.category,
        type: item.type,
        payment_method: item.paymentMethod,
        date: item.date,
        notes: item.notes || null
      }));

      const { error } = await supabase
        .from('expenses')
        .insert(rows);

      if (!error) {
        syncedCount = rows.length;
      } else {
        throw error;
      }
    }

    return { syncedCount };
  }
};
