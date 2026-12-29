import { Booking } from '../models/Booking.js';
import { FlightReservation } from '../models/FlightReservation.js';
import { HotelReservation } from '../models/HotelReservation.js';
import { Payment } from '../models/Payment.js';
import { ApiError } from '../utils/ApiError.js';
import { generateTransactionRef } from './booking.service.js';

export const executeSimulatedPayment = async ({ bookingId, method = 'card_simulated', notes = '', actor }) => {
  const booking = await Booking.findById(bookingId);
  if (!booking) throw ApiError.notFound('Booking not found');

  const isStaff = actor.role === 'agent' || actor.role === 'admin';
  const isOwner = String(booking.userId) === String(actor._id);
  if (!isOwner && !isStaff) {
    throw ApiError.forbidden('You cannot pay for another user’s booking');
  }

  if (['cancelled', 'rejected', 'completed'].includes(booking.status)) {
    throw ApiError.badRequest(`Cannot record payment for a "${booking.status}" booking`);
  }

  let payment = await Payment.findOne({ bookingId: booking._id }).sort({ createdAt: -1 });
  if (payment && payment.status === 'paid') {
    throw ApiError.conflict('This booking has already been paid', 'ALREADY_PAID');
  }

  if (!payment) {
    payment = new Payment({
      bookingId: booking._id,
      userId: booking.userId,
      amount: booking.totalPrice,
      currency: booking.currency,
      provider: 'simulated',
      transactionRef: generateTransactionRef(),
    });
  }

  payment.method = method;
  payment.notes = notes || 'Simulated payment recorded (no real bank charge).';

  // Instant simulated confirmation for card_simulated or staff; offline methods stay pending for client
  if (method === 'card_simulated' || isStaff) {
    payment.status = 'paid';
    payment.paidAt = new Date();
    payment.confirmedBy = isStaff ? actor._id : null;
    if (booking.status === 'pending') {
      booking.status = 'confirmed';
      await booking.save();
    }
  } else {
    payment.status = 'pending';
  }

  await payment.save();
  return { payment, booking };
};

export const updatePaymentStatusByStaff = async ({ paymentId, status, notes, actor }) => {
  const payment = await Payment.findById(paymentId);
  if (!payment) throw ApiError.notFound('Payment record not found');

  payment.status = status;
  payment.confirmedBy = actor._id;
  if (notes !== undefined) payment.notes = notes;
  if (status === 'paid' && !payment.paidAt) payment.paidAt = new Date();
  if (status === 'refunded' && !payment.refundedAt) payment.refundedAt = new Date();
  await payment.save();

  if (status === 'paid') {
    await Booking.findOneAndUpdate(
      { _id: payment.bookingId, status: 'pending' },
      { $set: { status: 'confirmed', handledBy: actor._id } }
    );
  }

  return Payment.findById(payment._id)
    .populate({ path: 'bookingId', populate: { path: 'offerId' } })
    .populate('userId', 'firstName lastName email');
};


const RESERVATION_MODELS = {
  HotelReservation,
  FlightReservation,
};

const reservationLabel = (type) => (type === 'HotelReservation' ? 'hotel reservation' : 'flight reservation');

export const executeSimulatedReservationPayment = async ({
  referenceType,
  referenceId,
  method = 'card_simulated',
  notes = '',
  actor,
}) => {
  const Model = RESERVATION_MODELS[referenceType];
  if (!Model) throw ApiError.badRequest('Unsupported reservation type', undefined, 'INVALID_REFERENCE_TYPE');

  const reservation = await Model.findById(referenceId);
  if (!reservation) throw ApiError.notFound(`The ${reservationLabel(referenceType)} was not found`);

  const isStaff = actor.role === 'agent' || actor.role === 'admin';
  const isOwner = String(reservation.userId) === String(actor._id);
  if (!isOwner && !isStaff) {
    throw ApiError.forbidden('You cannot pay for another user’s reservation');
  }
  if (['cancelled', 'rejected', 'completed'].includes(reservation.status)) {
    throw ApiError.badRequest(`Cannot record payment for a "${reservation.status}" reservation`);
  }

  let payment = await Payment.findOne({ referenceType, referenceId: reservation._id }).sort({ createdAt: -1 });
  if (payment && payment.status === 'paid') {
    throw ApiError.conflict('This reservation has already been paid', 'ALREADY_PAID');
  }

  if (!payment) {
    payment = new Payment({
      bookingId: null,
      referenceType,
      referenceId: reservation._id,
      userId: reservation.userId,
      amount: reservation.totalPrice,
      currency: reservation.currency,
      provider: 'simulated',
      transactionRef: generateTransactionRef(),
    });
  }

  payment.method = method;
  payment.notes = notes || 'Simulated payment recorded (no real bank charge).';

  if (method === 'card_simulated' || isStaff) {
    payment.status = 'paid';
    payment.paidAt = new Date();
    payment.confirmedBy = isStaff ? actor._id : null;
    if (reservation.status === 'pending') {
      reservation.status = 'confirmed';
      if (!reservation.handledBy) reservation.handledBy = actor._id;
      await reservation.save();
    }
  } else {
    payment.status = 'pending';
  }

  await payment.save();
  return { payment, reservation, referenceType, booking: null };
};
