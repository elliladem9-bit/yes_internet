import mongoose from 'mongoose';

export const RESERVATION_STATUSES = ['pending', 'confirmed', 'rejected', 'cancelled', 'completed'];

const contactSchema = new mongoose.Schema(
  {
    fullName: { type: String, required: true, trim: true, maxlength: 160 },
    email: { type: String, required: true, trim: true, lowercase: true, maxlength: 160 },
    phone: { type: String, trim: true, default: '', maxlength: 40 },
  },
  { _id: false }
);

const hotelReservationSchema = new mongoose.Schema(
  {
    reservationRef: { type: String, required: true, unique: true, uppercase: true, trim: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    hotelId: { type: mongoose.Schema.Types.ObjectId, ref: 'Hotel', required: true, index: true },
    roomId: { type: mongoose.Schema.Types.ObjectId, ref: 'HotelRoom', required: true, index: true },
    checkIn: { type: Date, required: true, index: true },
    checkOut: { type: Date, required: true },
    nights: { type: Number, required: true, min: 1, validate: Number.isInteger },
    guests: { type: Number, required: true, min: 1, max: 20, validate: Number.isInteger },
    rooms: { type: Number, required: true, min: 1, max: 10, validate: Number.isInteger },
    pricePerNight: { type: Number, required: true, min: 1 },
    totalPrice: { type: Number, required: true, min: 1 },
    currency: { type: String, required: true, default: 'TND', uppercase: true },
    status: { type: String, enum: RESERVATION_STATUSES, default: 'pending', index: true },
    contactInfo: { type: contactSchema, required: true },
    specialRequests: { type: String, trim: true, default: '', maxlength: 1000 },
    idempotencyKey: { type: String, trim: true, default: null },
    inventoryRestored: { type: Boolean, default: false },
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

hotelReservationSchema.index({ userId: 1, createdAt: -1 });
hotelReservationSchema.index({ hotelId: 1, roomId: 1, checkIn: 1, checkOut: 1, status: 1 });
hotelReservationSchema.index(
  { userId: 1, idempotencyKey: 1 },
  { unique: true, partialFilterExpression: { idempotencyKey: { $type: 'string' } } }
);

export const HotelReservation = mongoose.model('HotelReservation', hotelReservationSchema);
