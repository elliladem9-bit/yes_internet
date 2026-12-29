import { Router } from 'express';
import {
  cancelFlightReservationHandler,
  createFlightReservationHandler,
  getFlightReservationById,
  getMyFlightReservations,
  listAllFlightReservations,
  updateFlightReservationStatusHandler,
} from '../controllers/flightReservation.controller.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  cancelBookingSchema,
  createFlightReservationSchema,
  updateBookingStatusSchema,
} from '../validators/schemas.js';

const router = Router();

router.use(authenticate);
router.post('/', validate(createFlightReservationSchema), createFlightReservationHandler);
router.get('/my', getMyFlightReservations);
router.get('/', authorize('agent', 'admin'), listAllFlightReservations);
router.get('/:id', getFlightReservationById);
router.patch('/:id/status', authorize('agent', 'admin'), validate(updateBookingStatusSchema), updateFlightReservationStatusHandler);
router.post('/:id/cancel', validate(cancelBookingSchema), cancelFlightReservationHandler);

export default router;
