import { Router } from 'express';
import { getDbStatus } from '../config/db.js';
import { env, isImageSearchConfigured, isLlmConfigured } from '../config/env.js';
import adminPromotionsRoutes from './adminPromotions.routes.js';
import adminRoutes from './admin.routes.js';
import authRoutes from './auth.routes.js';
import bookingRoutes from './booking.routes.js';
import chatbotRoutes from './chatbot.routes.js';
import contactRoutes from './contact.routes.js';
import destinationRoutes from './destination.routes.js';
import favoritesRoutes from './favorites.routes.js';
import flightReservationsRoutes from './flightReservations.routes.js';
import flightsRoutes from './flights.routes.js';
import hotelReservationsRoutes from './hotelReservations.routes.js';
import hotelsRoutes from './hotels.routes.js';
import offerRoutes from './offer.routes.js';
import paymentRoutes from './payment.routes.js';
import promotionsRoutes from './promotions.routes.js';
import recommendationRoutes from './recommendation.routes.js';
import reviewsRoutes from './reviews.routes.js';
import userRoutes from './user.routes.js';

const router = Router();

router.get('/health', (_req, res) => {
  const dbStatus = getDbStatus();
  const healthy = dbStatus === 'connected';
  res.status(healthy ? 200 : 503).json({
    success: healthy,
    service: 'yes-internet-travel-api',
    timestamp: new Date().toISOString(),
    database: dbStatus,
    currency: env.DEFAULT_CURRENCY,
    llmConfigured: isLlmConfigured(),
    llmProvider: isLlmConfigured() ? env.LLM_PROVIDER : 'mongodb_fallback',
    imageSearchConfigured: isImageSearchConfigured(),
  });
});

router.use('/auth', authRoutes);
router.use('/users', userRoutes);
router.use('/destinations', destinationRoutes);
router.use('/offers', offerRoutes);
router.use('/hotels', hotelsRoutes);
router.use('/hotel-reservations', hotelReservationsRoutes);
router.use('/flights', flightsRoutes);
router.use('/flight-reservations', flightReservationsRoutes);
router.use('/favorites', favoritesRoutes);
router.use('/reviews', reviewsRoutes);
router.use('/bookings', bookingRoutes);
router.use('/payments', paymentRoutes);
router.use('/chatbot', chatbotRoutes);
router.use('/recommendations', recommendationRoutes);
router.use('/promotions', promotionsRoutes);
router.use('/admin/promotions', adminPromotionsRoutes);
router.use('/admin', adminRoutes);
router.use('/contact', contactRoutes);

export default router;
