import mongoose from 'mongoose';
import { localizedTextSchema } from './common.js';

export const ROOM_TYPES = ['standard', 'superior', 'deluxe', 'suite', 'family', 'villa', 'bungalow'];

const hotelRoomSchema = new mongoose.Schema(
  {
    hotelId: { type: mongoose.Schema.Types.ObjectId, ref: 'Hotel', required: true, index: true },
    name: { type: localizedTextSchema, required: true },
    roomType: { type: String, enum: ROOM_TYPES, default: 'standard' },
    description: { type: localizedTextSchema, required: true },
    capacity: { type: Number, required: true, min: 1, max: 10, validate: Number.isInteger },
    bedType: { type: String, required: true, trim: true, maxlength: 120 },
    sizeSqm: { type: Number, min: 1, default: 25 },
    pricePerNight: { type: Number, required: true, min: 1 },
    currency: { type: String, required: true, default: 'TND', uppercase: true, trim: true },
    totalRooms: { type: Number, required: true, min: 1, validate: Number.isInteger },
    availableRooms: {
      type: Number,
      required: true,
      min: 0,
      validate: {
        validator(val) {
          return Number.isInteger(val) && val >= 0 && (this.totalRooms == null || val <= this.totalRooms);
        },
        message: 'Available rooms must be an integer between 0 and totalRooms',
      },
    },
    amenities: { type: [String], default: [] },
    images: { type: [String], default: [] },
    isActive: { type: Boolean, default: true, index: true },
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

hotelRoomSchema.index({ hotelId: 1, isActive: 1, pricePerNight: 1 });

export const HotelRoom = mongoose.model('HotelRoom', hotelRoomSchema);
