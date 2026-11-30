import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { localStorageService, INITIAL_EXPENSES } from '../../services/localStorageService';
import { expenseApi, budgetApi } from '../../services/api';

export const fetchExpenses = createAsyncThunk(
  'expenses/fetchExpenses',
  async (_, { rejectWithValue }) => {
    try {
      const data = await expenseApi.getExpenses();
      if (Array.isArray(data)) {
        localStorageService.saveExpenses(data);
        return data;
      }
      return localStorageService.getExpenses();
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const fetchBudget = createAsyncThunk(
  'expenses/fetchBudget',
  async (_, { rejectWithValue }) => {
    try {
      const data = await budgetApi.getBudget();
      if (data && data.monthlyLimit) {
        localStorageService.saveBudget(data);
        return data;
      }
      return localStorageService.getBudget();
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

const initialState = {
  items: localStorageService.getExpenses(),
  budget: localStorageService.getBudget(),
  status: 'idle', // 'idle' | 'loading' | 'succeeded' | 'failed'
  error: null,
  filters: {
    search: '',
    category: 'All',
    startDate: '',
    endDate: ''
  },
  sort: {
    field: 'date',
    order: 'desc' // 'desc' | 'asc'
  },
  pagination: {
    page: 1,
    pageSize: 8
  }
};

const expenseSlice = createSlice({
  name: 'expenses',
  initialState,
  reducers: {
    setExpensesList: (state, action) => {
      state.items = action.payload;
      localStorageService.saveExpenses(state.items);
    },
    addExpense: (state, action) => {
      state.items.unshift(action.payload);
      localStorageService.saveExpenses(state.items);
      // Sync with backend API in background
      expenseApi.createExpense(action.payload).catch(() => {});
    },
    updateExpense: (state, action) => {
      const index = state.items.findIndex(item => item.id === action.payload.id);
      if (index !== -1) {
        state.items[index] = action.payload;
        localStorageService.saveExpenses(state.items);
        // Sync with backend API in background
        expenseApi.updateExpense(action.payload.id, action.payload).catch(() => {});
      }
    },
    deleteExpense: (state, action) => {
      state.items = state.items.filter(item => item.id !== action.payload);
      localStorageService.saveExpenses(state.items);
      // Sync with backend API in background
      expenseApi.deleteExpense(action.payload).catch(() => {});
    },
    setFilters: (state, action) => {
      state.filters = { ...state.filters, ...action.payload };
      state.pagination.page = 1; // Reset to page 1 on filter change
    },
    resetFilters: (state) => {
      state.filters = {
        search: '',
        category: 'All',
        startDate: '',
        endDate: ''
      };
      state.pagination.page = 1;
    },
    setSort: (state, action) => {
      state.sort = action.payload;
    },
    setPage: (state, action) => {
      state.pagination.page = action.payload;
    },
    updateBudget: (state, action) => {
      state.budget = { ...state.budget, ...action.payload };
      localStorageService.saveBudget(state.budget);
      // Sync with backend API in background
      budgetApi.updateBudget(state.budget).catch(() => {});
    },
    resetToDemoData: (state) => {
      state.items = [...INITIAL_EXPENSES];
      localStorageService.saveExpenses(state.items);
      state.pagination.page = 1;
      // Sync with backend API in background
      expenseApi.resetDemo().catch(() => {});
    },
    clearAllExpenses: (state) => {
      state.items = [];
      localStorageService.saveExpenses([]);
      state.pagination.page = 1;
      // Sync with backend API in background
      expenseApi.clearAll().catch(() => {});
    }
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchExpenses.pending, (state) => {
        state.status = 'loading';
      })
      .addCase(fetchExpenses.fulfilled, (state, action) => {
        state.status = 'succeeded';
        state.items = action.payload;
      })
      .addCase(fetchExpenses.rejected, (state, action) => {
        state.status = 'failed';
        state.error = action.payload;
      })
      .addCase(fetchBudget.fulfilled, (state, action) => {
        state.budget = action.payload;
      });
  }
});

export const {
  setExpensesList,
  addExpense,
  updateExpense,
  deleteExpense,
  setFilters,
  resetFilters,
  setSort,
  setPage,
  updateBudget,
  resetToDemoData,
  clearAllExpenses
} = expenseSlice.actions;

export default expenseSlice.reducer;
