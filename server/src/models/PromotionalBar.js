import mongoose from 'mongoose';

export const PROMOTION_PAGES = [
  'all',
  'home',
  'hotels',
  'flights',
  'destinations',
  'offers',
  'recommendations',
  'about',
  'contact',
];

const hexColor = (value) => /^#[0-9a-fA-F]{6}$/.test(String(value || ''));

const promotionalBarSchema = new mongoose.Schema(
  {
    message: { type: String, required: true, trim: true, maxlength: 300 },
    backgroundColor: {
      type: String,
      default: '#0B2545',
      validate: { validator: hexColor, message: 'backgroundColor must be a valid hex color' },
    },
    textColor: {
      type: String,
      default: '#E0F2FE',
      validate: { validator: hexColor, message: 'textColor must be a valid hex color' },
    },
    linkUrl: { type: String, trim: true, default: '', maxlength: 500 },
    isActive: { type: Boolean, default: true, index: true },
    isFeatured: { type: Boolean, default: false, index: true },
    startDate: { type: Date, default: null },
    endDate: { type: Date, default: null },
    displayOrder: { type: Number, default: 0, index: true },
    displayDuration: { type: Number, default: 7, min: 3, max: 60 },
    pages: {
      type: [String],
      enum: PROMOTION_PAGES,
      default: ['all'],
      validate: {
        validator: (value) => Array.isArray(value) && value.length > 0,
        message: 'At least one page must be selected',
      },
    },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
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

promotionalBarSchema.pre('validate', function normalizePromotion(next) {
  if (!Array.isArray(this.pages) || this.pages.length === 0) this.pages = ['all'];
  if (this.pages.includes('all')) this.pages = ['all'];
  if (this.startDate && this.endDate && this.endDate < this.startDate) {
    return next(new Error('endDate must be after startDate'));
  }
  return next();
});

promotionalBarSchema.index({ isActive: 1, startDate: 1, endDate: 1, displayOrder: 1 });

export const PromotionalBar = mongoose.model('PromotionalBar', promotionalBarSchema);
