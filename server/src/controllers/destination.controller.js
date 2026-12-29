import mongoose from 'mongoose';
import { Destination } from '../models/Destination.js';
import { Hotel } from '../models/Hotel.js';
import { HotelImage } from '../models/HotelImage.js';
import { Offer } from '../models/Offer.js';
import { haversineKm } from '../services/hotel.service.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { escapeRegex, slugify } from '../utils/localize.js';
import { buildPaginationMeta, parsePagination } from '../utils/pagination.js';

export const listDestinations = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query, { page: 1, limit: 20, maxLimit: 100 });
  const isStaff = req.user && (req.user.role === 'agent' || req.user.role === 'admin');
  const filter = {};

  if (!isStaff || req.query.includeInactive !== 'true') {
    filter.isActive = true;
  }
  if (req.query.region) filter.region = req.query.region;
  if (req.query.featured === 'true') filter.isFeatured = true;
  if (req.query.tag) filter.tags = req.query.tag;

  if (req.query.search) {
    const regex = new RegExp(escapeRegex(req.query.search), 'i');
    filter.$or = [
      { slug: regex },
      { 'name.fr': regex },
      { 'name.en': regex },
      { 'name.ar': regex },
      { 'country.fr': regex },
      { 'country.en': regex },
      { 'country.ar': regex },
    ];
  }

  const [destinations, total] = await Promise.all([
    Destination.find(filter).sort({ isFeatured: -1, createdAt: -1 }).skip(skip).limit(limit).lean(),
    Destination.countDocuments(filter),
  ]);

  // Attach active offer count per destination
  const destIds = destinations.map((d) => d._id);
  const [offerCounts, hotelCounts] = await Promise.all([
    Offer.aggregate([
      { $match: { destinationId: { $in: destIds }, isActive: true } },
      { $group: { _id: '$destinationId', count: { $sum: 1 }, minPrice: { $min: '$pricePerPerson' } } },
    ]),
    Hotel.aggregate([
      { $match: { destinationId: { $in: destIds }, isActive: true } },
      { $group: { _id: '$destinationId', count: { $sum: 1 }, minPrice: { $min: '$pricePerNight' } } },
    ]),
  ]);
  const countMap = new Map(offerCounts.map((c) => [String(c._id), c]));
  const hotelMap = new Map(hotelCounts.map((c) => [String(c._id), c]));

  const items = destinations.map((d) => ({
    ...d,
    offerCount: countMap.get(String(d._id))?.count || 0,
    startingPrice: countMap.get(String(d._id))?.minPrice || null,
    hotelCount: hotelMap.get(String(d._id))?.count || 0,
    hotelStartingPrice: hotelMap.get(String(d._id))?.minPrice || null,
  }));

  res.json({
    success: true,
    data: items,
    pagination: buildPaginationMeta({ page, limit, total }),
  });
});

export const getDestination = asyncHandler(async (req, res) => {
  const { idOrSlug } = req.params;
  const query = mongoose.isValidObjectId(idOrSlug)
    ? { _id: idOrSlug }
    : { slug: idOrSlug.toLowerCase() };

  const destination = await Destination.findOne(query).lean();
  if (!destination) throw ApiError.notFound('Destination not found');

  const isStaff = req.user && (req.user.role === 'agent' || req.user.role === 'admin');
  if (!destination.isActive && !isStaff) {
    throw ApiError.notFound('Destination not found');
  }

  const [offers, hotels] = await Promise.all([
    Offer.find({ destinationId: destination._id, isActive: true }).sort({ pricePerPerson: 1 }).lean(),
    Hotel.find({ destinationId: destination._id, isActive: true }).sort({ isFeatured: -1, guestRating: -1 }).lean(),
  ]);

  const hotelIds = hotels.map((h) => h._id);
  const imagesAgg = hotelIds.length
    ? await HotelImage.find({ hotelId: { $in: hotelIds } }).sort({ order: 1 }).lean()
    : [];
  const imageMap = new Map();
  for (const img of imagesAgg) {
    const key = String(img.hotelId);
    if (!imageMap.has(key)) imageMap.set(key, []);
    imageMap.get(key).push(img);
  }
  const hotelsWithImages = hotels.map((h) => ({ ...h, images: imageMap.get(String(h._id)) || [] }));

  let nearbyDestinations = [];
  if (typeof destination.latitude === 'number' && typeof destination.longitude === 'number') {
    const candidates = await Destination.find({
      _id: { $ne: destination._id },
      isActive: true,
      latitude: { $ne: null },
      longitude: { $ne: null },
    })
      .select('slug name country region coverImage latitude longitude tags')
      .lean();
    nearbyDestinations = candidates
      .map((c) => ({
        ...c,
        distanceKm: Math.round(haversineKm(destination.latitude, destination.longitude, c.latitude, c.longitude)),
      }))
      .filter((c) => c.distanceKm <= 1500)
      .sort((a, b) => a.distanceKm - b.distanceKm)
      .slice(0, 6);
  }

  res.json({
    success: true,
    data: { destination, offers, hotels: hotelsWithImages, nearbyDestinations },
  });
});

export const createDestination = asyncHandler(async (req, res) => {
  const baseSlug = slugify(req.body.slug || req.body.name.en || req.body.name.fr);
  const existing = await Destination.findOne({ slug: baseSlug });
  const slug = existing ? `${baseSlug}-${Date.now().toString(36).slice(-4)}` : baseSlug;

  const destination = await Destination.create({
    ...req.body,
    slug,
    isSampleData: false,
  });

  res.status(201).json({ success: true, data: destination });
});

export const updateDestination = asyncHandler(async (req, res) => {
  const destination = await Destination.findById(req.params.id);
  if (!destination) throw ApiError.notFound('Destination not found');

  Object.assign(destination, req.body);
  if (req.body.slug) {
    destination.slug = slugify(req.body.slug);
  }
  await destination.save();

  res.json({ success: true, data: destination });
});

export const deleteDestination = asyncHandler(async (req, res) => {
  const [linkedOffers, linkedHotels] = await Promise.all([
    Offer.countDocuments({ destinationId: req.params.id, isActive: true }),
    Hotel.countDocuments({ destinationId: req.params.id, isActive: true }),
  ]);
  if (linkedOffers > 0 || linkedHotels > 0) {
    throw ApiError.conflict(
      `Cannot delete destination with ${linkedOffers} active offer(s) and ${linkedHotels} active hotel(s). Deactivate or reassign them first.`,
      'DESTINATION_HAS_OFFERS'
    );
  }

  const deleted = await Destination.findByIdAndDelete(req.params.id);
  if (!deleted) throw ApiError.notFound('Destination not found');

  res.json({ success: true, message: 'Destination deleted successfully' });
});
