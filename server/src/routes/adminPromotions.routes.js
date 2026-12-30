import { Router } from 'express';
import {
  createPromotion,
  deletePromotion,
  listAdminPromotions,
  togglePromotion,
  updatePromotion,
} from '../controllers/promotion.controller.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { createPromotionSchema, updatePromotionSchema } from '../validators/schemas.js';

const router = Router();

router.use(authenticate, authorize('admin'));
router.get('/', listAdminPromotions);
router.post('/', validate(createPromotionSchema), createPromotion);
router.put('/:id', validate(updatePromotionSchema), updatePromotion);
router.delete('/:id', deletePromotion);
router.patch('/:id/toggle', togglePromotion);

export default router;
