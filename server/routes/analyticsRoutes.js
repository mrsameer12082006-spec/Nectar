import { Router } from 'express';
import { analyticsController } from '../controllers/analyticsController.js';
import { authenticate } from '../middleware/auth.js';

const router = Router();

router.use(authenticate);

router.get('/summary', analyticsController.getSummary);
router.get('/category-distribution', analyticsController.getCategoryDistribution);
router.get('/daily-trend', analyticsController.getDailyTrend);

export default router;
