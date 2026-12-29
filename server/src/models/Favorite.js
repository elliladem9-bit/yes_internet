import mongoose from 'mongoose';

export const FAVORITE_TYPES = ['hotel', 'offer', 'destination', 'flight'];

const favoriteSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    itemType: { type: String, enum: FAVORITE_TYPES, required: true },
    itemId: { type: mongoose.Schema.Types.ObjectId, required: true, index: true },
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

favoriteSchema.index({ userId: 1, itemType: 1, itemId: 1 }, { unique: true });

export const Favorite = mongoose.model('Favorite', favoriteSchema);
