import { Router } from 'express';
import {
  createDestination,
  deleteDestination,
  getDestination,
  listDestinations,
  updateDestination,
} from '../controllers/destination.controller.js';
import { authenticate, authorize, optionalAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { createDestinationSchema, updateDestinationSchema } from '../validators/schemas.js';

const router = Router();

router.get('/', optionalAuth, listDestinations);
router.get('/:idOrSlug', optionalAuth, getDestination);
router.post('/', authenticate, authorize('agent', 'admin'), validate(createDestinationSchema), createDestination);
router.patch('/:id', authenticate, authorize('agent', 'admin'), validate(updateDestinationSchema), updateDestination);
router.delete('/:id', authenticate, authorize('admin'), deleteDestination);

export default router;
