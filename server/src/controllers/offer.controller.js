import mongoose from 'mongoose';
import { Destination } from '../models/Destination.js';
import { Offer } from '../models/Offer.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { escapeRegex, slugify } from '../utils/localize.js';
import { buildPaginationMeta, parsePagination } from '../utils/pagination.js';

export const listOffers = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query, { page: 1, limit: 12, maxLimit: 100 });
  const isStaff = req.user && (req.user.role === 'agent' || req.user.role === 'admin');
  const filter = {};

  if (!isStaff || req.query.includeInactive !== 'true') {
    filter.isActive = true;
  }

  if (req.query.destinationId && mongoose.isValidObjectId(req.query.destinationId)) {
    filter.destinationId = req.query.destinationId;
  }
  if (req.query.category) filter.category = req.query.category;
  if (req.query.tag) filter.tags = req.query.tag;
  if (req.query.featured === 'true') filter.isFeatured = true;
  if (req.query.onlyAvailable === 'true') filter.availableSeats = { $gt: 0 };

  if (req.query.minPrice || req.query.maxPrice) {
    filter.pricePerPerson = {};
    if (req.query.minPrice) filter.pricePerPerson.$gte = Number(req.query.minPrice);
    if (req.query.maxPrice) filter.pricePerPerson.$lte = Number(req.query.maxPrice);
  }

  if (req.query.minDays || req.query.maxDays) {
    filter.durationDays = {};
    if (req.query.minDays) filter.durationDays.$gte = Number(req.query.minDays);
    if (req.query.maxDays) filter.durationDays.$lte = Number(req.query.maxDays);
  }

  if (req.query.departureAfter) {
    const dt = new Date(req.query.departureAfter);
    if (!Number.isNaN(dt.getTime())) {
      filter.departureDate = { $gte: dt };
    }
  }

  if (req.query.region) {
    const destIds = await Destination.find({ region: req.query.region }).distinct('_id');
    filter.destinationId = filter.destinationId
      ? filter.destinationId
      : { $in: destIds };
  }

  if (req.query.search) {
    const regex = new RegExp(escapeRegex(req.query.search), 'i');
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
      { slug: regex },
      { 'title.fr': regex },
      { 'title.en': regex },
      { 'title.ar': regex },
      { 'summary.fr': regex },
      { 'summary.en': regex },
      { 'summary.ar': regex },
      { destinationId: { $in: matchingDestIds } },
    ];
  }

  const sortOptions = {
    price_asc: { pricePerPerson: 1 },
    price_desc: { pricePerPerson: -1 },
    duration_asc: { durationDays: 1 },
    duration_desc: { durationDays: -1 },
    departure_asc: { departureDate: 1 },
    newest: { createdAt: -1 },
    featured: { isFeatured: -1, createdAt: -1 },
  };
  const sort = sortOptions[req.query.sort] || sortOptions.featured;

  const [offers, total] = await Promise.all([
    Offer.find(filter)
      .populate('destinationId', 'slug name country region coverImage bestSeason tags')
      .sort(sort)
      .skip(skip)
      .limit(limit)
      .lean(),
    Offer.countDocuments(filter),
  ]);

  res.json({
    success: true,
    data: offers,
    pagination: buildPaginationMeta({ page, limit, total }),
  });
});

export const getOffer = asyncHandler(async (req, res) => {
  const { idOrSlug } = req.params;
  const query = mongoose.isValidObjectId(idOrSlug)
    ? { _id: idOrSlug }
    : { slug: idOrSlug.toLowerCase() };

  const offer = await Offer.findOne(query)
    .populate('destinationId')
    .lean();

  if (!offer) throw ApiError.notFound('Offer not found');

  const isStaff = req.user && (req.user.role === 'agent' || req.user.role === 'admin');
  if (!offer.isActive && !isStaff) {
    throw ApiError.notFound('Offer not found');
  }

  res.json({ success: true, data: offer });
});

export const createOffer = asyncHandler(async (req, res) => {
  const destination = await Destination.findById(req.body.destinationId);
  if (!destination) throw ApiError.badRequest('Destination not found');

  const baseSlug = slugify(req.body.slug || req.body.title.en || req.body.title.fr);
  const existing = await Offer.findOne({ slug: baseSlug });
  const slug = existing ? `${baseSlug}-${Date.now().toString(36).slice(-4)}` : baseSlug;

  const availableSeats =
    req.body.availableSeats !== undefined ? req.body.availableSeats : req.body.totalSeats;

  const offer = await Offer.create({
    ...req.body,
    slug,
    availableSeats,
    createdBy: req.user._id,
    isSampleData: false,
  });

  const populated = await Offer.findById(offer._id).populate('destinationId');
  res.status(201).json({ success: true, data: populated });
});

export const updateOffer = asyncHandler(async (req, res) => {
  const offer = await Offer.findById(req.params.id);
  if (!offer) throw ApiError.notFound('Offer not found');

  if (req.body.destinationId) {
    const dest = await Destination.findById(req.body.destinationId);
    if (!dest) throw ApiError.badRequest('Destination not found');
  }

  Object.assign(offer, req.body);
  if (req.body.slug) offer.slug = slugify(req.body.slug);

  if (offer.availableSeats > offer.totalSeats) {
    throw ApiError.badRequest('Available seats cannot exceed total seats');
  }
  if (offer.returnDate <= offer.departureDate) {
    throw ApiError.badRequest('Return date must be after departure date');
  }

  await offer.save();
  const populated = await Offer.findById(offer._id).populate('destinationId');
  res.json({ success: true, data: populated });
});

export const deleteOffer = asyncHandler(async (req, res) => {
  const offer = await Offer.findByIdAndDelete(req.params.id);
  if (!offer) throw ApiError.notFound('Offer not found');
  res.json({ success: true, message: 'Offer deleted successfully' });
});
