import crypto from 'crypto';
import { env } from '../config/env.js';
import { Airline } from '../models/Airline.js';
import { Flight } from '../models/Flight.js';
import { FlightReservation } from '../models/FlightReservation.js';
import { Payment } from '../models/Payment.js';
import { User } from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';
import { escapeRegex } from '../utils/localize.js';
import { generateTransactionRef } from './booking.service.js';
import { HOTEL_RESERVATION_TRANSITIONS } from './hotel.service.js';

export const FLIGHT_RESERVATION_TRANSITIONS = HOTEL_RESERVATION_TRANSITIONS;

export const isLiveFlightProviderConfigured = () => Boolean(env.FLIGHT_API_KEY && env.FLIGHT_API_URL);

export const generateFlightReservationRef = () => {
  const year = new Date().getUTCFullYear();
  return `FLT-${year}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
};

const startOfUTCDay = (date) => {
  const d = new Date(date);
  d.setUTCHours(0, 0, 0, 0);
  return d;
};

const codeOrCityRegex = (value) => {
  const escaped = escapeRegex(value);
  return {
    $or: [
      { originCode: new RegExp(`^${escaped}$`, 'i') },
      { 'originCity.fr': new RegExp(escaped, 'i') },
      { 'originCity.en': new RegExp(escaped, 'i') },
      { 'originCity.ar': new RegExp(escaped, 'i') },
    ],
  };
};

const destinationRegex = (value) => {
  const escaped = escapeRegex(value);
  return {
    $or: [
      { destinationCode: new RegExp(`^${escaped}$`, 'i') },
      { 'destinationCity.fr': new RegExp(escaped, 'i') },
      { 'destinationCity.en': new RegExp(escaped, 'i') },
      { 'destinationCity.ar': new RegExp(escaped, 'i') },
    ],
  };
};

const searchOneWay = async (query, { origin, destination, date, passengers, cabinClass, includeInactive = false }) => {
  const filter = includeInactive
    ? { availableSeats: { $gte: 0 } }
    : { isActive: true, availableSeats: { $gte: passengers } };

  const routeClauses = [];
  if (origin) routeClauses.push(codeOrCityRegex(origin));
  if (destination) routeClauses.push(destinationRegex(destination));
  if (routeClauses.length === 1) Object.assign(filter, routeClauses[0]);
  if (routeClauses.length > 1) filter.$and = routeClauses;
  if (date) {
    const dt = new Date(date);
    if (!Number.isNaN(dt.getTime())) {
      const from = startOfUTCDay(dt);
      const to = new Date(from.getTime() + 86400000);
      filter.departureTime = { $gte: from, $lt: to };
    }
  }
  if (cabinClass) filter.cabinClass = cabinClass;
  if (query.airlineId) filter.airlineId = query.airlineId;
  if (query.maxStops !== undefined && query.maxStops !== '') {
    filter.stops = { $lte: Number(query.maxStops) };
  }
  if (query.minPrice || query.maxPrice) {
    filter.price = {};
    if (query.minPrice) filter.price.$gte = Number(query.minPrice);
    if (query.maxPrice) filter.price.$lte = Number(query.maxPrice);
  }

  const sortOptions = {
    price_asc: { price: 1, departureTime: 1 },
    price_desc: { price: -1 },
    duration_asc: { durationMinutes: 1, price: 1 },
    departure_asc: { departureTime: 1 },
    arrival_asc: { arrivalTime: 1 },
  };
  const sort = sortOptions[query.sort] || sortOptions.price_asc;

  const maxLimit = Math.min(1000, Math.max(1, parseInt(query.limit, 10) || 60));
  const flights = await Flight.find(filter)
    .populate('airlineId')
    .sort(sort)
    .limit(maxLimit)
    .lean();

  const total = await Flight.countDocuments(filter);
  return { flights, total };
};

export const searchFlights = async (query = {}, options = {}) => {
  const includeInactive = Boolean(options.includeInactive);
  const passengers = Math.max(1, Math.min(9, parseInt(query.passengers, 10) || 1));
  const requestedCabin = ['economy', 'business', 'first'].includes(query.cabinClass)
    ? query.cabinClass
    : null;
  const cabinClass = requestedCabin || (includeInactive ? null : 'economy');
  const liveConfigured = isLiveFlightProviderConfigured();

  const outboundRes = await searchOneWay(query, {
    origin: query.origin,
    destination: query.destination,
    date: query.departureDate,
    passengers,
    cabinClass,
    includeInactive,
  });

  let returnFlights = [];
  let returnTotal = 0;
  if (query.returnDate && query.origin && query.destination) {
    const retRes = await searchOneWay(query, {
      origin: query.destination,
      destination: query.origin,
      date: query.returnDate,
      passengers,
      cabinClass,
      includeInactive,
    });
    returnFlights = retRes.flights;
    returnTotal = retRes.total;
  }

  return {
    outbound: outboundRes.flights,
    returnFlights,
    totals: { outbound: outboundRes.total, return: returnTotal },
    search: {
      origin: query.origin || null,
      destination: query.destination || null,
      departureDate: query.departureDate || null,
      returnDate: query.returnDate || null,
      passengers,
      cabinClass,
      roundTrip: Boolean(query.returnDate),
    },
    meta: {
      demoMode: true,
      liveProviderConfigured: liveConfigured,
      providerNotice: liveConfigured
        ? 'Aucune connexion a la compagnie activee pour cette recherche : resultats en mode demonstration.'
        : 'Mode demonstration : horaires, compagnies et tarifs indicatifs stockes dans la base. Aucune disponibilite reelle en direct.',
    },
  };
};

export const getFlightOptions = async () => {
  const flights = await Flight.find({ isActive: true })
    .populate('airlineId', 'name iataCode logo rating')
    .lean();

  const originMap = new Map();
  const destMap = new Map();
  const airlines = new Map();
  let minDate = null;
  let maxDate = null;
  const dateSet = new Set();

  for (const f of flights) {
    originMap.set(f.originCode, {
      code: f.originCode,
      city: f.originCity,
      airport: f.originAirport,
      country: f.originCountry,
    });
    destMap.set(f.destinationCode, {
      code: f.destinationCode,
      city: f.destinationCity,
      airport: f.destinationAirport,
      country: f.destinationCountry,
    });
    if (f.airlineId?._id) airlines.set(String(f.airlineId._id), f.airlineId);
    if (!minDate || f.departureTime < minDate) minDate = f.departureTime;
    if (!maxDate || f.departureTime > maxDate) maxDate = f.departureTime;
    dateSet.add(new Date(f.departureTime).toISOString().slice(0, 10));
  }

  return {
    origins: Array.from(originMap.values()).sort((a, b) =>
      String(a.city?.fr || a.code).localeCompare(String(b.city?.fr || b.code))
    ),
    destinations: Array.from(destMap.values()).sort((a, b) =>
      String(a.city?.fr || a.code).localeCompare(String(b.city?.fr || b.code))
    ),
    airlines: Array.from(airlines.values()),
    cabinClasses: ['economy', 'business', 'first'],
    dateRange: { min: minDate, max: maxDate },
    availableDates: Array.from(dateSet).sort(),
    demoMode: true,
  };
};

const restoreSeatsAtomically = async (reservation) => {
  const locked = await FlightReservation.findOneAndUpdate(
    { _id: reservation._id, seatsRestored: false },
    { $set: { seatsRestored: true } },
    { new: true }
  );
  if (locked) {
    await Flight.findByIdAndUpdate(reservation.flightId, {
      $inc: { availableSeats: reservation.passengers },
    });
  }
};

export const createFlightReservation = async ({ actor, payload }) => {
  const isStaff = actor.role === 'agent' || actor.role === 'admin';
  let targetUser = actor;
  if (payload.clientUserId) {
    if (!isStaff) throw ApiError.forbidden('Only agents or admins can book for another user');
    const client = await User.findById(payload.clientUserId);
    if (!client) throw ApiError.notFound('Target client user not found');
    targetUser = client;
  }

  if (payload.idempotencyKey) {
    const existing = await FlightReservation.findOne({
      userId: targetUser._id,
      idempotencyKey: payload.idempotencyKey,
    });
    if (existing) return { reservation: existing, duplicate: true };
  }

  const flight = await Flight.findById(payload.flightId).populate('airlineId');
  if (!flight || !flight.isActive) throw ApiError.notFound('Flight not found');
  if (flight.departureTime <= new Date()) {
    throw ApiError.badRequest('This flight is no longer available for booking', undefined, 'FLIGHT_DEPARTED');
  }
  if (payload.cabinClass && payload.cabinClass !== flight.cabinClass) {
    throw ApiError.badRequest('Selected cabin class is not available for this flight', undefined, 'CABIN_MISMATCH');
  }

  const reservedFlight = await Flight.findOneAndUpdate(
    { _id: flight._id, isActive: true, availableSeats: { $gte: payload.passengers } },
    { $inc: { availableSeats: -payload.passengers } },
    { new: true }
  );
  if (!reservedFlight) {
    throw ApiError.conflict(
      `Not enough seats available. Remaining seats: ${flight.availableSeats}`,
      'INSUFFICIENT_SEATS'
    );
  }

  const unitPrice = reservedFlight.price;
  const totalPrice = Number((unitPrice * payload.passengers).toFixed(2));
  const contactInfo = payload.contactInfo || {
    fullName: `${targetUser.firstName} ${targetUser.lastName}`.trim(),
    email: targetUser.email,
    phone: targetUser.phone || '',
  };

  let reservation;
  try {
    reservation = await FlightReservation.create({
      reservationRef: generateFlightReservationRef(),
      userId: targetUser._id,
      flightId: flight._id,
      passengers: payload.passengers,
      cabinClass: reservedFlight.cabinClass,
      passengerNames: payload.passengerNames || [],
      unitPrice,
      totalPrice,
      currency: reservedFlight.currency || 'TND',
      status: 'pending',
      contactInfo,
      specialRequests: payload.specialRequests || '',
      idempotencyKey: payload.idempotencyKey || null,
      seatsRestored: false,
      createdByAgent: isStaff && String(targetUser._id) !== String(actor._id) ? actor._id : null,
      handledBy: isStaff ? actor._id : null,
    });

    const payment = await Payment.create({
      bookingId: null,
      referenceType: 'FlightReservation',
      referenceId: reservation._id,
      userId: targetUser._id,
      amount: totalPrice,
      currency: reservation.currency,
      method: payload.paymentMethod || 'card_simulated',
      provider: 'simulated',
      status: 'pending',
      transactionRef: generateTransactionRef(),
      notes: 'Simulated payment record created with flight reservation (demo flight).',
    });

    const populated = await FlightReservation.findById(reservation._id)
      .populate({ path: 'flightId', populate: { path: 'airlineId' } })
      .populate('userId', 'firstName lastName email phone role');

    return { reservation: populated, payment, remainingSeats: reservedFlight.availableSeats };
  } catch (err) {
    await Flight.findByIdAndUpdate(reservedFlight._id, {
      $inc: { availableSeats: payload.passengers },
    });
    if (reservation?._id) {
      await FlightReservation.findByIdAndDelete(reservation._id).catch(() => {});
      await Payment.deleteMany({ referenceType: 'FlightReservation', referenceId: reservation._id }).catch(() => {});
    }
    throw err;
  }
};

export const updateFlightReservationStatus = async ({
  reservationId,
  nextStatus,
  actor,
  cancelReason,
}) => {
  const reservation = await FlightReservation.findById(reservationId);
  if (!reservation) throw ApiError.notFound('Flight reservation not found');

  const allowed = FLIGHT_RESERVATION_TRANSITIONS[reservation.status] || [];
  if (reservation.status !== nextStatus && !allowed.includes(nextStatus)) {
    throw ApiError.badRequest(
      `Invalid reservation status transition from "${reservation.status}" to "${nextStatus}"`,
      undefined,
      'INVALID_TRANSITION'
    );
  }

  reservation.status = nextStatus;
  reservation.handledBy = actor._id;
  if (cancelReason !== undefined) reservation.cancelReason = cancelReason;
  if (nextStatus === 'cancelled' || nextStatus === 'rejected') reservation.cancelledAt = new Date();
  await reservation.save();

  if (nextStatus === 'cancelled' || nextStatus === 'rejected') {
    await restoreSeatsAtomically(reservation);
    const payments = await Payment.find({ referenceType: 'FlightReservation', referenceId: reservation._id });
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

  return FlightReservation.findById(reservation._id)
    .populate({ path: 'flightId', populate: { path: 'airlineId' } })
    .populate('userId', 'firstName lastName email phone role')
    .populate('handledBy', 'firstName lastName role');
};

export const cancelFlightReservationByActor = async ({ reservationId, actor, cancelReason = '' }) => {
  const reservation = await FlightReservation.findById(reservationId);
  if (!reservation) throw ApiError.notFound('Flight reservation not found');
  const isStaff = actor.role === 'agent' || actor.role === 'admin';
  const isOwner = String(reservation.userId) === String(actor._id);
  if (!isOwner && !isStaff) throw ApiError.forbidden('You can only cancel your own reservations');
  if (!['pending', 'confirmed'].includes(reservation.status)) {
    throw ApiError.badRequest(
      `Reservations with status "${reservation.status}" cannot be cancelled`,
      undefined,
      'CANNOT_CANCEL'
    );
  }
  const flight = await Flight.findById(reservation.flightId);
  if (!isStaff && flight && flight.departureTime <= new Date()) {
    throw ApiError.badRequest('This flight has already departed', undefined, 'FLIGHT_DEPARTED');
  }

  return updateFlightReservationStatus({
    reservationId: reservation._id,
    nextStatus: 'cancelled',
    actor,
    cancelReason,
  });
};
