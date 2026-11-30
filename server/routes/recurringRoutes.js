import { Router } from 'express';
import { recurringController } from '../controllers/recurringController.js';
import { authenticate } from '../middleware/auth.js';

const router = Router();

router.use(authenticate);

router.get('/detect', recurringController.detectRecurring);
router.get('/reminders', recurringController.getReminders);
router.post('/reminders', recurringController.addReminder);
router.delete('/reminders/:key', recurringController.removeReminder);

export default router;
