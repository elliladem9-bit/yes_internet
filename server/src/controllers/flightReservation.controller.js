import { FlightReservation } from '../models/FlightReservation.js';
import { Payment } from '../models/Payment.js';
import {
  cancelFlightReservationByActor,
  createFlightReservation,
  updateFlightReservationStatus,
} from '../services/flight.service.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { escapeRegex } from '../utils/localize.js';
import { buildPaginationMeta, parsePagination } from '../utils/pagination.js';

const attachPayments = async (items) => {
  const ids = items.map((r) => r._id);
  const payments = ids.length
    ? await Payment.find({ referenceType: 'FlightReservation', referenceId: { $in: ids } })
        .sort({ createdAt: -1 })
        .lean()
    : [];
  const paymentMap = new Map();
  for (const p of payments) {
    const key = String(p.referenceId);
    if (!paymentMap.has(key)) paymentMap.set(key, p);
  }
  return items.map((r) => ({ ...r, latestPayment: paymentMap.get(String(r._id)) || null }));
};

export const createFlightReservationHandler = asyncHandler(async (req, res) => {
  const result = await createFlightReservation({ actor: req.user, payload: req.body });
  res.status(result.duplicate ? 200 : 201).json({ success: true, data: result });
});

export const getMyFlightReservations = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query, { page: 1, limit: 20, maxLimit: 100 });
  const filter = { userId: req.user._id };
  if (req.query.status) filter.status = req.query.status;

  const [items, total] = await Promise.all([
    FlightReservation.find(filter)
      .populate({ path: 'flightId', populate: { path: 'airlineId' } })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    FlightReservation.countDocuments(filter),
  ]);

  res.json({
    success: true,
    data: await attachPayments(items),
    pagination: buildPaginationMeta({ page, limit, total }),
  });
});

export const listAllFlightReservations = asyncHandler(async (req, res) => {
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
    FlightReservation.find(filter)
      .populate({ path: 'flightId', populate: { path: 'airlineId' } })
      .populate('userId', 'firstName lastName email phone role')
      .populate('handledBy', 'firstName lastName role')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    FlightReservation.countDocuments(filter),
  ]);

  res.json({
    success: true,
    data: await attachPayments(items),
    pagination: buildPaginationMeta({ page, limit, total }),
  });
});

export const getFlightReservationById = asyncHandler(async (req, res) => {
  const reservation = await FlightReservation.findById(req.params.id)
    .populate({ path: 'flightId', populate: { path: 'airlineId' } })
    .populate('userId', 'firstName lastName email phone role')
    .populate('handledBy', 'firstName lastName role')
    .lean();
  if (!reservation) throw ApiError.notFound('Flight reservation not found');

  const isStaff = ['agent', 'admin'].includes(req.user.role);
  const isOwner = String(reservation.userId?._id || reservation.userId) === String(req.user._id);
  if (!isOwner && !isStaff) throw ApiError.forbidden('You cannot access this reservation');

  const payments = await Payment.find({
    referenceType: 'FlightReservation',
    referenceId: reservation._id,
  })
    .sort({ createdAt: -1 })
    .lean();

  res.json({ success: true, data: { reservation, payments } });
});

export const updateFlightReservationStatusHandler = asyncHandler(async (req, res) => {
  const reservation = await updateFlightReservationStatus({
    reservationId: req.params.id,
    nextStatus: req.body.status,
    actor: req.user,
    cancelReason: req.body.cancelReason,
  });
  res.json({ success: true, data: reservation });
});

export const cancelFlightReservationHandler = asyncHandler(async (req, res) => {
  const reservation = await cancelFlightReservationByActor({
    reservationId: req.params.id,
    actor: req.user,
    cancelReason: req.body.cancelReason,
  });
  res.json({ success: true, data: reservation });
});
