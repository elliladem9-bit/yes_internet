import mongoose from 'mongoose';
import { PromotionalBar } from '../models/PromotionalBar.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const normalizePromotionPayload = (body) => {
  const payload = {};
  if (body.message !== undefined) payload.message = String(body.message).trim();
  if (body.backgroundColor !== undefined) payload.backgroundColor = body.backgroundColor;
  if (body.textColor !== undefined) payload.textColor = body.textColor;
  if (body.linkUrl !== undefined) payload.linkUrl = String(body.linkUrl || '').trim();
  if (body.isActive !== undefined) payload.isActive = Boolean(body.isActive);
  if (body.isFeatured !== undefined) payload.isFeatured = Boolean(body.isFeatured);
  if (body.startDate !== undefined) {
    payload.startDate = body.startDate ? new Date(body.startDate) : null;
    if (payload.startDate && Number.isNaN(payload.startDate.getTime())) {
      throw ApiError.badRequest('Invalid start date', undefined, 'INVALID_START_DATE');
    }
  }
  if (body.endDate !== undefined) {
    payload.endDate = body.endDate ? new Date(body.endDate) : null;
    if (payload.endDate && Number.isNaN(payload.endDate.getTime())) {
      throw ApiError.badRequest('Invalid end date', undefined, 'INVALID_END_DATE');
    }
  }
  if (body.displayOrder !== undefined) payload.displayOrder = Number(body.displayOrder) || 0;
  if (body.displayDuration !== undefined) {
    payload.displayDuration = Math.min(60, Math.max(3, Number(body.displayDuration) || 7));
  }
  if (body.pages !== undefined) payload.pages = Array.isArray(body.pages) ? body.pages : [body.pages];
  return payload;
};

const assertDateRange = (startDate, endDate) => {
  if (startDate && endDate && endDate < startDate) {
    throw ApiError.badRequest(
      'endDate must be after startDate',
      undefined,
      'INVALID_PROMOTION_DATES'
    );
  }
};

const demoteOtherFeatured = async (id) => {
  await PromotionalBar.updateMany(
    { _id: { $ne: id }, isFeatured: true },
    { $set: { isFeatured: false } }
  );
};

export const listActivePromotions = asyncHandler(async (req, res) => {
  const now = new Date();
  const page = String(req.query.page || '').trim().toLowerCase();
  const filter = {
    isActive: true,
    $and: [
      { $or: [{ startDate: null }, { startDate: { $lte: now } }] },
      { $or: [{ endDate: null }, { endDate: { $gte: now } }] },
    ],
  };
  if (page && page !== 'all') {
    filter.pages = { $in: ['all', page] };
  }

  const promotions = await PromotionalBar.find(filter)
    .sort({ isFeatured: -1, displayOrder: 1, createdAt: 1 })
    .lean();

  res.set('Cache-Control', 'no-store');
  res.json({
    success: true,
    data: promotions,
    meta: {
      count: promotions.length,
      page: page || null,
      rotation: {
        enabled: promotions.length > 1,
        useIndividualDuration: true,
      },
    },
  });
});

export const listAdminPromotions = asyncHandler(async (_req, res) => {
  const promotions = await PromotionalBar.find()
    .sort({ displayOrder: 1, createdAt: 1 })
    .lean();
  res.json({ success: true, data: promotions, meta: { count: promotions.length } });
});

export const createPromotion = asyncHandler(async (req, res) => {
  const payload = normalizePromotionPayload(req.body);
  if (!payload.message) {
    throw ApiError.badRequest('message is required', undefined, 'MESSAGE_REQUIRED');
  }
  if (!payload.pages || payload.pages.length === 0) payload.pages = ['all'];
  assertDateRange(payload.startDate, payload.endDate);
  const promotion = await PromotionalBar.create({
    ...payload,
    createdBy: req.user?._id || null,
  });
  if (promotion.isFeatured) await demoteOtherFeatured(promotion._id);
  res.status(201).json({ success: true, data: promotion });
});

export const updatePromotion = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) throw ApiError.badRequest('Invalid promotion id');
  const promotion = await PromotionalBar.findById(req.params.id);
  if (!promotion) throw ApiError.notFound('Promotion not found');

  const payload = normalizePromotionPayload(req.body);
  Object.assign(promotion, payload);
  assertDateRange(promotion.startDate, promotion.endDate);
  await promotion.save();
  if (promotion.isFeatured) await demoteOtherFeatured(promotion._id);
  res.json({ success: true, data: promotion });
});

export const deletePromotion = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) throw ApiError.badRequest('Invalid promotion id');
  const promotion = await PromotionalBar.findByIdAndDelete(req.params.id);
  if (!promotion) throw ApiError.notFound('Promotion not found');
  res.json({ success: true, message: 'Promotion deleted successfully', data: { id: promotion._id } });
});

export const togglePromotion = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) throw ApiError.badRequest('Invalid promotion id');
  const promotion = await PromotionalBar.findById(req.params.id);
  if (!promotion) throw ApiError.notFound('Promotion not found');
  promotion.isActive = !promotion.isActive;
  await promotion.save();
  res.json({ success: true, data: promotion });
});
