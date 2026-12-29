import crypto from 'crypto';
import { Booking } from '../models/Booking.js';
import { Offer } from '../models/Offer.js';
import { Payment } from '../models/Payment.js';
import { User } from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';

export const ALLOWED_STATUS_TRANSITIONS = {
  pending: ['confirmed', 'rejected', 'cancelled'],
  confirmed: ['completed', 'cancelled'],
  rejected: [],
  cancelled: [],
  completed: [],
};

export const generateBookingRef = () => {
  const year = new Date().getUTCFullYear();
  const suffix = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `YES-${year}-${suffix}`;
};

export const generateTransactionRef = () => {
  const suffix = crypto.randomBytes(4).toString('hex').toUpperCase();
  return `SIM-${Date.now().toString(36).toUpperCase()}-${suffix}`;
};

const restoreSeatsAtomically = async (booking) => {
  const locked = await Booking.findOneAndUpdate(
    { _id: booking._id, seatRestored: false },
    { $set: { seatRestored: true } },
    { new: true }
  );

  if (locked) {
    await Offer.findByIdAndUpdate(booking.offerId, {
      $inc: { availableSeats: booking.travelers },
    });
  }
};

/**
 * Concurrency-safe booking creation using atomic conditional seat decrement.
 * Works on standalone MongoDB without requiring a replica set.
 */
export const createBooking = async ({ actor, payload }) => {
  const isStaff = actor.role === 'agent' || actor.role === 'admin';
  let targetUser = actor;

  if (payload.clientUserId) {
    if (!isStaff) {
      throw ApiError.forbidden('Only agents or admins can create bookings for another user');
    }
    const client = await User.findById(payload.clientUserId);
    if (!client) throw ApiError.notFound('Target client user not found');
    targetUser = client;
  }

  // First check offer existence and dates
  const existingOffer = await Offer.findById(payload.offerId);
  if (!existingOffer) {
    throw ApiError.notFound('Travel offer not found');
  }
  if (!existingOffer.isActive) {
    throw ApiError.badRequest('This travel offer is no longer active', undefined, 'OFFER_INACTIVE');
  }

  const requestedDate = payload.requestedDepartureDate
    ? new Date(payload.requestedDepartureDate)
    : existingOffer.departureDate;

  if (Number.isNaN(requestedDate.getTime())) {
    throw ApiError.badRequest('Invalid departure date', undefined, 'INVALID_DATE');
  }

  const startOfToday = new Date();
  startOfToday.setUTCHours(0, 0, 0, 0);
  if (requestedDate < startOfToday) {
    throw ApiError.badRequest('Departure date cannot be in the past', undefined, 'PAST_DATE');
  }

  // Atomically reserve seats ONLY if sufficient seats remain
  const reservedOffer = await Offer.findOneAndUpdate(
    {
      _id: existingOffer._id,
      isActive: true,
      availableSeats: { $gte: payload.travelers },
    },
    {
      $inc: { availableSeats: -payload.travelers },
    },
    { new: true }
  );

  if (!reservedOffer) {
    throw ApiError.conflict(
      `Not enough seats available. Remaining seats: ${existingOffer.availableSeats}`,
      'INSUFFICIENT_SEATS'
    );
  }

  const unitPrice = reservedOffer.pricePerPerson;
  const totalPrice = Number((unitPrice * payload.travelers).toFixed(2));
  const contactInfo = payload.contactInfo || {
    fullName: `${targetUser.firstName} ${targetUser.lastName}`.trim(),
    email: targetUser.email,
    phone: targetUser.phone || '',
  };

  let booking;
  try {
    booking = await Booking.create({
      bookingRef: generateBookingRef(),
      userId: targetUser._id,
      offerId: reservedOffer._id,
      travelers: payload.travelers,
      requestedDepartureDate: requestedDate,
      unitPrice,
      totalPrice,
      currency: reservedOffer.currency,
      status: 'pending',
      contactInfo,
      specialRequests: payload.specialRequests || '',
      createdByAgent: isStaff && String(targetUser._id) !== String(actor._id) ? actor._id : null,
      handledBy: isStaff ? actor._id : null,
      seatRestored: false,
    });

    const payment = await Payment.create({
      bookingId: booking._id,
      userId: targetUser._id,
      amount: totalPrice,
      currency: reservedOffer.currency,
      method: payload.paymentMethod || 'card_simulated',
      provider: 'simulated',
      status: 'pending',
      transactionRef: generateTransactionRef(),
      notes: 'Simulated payment record created with booking (MVP internship mode).',
    });

    const populatedBooking = await Booking.findById(booking._id)
      .populate({ path: 'offerId', populate: { path: 'destinationId' } })
      .populate('userId', 'firstName lastName email phone role');

    return { booking: populatedBooking, payment, remainingSeats: reservedOffer.availableSeats };
  } catch (err) {
    // Roll back seat reservation on failure
    await Offer.findByIdAndUpdate(reservedOffer._id, {
      $inc: { availableSeats: payload.travelers },
    });
    if (booking?._id) {
      await Booking.findByIdAndDelete(booking._id).catch(() => {});
    }
    throw err;
  }
};

export const updateBookingStatus = async ({ bookingId, nextStatus, actor, agentNotes, cancelReason }) => {
  const booking = await Booking.findById(bookingId);
  if (!booking) {
    throw ApiError.notFound('Booking not found');
  }

  const allowed = ALLOWED_STATUS_TRANSITIONS[booking.status] || [];
  if (booking.status !== nextStatus && !allowed.includes(nextStatus)) {
    throw ApiError.badRequest(
      `Invalid booking status transition from "${booking.status}" to "${nextStatus}"`,
      undefined,
      'INVALID_TRANSITION'
    );
  }

  booking.status = nextStatus;
  booking.handledBy = actor._id;
  if (agentNotes !== undefined) booking.agentNotes = agentNotes;
  if (cancelReason !== undefined) booking.cancelReason = cancelReason;

  if (nextStatus === 'cancelled' || nextStatus === 'rejected') {
    booking.cancelledAt = new Date();
  }

  await booking.save();

  if (nextStatus === 'cancelled' || nextStatus === 'rejected') {
    await restoreSeatsAtomically(booking);

    // Sync associated payments safely
    const payments = await Payment.find({ bookingId: booking._id });
    for (const payment of payments) {
      if (payment.status === 'paid') {
        payment.status = 'refunded';
        payment.refundedAt = new Date();
        payment.confirmedBy = actor._id;
        await payment.save();
      } else if (payment.status === 'pending') {
        payment.status = 'cancelled';
        await payment.save();
      }
    }
  }

  return Booking.findById(booking._id)
    .populate({ path: 'offerId', populate: { path: 'destinationId' } })
    .populate('userId', 'firstName lastName email phone role')
    .populate('handledBy', 'firstName lastName role');
};

export const cancelBookingByActor = async ({ bookingId, actor, cancelReason = '' }) => {
  const booking = await Booking.findById(bookingId);
  if (!booking) throw ApiError.notFound('Booking not found');

  const isStaff = actor.role === 'agent' || actor.role === 'admin';
  const isOwner = String(booking.userId) === String(actor._id);

  if (!isOwner && !isStaff) {
    throw ApiError.forbidden('You can only cancel your own bookings');
  }

  if (!['pending', 'confirmed'].includes(booking.status)) {
    throw ApiError.badRequest(
      `Bookings with status "${booking.status}" cannot be cancelled`,
      undefined,
      'CANNOT_CANCEL'
    );
  }

  return updateBookingStatus({
    bookingId: booking._id,
    nextStatus: 'cancelled',
    actor,
    cancelReason,
  });
};
