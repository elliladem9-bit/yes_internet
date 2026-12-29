import { Booking } from '../models/Booking.js';
import { Flight } from '../models/Flight.js';
import { FlightReservation } from '../models/FlightReservation.js';
import { Hotel } from '../models/Hotel.js';
import { HotelReservation } from '../models/HotelReservation.js';
import { Payment } from '../models/Payment.js';
import {
  executeSimulatedPayment,
  executeSimulatedReservationPayment,
  updatePaymentStatusByStaff,
} from '../services/payment.service.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { getLocalizedText } from '../utils/localize.js';
import { buildPaginationMeta, parsePagination } from '../utils/pagination.js';

const enrichPayments = async (payments, lang = 'fr') => {
  const hotelResIds = payments.filter((p) => p.referenceType === 'HotelReservation').map((p) => p.referenceId);
  const flightResIds = payments.filter((p) => p.referenceType === 'FlightReservation').map((p) => p.referenceId);

  const [hotelRes, flightRes] = await Promise.all([
    hotelResIds.length ? HotelReservation.find({ _id: { $in: hotelResIds } }).populate('hotelId').lean() : [],
    flightResIds.length
      ? FlightReservation.find({ _id: { $in: flightResIds } }).populate({ path: 'flightId', populate: { path: 'airlineId' } }).lean()
      : [],
  ]);

  const hotelMap = new Map(hotelRes.map((r) => [String(r._id), r]));
  const flightMap = new Map(flightRes.map((r) => [String(r._id), r]));

  return payments.map((p) => {
    let reference = null;
    if (p.referenceType === 'HotelReservation') {
      const res = hotelMap.get(String(p.referenceId));
      if (res) {
        reference = {
          type: 'HotelReservation',
          ref: res.reservationRef,
          title: res.hotelId ? getLocalizedText(res.hotelId.name, lang) : 'Hotel',
          subtitle: `${res.nights} night(s)`,
          checkIn: res.checkIn,
          checkOut: res.checkOut,
        };
      }
    } else if (p.referenceType === 'FlightReservation') {
      const res = flightMap.get(String(p.referenceId));
      if (res?.flightId) {
        const f = res.flightId;
        reference = {
          type: 'FlightReservation',
          ref: res.reservationRef,
          title: `${f.originCode} -> ${f.destinationCode}`,
          subtitle: `${f.airlineId?.name || ''} ${f.flightNumber}`.trim(),
          departureTime: f.departureTime,
        };
      }
    } else if (p.bookingId) {
      reference = {
        type: 'Booking',
        ref: p.bookingId.bookingRef || '',
        title: p.bookingId.offerId ? getLocalizedText(p.bookingId.offerId.title, lang) : 'Travel package',
      };
    }
    return { ...p, reference };
  });
};

export const getMyPayments = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query, { page: 1, limit: 20, maxLimit: 100 });
  const filter = { userId: req.user._id };
  if (req.query.status) filter.status = req.query.status;

  const [payments, total] = await Promise.all([
    Payment.find(filter)
      .populate({
        path: 'bookingId',
        select: 'bookingRef status travelers totalPrice currency requestedDepartureDate offerId',
        populate: { path: 'offerId', select: 'title slug currency' },
      })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Payment.countDocuments(filter),
  ]);

  res.json({
    success: true,
    data: await enrichPayments(payments, req.query.language || 'fr'),
    pagination: buildPaginationMeta({ page, limit, total }),
  });
});

export const listAllPayments = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query, { page: 1, limit: 25, maxLimit: 100 });
  const filter = {};
  if (req.query.status) filter.status = req.query.status;
  if (req.query.method) filter.method = req.query.method;

  const [payments, total] = await Promise.all([
    Payment.find(filter)
      .populate({
        path: 'bookingId',
        select: 'bookingRef status travelers totalPrice offerId',
        populate: { path: 'offerId', select: 'title slug' },
      })
      .populate('userId', 'firstName lastName email')
      .populate('confirmedBy', 'firstName lastName role')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Payment.countDocuments(filter),
  ]);

  res.json({
    success: true,
    data: await enrichPayments(payments, req.query.language || 'fr'),
    pagination: buildPaginationMeta({ page, limit, total }),
  });
});

export const simulatePaymentHandler = asyncHandler(async (req, res) => {
  const { bookingId, referenceType, referenceId, method, notes } = req.body;
  const result = bookingId
    ? await executeSimulatedPayment({ bookingId, method, notes, actor: req.user })
    : await executeSimulatedReservationPayment({
        referenceType,
        referenceId,
        method,
        notes,
        actor: req.user,
      });

  res.json({ success: true, data: result });
});

export const updatePaymentStatusHandler = asyncHandler(async (req, res) => {
  const payment = await updatePaymentStatusByStaff({
    paymentId: req.params.id,
    status: req.body.status,
    notes: req.body.notes,
    actor: req.user,
  });

  res.json({ success: true, data: payment });
});
