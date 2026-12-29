import mongoose from 'mongoose';

const contactRequestSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    fullName: { type: String, required: true, trim: true, maxlength: 140 },
    email: { type: String, required: true, trim: true, lowercase: true, maxlength: 160 },
    phone: { type: String, trim: true, default: '', maxlength: 40 },
    subject: { type: String, required: true, trim: true, maxlength: 200 },
    message: { type: String, required: true, trim: true, maxlength: 2000 },
    language: { type: String, enum: ['fr', 'en', 'ar'], default: 'fr' },
    status: { type: String, enum: ['new', 'in_progress', 'resolved'], default: 'new', index: true },
    assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    agentNote: { type: String, trim: true, default: '', maxlength: 1000 },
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

contactRequestSchema.index({ status: 1, createdAt: -1 });

export const ContactRequest = mongoose.model('ContactRequest', contactRequestSchema);
