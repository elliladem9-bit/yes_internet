import { Conversation } from '../models/Conversation.js';
import { Recommendation } from '../models/Recommendation.js';
import { getAdminAnalytics, getAgentOverviewStats } from '../services/analytics.service.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { buildPaginationMeta, parsePagination } from '../utils/pagination.js';

export const getAdminAnalyticsHandler = asyncHandler(async (_req, res) => {
  const data = await getAdminAnalytics();
  res.json({ success: true, data });
});

export const getAgentOverviewHandler = asyncHandler(async (_req, res) => {
  const data = await getAgentOverviewStats();
  res.json({ success: true, data });
});

export const listAllConversations = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query, { page: 1, limit: 20, maxLimit: 100 });
  const filter = {};
  if (req.query.language) filter.language = req.query.language;

  const [items, total] = await Promise.all([
    Conversation.find(filter)
      .populate('userId', 'firstName lastName email role')
      .sort({ lastMessageAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Conversation.countDocuments(filter),
  ]);

  res.json({
    success: true,
    data: items,
    pagination: buildPaginationMeta({ page, limit, total }),
  });
});

export const listAllRecommendations = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query, { page: 1, limit: 20, maxLimit: 100 });

  const [items, total] = await Promise.all([
    Recommendation.find()
      .populate('userId', 'firstName lastName email role')
      .populate('results.offerId', 'title slug pricePerPerson currency')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Recommendation.countDocuments(),
  ]);

  res.json({
    success: true,
    data: items,
    pagination: buildPaginationMeta({ page, limit, total }),
  });
});
