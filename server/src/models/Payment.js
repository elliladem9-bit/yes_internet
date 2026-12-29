import mongoose from 'mongoose';

export const PAYMENT_METHODS = ['card_simulated', 'bank_transfer', 'agency_cash'];
export const PAYMENT_STATUSES = ['pending', 'paid', 'failed', 'refunded', 'cancelled'];
export const PAYMENT_REFERENCE_TYPES = ['Booking', 'HotelReservation', 'FlightReservation'];

const paymentSchema = new mongoose.Schema(
  {
    bookingId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Booking',
      default: null,
      index: true,
    },
    referenceType: {
      type: String,
      enum: PAYMENT_REFERENCE_TYPES,
      default: 'Booking',
      index: true,
    },
    referenceId: {
      type: mongoose.Schema.Types.ObjectId,
      default: null,
      index: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    amount: {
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
    method: {
      type: String,
      enum: PAYMENT_METHODS,
      default: 'card_simulated',
    },
    provider: {
      type: String,
      default: 'simulated',
      trim: true,
    },
    status: {
      type: String,
      enum: PAYMENT_STATUSES,
      default: 'pending',
      index: true,
    },
    transactionRef: {
      type: String,
      unique: true,
      sparse: true,
      trim: true,
      uppercase: true,
    },
    paidAt: { type: Date, default: null },
    refundedAt: { type: Date, default: null },
    notes: { type: String, trim: true, default: '', maxlength: 500 },
    confirmedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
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

paymentSchema.index({ userId: 1, createdAt: -1 });
paymentSchema.index({ referenceType: 1, referenceId: 1 });
paymentSchema.pre('validate', function syncReference(next) {
  if (this.referenceType === 'Booking' && this.bookingId && !this.referenceId) {
    this.referenceId = this.bookingId;
  }
  next();
});
paymentSchema.index({ status: 1, paidAt: -1 });

export const Payment = mongoose.model('Payment', paymentSchema);
