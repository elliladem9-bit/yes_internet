import { Router } from 'express';
import {
  createUserByAdmin,
  deleteUserByAdmin,
  listUsers,
  updateUserByAdmin,
} from '../controllers/user.controller.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { adminCreateUserSchema, adminUpdateUserSchema } from '../validators/schemas.js';

const router = Router();

router.use(authenticate);
router.get('/', authorize('agent', 'admin'), listUsers);
router.post('/', authorize('admin'), validate(adminCreateUserSchema), createUserByAdmin);
router.patch('/:id', authorize('admin'), validate(adminUpdateUserSchema), updateUserByAdmin);
router.delete('/:id', authorize('admin'), deleteUserByAdmin);

export default router;
