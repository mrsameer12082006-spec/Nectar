import { budgetService } from '../services/budgetService.js';

export const budgetController = {
  getBudget(req, res, next) {
    try {
      const budget = budgetService.getBudget(req.user.id);
      res.json({
        success: true,
        data: budget
      });
    } catch (err) {
      next(err);
    }
  },

  updateBudget(req, res, next) {
    try {
      const budget = budgetService.updateBudget(req.user.id, req.body);
      res.json({
        success: true,
        message: 'Budget settings updated successfully.',
        data: budget
      });
    } catch (err) {
      next(err);
    }
  },

  getRecommendations(req, res, next) {
    try {
      const recommendations = budgetService.getRecommendations(req.user.id);
      res.json({
        success: true,
        data: recommendations
      });
    } catch (err) {
      next(err);
    }
  }
};
