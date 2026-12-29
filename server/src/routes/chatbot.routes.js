import { Router } from 'express';
import {
  deleteConversationById,
  getConversationById,
  listMyConversations,
  sendChatMessage,
} from '../controllers/chatbot.controller.js';
import { authenticate, optionalAuth } from '../middleware/auth.js';
import { aiLimiter } from '../middleware/rateLimit.js';
import { validate } from '../middleware/validate.js';
import { chatbotMessageSchema } from '../validators/schemas.js';

const router = Router();

router.post('/messages', aiLimiter, optionalAuth, validate(chatbotMessageSchema), sendChatMessage);
router.get('/conversations', authenticate, listMyConversations);
router.get('/conversations/:id', authenticate, getConversationById);
router.delete('/conversations/:id', authenticate, deleteConversationById);

export default router;
