import { Router } from 'express';
import {
  createRecommendationHandler,
  getMyRecommendations,
  getRecommendationById,
} from '../controllers/recommendation.controller.js';
import { authenticate, optionalAuth } from '../middleware/auth.js';
import { aiLimiter } from '../middleware/rateLimit.js';
import { validate } from '../middleware/validate.js';
import { recommendationRequestSchema } from '../validators/schemas.js';

const router = Router();

router.post('/', aiLimiter, optionalAuth, validate(recommendationRequestSchema), createRecommendationHandler);
router.get('/my', authenticate, getMyRecommendations);
router.get('/:id', authenticate, getRecommendationById);

export default router;
