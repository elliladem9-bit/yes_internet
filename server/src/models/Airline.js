import mongoose from 'mongoose';
import { localizedTextSchema } from './common.js';

const airlineSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    iataCode: { type: String, required: true, unique: true, uppercase: true, trim: true, minlength: 2, maxlength: 3 },
    country: { type: localizedTextSchema, required: true },
    description: { type: localizedTextSchema },
    logo: { type: String, trim: true, default: '' },
    rating: { type: Number, min: 0, max: 10, default: 8 },
    isActive: { type: Boolean, default: true },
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

export const Airline = mongoose.model('Airline', airlineSchema);
