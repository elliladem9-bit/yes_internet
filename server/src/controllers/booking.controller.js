import { Booking } from '../models/Booking.js';
import { Payment } from '../models/Payment.js';
import {
  cancelBookingByActor,
  createBooking,
  updateBookingStatus,
} from '../services/booking.service.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { escapeRegex } from '../utils/localize.js';
import { buildPaginationMeta, parsePagination } from '../utils/pagination.js';

export const createBookingHandler = asyncHandler(async (req, res) => {
  const result = await createBooking({ actor: req.user, payload: req.body });
  res.status(201).json({
    success: true,
    data: result,
  });
});

export const getMyBookings = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query, { page: 1, limit: 20, maxLimit: 100 });
  const filter = { userId: req.user._id };
  if (req.query.status) filter.status = req.query.status;

  const [bookings, total] = await Promise.all([
    Booking.find(filter)
      .populate({ path: 'offerId', populate: { path: 'destinationId', select: 'name country coverImage slug' } })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Booking.countDocuments(filter),
  ]);

  const bookingIds = bookings.map((b) => b._id);
  const payments = await Payment.find({ bookingId: { $in: bookingIds } }).sort({ createdAt: -1 }).lean();
  const paymentMap = new Map();
  for (const p of payments) {
    const key = String(p.bookingId);
    if (!paymentMap.has(key)) paymentMap.set(key, p);
  }

  const enriched = bookings.map((b) => ({
    ...b,
    latestPayment: paymentMap.get(String(b._id)) || null,
  }));

  res.json({
    success: true,
    data: enriched,
    pagination: buildPaginationMeta({ page, limit, total }),
  });
});

export const listAllBookings = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query, { page: 1, limit: 20, maxLimit: 100 });
  const filter = {};
  if (req.query.status) filter.status = req.query.status;
  if (req.query.search) {
    const regex = new RegExp(escapeRegex(req.query.search), 'i');
    filter.$or = [
      { bookingRef: regex },
      { 'contactInfo.fullName': regex },
      { 'contactInfo.email': regex },
    ];
  }

  const [bookings, total] = await Promise.all([
    Booking.find(filter)
      .populate({ path: 'offerId', populate: { path: 'destinationId', select: 'name country slug' } })
      .populate('userId', 'firstName lastName email phone role')
      .populate('handledBy', 'firstName lastName role')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Booking.countDocuments(filter),
  ]);

  const bookingIds = bookings.map((b) => b._id);
  const payments = await Payment.find({ bookingId: { $in: bookingIds } }).sort({ createdAt: -1 }).lean();
  const paymentMap = new Map();
  for (const p of payments) {
    const key = String(p.bookingId);
    if (!paymentMap.has(key)) paymentMap.set(key, p);
  }

  const enriched = bookings.map((b) => ({
    ...b,
    latestPayment: paymentMap.get(String(b._id)) || null,
  }));

  res.json({
    success: true,
    data: enriched,
    pagination: buildPaginationMeta({ page, limit, total }),
  });
});

export const getBookingById = asyncHandler(async (req, res) => {
  const booking = await Booking.findById(req.params.id)
    .populate({ path: 'offerId', populate: { path: 'destinationId' } })
    .populate('userId', 'firstName lastName email phone role')
    .populate('handledBy', 'firstName lastName role')
    .lean();

  if (!booking) throw ApiError.notFound('Booking not found');

  const isStaff = req.user.role === 'agent' || req.user.role === 'admin';
  const isOwner = String(booking.userId?._id || booking.userId) === String(req.user._id);
  if (!isOwner && !isStaff) {
    throw ApiError.forbidden('You cannot access this booking');
  }

  const payments = await Payment.find({ bookingId: booking._id }).sort({ createdAt: -1 }).lean();

  res.json({
    success: true,
    data: { booking, payments },
  });
});

export const updateBookingStatusHandler = asyncHandler(async (req, res) => {
  const booking = await updateBookingStatus({
    bookingId: req.params.id,
    nextStatus: req.body.status,
    actor: req.user,
    agentNotes: req.body.agentNotes,
    cancelReason: req.body.cancelReason,
  });

  res.json({ success: true, data: booking });
});

export const cancelBookingHandler = asyncHandler(async (req, res) => {
  const booking = await cancelBookingByActor({
    bookingId: req.params.id,
    actor: req.user,
    cancelReason: req.body.cancelReason,
  });

  res.json({ success: true, data: booking });
});
