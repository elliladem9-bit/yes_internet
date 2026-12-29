import mongoose from 'mongoose';
import { localizedTextSchema } from './common.js';

export const CABIN_CLASSES = ['economy', 'business', 'first'];

const flightSchema = new mongoose.Schema(
  {
    flightNumber: { type: String, required: true, uppercase: true, trim: true },
    airlineId: { type: mongoose.Schema.Types.ObjectId, ref: 'Airline', required: true, index: true },
    originCode: { type: String, required: true, uppercase: true, trim: true, minlength: 3, maxlength: 3, index: true },
    originCity: { type: localizedTextSchema, required: true },
    originAirport: { type: String, required: true, trim: true },
    originCountry: { type: localizedTextSchema },
    destinationCode: { type: String, required: true, uppercase: true, trim: true, minlength: 3, maxlength: 3, index: true },
    destinationCity: { type: localizedTextSchema, required: true },
    destinationAirport: { type: String, required: true, trim: true },
    destinationCountry: { type: localizedTextSchema },
    departureTime: { type: Date, required: true, index: true },
    arrivalTime: { type: Date, required: true },
    durationMinutes: { type: Number, required: true, min: 30 },
    stops: { type: Number, default: 0, min: 0, max: 4, validate: Number.isInteger },
    stopoverCity: { type: String, trim: true, default: '' },
    cabinClass: { type: String, enum: CABIN_CLASSES, default: 'economy', index: true },
    price: { type: Number, required: true, min: 1 },
    currency: { type: String, required: true, default: 'TND', uppercase: true, trim: true },
    totalSeats: { type: Number, required: true, min: 1, validate: Number.isInteger },
    availableSeats: {
      type: Number,
      required: true,
      min: 0,
      validate: {
        validator(val) {
          return Number.isInteger(val) && val >= 0 && (this.totalSeats == null || val <= this.totalSeats);
        },
        message: 'Available seats must be between 0 and totalSeats',
      },
    },
    baggageIncluded: { type: String, trim: true, default: '1 bagage cabine 7kg' },
    refundable: { type: Boolean, default: false },
    isDemo: { type: Boolean, default: true },
    isActive: { type: Boolean, default: true, index: true },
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

flightSchema.index({ flightNumber: 1, departureTime: 1, cabinClass: 1 }, { unique: true });
flightSchema.index({ originCode: 1, destinationCode: 1, departureTime: 1, isActive: 1 });

export const Flight = mongoose.model('Flight', flightSchema);
