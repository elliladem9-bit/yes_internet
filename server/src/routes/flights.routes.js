import { Router } from 'express';
import {
  createAirline,
  createFlight,
  deleteFlight,
  getFlight,
  getFlightOptionsHandler,
  listAirlines,
  listFlights,
  updateFlight,
} from '../controllers/flight.controller.js';
import { authenticate, authorize, optionalAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { createAirlineSchema, createFlightSchema, updateFlightSchema } from '../validators/schemas.js';

const router = Router();

router.get('/options', getFlightOptionsHandler);
router.get('/airlines', listAirlines);
router.post('/airlines', authenticate, authorize('admin'), validate(createAirlineSchema), createAirline);
router.get('/', optionalAuth, listFlights);
router.post('/', authenticate, authorize('agent', 'admin'), validate(createFlightSchema), createFlight);
router.get('/:id', optionalAuth, getFlight);
router.patch('/:id', authenticate, authorize('agent', 'admin'), validate(updateFlightSchema), updateFlight);
router.delete('/:id', authenticate, authorize('admin'), deleteFlight);

export default router;
