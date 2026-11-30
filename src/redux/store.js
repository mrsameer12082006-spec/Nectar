import { configureStore, createListenerMiddleware } from '@reduxjs/toolkit';
import authReducer from './slices/authSlice';
import expenseReducer, {
  addExpense,
  updateExpense,
  deleteExpense,
  updateBudget,
  clearAllExpenses
} from './slices/expenseSlice';
import themeReducer from './slices/themeSlice';
import { apiService } from '../services/apiService';

const apiSyncMiddleware = createListenerMiddleware();

apiSyncMiddleware.startListening({
  actionCreator: addExpense,
  effect: async (action) => {
    if (!apiService.getToken()) return;
    try {
      await apiService.addExpense(action.payload);
    } catch (err) {
      console.warn('[Sync] Failed to sync added expense:', err.message);
    }
  }
});

apiSyncMiddleware.startListening({
  actionCreator: updateExpense,
  effect: async (action) => {
    if (!apiService.getToken()) return;
    try {
      await apiService.updateExpense(action.payload.id, action.payload);
    } catch (err) {
      console.warn('[Sync] Failed to sync updated expense:', err.message);
    }
  }
});

apiSyncMiddleware.startListening({
  actionCreator: deleteExpense,
  effect: async (action) => {
    if (!apiService.getToken()) return;
    try {
      await apiService.deleteExpense(action.payload);
    } catch (err) {
      console.warn('[Sync] Failed to sync deleted expense:', err.message);
    }
  }
});

apiSyncMiddleware.startListening({
  actionCreator: updateBudget,
  effect: async (action, listenerApi) => {
    if (!apiService.getToken()) return;
    try {
      const latestBudget = listenerApi.getState().expenses.budget;
      await apiService.updateBudget(latestBudget);
    } catch (err) {
      console.warn('[Sync] Failed to sync budget:', err.message);
    }
  }
});

apiSyncMiddleware.startListening({
  actionCreator: clearAllExpenses,
  effect: async () => {
    if (!apiService.getToken()) return;
    try {
      await apiService.clearExpenses();
    } catch (err) {
      console.warn('[Sync] Failed to sync cleared expenses:', err.message);
    }
  }
});

export const store = configureStore({
  reducer: {
    auth: authReducer,
    expenses: expenseReducer,
    theme: themeReducer
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware().prepend(apiSyncMiddleware.middleware)
});

export default store;
