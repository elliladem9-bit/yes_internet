import mongoose from 'mongoose';

export const localizedTextSchema = new mongoose.Schema(
  {
    fr: { type: String, required: true, trim: true },
    en: { type: String, required: true, trim: true },
    ar: { type: String, required: true, trim: true },
  },
  { _id: false }
);
