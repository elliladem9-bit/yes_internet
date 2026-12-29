import { Router } from 'express';
import {
  createReview,
  deleteReview,
  listReviews,
  updateReviewStatus,
} from '../controllers/review.controller.js';
import { authenticate, authorize, optionalAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { createReviewSchema, updateReviewSchema } from '../validators/schemas.js';

const router = Router();

router.get('/', optionalAuth, listReviews);
router.post('/', authenticate, validate(createReviewSchema), createReview);
router.patch('/:id/status', authenticate, authorize('admin'), validate(updateReviewSchema), updateReviewStatus);
router.delete('/:id', authenticate, deleteReview);

export default router;
