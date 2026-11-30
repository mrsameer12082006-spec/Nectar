import { Router } from 'express';
import { budgetController } from '../controllers/budgetController.js';
import { authenticate } from '../middleware/auth.js';

const router = Router();

router.use(authenticate);

router.get('/', budgetController.getBudget);
router.put('/', budgetController.updateBudget);
router.get('/recommendations', budgetController.getRecommendations);

export default router;
