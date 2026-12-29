import { Router } from 'express';
import {
  cancelHotelReservationHandler,
  createHotelReservationHandler,
  getHotelReservationById,
  getMyHotelReservations,
  listAllHotelReservations,
  updateHotelReservationStatusHandler,
} from '../controllers/hotelReservation.controller.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  cancelBookingSchema,
  createHotelReservationSchema,
  updateBookingStatusSchema,
} from '../validators/schemas.js';

const router = Router();

router.use(authenticate);
router.post('/', validate(createHotelReservationSchema), createHotelReservationHandler);
router.get('/my', getMyHotelReservations);
router.get('/', authorize('agent', 'admin'), listAllHotelReservations);
router.get('/:id', getHotelReservationById);
router.patch('/:id/status', authorize('agent', 'admin'), validate(updateBookingStatusSchema), updateHotelReservationStatusHandler);
router.post('/:id/cancel', validate(cancelBookingSchema), cancelHotelReservationHandler);

export default router;
