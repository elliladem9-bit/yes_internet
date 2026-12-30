import mongoose from 'mongoose';

export const IMAGE_CATEGORIES = [
  'exterior',
  'room',
  'pool',
  'restaurant',
  'spa',
  'beach',
  'lobby',
  'view',
  'other',
];
export const IMAGE_TYPES = IMAGE_CATEGORIES;
export const IMAGE_SOURCES = [
  'google_places',
  'unsplash',
  'pexels',
  'upload',
  'manual_url',
  'existing',
];

const hotelImageSchema = new mongoose.Schema(
  {
    hotelId: { type: mongoose.Schema.Types.ObjectId, ref: 'Hotel', required: true, index: true },
    imageUrl: { type: String, trim: true, default: '' },
    // Kept for backward compatibility with the original API and existing clients.
    url: { type: String, trim: true, default: '' },
    imageSource: { type: String, enum: IMAGE_SOURCES, default: 'manual_url', index: true },
    imageType: { type: String, enum: IMAGE_TYPES, default: 'other' },
    category: { type: String, enum: IMAGE_CATEGORIES, default: 'other' },
    isPrimary: { type: Boolean, default: false, index: true },
    isOfficial: { type: Boolean, default: false },
    matchScore: { type: Number, min: 0, max: 100, default: 0 },
    providerRef: { type: String, trim: true, default: null },
    providerPlaceId: { type: String, trim: true, default: null },
    providerName: { type: String, trim: true, default: '' },
    providerUrl: { type: String, trim: true, default: '' },
    attribution: { type: String, trim: true, default: '', maxlength: 500 },
    license: { type: String, trim: true, default: '', maxlength: 500 },
    width: { type: Number, min: 0, default: 0 },
    height: { type: Number, min: 0, default: 0 },
    thumbnailUrl: { type: String, trim: true, default: '' },
    caption: { type: String, trim: true, default: '', maxlength: 200 },
    alt: { type: String, trim: true, default: '', maxlength: 200 },
    displayOrder: { type: Number, default: 0 },
    order: { type: Number, default: 0 },
  },
  {
    timestamps: true,
    toJSON: {
      transform: (_doc, ret) => {
        ret.imageUrl = ret.imageUrl || ret.url;
        ret.url = ret.url || ret.imageUrl;
        ret.imageType = ret.imageType || ret.category || 'other';
        ret.category = ret.category || ret.imageType || 'other';
        ret.displayOrder = Number.isFinite(ret.displayOrder) ? ret.displayOrder : ret.order || 0;
        ret.order = Number.isFinite(ret.order) ? ret.order : ret.displayOrder || 0;
        ret.isPrimary = Boolean(ret.isPrimary);
        ret.isOfficial = Boolean(ret.isOfficial);
        delete ret.__v;
        return ret;
      },
    },
  }
);

hotelImageSchema.pre('validate', function normalizeImageFields(next) {
  if (!this.imageUrl && this.url) this.imageUrl = this.url;
  if (!this.url && this.imageUrl) this.url = this.imageUrl;

  if (!this.imageType && this.category) this.imageType = this.category;
  if (!this.category && this.imageType) this.category = this.imageType;

  if ((this.displayOrder === undefined || this.displayOrder === null) && Number.isFinite(this.order)) {
    this.displayOrder = this.order;
  }
  if ((this.order === undefined || this.order === null) && Number.isFinite(this.displayOrder)) {
    this.order = this.displayOrder;
  }

  if (!this.imageUrl) {
    return next(new Error('An image URL is required'));
  }
  return next();
});

hotelImageSchema.index({ hotelId: 1, isPrimary: -1, displayOrder: 1, order: 1 });
hotelImageSchema.index(
  { hotelId: 1, providerRef: 1 },
  { unique: true, partialFilterExpression: { providerRef: { $type: 'string' } } }
);

export const HotelImage = mongoose.model('HotelImage', hotelImageSchema);
