import express from 'express';
import { db } from '../config/db.js';
import { requireAuth } from '../middleware/authMiddleware.js';

const router = express.Router();

// Apply auth middleware to all expense endpoints
router.use(requireAuth);

// ----------------------------------------------------
// 1. GET ALL EXPENSES FOR LOGGED-IN USER
// GET /api/expenses
// ----------------------------------------------------
router.get('/', (req, res) => {
  try {
    const expenses = db.getExpenses(req.user.id);
    res.json({
      success: true,
      count: expenses.length,
      data: expenses
    });
  } catch (error) {
    console.error('Fetch expenses error:', error);
    res.status(500).json({ success: false, error: 'Could not retrieve expenses.' });
  }
});

// ----------------------------------------------------
// 2. CREATE A NEW EXPENSE
// POST /api/expenses
// ----------------------------------------------------
router.post('/', (req, res) => {
  try {
    const { title, amount, category, type, paymentMethod, date, notes } = req.body;

    if (!title || amount === undefined || !category || !type) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: title, amount, category, and type are required.'
      });
    }

    const numAmount = parseFloat(amount);
    if (isNaN(numAmount) || numAmount <= 0) {
      return res.status(400).json({
        success: false,
        error: 'Amount must be a positive number.'
      });
    }

    const newExpense = db.createExpense({
      userId: req.user.id,
      title: title.trim(),
      amount: numAmount,
      category,
      type, // 'needs' | 'wants' | 'savings'
      paymentMethod,
      date,
      notes
    });

    res.status(201).json({
      success: true,
      message: 'Expense added successfully.',
      data: newExpense
    });
  } catch (error) {
    console.error('Create expense error:', error);
    res.status(500).json({ success: false, error: 'Could not create expense.' });
  }
});

// ----------------------------------------------------
// 3. UPDATE AN EXPENSE
// PUT /api/expenses/:id
// ----------------------------------------------------
router.put('/:id', (req, res) => {
  try {
    const { id } = req.params;
    const updates = req.body;

    const updated = db.updateExpense(id, req.user.id, updates);
    if (!updated) {
      return res.status(404).json({
        success: false,
        error: 'Expense not found or unauthorized.'
      });
    }

    res.json({
      success: true,
      message: 'Expense updated successfully.',
      data: updated
    });
  } catch (error) {
    console.error('Update expense error:', error);
    res.status(500).json({ success: false, error: 'Could not update expense.' });
  }
});

// ----------------------------------------------------
// 4. DELETE AN EXPENSE
// DELETE /api/expenses/:id
// ----------------------------------------------------
router.delete('/:id', (req, res) => {
  try {
    const { id } = req.params;
    const deleted = db.deleteExpense(id, req.user.id);

    if (!deleted) {
      return res.status(404).json({
        success: false,
        error: 'Expense not found or unauthorized.'
      });
    }

    res.json({
      success: true,
      message: 'Expense deleted successfully.'
    });
  } catch (error) {
    console.error('Delete expense error:', error);
    res.status(500).json({ success: false, error: 'Could not delete expense.' });
  }
});

export default router;
