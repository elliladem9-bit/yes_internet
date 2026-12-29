import { Router } from 'express';
import {
  createOffer,
  deleteOffer,
  getOffer,
  listOffers,
  updateOffer,
} from '../controllers/offer.controller.js';
import { authenticate, authorize, optionalAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { createOfferSchema, updateOfferSchema } from '../validators/schemas.js';

const router = Router();

router.get('/', optionalAuth, listOffers);
router.get('/:idOrSlug', optionalAuth, getOffer);
router.post('/', authenticate, authorize('agent', 'admin'), validate(createOfferSchema), createOffer);
router.patch('/:id', authenticate, authorize('agent', 'admin'), validate(updateOfferSchema), updateOffer);
router.delete('/:id', authenticate, authorize('admin'), deleteOffer);

export default router;
