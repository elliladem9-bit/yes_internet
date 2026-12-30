import mongoose from 'mongoose';
import { Destination } from '../models/Destination.js';
import { Hotel } from '../models/Hotel.js';
import { HotelImage } from '../models/HotelImage.js';
import { HotelReservation } from '../models/HotelReservation.js';
import { HotelRoom } from '../models/HotelRoom.js';
import { Review } from '../models/Review.js';
import { autoImportVerifiedHotelImages } from '../services/hotelImage.service.js';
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
        imageUrl: img.url,
        url: img.url,
        imageSource: 'manual_url',
        imageType: img.category || 'other',
        category: img.category || 'other',
        isPrimary: index === 0,
        isOfficial: false,
        caption: img.caption || '',
        displayOrder: index,
        order: index,
      }))
    );
  }

  const created = await getHotelDetail(hotel._id);
  res.status(201).json({ success: true, data: created });

  // Non-blocking: only verified Google Places photos are imported automatically.
  autoImportVerifiedHotelImages(hotel._id).catch((err) => {
    console.error('[HotelPhotos] Automatic photo search failed:', err.message);
  });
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
    const existing = await HotelImage.find({ hotelId: hotel._id });
    const byUrl = new Map(existing.map((image) => [image.imageUrl || image.url, image]));
    const keptIds = new Set();
    for (let index = 0; index < images.length; index += 1) {
      const img = images[index];
      const current = byUrl.get(img.url);
      if (current) {
        current.imageType = img.category || current.imageType || 'other';
        current.category = current.imageType;
        current.caption = img.caption || current.caption || '';
        current.displayOrder = index;
        current.order = index;
        await current.save();
        keptIds.add(String(current._id));
      } else {
        const created = await HotelImage.create({
          hotelId: hotel._id,
          imageUrl: img.url,
          url: img.url,
          imageSource: 'manual_url',
          imageType: img.category || 'other',
          category: img.category || 'other',
          isPrimary: false,
          isOfficial: false,
          caption: img.caption || '',
          displayOrder: index,
          order: index,
        });
        keptIds.add(String(created._id));
      }
    }
    const removedIds = existing
      .filter((image) => !keptIds.has(String(image._id)))
      .map((image) => image._id);
    if (removedIds.length) await HotelImage.deleteMany({ _id: { $in: removedIds } });

    const remaining = await HotelImage.find({ hotelId: hotel._id }).sort({
      isPrimary: -1,
      displayOrder: 1,
      order: 1,
    });
    if (remaining.length && !remaining.some((image) => image.isPrimary)) {
      remaining[0].isPrimary = true;
      await remaining[0].save();
      hotel.coverImage = remaining[0].imageUrl || remaining[0].url;
      await hotel.save();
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
