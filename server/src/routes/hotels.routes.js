import { Router } from 'express';
import {
  createHotel,
  createHotelRoom,
  deleteHotel,
  deleteHotelRoom,
  getHotel,
  listHotels,
  updateHotel,
  updateHotelRoom,
} from '../controllers/hotel.controller.js';
import {
  createHotelImageHandler,
  deleteHotelImageHandler,
  listHotelImagesHandler,
  searchHotelImagesHandler,
  updateHotelImageHandler,
} from '../controllers/hotelImage.controller.js';
import { authenticate, authorize, optionalAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  createHotelImageSchema,
  createHotelRoomSchema,
  createHotelSchema,
  searchHotelImagesSchema,
  updateHotelImageSchema,
  updateHotelRoomSchema,
  updateHotelSchema,
} from '../validators/schemas.js';

const router = Router();

router.get('/', optionalAuth, listHotels);
router.get('/:id/images', listHotelImagesHandler);
router.post(
  '/:id/images',
  authenticate,
  authorize('agent', 'admin'),
  validate(createHotelImageSchema),
  createHotelImageHandler
);
router.post(
  '/:id/search-images',
  authenticate,
  authorize('agent', 'admin'),
  validate(searchHotelImagesSchema),
  searchHotelImagesHandler
);
router.put(
  '/:id/images/:imageId',
  authenticate,
  authorize('agent', 'admin'),
  validate(updateHotelImageSchema),
  updateHotelImageHandler
);
router.delete(
  '/:id/images/:imageId',
  authenticate,
  authorize('admin', 'agent'),
  deleteHotelImageHandler
);
router.post('/:hotelId/rooms', authenticate, authorize('agent', 'admin'), validate(createHotelRoomSchema), createHotelRoom);
router.patch('/rooms/:roomId', authenticate, authorize('agent', 'admin'), validate(updateHotelRoomSchema), updateHotelRoom);
router.delete('/rooms/:roomId', authenticate, authorize('agent', 'admin'), deleteHotelRoom);
router.get('/:idOrSlug', optionalAuth, getHotel);
router.post('/', authenticate, authorize('agent', 'admin'), validate(createHotelSchema), createHotel);
router.patch('/:id', authenticate, authorize('agent', 'admin'), validate(updateHotelSchema), updateHotel);
router.delete('/:id', authenticate, authorize('admin'), deleteHotel);

export default router;
