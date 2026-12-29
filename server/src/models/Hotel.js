import mongoose from 'mongoose';
import { localizedTextSchema } from './common.js';
import { TRAVEL_TAGS } from './Destination.js';

export const HOTEL_AMENITIES = [
  'wifi',
  'pool',
  'restaurant',
  'parking',
  'air_conditioning',
  'spa',
  'gym',
  'beach_front',
  'bar',
  'room_service',
  'airport_shuttle',
  'breakfast',
  'family_rooms',
  'laundry',
  'business_center',
];

const hotelSchema = new mongoose.Schema(
  {
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    name: { type: localizedTextSchema, required: true },
    destinationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Destination',
      required: true,
      index: true,
    },
    address: { type: String, required: true, trim: true, maxlength: 300 },
    district: { type: String, trim: true, default: '', maxlength: 120 },
    description: { type: localizedTextSchema, required: true },
    starRating: { type: Number, required: true, min: 1, max: 5, validate: Number.isInteger, index: true },
    guestRating: { type: Number, min: 0, max: 10, default: 8.5 },
    reviewCount: { type: Number, min: 0, default: 0 },
    pricePerNight: { type: Number, required: true, min: 1 },
    currency: { type: String, required: true, default: 'TND', uppercase: true, trim: true },
    amenities: { type: [String], enum: HOTEL_AMENITIES, default: [] },
    tags: { type: [String], enum: TRAVEL_TAGS, default: [] },
    coverImage: { type: String, required: true, trim: true },
    latitude: { type: Number, required: true, min: -90, max: 90 },
    longitude: { type: Number, required: true, min: -180, max: 180 },
    checkInTime: { type: String, default: '14:00', trim: true },
    checkOutTime: { type: String, default: '11:00', trim: true },
    freeCancellationDays: { type: Number, min: 0, max: 60, default: 2 },
    cancellationPolicy: { type: localizedTextSchema },
    isFeatured: { type: Boolean, default: false, index: true },
    isActive: { type: Boolean, default: true, index: true },
    isSampleData: { type: Boolean, default: false },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  },
  {
    timestamps: true,
    toJSON: {
      transform: (_doc, ret) => {
        delete ret.__v;
        return ret;
      },
    },
  }
);

hotelSchema.index({ isActive: 1, isFeatured: 1 });
hotelSchema.index({ destinationId: 1, isActive: 1, pricePerNight: 1 });
hotelSchema.index({ starRating: 1, guestRating: -1 });
hotelSchema.index({ name: 'text', address: 'text' });

export const Hotel = mongoose.model('Hotel', hotelSchema);
