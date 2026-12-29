import mongoose from 'mongoose';
import { CABIN_CLASSES } from './Flight.js';
import { RESERVATION_STATUSES } from './HotelReservation.js';

const flightReservationSchema = new mongoose.Schema(
  {
    reservationRef: { type: String, required: true, unique: true, uppercase: true, trim: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    flightId: { type: mongoose.Schema.Types.ObjectId, ref: 'Flight', required: true, index: true },
    passengers: { type: Number, required: true, min: 1, max: 20, validate: Number.isInteger },
    cabinClass: { type: String, enum: CABIN_CLASSES, default: 'economy' },
    passengerNames: { type: [String], default: [] },
    unitPrice: { type: Number, required: true, min: 1 },
    totalPrice: { type: Number, required: true, min: 1 },
    currency: { type: String, required: true, default: 'TND', uppercase: true },
    status: { type: String, enum: RESERVATION_STATUSES, default: 'pending', index: true },
    contactInfo: {
      fullName: { type: String, required: true, trim: true, maxlength: 160 },
      email: { type: String, required: true, trim: true, lowercase: true, maxlength: 160 },
      phone: { type: String, trim: true, default: '', maxlength: 40 },
    },
    specialRequests: { type: String, trim: true, default: '', maxlength: 1000 },
    idempotencyKey: { type: String, trim: true, default: null },
    seatsRestored: { type: Boolean, default: false },
    handledBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    createdByAgent: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    cancelledAt: { type: Date, default: null },
    cancelReason: { type: String, trim: true, default: '', maxlength: 500 },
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

flightReservationSchema.index({ userId: 1, createdAt: -1 });
flightReservationSchema.index({ flightId: 1, status: 1 });
flightReservationSchema.index(
  { userId: 1, idempotencyKey: 1 },
  { unique: true, partialFilterExpression: { idempotencyKey: { $type: 'string' } } }
);

export const FlightReservation = mongoose.model('FlightReservation', flightReservationSchema);
