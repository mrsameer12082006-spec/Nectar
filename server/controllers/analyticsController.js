import { analyticsService } from '../services/analyticsService.js';

export const analyticsController = {
  getSummary(req, res, next) {
    try {
      const summary = analyticsService.getSummary(req.user.id);
      res.json({
        success: true,
        data: summary
      });
    } catch (err) {
      next(err);
    }
  },

  getCategoryDistribution(req, res, next) {
    try {
      const distribution = analyticsService.getCategoryDistribution(req.user.id);
      res.json({
        success: true,
        data: distribution
      });
    } catch (err) {
      next(err);
    }
  },

  getDailyTrend(req, res, next) {
    try {
      const trend = analyticsService.getDailyTrend(req.user.id);
      res.json({
        success: true,
        data: trend
      });
    } catch (err) {
      next(err);
    }
  }
};
