import { recurringService } from '../services/recurringService.js';

export const recurringController = {
  detectRecurring(req, res, next) {
    try {
      const candidates = recurringService.detectRecurring(req.user.id);
      res.json({
        success: true,
        data: candidates
      });
    } catch (err) {
      next(err);
    }
  },

  getReminders(req, res, next) {
    try {
      const reminders = recurringService.getReminders(req.user.id);
      res.json({
        success: true,
        data: reminders
      });
    } catch (err) {
      next(err);
    }
  },

  addReminder(req, res, next) {
    try {
      const { key, title, category, amount, dayOfMonth } = req.body;
      if (!key || !title) {
        return res.status(400).json({ success: false, error: 'Reminder key and title are required.' });
      }

      const reminders = recurringService.addReminder(req.user.id, {
        key,
        title,
        category,
        amount,
        dayOfMonth
      });

      res.status(201).json({
        success: true,
        message: 'Reminder saved.',
        data: reminders
      });
    } catch (err) {
      next(err);
    }
  },

  removeReminder(req, res, next) {
    try {
      const { key } = req.params;
      const reminders = recurringService.removeReminder(req.user.id, key);
      res.json({
        success: true,
        message: 'Reminder removed.',
        data: reminders
      });
    } catch (err) {
      next(err);
    }
  }
};
