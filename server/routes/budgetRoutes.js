import express from 'express';
import { db } from '../config/db.js';
import { requireAuth } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(requireAuth);

// ----------------------------------------------------
// 1. GET BUDGET FOR LOGGED-IN USER
// GET /api/budget
// ----------------------------------------------------
router.get('/', (req, res) => {
  try {
    const budget = db.getBudget(req.user.id);
    res.json({
      success: true,
      data: budget
    });
  } catch (error) {
    console.error('Fetch budget error:', error);
    res.status(500).json({ success: false, error: 'Could not retrieve budget.' });
  }
});

// ----------------------------------------------------
// 2. UPDATE BUDGET SETTINGS
// PUT /api/budget
// ----------------------------------------------------
router.put('/', (req, res) => {
  try {
    const { monthlyLimit, monthlyIncome, categoryLimits } = req.body;

    const updatedBudget = db.saveBudget(req.user.id, {
      monthlyLimit,
      monthlyIncome,
      categoryLimits
    });

    res.json({
      success: true,
      message: 'Budget configurations saved successfully.',
      data: updatedBudget
    });
  } catch (error) {
    console.error('Update budget error:', error);
    res.status(500).json({ success: false, error: 'Could not update budget.' });
  }
});

export default router;
