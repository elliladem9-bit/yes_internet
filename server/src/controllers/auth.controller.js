import { User } from '../models/User.js';
import { changeUserPassword, loginUser, registerClient } from '../services/auth.service.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const register = asyncHandler(async (req, res) => {
  const { user, token } = await registerClient(req.body);
  res.status(201).json({
    success: true,
    data: { user, token },
  });
});

export const login = asyncHandler(async (req, res) => {
  const { user, token } = await loginUser(req.body);
  res.json({
    success: true,
    data: { user, token },
  });
});

export const getMe = asyncHandler(async (req, res) => {
  res.json({
    success: true,
    data: { user: req.user.toJSON() },
  });
});

export const updateMe = asyncHandler(async (req, res) => {
  const updates = {};
  for (const field of ['firstName', 'lastName', 'phone', 'preferredLanguage']) {
    if (req.body[field] !== undefined) updates[field] = req.body[field];
  }
  const user = await User.findByIdAndUpdate(req.user._id, { $set: updates }, { new: true });
  res.json({
    success: true,
    data: { user: user.toJSON() },
  });
});

export const changePassword = asyncHandler(async (req, res) => {
  await changeUserPassword({
    userId: req.user._id,
    currentPassword: req.body.currentPassword,
    newPassword: req.body.newPassword,
  });
  res.json({
    success: true,
    message: 'Password updated successfully',
  });
});
