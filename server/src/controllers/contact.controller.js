import { ContactRequest } from '../models/ContactRequest.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { buildPaginationMeta, parsePagination } from '../utils/pagination.js';

export const submitContactRequest = asyncHandler(async (req, res) => {
  const request = await ContactRequest.create({
    userId: req.user ? req.user._id : null,
    fullName: req.body.fullName,
    email: req.body.email,
    phone: req.body.phone || '',
    subject: req.body.subject,
    message: req.body.message,
    language: req.body.language || 'fr',
    status: 'new',
  });

  res.status(201).json({
    success: true,
    data: request,
  });
});

export const listContactRequests = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query, { page: 1, limit: 25, maxLimit: 100 });
  const filter = {};
  if (req.query.status) filter.status = req.query.status;

  const [items, total] = await Promise.all([
    ContactRequest.find(filter)
      .populate('assignedTo', 'firstName lastName role')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    ContactRequest.countDocuments(filter),
  ]);

  res.json({
    success: true,
    data: items,
    pagination: buildPaginationMeta({ page, limit, total }),
  });
});

export const updateContactRequestStatus = asyncHandler(async (req, res) => {
  const item = await ContactRequest.findById(req.params.id);
  if (!item) throw ApiError.notFound('Customer request not found');

  item.status = req.body.status;
  item.assignedTo = req.user._id;
  if (req.body.agentNote !== undefined) item.agentNote = req.body.agentNote;
  await item.save();

  res.json({ success: true, data: item });
});
