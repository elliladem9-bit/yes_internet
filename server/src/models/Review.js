import mongoose from 'mongoose';

export const REVIEW_TARGET_TYPES = ['hotel', 'offer', 'destination', 'flight'];
export const REVIEW_STATUSES = ['published', 'pending', 'hidden'];

const reviewSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    authorName: { type: String, trim: true, default: '', maxlength: 120 },
    targetType: { type: String, enum: REVIEW_TARGET_TYPES, required: true, index: true },
    targetId: { type: mongoose.Schema.Types.ObjectId, required: true, index: true },
    rating: { type: Number, required: true, min: 1, max: 5, validate: Number.isInteger },
    title: { type: String, trim: true, default: '', maxlength: 160 },
    comment: { type: String, required: true, trim: true, maxlength: 2000 },
    language: { type: String, enum: ['fr', 'en', 'ar'], default: 'fr' },
    status: { type: String, enum: REVIEW_STATUSES, default: 'published', index: true },
    isSampleData: { type: Boolean, default: false },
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

reviewSchema.index({ targetType: 1, targetId: 1, status: 1, createdAt: -1 });
reviewSchema.index({ userId: 1, targetType: 1, targetId: 1 }, { unique: true });

export const Review = mongoose.model('Review', reviewSchema);
