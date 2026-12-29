import { Airline } from '../models/Airline.js';
import { Destination } from '../models/Destination.js';
import { Flight } from '../models/Flight.js';
import { Hotel } from '../models/Hotel.js';
import { Offer } from '../models/Offer.js';
import { Review } from '../models/Review.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { buildPaginationMeta, parsePagination } from '../utils/pagination.js';

const TARGET_MODELS = { hotel: Hotel, offer: Offer, destination: Destination, flight: Flight };

export const listReviews = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query, { page: 1, limit: 20, maxLimit: 100 });
  const filter = {};
  if (req.query.targetType) filter.targetType = req.query.targetType;
  if (req.query.targetId) filter.targetId = req.query.targetId;

  const isStaff = req.user && ['agent', 'admin'].includes(req.user.role);
  if (req.query.all === 'true' && isStaff) {
    if (req.query.status) filter.status = req.query.status;
  } else if (req.query.status !== undefined && req.query.all !== 'true') {
    filter.status = req.query.status;
  } else {
    filter.status = 'published';
  }

  const [items, total] = await Promise.all([
    Review.find(filter)
      .populate('userId', 'firstName lastName')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Review.countDocuments(filter),
  ]);

  res.json({
    success: true,
    data: items,
    pagination: buildPaginationMeta({ page, limit, total }),
  });
});

export const createReview = asyncHandler(async (req, res) => {
  const { targetType, targetId, rating, title, comment, language } = req.body;
  const Model = TARGET_MODELS[targetType];
  if (!Model) throw ApiError.badRequest('Invalid review target');
  const target = await Model.findById(targetId);
  if (!target) throw ApiError.notFound('Reviewed item not found');

  const existing = await Review.findOne({ userId: req.user._id, targetType, targetId });
  if (existing) {
    throw ApiError.conflict('You have already reviewed this item', 'REVIEW_EXISTS');
  }

  const review = await Review.create({
    userId: req.user._id,
    authorName: `${req.user.firstName} ${req.user.lastName}`.trim(),
    targetType,
    targetId,
    rating,
    title,
    comment,
    language,
    status: 'published',
  });

  if (targetType === 'hotel') {
    const count = target.reviewCount || 0;
    const totalRating = (target.guestRating || 0) * count + rating * 2;
    const newCount = count + 1;
    target.guestRating = Math.round(Math.min(10, Math.max(0, totalRating / newCount)) * 10) / 10;
    target.reviewCount = newCount;
    await target.save();
  }

  res.status(201).json({ success: true, data: review });
});

export const updateReviewStatus = asyncHandler(async (req, res) => {
  const review = await Review.findByIdAndUpdate(
    req.params.id,
    { $set: { status: req.body.status } },
    { new: true }
  );
  if (!review) throw ApiError.notFound('Review not found');
  res.json({ success: true, data: review });
});

export const deleteReview = asyncHandler(async (req, res) => {
  const review = await Review.findById(req.params.id);
  if (!review) throw ApiError.notFound('Review not found');
  const isOwner = String(review.userId) === String(req.user._id);
  const isAdmin = req.user.role === 'admin';
  if (!isOwner && !isAdmin) throw ApiError.forbidden('You cannot delete this review');
  await review.deleteOne();
  res.json({ success: true, message: 'Review deleted successfully' });
});
