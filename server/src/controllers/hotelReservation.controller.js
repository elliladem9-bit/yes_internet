import { HotelReservation } from '../models/HotelReservation.js';
import { Payment } from '../models/Payment.js';
import {
  cancelHotelReservationByActor,
  createHotelReservation,
  updateHotelReservationStatus,
} from '../services/hotel.service.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { escapeRegex } from '../utils/localize.js';
import { buildPaginationMeta, parsePagination } from '../utils/pagination.js';

const attachment = (payment) => payment || null;

export const createHotelReservationHandler = asyncHandler(async (req, res) => {
  const result = await createHotelReservation({ actor: req.user, payload: req.body });
  res.status(result.duplicate ? 200 : 201).json({ success: true, data: result });
});

export const getMyHotelReservations = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query, { page: 1, limit: 20, maxLimit: 100 });
  const filter = { userId: req.user._id };
  if (req.query.status) filter.status = req.query.status;

  const [items, total] = await Promise.all([
    HotelReservation.find(filter)
      .populate({ path: 'hotelId', populate: { path: 'destinationId', select: 'name country slug coverImage' } })
      .populate('roomId')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    HotelReservation.countDocuments(filter),
  ]);

  const ids = items.map((r) => r._id);
  const payments = ids.length
    ? await Payment.find({ referenceType: 'HotelReservation', referenceId: { $in: ids } })
        .sort({ createdAt: -1 })
        .lean()
    : [];
  const paymentMap = new Map();
  for (const p of payments) {
    const key = String(p.referenceId);
    if (!paymentMap.has(key)) paymentMap.set(key, p);
  }

  res.json({
    success: true,
    data: items.map((r) => ({ ...r, latestPayment: attachment(paymentMap.get(String(r._id))) })),
    pagination: buildPaginationMeta({ page, limit, total }),
  });
});

export const listAllHotelReservations = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query, { page: 1, limit: 20, maxLimit: 100 });
  const filter = {};
  if (req.query.status) filter.status = req.query.status;
  if (req.query.search) {
    const regex = new RegExp(escapeRegex(req.query.search), 'i');
    filter.$or = [
      { reservationRef: regex },
      { 'contactInfo.fullName': regex },
      { 'contactInfo.email': regex },
    ];
  }

  const [items, total] = await Promise.all([
    HotelReservation.find(filter)
      .populate({ path: 'hotelId', populate: { path: 'destinationId', select: 'name country slug' } })
      .populate('roomId')
      .populate('userId', 'firstName lastName email phone role')
      .populate('handledBy', 'firstName lastName role')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    HotelReservation.countDocuments(filter),
  ]);

  const ids = items.map((r) => r._id);
  const payments = ids.length
    ? await Payment.find({ referenceType: 'HotelReservation', referenceId: { $in: ids } })
        .sort({ createdAt: -1 })
        .lean()
    : [];
  const paymentMap = new Map();
  for (const p of payments) {
    const key = String(p.referenceId);
    if (!paymentMap.has(key)) paymentMap.set(key, p);
  }

  res.json({
    success: true,
    data: items.map((r) => ({ ...r, latestPayment: attachment(paymentMap.get(String(r._id))) })),
    pagination: buildPaginationMeta({ page, limit, total }),
  });
});

export const getHotelReservationById = asyncHandler(async (req, res) => {
  const reservation = await HotelReservation.findById(req.params.id)
    .populate({ path: 'hotelId', populate: { path: 'destinationId' } })
    .populate('roomId')
    .populate('userId', 'firstName lastName email phone role')
    .populate('handledBy', 'firstName lastName role')
    .lean();
  if (!reservation) throw ApiError.notFound('Hotel reservation not found');

  const isStaff = ['agent', 'admin'].includes(req.user.role);
  const isOwner = String(reservation.userId?._id || reservation.userId) === String(req.user._id);
  if (!isOwner && !isStaff) throw ApiError.forbidden('You cannot access this reservation');

  const payments = await Payment.find({
    referenceType: 'HotelReservation',
    referenceId: reservation._id,
  })
    .sort({ createdAt: -1 })
    .lean();

  res.json({ success: true, data: { reservation, payments } });
});

export const updateHotelReservationStatusHandler = asyncHandler(async (req, res) => {
  const reservation = await updateHotelReservationStatus({
    reservationId: req.params.id,
    nextStatus: req.body.status,
    actor: req.user,
    cancelReason: req.body.cancelReason,
  });
  res.json({ success: true, data: reservation });
});

export const cancelHotelReservationHandler = asyncHandler(async (req, res) => {
  const reservation = await cancelHotelReservationByActor({
    reservationId: req.params.id,
    actor: req.user,
    cancelReason: req.body.cancelReason,
  });
  res.json({ success: true, data: reservation });
});
