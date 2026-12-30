import crypto from 'crypto';
import mongoose from 'mongoose';
import { Destination } from '../models/Destination.js';
import { Hotel } from '../models/Hotel.js';
import { HotelImage } from '../models/HotelImage.js';
import { HotelReservation } from '../models/HotelReservation.js';
import { HotelRoom } from '../models/HotelRoom.js';
import { Payment } from '../models/Payment.js';
import { Review } from '../models/Review.js';
import { User } from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';
import { escapeRegex } from '../utils/localize.js';
import { generateTransactionRef } from './booking.service.js';
import { serializeHotelImage } from './hotelImage.service.js';

export const HOTEL_RESERVATION_TRANSITIONS = {
  pending: ['confirmed', 'rejected', 'cancelled'],
  confirmed: ['completed', 'cancelled'],
  rejected: [],
  cancelled: [],
  completed: [],
};

export const generateHotelReservationRef = () => {
  const year = new Date().getUTCFullYear();
  return `HTL-${year}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
};

const startOfUTCDay = (date = new Date()) => {
  const d = new Date(date);
  d.setUTCHours(0, 0, 0, 0);
  return d;
};

export const computeNights = (checkIn, checkOut) => {
  const inDate = startOfUTCDay(checkIn);
  const outDate = startOfUTCDay(checkOut);
  const diff = Math.round((outDate.getTime() - inDate.getTime()) / 86400000);
  return diff;
};

export const haversineKm = (lat1, lng1, lat2, lng2) => {
  const toRad = (v) => (v * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return Math.round(2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)) * 10) / 10;
};

const parseList = (value) =>
  String(value || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

export const searchHotels = async (query = {}, options = {}) => {
  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const limit = Math.min(60, Math.max(1, parseInt(query.limit, 10) || 12));
  const skip = (page - 1) * limit;

  const filter = options.includeInactive ? {} : { isActive: true };

  if (query.featured === 'true') filter.isFeatured = true;

  if (query.destinationId) {
    filter.destinationId = query.destinationId;
  }

  if (query.city) {
    const destIds = await Destination.find({
      $or: [
        { slug: String(query.city).toLowerCase() },
        { 'name.fr': new RegExp(escapeRegex(query.city), 'i') },
        { 'name.en': new RegExp(escapeRegex(query.city), 'i') },
        { 'name.ar': new RegExp(escapeRegex(query.city), 'i') },
      ],
    }).distinct('_id');
    filter.destinationId = { $in: destIds };
  }

  if (query.search) {
    const regex = new RegExp(escapeRegex(query.search), 'i');
    const matchingDestIds = await Destination.find({
      $or: [
        { 'name.fr': regex },
        { 'name.en': regex },
        { 'name.ar': regex },
        { 'country.fr': regex },
        { 'country.en': regex },
        { 'country.ar': regex },
      ],
    }).distinct('_id');
    filter.$or = [
      { 'name.fr': regex },
      { 'name.en': regex },
      { 'name.ar': regex },
      { address: regex },
      { district: regex },
      { destinationId: { $in: matchingDestIds } },
    ];
  }

  if (query.minPrice || query.maxPrice) {
    filter.pricePerNight = {};
    if (query.minPrice) filter.pricePerNight.$gte = Number(query.minPrice);
    if (query.maxPrice) filter.pricePerNight.$lte = Number(query.maxPrice);
  }

  if (query.stars) {
    const stars = parseList(query.stars)
      .map((n) => Number(n))
      .filter((n) => Number.isInteger(n) && n >= 1 && n <= 5);
    if (stars.length) filter.starRating = { $in: stars };
  }
  if (query.minStars) {
    filter.starRating = { ...(filter.starRating || {}), $gte: Number(query.minStars) };
  }

  if (query.amenities) {
    const amenities = parseList(query.amenities);
    if (amenities.length) filter.amenities = { $all: amenities };
  }

  if (query.minRating) {
    filter.guestRating = { $gte: Number(query.minRating) };
  }

  const guests = Math.max(1, parseInt(query.guests, 10) || 1);
  const roomsNeeded = Math.max(1, parseInt(query.rooms, 10) || 1);
  const checkIn = query.checkIn ? new Date(query.checkIn) : null;
  const checkOut = query.checkOut ? new Date(query.checkOut) : null;
  const hasValidDates =
    checkIn && checkOut && !Number.isNaN(checkIn.getTime()) && !Number.isNaN(checkOut.getTime()) && checkOut > checkIn;
  const nights = hasValidDates ? computeNights(checkIn, checkOut) : null;
  const minCapacityPerRoom = Math.ceil(guests / roomsNeeded);

  const sortOptions = {
    price_asc: { pricePerNight: 1 },
    price_desc: { pricePerNight: -1 },
    rating_desc: { guestRating: -1, reviewCount: -1 },
    stars_desc: { starRating: -1, guestRating: -1 },
    featured: { isFeatured: -1, guestRating: -1 },
    newest: { createdAt: -1 },
  };
  const sort = sortOptions[query.sort] || sortOptions.featured;

  const [hotels, total] = await Promise.all([
    Hotel.find(filter)
      .populate('destinationId', 'slug name country region latitude longitude coverImage')
      .sort(sort)
      .skip(skip)
      .limit(limit)
      .lean(),
    Hotel.countDocuments(filter),
  ]);

  const hotelIds = hotels.map((h) => h._id);
  const [rooms, images] = await Promise.all([
    hotelIds.length
      ? HotelRoom.find({ hotelId: { $in: hotelIds }, isActive: true }).sort({ pricePerNight: 1 }).lean()
      : [],
    hotelIds.length
      ? HotelImage.find({ hotelId: { $in: hotelIds } }).sort({ order: 1 }).lean()
      : [],
  ]);

  const roomsByHotel = new Map();
  for (const room of rooms) {
    const key = String(room.hotelId);
    if (!roomsByHotel.has(key)) roomsByHotel.set(key, []);
    roomsByHotel.get(key).push(room);
  }
  const imagesByHotel = new Map();
  for (const img of images) {
    const key = String(img.hotelId);
    if (!imagesByHotel.has(key)) imagesByHotel.set(key, []);
    imagesByHotel.get(key).push(img);
  }

  let items = hotels.map((hotel) => {
    const hotelRooms = roomsByHotel.get(String(hotel._id)) || [];
    const matchingRooms = hotelRooms.filter(
      (r) => r.capacity >= minCapacityPerRoom && r.availableRooms >= roomsNeeded
    );
    const availableRoomOptions = hasValidDates ? matchingRooms : hotelRooms;
    const lowestAvailable = availableRoomOptions[0] || null;
    const hotelImages = imagesByHotel.get(String(hotel._id)) || [];

    return {
      ...hotel,
      images: hotelImages,
      roomsCount: hotelRooms.length,
      availableForStay: availableRoomOptions.some((r) => r.availableRooms >= roomsNeeded),
      lowestAvailablePrice: lowestAvailable ? lowestAvailable.pricePerNight : hotel.pricePerNight,
      cheapestAvailableRoomId: lowestAvailable ? lowestAvailable._id : null,
      nights,
      estimatedTotal:
        hasValidDates && lowestAvailable
          ? Number((lowestAvailable.pricePerNight * nights * roomsNeeded).toFixed(2))
          : null,
    };
  });

  if (query.availableOnly === 'true' || hasValidDates || query.guests || query.rooms) {
    items = items.filter((h) => h.availableForStay);
  }

  if (query.sort === 'price_asc' && hasValidDates) {
    items.sort((a, b) => a.lowestAvailablePrice - b.lowestAvailablePrice);
  } else if (query.sort === 'price_desc' && hasValidDates) {
    items.sort((a, b) => b.lowestAvailablePrice - a.lowestAvailablePrice);
  }

  return {
    items,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
      hasNext: page * limit < total,
      hasPrev: page > 1,
    },
    stay: {
      checkIn: hasValidDates ? checkIn : null,
      checkOut: hasValidDates ? checkOut : null,
      nights,
      guests,
      rooms: roomsNeeded,
    },
  };
};

export const getHotelDetail = async (idOrSlug, options = {}) => {
  const query = mongoose.isValidObjectId(idOrSlug)
    ? { _id: idOrSlug }
    : { slug: String(idOrSlug).toLowerCase() };
  const hotel = await Hotel.findOne(query)
    .populate('destinationId')
    .lean();
  if (!hotel || (!hotel.isActive && !options.allowInactive)) throw ApiError.notFound('Hotel not found');

  const [rooms, images, reviews, nearbyDestinations, similarHotels] = await Promise.all([
    HotelRoom.find(options.allowInactive ? { hotelId: hotel._id } : { hotelId: hotel._id, isActive: true }).sort({ pricePerNight: 1 }).lean(),
    HotelImage.find({ hotelId: hotel._id })
      .sort({ isPrimary: -1, displayOrder: 1, order: 1, createdAt: 1 })
      .lean(),
    Review.find({
      targetType: 'hotel',
      targetId: hotel._id,
      status: 'published',
    })
      .sort({ createdAt: -1 })
      .limit(20)
      .lean(),
    (async () => {
      if (!hotel.latitude || !hotel.longitude) return [];
      const all = await Destination.find({
        isActive: true,
        _id: { $ne: hotel.destinationId?._id || hotel.destinationId },
        latitude: { $ne: null },
        longitude: { $ne: null },
      }).lean();
      return all
        .map((d) => ({
          ...d,
          distanceKm: haversineKm(hotel.latitude, hotel.longitude, d.latitude, d.longitude),
        }))
        .filter((d) => d.distanceKm <= 400)
        .sort((a, b) => a.distanceKm - b.distanceKm)
        .slice(0, 4);
    })(),
    Hotel.find({
      isActive: true,
      destinationId: hotel.destinationId?._id || hotel.destinationId,
      _id: { $ne: hotel._id },
    })
      .limit(4)
      .lean(),
  ]);

  return {
    hotel,
    rooms,
    images: images.map(serializeHotelImage),
    reviews,
    nearbyDestinations,
    similarHotels,
    destination: hotel.destinationId,
  };
};

const restoreRoomInventory = async (reservation) => {
  const locked = await HotelReservation.findOneAndUpdate(
    { _id: reservation._id, inventoryRestored: false },
    { $set: { inventoryRestored: true } },
    { new: true }
  );
  if (locked) {
    await HotelRoom.findByIdAndUpdate(reservation.roomId, {
      $inc: { availableRooms: reservation.rooms },
    });
  }
};

export const createHotelReservation = async ({ actor, payload }) => {
  const isStaff = actor.role === 'agent' || actor.role === 'admin';
  let targetUser = actor;
  if (payload.clientUserId) {
    if (!isStaff) throw ApiError.forbidden('Only agents or admins can book for another user');
    const client = await User.findById(payload.clientUserId);
    if (!client) throw ApiError.notFound('Target client user not found');
    targetUser = client;
  }

  if (payload.idempotencyKey) {
    const existing = await HotelReservation.findOne({
      userId: targetUser._id,
      idempotencyKey: payload.idempotencyKey,
    });
    if (existing) {
      return { reservation: existing, duplicate: true };
    }
  }

  const hotel = await Hotel.findById(payload.hotelId);
  if (!hotel || !hotel.isActive) throw ApiError.notFound('Hotel not found');
  const room = await HotelRoom.findById(payload.roomId);
  if (!room || !room.isActive || String(room.hotelId) !== String(hotel._id)) {
    throw ApiError.notFound('Room not found for this hotel');
  }

  const checkIn = startOfUTCDay(payload.checkIn);
  const checkOut = startOfUTCDay(payload.checkOut);
  const nights = computeNights(checkIn, checkOut);
  if (Number.isNaN(checkIn.getTime()) || Number.isNaN(checkOut.getTime()) || nights < 1) {
    throw ApiError.badRequest('Check-out must be after check-in', undefined, 'INVALID_DATES');
  }
  const today = startOfUTCDay(new Date());
  if (checkIn < today) {
    throw ApiError.badRequest('Check-in date cannot be in the past', undefined, 'PAST_DATE');
  }

  const guests = Number(payload.guests || 1);
  const rooms = Number(payload.rooms || 1);
  if (guests > room.capacity * rooms) {
    throw ApiError.badRequest(
      `This room accommodates up to ${room.capacity} guest(s) per room (${room.capacity * rooms} for ${rooms} room(s))`,
      undefined,
      'CAPACITY_EXCEEDED'
    );
  }

  const reservedRoom = await HotelRoom.findOneAndUpdate(
    { _id: room._id, isActive: true, availableRooms: { $gte: rooms } },
    { $inc: { availableRooms: -rooms } },
    { new: true }
  );
  if (!reservedRoom) {
    throw ApiError.conflict('No rooms available for the selected dates', 'INSUFFICIENT_ROOMS');
  }

  const pricePerNight = reservedRoom.pricePerNight;
  const totalPrice = Number((pricePerNight * nights * rooms).toFixed(2));
  const contactInfo = payload.contactInfo || {
    fullName: `${targetUser.firstName} ${targetUser.lastName}`.trim(),
    email: targetUser.email,
    phone: targetUser.phone || '',
  };

  let reservation;
  try {
    reservation = await HotelReservation.create({
      reservationRef: generateHotelReservationRef(),
      userId: targetUser._id,
      hotelId: hotel._id,
      roomId: room._id,
      checkIn,
      checkOut,
      nights,
      guests,
      rooms,
      pricePerNight,
      totalPrice,
      currency: reservedRoom.currency || hotel.currency || 'TND',
      status: 'pending',
      contactInfo,
      specialRequests: payload.specialRequests || '',
      idempotencyKey: payload.idempotencyKey || null,
      createdByAgent: isStaff && String(targetUser._id) !== String(actor._id) ? actor._id : null,
      handledBy: isStaff ? actor._id : null,
      inventoryRestored: false,
    });

    const payment = await Payment.create({
      bookingId: null,
      referenceType: 'HotelReservation',
      referenceId: reservation._id,
      userId: targetUser._id,
      amount: totalPrice,
      currency: reservation.currency,
      method: payload.paymentMethod || 'card_simulated',
      provider: 'simulated',
      status: 'pending',
      transactionRef: generateTransactionRef(),
      notes: 'Simulated payment record created with hotel reservation.',
    });

    const populated = await HotelReservation.findById(reservation._id)
      .populate('hotelId')
      .populate('roomId')
      .populate('userId', 'firstName lastName email phone role');

    return { reservation: populated, payment, remainingRooms: reservedRoom.availableRooms };
  } catch (err) {
    await HotelRoom.findByIdAndUpdate(reservedRoom._id, { $inc: { availableRooms: rooms } });
    if (reservation?._id) {
      await HotelReservation.findByIdAndDelete(reservation._id).catch(() => {});
      await Payment.deleteMany({ referenceType: 'HotelReservation', referenceId: reservation._id }).catch(() => {});
    }
    throw err;
  }
};

export const updateHotelReservationStatus = async ({
  reservationId,
  nextStatus,
  actor,
  cancelReason,
}) => {
  const reservation = await HotelReservation.findById(reservationId);
  if (!reservation) throw ApiError.notFound('Hotel reservation not found');

  const allowed = HOTEL_RESERVATION_TRANSITIONS[reservation.status] || [];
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
    await restoreRoomInventory(reservation);
    const payments = await Payment.find({ referenceType: 'HotelReservation', referenceId: reservation._id });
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

  return HotelReservation.findById(reservation._id)
    .populate('hotelId')
    .populate('roomId')
    .populate('userId', 'firstName lastName email phone role')
    .populate('handledBy', 'firstName lastName role');
};

export const cancelHotelReservationByActor = async ({ reservationId, actor, cancelReason = '' }) => {
  const reservation = await HotelReservation.findById(reservationId);
  if (!reservation) throw ApiError.notFound('Hotel reservation not found');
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

  if (!isStaff && reservation.status === 'confirmed') {
    const hotel = await Hotel.findById(reservation.hotelId);
    const freeDays = hotel?.freeCancellationDays ?? 2;
    const daysUntilCheckIn = Math.floor(
      (startOfUTCDay(reservation.checkIn).getTime() - startOfUTCDay(new Date()).getTime()) / 86400000
    );
    if (daysUntilCheckIn < freeDays) {
      throw ApiError.badRequest(
        `Free cancellation ends ${freeDays} day(s) before check-in. Please contact the agency.`,
        undefined,
        'CANCELLATION_WINDOW_PASSED'
      );
    }
  }

  return updateHotelReservationStatus({
    reservationId: reservation._id,
    nextStatus: 'cancelled',
    actor,
    cancelReason,
  });
};
