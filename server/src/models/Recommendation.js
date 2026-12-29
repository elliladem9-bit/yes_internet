import mongoose from 'mongoose';

const scoreBreakdownSchema = new mongoose.Schema(
  {
    budgetScore: { type: Number, required: true, min: 0, max: 100 },
    destinationScore: { type: Number, required: true, min: 0, max: 100 },
    durationScore: { type: Number, required: true, min: 0, max: 100 },
    preferenceScore: { type: Number, required: true, min: 0, max: 100 },
    dateScore: { type: Number, required: true, min: 0, max: 100 },
  },
  { _id: false }
);

const recommendationResultSchema = new mongoose.Schema(
  {
    offerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Offer', required: true },
    score: { type: Number, required: true, min: 0, max: 100 },
    scoreBreakdown: { type: scoreBreakdownSchema, required: true },
    pricePerPersonSnapshot: { type: Number, required: true },
    totalCostSnapshot: { type: Number, required: true },
    currencySnapshot: { type: String, required: true },
    availableSeatsSnapshot: { type: Number, required: true },
    isRelaxedAlternative: { type: Boolean, default: false },
  },
  { _id: false }
);

const recommendationSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true,
    },
    sessionId: { type: String, default: null, trim: true },
    language: { type: String, enum: ['fr', 'en', 'ar'], default: 'fr' },
    criteria: {
      budget: { type: Number, required: true, min: 1 },
      destinationId: { type: mongoose.Schema.Types.ObjectId, ref: 'Destination', default: null },
      region: { type: String, default: null },
      durationDays: { type: Number, default: null, min: 1 },
      travelType: { type: String, default: null },
      travelers: { type: Number, required: true, min: 1, default: 1 },
      preferences: { type: [String], default: [] },
      departureMonth: { type: Number, default: null, min: 1, max: 12 },
    },
    results: { type: [recommendationResultSchema], default: [] },
    explanation: { type: String, required: true },
    meta: {
      algorithmVersion: { type: String, default: '1.0.0' },
      provider: { type: String, default: 'deterministic' },
      model: { type: String, default: '' },
      fallbackUsed: { type: Boolean, default: true },
    },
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

recommendationSchema.index({ userId: 1, createdAt: -1 });
recommendationSchema.index({ createdAt: -1 });

export const Recommendation = mongoose.model('Recommendation', recommendationSchema);
