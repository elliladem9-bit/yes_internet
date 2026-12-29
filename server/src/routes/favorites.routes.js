import { Router } from 'express';
import {
  addFavorite,
  checkFavorite,
  listFavorites,
  removeFavoriteById,
  removeFavoriteByItem,
} from '../controllers/favorite.controller.js';
import { authenticate } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { favoriteSchema } from '../validators/schemas.js';

const router = Router();

router.use(authenticate);
router.get('/', listFavorites);
router.get('/check/:itemType/:itemId', checkFavorite);
router.post('/', validate(favoriteSchema), addFavorite);
router.delete('/item/:itemType/:itemId', removeFavoriteByItem);
router.delete('/:id', removeFavoriteById);

export default router;
