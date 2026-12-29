import mongoose from 'mongoose';

export const BOOKING_STATUSES = ['pending', 'confirmed', 'rejected', 'cancelled', 'completed'];

const bookingSchema = new mongoose.Schema(
  {
    bookingRef: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    offerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Offer',
      required: true,
      index: true,
    },
    travelers: {
      type: Number,
      required: true,
      min: 1,
      max: 50,
      validate: Number.isInteger,
    },
    requestedDepartureDate: {
      type: Date,
      required: true,
    },
    unitPrice: {
      type: Number,
      required: true,
      min: 1,
    },
    totalPrice: {
      type: Number,
      required: true,
      min: 1,
    },
    currency: {
      type: String,
      required: true,
      default: 'TND',
      uppercase: true,
    },
    status: {
      type: String,
      enum: BOOKING_STATUSES,
      default: 'pending',
      index: true,
    },
    contactInfo: {
      fullName: { type: String, required: true, trim: true, maxlength: 160 },
      email: { type: String, required: true, trim: true, lowercase: true, maxlength: 160 },
      phone: { type: String, trim: true, default: '', maxlength: 40 },
    },
    specialRequests: { type: String, trim: true, default: '', maxlength: 1000 },
    agentNotes: { type: String, trim: true, default: '', maxlength: 1000 },
    handledBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    cancelledAt: { type: Date, default: null },
    cancelReason: { type: String, trim: true, default: '', maxlength: 500 },
    seatRestored: { type: Boolean, default: false },
    createdByAgent: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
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

bookingSchema.index({ userId: 1, createdAt: -1 });
bookingSchema.index({ status: 1, createdAt: -1 });
bookingSchema.index({ offerId: 1, status: 1 });

export const Booking = mongoose.model('Booking', bookingSchema);
