import { Router } from 'express';
import {
  cancelBookingHandler,
  createBookingHandler,
  getBookingById,
  getMyBookings,
  listAllBookings,
  updateBookingStatusHandler,
} from '../controllers/booking.controller.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  cancelBookingSchema,
  createBookingSchema,
  updateBookingStatusSchema,
} from '../validators/schemas.js';

const router = Router();

router.use(authenticate);
router.post('/', validate(createBookingSchema), createBookingHandler);
router.get('/my', getMyBookings);
router.get('/', authorize('agent', 'admin'), listAllBookings);
router.get('/:id', getBookingById);
router.patch('/:id/status', authorize('agent', 'admin'), validate(updateBookingStatusSchema), updateBookingStatusHandler);
router.post('/:id/cancel', validate(cancelBookingSchema), cancelBookingHandler);

export default router;
