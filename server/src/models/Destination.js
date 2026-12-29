import mongoose from 'mongoose';
import { localizedTextSchema } from './common.js';

export const REGIONS = [
  'north_africa',
  'europe',
  'middle_east',
  'asia',
  'americas',
  'indian_ocean',
];

export const TRAVEL_TAGS = [
  'beach',
  'culture',
  'adventure',
  'family',
  'luxury',
  'honeymoon',
  'city_break',
  'desert',
  'nature',
  'gastronomy',
];

const destinationSchema = new mongoose.Schema(
  {
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    name: { type: localizedTextSchema, required: true },
    country: { type: localizedTextSchema, required: true },
    region: { type: String, enum: REGIONS, required: true, index: true },
    description: { type: localizedTextSchema, required: true },
    highlights: { type: [localizedTextSchema], default: [] },
    bestSeason: {
      type: String,
      enum: ['spring', 'summer', 'autumn', 'winter', 'spring_autumn', 'year_round'],
      default: 'year_round',
    },
    tags: { type: [String], enum: TRAVEL_TAGS, default: [] },
    coverImage: { type: String, required: true, trim: true },
    gallery: { type: [String], default: [] },
    latitude: { type: Number, default: null },
    longitude: { type: Number, default: null },
    attractions: {
      type: [
        new mongoose.Schema(
          {
            name: { type: localizedTextSchema, required: true },
            description: { type: localizedTextSchema },
            latitude: { type: Number, required: true },
            longitude: { type: Number, required: true },
          },
          { _id: false }
        ),
      ],
      default: [],
    },
    isFeatured: { type: Boolean, default: false, index: true },
    isActive: { type: Boolean, default: true, index: true },
    isSampleData: { type: Boolean, default: true },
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

destinationSchema.index({ isActive: 1, isFeatured: 1 });
destinationSchema.index({ region: 1, tags: 1 });

export const Destination = mongoose.model('Destination', destinationSchema);
