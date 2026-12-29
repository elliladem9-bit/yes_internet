import { Recommendation } from '../models/Recommendation.js';
import { generateAndSaveRecommendation } from '../services/recommendation/index.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const createRecommendationHandler = asyncHandler(async (req, res) => {
  const result = await generateAndSaveRecommendation({
    criteria: req.body,
    userId: req.user ? req.user._id : null,
    sessionId: req.body.sessionId || null,
  });

  res.status(201).json({
    success: true,
    data: result,
  });
});

export const getMyRecommendations = asyncHandler(async (req, res) => {
  const items = await Recommendation.find({ userId: req.user._id })
    .populate({
      path: 'results.offerId',
      populate: { path: 'destinationId', select: 'name country coverImage slug' },
    })
    .populate('criteria.destinationId', 'name country slug')
    .sort({ createdAt: -1 })
    .limit(30)
    .lean();

  res.json({ success: true, data: items });
});

export const getRecommendationById = asyncHandler(async (req, res) => {
  const item = await Recommendation.findById(req.params.id)
    .populate({
      path: 'results.offerId',
      populate: { path: 'destinationId', select: 'name country coverImage slug' },
    })
    .populate('criteria.destinationId', 'name country slug')
    .lean();

  if (!item) throw ApiError.notFound('Recommendation not found');

  const isOwner = item.userId && String(item.userId) === String(req.user._id);
  if (!isOwner && req.user.role !== 'admin') {
    throw ApiError.forbidden('You cannot access this recommendation');
  }

  res.json({ success: true, data: item });
});
