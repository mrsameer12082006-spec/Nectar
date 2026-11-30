import express from 'express';
import { db } from '../config/db.js';
import { requireAuth } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(requireAuth);

// ----------------------------------------------------
// 1. GET RECURRING REMINDERS
// GET /api/recurring
// ----------------------------------------------------
router.get('/', (req, res) => {
  try {
    const list = db.getRecurring(req.user.id);
    res.json({
      success: true,
      count: list.length,
      data: list
    });
  } catch (error) {
    console.error('Fetch recurring error:', error);
    res.status(500).json({ success: false, error: 'Could not retrieve subscriptions.' });
  }
});

// ----------------------------------------------------
// 2. CREATE RECURRING REMINDER
// POST /api/recurring
// ----------------------------------------------------
router.post('/', (req, res) => {
  try {
    const { title, amount, category, frequency, dueDay, isActive } = req.body;

    if (!title || amount === undefined || !category) {
      return res.status(400).json({
        success: false,
        error: 'Title, amount, and category are required.'
      });
    }

    const item = db.createRecurring(req.user.id, {
      title,
      amount,
      category,
      frequency,
      dueDay,
      isActive
    });

    res.status(201).json({
      success: true,
      message: 'Subscription commitment added.',
      data: item
    });
  } catch (error) {
    console.error('Create recurring error:', error);
    res.status(500).json({ success: false, error: 'Could not create subscription.' });
  }
});

// ----------------------------------------------------
// 3. DELETE RECURRING REMINDER
// DELETE /api/recurring/:id
// ----------------------------------------------------
router.delete('/:id', (req, res) => {
  try {
    const { id } = req.params;
    const deleted = db.deleteRecurring(id, req.user.id);

    if (!deleted) {
      return res.status(404).json({
        success: false,
        error: 'Item not found or unauthorized.'
      });
    }

    res.json({
      success: true,
      message: 'Subscription removed.'
    });
  } catch (error) {
    console.error('Delete recurring error:', error);
    res.status(500).json({ success: false, error: 'Could not delete subscription.' });
  }
});

export default router;
