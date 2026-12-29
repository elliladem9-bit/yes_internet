import mongoose from 'mongoose';

const chatMessageSchema = new mongoose.Schema(
  {
    conversationId: { type: mongoose.Schema.Types.ObjectId, ref: 'Conversation', required: true, index: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null, index: true },
    sessionId: { type: String, required: true, trim: true, index: true },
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

chatMessageSchema.index({ conversationId: 1, createdAt: 1 });
chatMessageSchema.index({ userId: 1, createdAt: -1 });

export const ChatMessage = mongoose.model('ChatMessage', chatMessageSchema);
