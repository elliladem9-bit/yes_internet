import bcrypt from 'bcryptjs';
import { User } from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { escapeRegex } from '../utils/localize.js';
import { buildPaginationMeta, parsePagination } from '../utils/pagination.js';

export const listUsers = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query, { page: 1, limit: 25, maxLimit: 100 });
  const filter = {};

  // Agents can only list clients (for creating bookings / managing clients)
  if (req.user.role === 'agent') {
    filter.role = 'client';
  } else if (req.query.role) {
    filter.role = req.query.role;
  }

  if (req.query.isActive === 'true') filter.isActive = true;
  if (req.query.isActive === 'false') filter.isActive = false;

  if (req.query.search) {
    const regex = new RegExp(escapeRegex(req.query.search), 'i');
    filter.$or = [{ firstName: regex }, { lastName: regex }, { email: regex }, { phone: regex }];
  }

  const [users, total] = await Promise.all([
    User.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    User.countDocuments(filter),
  ]);

  res.json({
    success: true,
    data: users.map((u) => {
      delete u.passwordHash;
      delete u.__v;
      return u;
    }),
    pagination: buildPaginationMeta({ page, limit, total }),
  });
});

export const createUserByAdmin = asyncHandler(async (req, res) => {
  const existing = await User.findOne({ email: req.body.email.toLowerCase() });
  if (existing) {
    throw ApiError.conflict('An account with this email already exists', 'EMAIL_EXISTS');
  }

  const passwordHash = await bcrypt.hash(req.body.password, 10);
  const user = await User.create({
    firstName: req.body.firstName,
    lastName: req.body.lastName,
    email: req.body.email.toLowerCase(),
    passwordHash,
    phone: req.body.phone || '',
    role: req.body.role || 'agent',
    preferredLanguage: req.body.preferredLanguage || 'fr',
    isActive: req.body.isActive !== undefined ? req.body.isActive : true,
    createdBy: req.user._id,
  });

  res.status(201).json({ success: true, data: user.toJSON() });
});

export const updateUserByAdmin = asyncHandler(async (req, res) => {
  const target = await User.findById(req.params.id);
  if (!target) throw ApiError.notFound('User not found');

  const isSelf = String(target._id) === String(req.user._id);
  if (isSelf && req.body.isActive === false) {
    throw ApiError.badRequest('You cannot deactivate your own admin account', undefined, 'SELF_DEACTIVATE');
  }
  if (isSelf && req.body.role && req.body.role !== 'admin') {
    throw ApiError.badRequest('You cannot remove your own admin role', undefined, 'SELF_DEMOTE');
  }

  for (const field of ['firstName', 'lastName', 'phone', 'role', 'isActive', 'preferredLanguage']) {
    if (req.body[field] !== undefined) target[field] = req.body[field];
  }
  await target.save();

  res.json({ success: true, data: target.toJSON() });
});

export const deleteUserByAdmin = asyncHandler(async (req, res) => {
  if (String(req.params.id) === String(req.user._id)) {
    throw ApiError.badRequest('You cannot delete your own account');
  }
  const deleted = await User.findByIdAndDelete(req.params.id);
  if (!deleted) throw ApiError.notFound('User not found');
  res.json({ success: true, message: 'User deleted successfully' });
});
