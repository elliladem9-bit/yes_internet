import { Router } from 'express';
import { listActivePromotions } from '../controllers/promotion.controller.js';

const router = Router();

router.get('/active', listActivePromotions);

export default router;
