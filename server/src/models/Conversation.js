import mongoose from 'mongoose';

const messageSchema = new mongoose.Schema(
  {
    role: { type: String, enum: ['user', 'assistant'], required: true },
    content: { type: String, required: true, maxlength: 4000 },
    language: { type: String, enum: ['fr', 'en', 'ar'], default: 'fr' },
    referencedOfferIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Offer' }],
    referencedHotelIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Hotel' }],
    referencedFlightIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Flight' }],
    referencedDestinationIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Destination' }],
    meta: {
      provider: { type: String, default: 'none' },
      model: { type: String, default: '' },
      grounded: { type: Boolean, default: true },
      fallbackUsed: { type: Boolean, default: false },
    },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: true }
);

const conversationSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true,
    },
    sessionId: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    title: {
      type: String,
      default: 'New travel chat',
      trim: true,
      maxlength: 140,
    },
    language: {
      type: String,
      enum: ['fr', 'en', 'ar'],
      default: 'fr',
    },
    messages: {
      type: [messageSchema],
      default: [],
    },
    lastMessageAt: {
      type: Date,
      default: Date.now,
      index: true,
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

conversationSchema.index({ userId: 1, lastMessageAt: -1 });
conversationSchema.index({ sessionId: 1, lastMessageAt: -1 });

export const Conversation = mongoose.model('Conversation', conversationSchema);
