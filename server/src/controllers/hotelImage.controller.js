import mongoose from 'mongoose';
import { Hotel } from '../models/Hotel.js';
import { HotelImage, IMAGE_SOURCES, IMAGE_TYPES } from '../models/HotelImage.js';
import {
  getHotelImageSearchStatus,
  listHotelImages,
  searchHotelImages,
  serializeHotelImage,
} from '../services/hotelImage.service.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { decodeImageDataUrl, saveImageBuffer } from '../utils/uploads.js';

const loadHotel = async (id) => {
  if (!mongoose.isValidObjectId(id)) throw ApiError.badRequest('Invalid hotel id');
  const hotel = await Hotel.findById(id);
  if (!hotel) throw ApiError.notFound('Hotel not found');
  return hotel;
};

const loadHotelImage = async (hotel, imageId) => {
  if (!mongoose.isValidObjectId(imageId)) throw ApiError.badRequest('Invalid image id');
  const image = await HotelImage.findOne({ _id: imageId, hotelId: hotel._id });
  if (!image) throw ApiError.notFound('Hotel image not found');
  return image;
};

const promoteNextPrimary = async (hotel, excludeId = null) => {
  const excludeFilter = excludeId ? { _id: { $ne: excludeId } } : {};
  const next = await HotelImage.findOne({ hotelId: hotel._id, ...excludeFilter })
    .sort({ displayOrder: 1, order: 1, createdAt: 1 })
    .limit(1);
  if (!next) return null;
  await HotelImage.updateMany({ hotelId: hotel._id }, { $set: { isPrimary: false } });
  next.isPrimary = true;
  await next.save();
  hotel.coverImage = next.imageUrl || next.url;
  await hotel.save();
  return next;
};

const assertImageUrl = (value, allowLocalUpload = false) => {
  const url = String(value || '').trim();
  if (!url) throw ApiError.badRequest('imageUrl is required', undefined, 'IMAGE_URL_REQUIRED');
  if (allowLocalUpload && /^\/uploads\/hotels\/[a-zA-Z0-9._-]+$/.test(url)) return url;
  try {
    const parsed = new URL(url);
    if (!['https:', 'http:'].includes(parsed.protocol)) throw new Error('invalid protocol');
    return parsed.toString();
  } catch {
    throw ApiError.badRequest('imageUrl must be a valid http(s) URL', undefined, 'INVALID_IMAGE_URL');
  }
};

const inferSource = (body) => {
  if (body.imageSource && IMAGE_SOURCES.includes(body.imageSource)) return body.imageSource;
  if (body.providerPlaceId && body.providerRef) return 'google_places';
  return 'manual_url';
};

export const listHotelImagesHandler = asyncHandler(async (req, res) => {
  const hotel = await loadHotel(req.params.id);
  const images = await listHotelImages(hotel._id);
  res.json({
    success: true,
    data: images,
    meta: { total: images.length, ...getHotelImageSearchStatus() },
  });
});

export const searchHotelImagesHandler = asyncHandler(async (req, res) => {
  const hotel = await loadHotel(req.params.id);
  const result = await searchHotelImages(hotel._id, { limit: req.body?.limit || req.query.limit });
  res.json({
    success: true,
    data: result.items,
    meta: {
      ...result.meta,
      hotel: {
        id: hotel._id,
        name: hotel.name,
        address: hotel.address,
      },
    },
  });
});

export const createHotelImageHandler = asyncHandler(async (req, res) => {
  const hotel = await loadHotel(req.params.id);
  let imageUrl;
  let source = inferSource(req.body);
  let matchScore = Number(req.body.matchScore) || 0;

  if (req.body.dataUrl) {
    const { buffer, mimeType } = decodeImageDataUrl(req.body.dataUrl);
    imageUrl = await saveImageBuffer(buffer, mimeType, `upload-${hotel.slug || 'hotel'}`);
    source = 'upload';
    matchScore = 0;
  } else {
    imageUrl = assertImageUrl(
      req.body.imageUrl || req.body.url,
      ['upload', 'google_places'].includes(source)
    );
  }

  if (req.body.providerRef) {
    const duplicate = await HotelImage.findOne({
      hotelId: hotel._id,
      providerRef: String(req.body.providerRef),
    });
    if (duplicate) {
      throw ApiError.conflict(
        'This provider photo is already in the hotel gallery',
        'IMAGE_ALREADY_IN_GALLERY'
      );
    }
  }

  const count = await HotelImage.countDocuments({ hotelId: hotel._id });
  const maxOrderImage = await HotelImage.findOne({ hotelId: hotel._id })
    .sort({ displayOrder: -1, order: -1 })
    .select('displayOrder order')
    .lean();
  const nextOrder = Math.max(
    Number(maxOrderImage?.displayOrder) || 0,
    Number(maxOrderImage?.order) || 0
  ) + (count > 0 ? 1 : 0);
  const wantsPrimary = Boolean(req.body.isPrimary) || count === 0;
  const imageType = IMAGE_TYPES.includes(req.body.imageType || req.body.category)
    ? req.body.imageType || req.body.category
    : 'other';
  const isOfficial =
    source === 'google_places' && Boolean(req.body.providerPlaceId) && matchScore >= 82;

  if (wantsPrimary) {
    await HotelImage.updateMany({ hotelId: hotel._id }, { $set: { isPrimary: false } });
  }

  const image = await HotelImage.create({
    hotelId: hotel._id,
    imageUrl,
    url: imageUrl,
    imageSource: source,
    imageType,
    category: imageType,
    isPrimary: wantsPrimary,
    isOfficial,
    matchScore,
    providerRef: req.body.providerRef ? String(req.body.providerRef) : null,
    providerPlaceId: req.body.providerPlaceId ? String(req.body.providerPlaceId) : null,
    providerName: req.body.providerName || '',
    providerUrl: req.body.providerUrl || '',
    attribution: req.body.attribution || '',
    license: req.body.license || '',
    width: Number(req.body.width) || 0,
    height: Number(req.body.height) || 0,
    thumbnailUrl: req.body.thumbnailUrl || '',
    caption: req.body.caption || '',
    alt: req.body.alt || hotel.name?.fr || '',
    displayOrder: Number.isFinite(Number(req.body.displayOrder))
      ? Number(req.body.displayOrder)
      : nextOrder,
    order: Number.isFinite(Number(req.body.displayOrder))
      ? Number(req.body.displayOrder)
      : nextOrder,
  });

  if (wantsPrimary) {
    hotel.coverImage = image.imageUrl;
    await hotel.save();
  }

  res.status(201).json({ success: true, data: serializeHotelImage(image) });
});

export const updateHotelImageHandler = asyncHandler(async (req, res) => {
  const hotel = await loadHotel(req.params.id);
  const image = await loadHotelImage(hotel, req.params.imageId);

  const type = req.body.imageType || req.body.category;
  if (type) {
    if (!IMAGE_TYPES.includes(type)) throw ApiError.badRequest('Invalid image type');
    image.imageType = type;
    image.category = type;
  }
  if (req.body.caption !== undefined) image.caption = String(req.body.caption).slice(0, 200);
  if (req.body.alt !== undefined) image.alt = String(req.body.alt).slice(0, 200);
  if (req.body.displayOrder !== undefined || req.body.order !== undefined) {
    const order = Number(req.body.displayOrder ?? req.body.order);
    if (!Number.isFinite(order)) throw ApiError.badRequest('displayOrder must be a number');
    image.displayOrder = order;
    image.order = order;
  }

  const wasPrimary = Boolean(image.isPrimary);
  if (req.body.isPrimary === true) {
    await HotelImage.updateMany(
      { hotelId: hotel._id, _id: { $ne: image._id } },
      { $set: { isPrimary: false } }
    );
    image.isPrimary = true;
    hotel.coverImage = image.imageUrl || image.url;
    await hotel.save();
  } else if (req.body.isPrimary === false && wasPrimary) {
    image.isPrimary = false;
  }

  await image.save();

  if (req.body.isPrimary === false && wasPrimary) {
    await promoteNextPrimary(hotel, image._id);
  }

  res.json({ success: true, data: serializeHotelImage(image) });
});

export const deleteHotelImageHandler = asyncHandler(async (req, res) => {
  const hotel = await loadHotel(req.params.id);
  const image = await loadHotelImage(hotel, req.params.imageId);

  const wasPrimary = Boolean(image.isPrimary);
  await image.deleteOne();

  if (wasPrimary) {
    await promoteNextPrimary(hotel);
  }

  res.json({ success: true, message: 'Hotel image deleted successfully', data: { id: image._id } });
});
