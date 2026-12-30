import { Hotel } from '../models/Hotel.js';
import { HotelImage } from '../models/HotelImage.js';

// Idempotent, non-destructive normalization for databases created before the
// hotel photo management feature existed.
export const runSafeMigrations = async () => {
  const images = await HotelImage.find({});
  let normalized = 0;

  for (const image of images) {
    const imageUrl = image.imageUrl || image.url;
    const category = image.category || image.imageType || 'other';
    const imageType =
      category !== 'other' ? category : image.imageType || category;
    const order = Number.isFinite(image.displayOrder) ? image.displayOrder : 0;
    const legacyOrder = Number.isFinite(image.order) ? image.order : 0;
    const displayOrder = order === 0 && legacyOrder > 0 ? legacyOrder : order;
    const next = {
      imageUrl,
      url: image.url || imageUrl,
      imageType,
      category,
      displayOrder,
      order: legacyOrder || displayOrder,
      imageSource: image.imageSource || 'existing',
      isPrimary: Boolean(image.isPrimary),
      isOfficial: Boolean(image.isOfficial),
    };
    const changed = Object.entries(next).some(([key, value]) => image[key] !== value);
    if (!changed) continue;
    await HotelImage.updateOne({ _id: image._id }, { $set: next });
    normalized += 1;
  }

  const hotelsWithImages = await HotelImage.distinct('hotelId');
  let primariesRepaired = 0;
  for (const hotelId of hotelsWithImages) {
    const primary = await HotelImage.findOne({ hotelId, isPrimary: true }).sort({
      displayOrder: 1,
      order: 1,
      createdAt: 1,
    });
    if (primary) continue;

    const hotel = await Hotel.findById(hotelId).select('coverImage').lean();
    const matchingCover = hotel?.coverImage
      ? await HotelImage.findOne({
          hotelId,
          $or: [{ imageUrl: hotel.coverImage }, { url: hotel.coverImage }],
        }).sort({ displayOrder: 1, order: 1 })
      : null;
    const next =
      matchingCover ||
      (await HotelImage.findOne({ hotelId }).sort({ displayOrder: 1, order: 1, createdAt: 1 }));
    if (!next) continue;
    await HotelImage.updateMany({ hotelId }, { $set: { isPrimary: false } });
    await HotelImage.updateOne({ _id: next._id }, { $set: { isPrimary: true } });
    primariesRepaired += 1;
  }

  return { normalized, primariesRepaired };
};
