import { Router } from 'express';
import {
  getAdminAnalyticsHandler,
  getAgentOverviewHandler,
  listAllConversations,
  listAllRecommendations,
} from '../controllers/admin.controller.js';
import { authenticate, authorize } from '../middleware/auth.js';

const router = Router();

router.use(authenticate);
router.get('/agent-overview', authorize('agent', 'admin'), getAgentOverviewHandler);
router.get('/analytics', authorize('admin'), getAdminAnalyticsHandler);
router.get('/conversations', authorize('admin'), listAllConversations);
router.get('/recommendations', authorize('admin'), listAllRecommendations);

export default router;
