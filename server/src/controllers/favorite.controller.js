import { Destination } from '../models/Destination.js';
import { Favorite } from '../models/Favorite.js';
import { Flight } from '../models/Flight.js';
import { Hotel } from '../models/Hotel.js';
import { Offer } from '../models/Offer.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const MODELS = { hotel: Hotel, offer: Offer, destination: Destination, flight: Flight };

export const listFavorites = asyncHandler(async (req, res) => {
  const favorites = await Favorite.find({ userId: req.user._id }).sort({ createdAt: -1 }).lean();
  const byType = { hotel: [], offer: [], destination: [], flight: [] };
  for (const fav of favorites) {
    if (byType[fav.itemType]) byType[fav.itemType].push(fav.itemId);
  }

  const [hotels, offers, destinations, flights] = await Promise.all([
    byType.hotel.length
      ? Hotel.find({ _id: { $in: byType.hotel } }).populate('destinationId', 'name country slug').lean()
      : [],
    byType.offer.length
      ? Offer.find({ _id: { $in: byType.offer } }).populate('destinationId', 'name country slug coverImage').lean()
      : [],
    byType.destination.length
      ? Destination.find({ _id: { $in: byType.destination } }).lean()
      : [],
    byType.flight.length
      ? Flight.find({ _id: { $in: byType.flight } }).populate('airlineId').lean()
      : [],
  ]);

  const maps = {
    hotel: new Map(hotels.map((h) => [String(h._id), h])),
    offer: new Map(offers.map((o) => [String(o._id), o])),
    destination: new Map(destinations.map((d) => [String(d._id), d])),
    flight: new Map(flights.map((f) => [String(f._id), f])),
  };

  const data = favorites
    .map((fav) => {
      const item = maps[fav.itemType]?.get(String(fav.itemId));
      if (!item) return null;
      return { ...fav, item };
    })
    .filter(Boolean);

  res.json({ success: true, data });
});

export const checkFavorite = asyncHandler(async (req, res) => {
  const { itemType, itemId } = req.params;
  if (!MODELS[itemType]) throw ApiError.badRequest('Invalid favorite type');
  const favorite = await Favorite.findOne({ userId: req.user._id, itemType, itemId }).lean();
  res.json({ success: true, data: { isFavorite: Boolean(favorite), favoriteId: favorite?._id || null } });
});

export const addFavorite = asyncHandler(async (req, res) => {
  const { itemType, itemId } = req.body;
  const Model = MODELS[itemType];
  if (!Model) throw ApiError.badRequest('Invalid favorite type');
  const item = await Model.findById(itemId);
  if (!item) throw ApiError.notFound('Item not found');

  const existing = await Favorite.findOne({ userId: req.user._id, itemType, itemId });
  if (existing) return res.json({ success: true, data: existing, alreadyExists: true });

  const favorite = await Favorite.create({ userId: req.user._id, itemType, itemId });
  res.status(201).json({ success: true, data: favorite });
});

export const removeFavoriteById = asyncHandler(async (req, res) => {
  const favorite = await Favorite.findOne({ _id: req.params.id, userId: req.user._id });
  if (!favorite) throw ApiError.notFound('Favorite not found');
  await favorite.deleteOne();
  res.json({ success: true, message: 'Removed from favorites' });
});

export const removeFavoriteByItem = asyncHandler(async (req, res) => {
  const { itemType, itemId } = req.params;
  const favorite = await Favorite.findOneAndDelete({ userId: req.user._id, itemType, itemId });
  if (!favorite) throw ApiError.notFound('Favorite not found');
  res.json({ success: true, message: 'Removed from favorites' });
});
