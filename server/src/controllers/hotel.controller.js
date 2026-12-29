import mongoose from 'mongoose';
import { Destination } from '../models/Destination.js';
import { Hotel } from '../models/Hotel.js';
import { HotelImage } from '../models/HotelImage.js';
import { HotelReservation } from '../models/HotelReservation.js';
import { HotelRoom } from '../models/HotelRoom.js';
import { Review } from '../models/Review.js';
import { getHotelDetail, searchHotels } from '../services/hotel.service.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { slugify } from '../utils/localize.js';

export const listHotels = asyncHandler(async (req, res) => {
  const isStaff = Boolean(req.user && ['agent', 'admin'].includes(req.user.role));
  const result = await searchHotels(req.query, {
    includeInactive: isStaff && req.query.includeInactive === 'true',
  });
  res.json({
    success: true,
    currency: 'TND',
    data: result.items,
    pagination: result.pagination,
    stay: result.stay,
  });
});

export const getHotel = asyncHandler(async (req, res) => {
  const isStaff = Boolean(req.user && ['agent', 'admin'].includes(req.user.role));
  const detail = await getHotelDetail(req.params.idOrSlug, { allowInactive: isStaff });
  res.json({ success: true, data: detail });
});

export const createHotel = asyncHandler(async (req, res) => {
  const destination = await Destination.findById(req.body.destinationId);
  if (!destination) throw ApiError.badRequest('Destination not found');

  const baseSlug = slugify(req.body.slug || req.body.name?.en || req.body.name?.fr);
  const existing = await Hotel.findOne({ slug: baseSlug });
  const slug = existing ? `${baseSlug}-${Date.now().toString(36).slice(-4)}` : baseSlug;

  const { images, ...hotelData } = req.body;
  const hotel = await Hotel.create({
    ...hotelData,
    slug,
    currency: (hotelData.currency || 'TND').toUpperCase(),
    createdBy: req.user._id,
    isSampleData: false,
  });

  if (Array.isArray(images) && images.length) {
    await HotelImage.insertMany(
      images.map((img, index) => ({
        hotelId: hotel._id,
        url: img.url,
        category: img.category || 'other',
        caption: img.caption || '',
        order: index,
      }))
    );
  }

  const created = await getHotelDetail(hotel._id);
  res.status(201).json({ success: true, data: created });
});

export const updateHotel = asyncHandler(async (req, res) => {
  const hotel = await Hotel.findById(req.params.id);
  if (!hotel) throw ApiError.notFound('Hotel not found');

  if (req.body.destinationId) {
    const destination = await Destination.findById(req.body.destinationId);
    if (!destination) throw ApiError.badRequest('Destination not found');
  }

  const { images, slug, ...updates } = req.body;
  Object.assign(hotel, updates);
  if (slug) hotel.slug = slugify(slug);
  if (updates.currency) hotel.currency = updates.currency.toUpperCase();
  await hotel.save();

  if (Array.isArray(images)) {
    await HotelImage.deleteMany({ hotelId: hotel._id });
    if (images.length) {
      await HotelImage.insertMany(
        images.map((img, index) => ({
          hotelId: hotel._id,
          url: img.url,
          category: img.category || 'other',
          caption: img.caption || '',
          order: index,
        }))
      );
    }
  }

  const updated = await getHotelDetail(hotel._id);
  res.json({ success: true, data: updated });
});

export const deleteHotel = asyncHandler(async (req, res) => {
  const hotel = await Hotel.findById(req.params.id);
  if (!hotel) throw ApiError.notFound('Hotel not found');

  const activeReservations = await HotelReservation.countDocuments({
    hotelId: hotel._id,
    status: { $in: ['pending', 'confirmed'] },
  });
  if (activeReservations > 0) {
    throw ApiError.conflict(
      `Cannot delete hotel with ${activeReservations} active reservation(s).`,
      'HOTEL_HAS_RESERVATIONS'
    );
  }

  await Promise.all([
    HotelRoom.deleteMany({ hotelId: hotel._id }),
    HotelImage.deleteMany({ hotelId: hotel._id }),
    Review.deleteMany({ targetType: 'hotel', targetId: hotel._id }),
    hotel.deleteOne(),
  ]);
  res.json({ success: true, message: 'Hotel deleted successfully' });
});

export const createHotelRoom = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.hotelId)) throw ApiError.badRequest('Invalid hotel id');
  const hotel = await Hotel.findById(req.params.hotelId);
  if (!hotel) throw ApiError.notFound('Hotel not found');

  const availableRooms =
    req.body.availableRooms !== undefined ? req.body.availableRooms : req.body.totalRooms;

  const room = await HotelRoom.create({
    ...req.body,
    hotelId: hotel._id,
    availableRooms,
    currency: (req.body.currency || hotel.currency || 'TND').toUpperCase(),
  });

  res.status(201).json({ success: true, data: room });
});

export const updateHotelRoom = asyncHandler(async (req, res) => {
  const room = await HotelRoom.findById(req.params.roomId);
  if (!room) throw ApiError.notFound('Room not found');

  Object.assign(room, req.body);
  if (room.availableRooms > room.totalRooms) {
    throw ApiError.badRequest('Available rooms cannot exceed total rooms');
  }
  await room.save();
  res.json({ success: true, data: room });
});

export const deleteHotelRoom = asyncHandler(async (req, res) => {
  const room = await HotelRoom.findById(req.params.roomId);
  if (!room) throw ApiError.notFound('Room not found');

  const activeReservations = await HotelReservation.countDocuments({
    roomId: room._id,
    status: { $in: ['pending', 'confirmed'] },
  });
  if (activeReservations > 0) {
    throw ApiError.conflict(
      `Cannot delete room with ${activeReservations} active reservation(s).`,
      'ROOM_HAS_RESERVATIONS'
    );
  }
  await room.deleteOne();
  res.json({ success: true, message: 'Room deleted successfully' });
});
