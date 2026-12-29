import { Router } from 'express';
import {
  listContactRequests,
  submitContactRequest,
  updateContactRequestStatus,
} from '../controllers/contact.controller.js';
import { authenticate, authorize, optionalAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { contactRequestSchema, updateContactRequestSchema } from '../validators/schemas.js';

const router = Router();

router.post('/', optionalAuth, validate(contactRequestSchema), submitContactRequest);
router.get('/', authenticate, authorize('agent', 'admin'), listContactRequests);
router.patch('/:id', authenticate, authorize('agent', 'admin'), validate(updateContactRequestSchema), updateContactRequestStatus);

export default router;
