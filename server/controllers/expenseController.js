import { expenseService } from '../services/expenseService.js';

export const expenseController = {
  getExpenses(req, res, next) {
    try {
      const result = expenseService.getExpenses(req.user.id, req.query);
      if (result.pagination) {
        res.json({
          success: true,
          data: result.items,
          pagination: result.pagination
        });
      } else {
        res.json({
          success: true,
          data: result
        });
      }
    } catch (err) {
      next(err);
    }
  },

  getExpenseById(req, res, next) {
    try {
      const expense = expenseService.getExpenseById(req.user.id, req.params.id);
      if (!expense) {
        return res.status(404).json({ success: false, error: 'Expense not found.' });
      }
      res.json({
        success: true,
        data: expense
      });
    } catch (err) {
      next(err);
    }
  },

  createExpense(req, res, next) {
    try {
      const expense = expenseService.createExpense(req.user.id, req.body);
      res.status(201).json({
        success: true,
        message: 'Expense added successfully.',
        data: expense
      });
    } catch (err) {
      next(err);
    }
  },

  updateExpense(req, res, next) {
    try {
      const expense = expenseService.updateExpense(req.user.id, req.params.id, req.body);
      res.json({
        success: true,
        message: 'Expense updated successfully.',
        data: expense
      });
    } catch (err) {
      next(err);
    }
  },

  deleteExpense(req, res, next) {
    try {
      const result = expenseService.deleteExpense(req.user.id, req.params.id);
      res.json({
        success: true,
        message: 'Expense deleted successfully.',
        data: result
      });
    } catch (err) {
      next(err);
    }
  },

  quickAdd(req, res, next) {
    try {
      const expense = expenseService.quickAdd(req.user.id, req.body.text);
      res.status(201).json({
        success: true,
        message: 'Quick expense parsed and added successfully.',
        data: expense
      });
    } catch (err) {
      next(err);
    }
  },

  resetDemo(req, res, next) {
    try {
      const expenses = expenseService.resetDemoExpenses(req.user.id);
      res.json({
        success: true,
        message: 'Expenses reset to demo data.',
        data: expenses
      });
    } catch (err) {
      next(err);
    }
  },

  clearAll(req, res, next) {
    try {
      const result = expenseService.clearAllExpenses(req.user.id);
      res.json({
        success: true,
        message: 'All expenses cleared.',
        data: result
      });
    } catch (err) {
      next(err);
    }
  },

  exportCSV(req, res, next) {
    try {
      const csv = expenseService.exportCSV(req.user.id);
      const filename = `nectar_expenses_${new Date().toISOString().split('T')[0]}.csv`;
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      res.send(csv);
    } catch (err) {
      next(err);
    }
  }
};
