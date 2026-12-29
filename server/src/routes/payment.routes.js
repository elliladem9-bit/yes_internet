import { Router } from 'express';
import {
  getMyPayments,
  listAllPayments,
  simulatePaymentHandler,
  updatePaymentStatusHandler,
} from '../controllers/payment.controller.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { simulatePaymentSchema, updatePaymentStatusSchema } from '../validators/schemas.js';

const router = Router();

router.use(authenticate);
router.get('/my', getMyPayments);
router.get('/', authorize('agent', 'admin'), listAllPayments);
router.post('/simulate', validate(simulatePaymentSchema), simulatePaymentHandler);
router.patch('/:id/status', authorize('agent', 'admin'), validate(updatePaymentStatusSchema), updatePaymentStatusHandler);

export default router;
