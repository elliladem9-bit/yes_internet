import mongoose from 'mongoose';

export const IMAGE_CATEGORIES = ['exterior', 'room', 'pool', 'restaurant', 'spa', 'beach', 'lobby', 'view', 'other'];

const hotelImageSchema = new mongoose.Schema(
  {
    hotelId: { type: mongoose.Schema.Types.ObjectId, ref: 'Hotel', required: true, index: true },
    url: { type: String, required: true, trim: true },
    category: { type: String, enum: IMAGE_CATEGORIES, default: 'other' },
    caption: { type: String, trim: true, default: '', maxlength: 200 },
    order: { type: Number, default: 0 },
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

hotelImageSchema.index({ hotelId: 1, order: 1 });

export const HotelImage = mongoose.model('HotelImage', hotelImageSchema);
