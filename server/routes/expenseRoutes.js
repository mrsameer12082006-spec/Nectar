import { Router } from 'express';
import { expenseController } from '../controllers/expenseController.js';
import { authenticate } from '../middleware/auth.js';
import { validateExpense } from '../middleware/validator.js';

const router = Router();

// Protect all expense routes
router.use(authenticate);

router.get('/', expenseController.getExpenses);
router.get('/export/csv', expenseController.exportCSV);
router.post('/quick-add', expenseController.quickAdd);
router.post('/reset-demo', expenseController.resetDemo);
router.delete('/clear-all', expenseController.clearAll);

router.post('/', validateExpense, expenseController.createExpense);
router.get('/:id', expenseController.getExpenseById);
router.put('/:id', validateExpense, expenseController.updateExpense);
router.delete('/:id', expenseController.deleteExpense);

export default router;
