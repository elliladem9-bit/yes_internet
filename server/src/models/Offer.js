import mongoose from 'mongoose';
import { localizedTextSchema } from './common.js';
import { TRAVEL_TAGS } from './Destination.js';

export const OFFER_CATEGORIES = [
  'package',
  'weekend',
  'honeymoon',
  'family',
  'adventure',
  'luxury',
  'cultural',
  'beach',
];

const itineraryItemSchema = new mongoose.Schema(
  {
    day: { type: Number, required: true, min: 1 },
    title: { type: localizedTextSchema, required: true },
    description: { type: localizedTextSchema, required: true },
  },
  { _id: false }
);

const offerSchema = new mongoose.Schema(
  {
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    title: { type: localizedTextSchema, required: true },
    summary: { type: localizedTextSchema, required: true },
    description: { type: localizedTextSchema, required: true },
    destinationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Destination',
      required: true,
      index: true,
    },
    pricePerPerson: { type: Number, required: true, min: 1 },
    currency: { type: String, required: true, default: 'TND', uppercase: true, trim: true },
    durationDays: { type: Number, required: true, min: 1, validate: Number.isInteger },
    departureDate: { type: Date, required: true, index: true },
    returnDate: {
      type: Date,
      required: true,
      validate: {
        validator(val) {
          return !this.departureDate || val > this.departureDate;
        },
        message: 'Return date must be after departure date',
      },
    },
    totalSeats: { type: Number, required: true, min: 1, validate: Number.isInteger },
    availableSeats: {
      type: Number,
      required: true,
      min: 0,
      validate: {
        validator(val) {
          return Number.isInteger(val) && val >= 0 && (this.totalSeats == null || val <= this.totalSeats);
        },
        message: 'Available seats must be an integer between 0 and totalSeats',
      },
    },
    category: { type: String, enum: OFFER_CATEGORIES, required: true, index: true },
    tags: { type: [String], enum: TRAVEL_TAGS, default: [] },
    inclusions: { type: [localizedTextSchema], default: [] },
    exclusions: { type: [localizedTextSchema], default: [] },
    itinerary: { type: [itineraryItemSchema], default: [] },
    images: { type: [String], default: [] },
    isFeatured: { type: Boolean, default: false, index: true },
    isActive: { type: Boolean, default: true, index: true },
    isSampleData: { type: Boolean, default: true },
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

offerSchema.index({ destinationId: 1, isActive: 1 });
offerSchema.index({ isActive: 1, pricePerPerson: 1, durationDays: 1, departureDate: 1 });
offerSchema.index({ tags: 1 });

export const Offer = mongoose.model('Offer', offerSchema);
