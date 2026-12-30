import { z } from 'zod';

export const objectIdSchema = z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid ID format');

export const localizedTextValidator = z.object({
  fr: z.string().trim().min(1, 'French text is required').max(4000),
  en: z.string().trim().min(1, 'English text is required').max(4000),
  ar: z.string().trim().min(1, 'Arabic text is required').max(4000),
});

export const languageEnum = z.enum(['fr', 'en', 'ar']);

export const urlValidator = z
  .string()
  .trim()
  .url('Must be a valid URL')
  .refine((v) => v.startsWith('https://') || v.startsWith('http://'), 'URL must use http or https');

export const registerSchema = z.object({
  firstName: z.string().trim().min(2).max(80),
  lastName: z.string().trim().min(2).max(80),
  email: z.string().trim().email().max(160).toLowerCase(),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(128)
    .regex(/[A-Za-z]/, 'Password must contain at least one letter')
    .regex(/[0-9]/, 'Password must contain at least one number'),
  phone: z.string().trim().max(40).optional().default(''),
  preferredLanguage: languageEnum.optional().default('fr'),
});

export const loginSchema = z.object({
  email: z.string().trim().email().toLowerCase(),
  password: z.string().min(1, 'Password is required'),
});

export const updateProfileSchema = z.object({
  firstName: z.string().trim().min(2).max(80).optional(),
  lastName: z.string().trim().min(2).max(80).optional(),
  phone: z.string().trim().max(40).optional(),
  preferredLanguage: languageEnum.optional(),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1),
  newPassword: z
    .string()
    .min(8)
    .max(128)
    .regex(/[A-Za-z]/, 'Password must contain at least one letter')
    .regex(/[0-9]/, 'Password must contain at least one number'),
});

export const adminCreateUserSchema = z.object({
  firstName: z.string().trim().min(2).max(80),
  lastName: z.string().trim().min(2).max(80),
  email: z.string().trim().email().max(160).toLowerCase(),
  password: z.string().min(8).max(128),
  phone: z.string().trim().max(40).optional().default(''),
  role: z.enum(['client', 'agent', 'admin']).default('agent'),
  preferredLanguage: languageEnum.optional().default('fr'),
  isActive: z.boolean().optional().default(true),
});

export const adminUpdateUserSchema = z.object({
  firstName: z.string().trim().min(2).max(80).optional(),
  lastName: z.string().trim().min(2).max(80).optional(),
  phone: z.string().trim().max(40).optional(),
  role: z.enum(['client', 'agent', 'admin']).optional(),
  isActive: z.boolean().optional(),
  preferredLanguage: languageEnum.optional(),
});

export const createDestinationSchema = z.object({
  slug: z.string().trim().min(2).max(80).optional(),
  name: localizedTextValidator,
  country: localizedTextValidator,
  region: z.enum(['north_africa', 'europe', 'middle_east', 'asia', 'americas', 'indian_ocean']),
  description: localizedTextValidator,
  highlights: z.array(localizedTextValidator).max(10).optional().default([]),
  bestSeason: z
    .enum(['spring', 'summer', 'autumn', 'winter', 'spring_autumn', 'year_round'])
    .optional()
    .default('year_round'),
  tags: z
    .array(
      z.enum([
        'beach',
        'culture',
        'adventure',
        'family',
        'luxury',
        'honeymoon',
        'city_break',
        'desert',
        'nature',
        'gastronomy',
      ])
    )
    .optional()
    .default([]),
  coverImage: urlValidator,
  gallery: z.array(urlValidator).max(12).optional().default([]),
  latitude: z.coerce.number().min(-90).max(90).optional().nullable(),
  longitude: z.coerce.number().min(-180).max(180).optional().nullable(),
  attractions: z
    .array(
      z.object({
        name: localizedTextValidator,
        description: localizedTextValidator.optional(),
        latitude: z.coerce.number().min(-90).max(90),
        longitude: z.coerce.number().min(-180).max(180),
      })
    )
    .max(12)
    .optional()
    .default([]),
  isFeatured: z.boolean().optional().default(false),
  isActive: z.boolean().optional().default(true),
});

export const updateDestinationSchema = createDestinationSchema.partial();

const itineraryItemValidator = z.object({
  day: z.coerce.number().int().min(1),
  title: localizedTextValidator,
  description: localizedTextValidator,
});

export const createOfferSchema = z
  .object({
    slug: z.string().trim().min(2).max(100).optional(),
    title: localizedTextValidator,
    summary: localizedTextValidator,
    description: localizedTextValidator,
    destinationId: objectIdSchema,
    pricePerPerson: z.coerce.number().positive(),
    currency: z.string().trim().min(3).max(5).optional().default('TND'),
    durationDays: z.coerce.number().int().min(1).max(60),
    departureDate: z.coerce.date(),
    returnDate: z.coerce.date(),
    totalSeats: z.coerce.number().int().min(1).max(500),
    availableSeats: z.coerce.number().int().min(0).max(500).optional(),
    category: z.enum([
      'package',
      'weekend',
      'honeymoon',
      'family',
      'adventure',
      'luxury',
      'cultural',
      'beach',
    ]),
    tags: z
      .array(
        z.enum([
          'beach',
          'culture',
          'adventure',
          'family',
          'luxury',
          'honeymoon',
          'city_break',
          'desert',
          'nature',
          'gastronomy',
        ])
      )
      .optional()
      .default([]),
    inclusions: z.array(localizedTextValidator).optional().default([]),
    exclusions: z.array(localizedTextValidator).optional().default([]),
    itinerary: z.array(itineraryItemValidator).optional().default([]),
    images: z.array(urlValidator).max(12).optional().default([]),
    isFeatured: z.boolean().optional().default(false),
    isActive: z.boolean().optional().default(true),
  })
  .refine((data) => data.returnDate > data.departureDate, {
    message: 'Return date must be after departure date',
    path: ['returnDate'],
  })
  .refine(
    (data) => data.availableSeats === undefined || data.availableSeats <= data.totalSeats,
    {
      message: 'Available seats cannot exceed total seats',
      path: ['availableSeats'],
    }
  );

export const updateOfferSchema = z.object({
  slug: z.string().trim().min(2).max(100).optional(),
  title: localizedTextValidator.optional(),
  summary: localizedTextValidator.optional(),
  description: localizedTextValidator.optional(),
  destinationId: objectIdSchema.optional(),
  pricePerPerson: z.coerce.number().positive().optional(),
  currency: z.string().trim().min(3).max(5).optional(),
  durationDays: z.coerce.number().int().min(1).max(60).optional(),
  departureDate: z.coerce.date().optional(),
  returnDate: z.coerce.date().optional(),
  totalSeats: z.coerce.number().int().min(1).max(500).optional(),
  availableSeats: z.coerce.number().int().min(0).max(500).optional(),
  category: z
    .enum([
      'package',
      'weekend',
      'honeymoon',
      'family',
      'adventure',
      'luxury',
      'cultural',
      'beach',
    ])
    .optional(),
  tags: z
    .array(
      z.enum([
        'beach',
        'culture',
        'adventure',
        'family',
        'luxury',
        'honeymoon',
        'city_break',
        'desert',
        'nature',
        'gastronomy',
      ])
    )
    .optional(),
  inclusions: z.array(localizedTextValidator).optional(),
  exclusions: z.array(localizedTextValidator).optional(),
  itinerary: z.array(itineraryItemValidator).optional(),
  images: z.array(urlValidator).max(12).optional(),
  isFeatured: z.boolean().optional(),
  isActive: z.boolean().optional(),
});

export const createBookingSchema = z.object({
  offerId: objectIdSchema,
  clientUserId: objectIdSchema.optional(), // allowed only for agent/admin booking on behalf of a client
  travelers: z.coerce.number().int().min(1).max(50),
  requestedDepartureDate: z.coerce.date().optional(),
  paymentMethod: z
    .enum(['card_simulated', 'bank_transfer', 'agency_cash'])
    .optional()
    .default('card_simulated'),
  contactInfo: z
    .object({
      fullName: z.string().trim().min(2).max(160),
      email: z.string().trim().email().max(160),
      phone: z.string().trim().max(40).optional().default(''),
    })
    .optional(),
  specialRequests: z.string().trim().max(1000).optional().default(''),
});

export const updateBookingStatusSchema = z.object({
  status: z.enum(['pending', 'confirmed', 'rejected', 'cancelled', 'completed']),
  agentNotes: z.string().trim().max(1000).optional(),
  cancelReason: z.string().trim().max(500).optional(),
});

export const cancelBookingSchema = z.object({
  cancelReason: z.string().trim().max(500).optional().default(''),
});

export const simulatePaymentSchema = z
  .object({
    bookingId: objectIdSchema.optional(),
    referenceType: z.enum(['HotelReservation', 'FlightReservation']).optional(),
    referenceId: objectIdSchema.optional(),
    method: z.enum(['card_simulated', 'bank_transfer', 'agency_cash']).optional().default('card_simulated'),
    notes: z.string().trim().max(500).optional().default(''),
  })
  .refine((data) => Boolean(data.bookingId || (data.referenceType && data.referenceId)), {
    message: 'bookingId or referenceType + referenceId is required',
    path: ['bookingId'],
  });

export const updatePaymentStatusSchema = z.object({
  status: z.enum(['pending', 'paid', 'failed', 'refunded', 'cancelled']),
  notes: z.string().trim().max(500).optional(),
});

export const chatbotMessageSchema = z.object({
  conversationId: objectIdSchema.optional().nullable(),
  sessionId: z.string().trim().min(4).max(120).optional(),
  message: z.string().trim().min(1, 'Message cannot be empty').max(1500),
  language: languageEnum.optional().default('fr'),
});

export const recommendationRequestSchema = z.object({
  budget: z.coerce.number().positive('Budget must be positive').max(1000000),
  destinationId: objectIdSchema.optional().nullable(),
  region: z
    .enum(['north_africa', 'europe', 'middle_east', 'asia', 'americas', 'indian_ocean'])
    .optional()
    .nullable(),
  durationDays: z.coerce.number().int().min(1).max(60).optional().nullable(),
  travelType: z
    .enum([
      'package',
      'weekend',
      'honeymoon',
      'family',
      'adventure',
      'luxury',
      'cultural',
      'beach',
    ])
    .optional()
    .nullable(),
  travelers: z.coerce.number().int().min(1).max(30).default(1),
  preferences: z.array(z.string().trim().max(40)).max(10).optional().default([]),
  departureMonth: z.coerce.number().int().min(1).max(12).optional().nullable(),
  language: languageEnum.optional().default('fr'),
  sessionId: z.string().trim().max(120).optional().nullable(),
});

export const contactRequestSchema = z.object({
  fullName: z.string().trim().min(2).max(140),
  email: z.string().trim().email().max(160),
  phone: z.string().trim().max(40).optional().default(''),
  subject: z.string().trim().min(3).max(200),
  message: z.string().trim().min(10).max(2000),
  language: languageEnum.optional().default('fr'),
});

export const updateContactRequestSchema = z.object({
  status: z.enum(['new', 'in_progress', 'resolved']),
  agentNote: z.string().trim().max(1000).optional(),
});


export const hotelAmenityEnum = z.enum([
  'wifi',
  'pool',
  'restaurant',
  'parking',
  'air_conditioning',
  'spa',
  'gym',
  'beach_front',
  'bar',
  'room_service',
  'airport_shuttle',
  'breakfast',
  'family_rooms',
  'laundry',
  'business_center',
]);

const travelTagEnum = z.enum([
  'beach',
  'culture',
  'adventure',
  'family',
  'luxury',
  'honeymoon',
  'city_break',
  'desert',
  'nature',
  'gastronomy',
]);

export const createHotelSchema = z.object({
  slug: z.string().trim().min(2).max(100).optional(),
  name: localizedTextValidator,
  destinationId: objectIdSchema,
  address: z.string().trim().min(3).max(300),
  district: z.string().trim().max(120).optional().default(''),
  description: localizedTextValidator,
  starRating: z.coerce.number().int().min(1).max(5),
  guestRating: z.coerce.number().min(0).max(10).optional().default(8.5),
  reviewCount: z.coerce.number().int().min(0).optional().default(0),
  pricePerNight: z.coerce.number().positive(),
  currency: z.string().trim().min(3).max(5).optional().default('TND'),
  amenities: z.array(hotelAmenityEnum).optional().default([]),
  tags: z.array(travelTagEnum).optional().default([]),
  coverImage: urlValidator,
  images: z
    .array(
      z.object({
        url: urlValidator,
        category: z.enum(['exterior', 'room', 'pool', 'restaurant', 'spa', 'beach', 'lobby', 'view', 'other']).optional().default('other'),
        caption: z.string().trim().max(200).optional().default(''),
      })
    )
    .max(15)
    .optional()
    .default([]),
  latitude: z.coerce.number().min(-90).max(90),
  longitude: z.coerce.number().min(-180).max(180),
  checkInTime: z.string().trim().max(10).optional().default('14:00'),
  checkOutTime: z.string().trim().max(10).optional().default('11:00'),
  freeCancellationDays: z.coerce.number().int().min(0).max(60).optional().default(2),
  cancellationPolicy: localizedTextValidator.optional(),
  isFeatured: z.boolean().optional().default(false),
  isActive: z.boolean().optional().default(true),
});

export const updateHotelSchema = createHotelSchema.partial();

const hotelImageTypeEnum = z.enum([
  'exterior',
  'room',
  'pool',
  'restaurant',
  'spa',
  'beach',
  'lobby',
  'view',
  'other',
]);

const imageUrlOrUpload = z
  .string()
  .trim()
  .max(2000)
  .refine(
    (value) => /^\/uploads\/hotels\/[a-zA-Z0-9._-]+$/.test(value) || /^https?:\/\//i.test(value),
    'Must be an http(s) URL or an uploaded hotel image'
  );

export const createHotelImageSchema = z
  .object({
    imageUrl: imageUrlOrUpload.optional(),
    url: imageUrlOrUpload.optional(),
    dataUrl: z.string().trim().max(8_000_000).optional(),
    imageSource: z
      .enum(['google_places', 'unsplash', 'pexels', 'upload', 'manual_url', 'existing'])
      .optional(),
    imageType: hotelImageTypeEnum.optional(),
    category: hotelImageTypeEnum.optional(),
    isPrimary: z.boolean().optional().default(false),
    isOfficial: z.boolean().optional(),
    matchScore: z.coerce.number().min(0).max(100).optional().default(0),
    providerRef: z.string().trim().max(500).optional(),
    providerPlaceId: z.string().trim().max(200).optional(),
    providerName: z.string().trim().max(300).optional(),
    providerUrl: z.string().trim().max(1000).optional(),
    attribution: z.string().trim().max(500).optional(),
    license: z.string().trim().max(500).optional(),
    width: z.coerce.number().min(0).optional().default(0),
    height: z.coerce.number().min(0).optional().default(0),
    thumbnailUrl: z.string().trim().max(2000).optional(),
    caption: z.string().trim().max(200).optional().default(''),
    alt: z.string().trim().max(200).optional().default(''),
    displayOrder: z.coerce.number().optional(),
    order: z.coerce.number().optional(),
  })
  .refine((data) => Boolean(data.dataUrl || data.imageUrl || data.url), {
    message: 'imageUrl, url or dataUrl is required',
    path: ['imageUrl'],
  });

export const updateHotelImageSchema = z.object({
  imageType: hotelImageTypeEnum.optional(),
  category: hotelImageTypeEnum.optional(),
  caption: z.string().trim().max(200).optional(),
  alt: z.string().trim().max(200).optional(),
  isPrimary: z.boolean().optional(),
  displayOrder: z.coerce.number().optional(),
  order: z.coerce.number().optional(),
});

export const searchHotelImagesSchema = z.object({
  limit: z.coerce.number().int().min(1).max(16).optional().default(8),
});

const hexColorValidator = z.string().trim().regex(/^#[0-9a-fA-F]{6}$/, 'Must be a hex color (#RRGGBB)');
const promotionPageEnum = z.enum([
  'all',
  'home',
  'hotels',
  'flights',
  'destinations',
  'offers',
  'recommendations',
  'about',
  'contact',
]);

const optionalDate = z.preprocess(
  (value) => (value === '' || value === null || value === undefined ? null : value),
  z.coerce.date().nullable()
);

const promotionLink = z
  .string()
  .trim()
  .max(500)
  .refine(
    (value) => !value || value.startsWith('/') || /^https?:\/\//i.test(value),
    'Link must be a relative path or an http(s) URL'
  );

export const createPromotionSchema = z.object({
  message: z.string().trim().min(1).max(300),
  backgroundColor: hexColorValidator.optional().default('#0B2545'),
  textColor: hexColorValidator.optional().default('#E0F2FE'),
  linkUrl: promotionLink.optional().default(''),
  isActive: z.boolean().optional().default(true),
  isFeatured: z.boolean().optional().default(false),
  startDate: optionalDate.optional(),
  endDate: optionalDate.optional(),
  displayOrder: z.coerce.number().int().optional().default(0),
  displayDuration: z.coerce.number().int().min(3).max(60).optional().default(7),
  pages: z.array(promotionPageEnum).min(1).optional().default(['all']),
});

export const updatePromotionSchema = createPromotionSchema.partial();

export const createHotelRoomSchema = z
  .object({
    name: localizedTextValidator,
    roomType: z.enum(['standard', 'superior', 'deluxe', 'suite', 'family', 'villa', 'bungalow']).optional().default('standard'),
    description: localizedTextValidator,
    capacity: z.coerce.number().int().min(1).max(10),
    bedType: z.string().trim().min(2).max(120),
    sizeSqm: z.coerce.number().min(1).optional().default(25),
    pricePerNight: z.coerce.number().positive(),
    currency: z.string().trim().min(3).max(5).optional().default('TND'),
    totalRooms: z.coerce.number().int().min(1).max(500),
    availableRooms: z.coerce.number().int().min(0).max(500).optional(),
    amenities: z.array(z.string().trim().max(60)).optional().default([]),
    images: z.array(urlValidator).max(12).optional().default([]),
    isActive: z.boolean().optional().default(true),
  })
  .refine((data) => data.availableRooms === undefined || data.availableRooms <= data.totalRooms, {
    message: 'Available rooms cannot exceed total rooms',
    path: ['availableRooms'],
  });

export const updateHotelRoomSchema = z.object({
  name: localizedTextValidator.optional(),
  roomType: z.enum(['standard', 'superior', 'deluxe', 'suite', 'family', 'villa', 'bungalow']).optional(),
  description: localizedTextValidator.optional(),
  capacity: z.coerce.number().int().min(1).max(10).optional(),
  bedType: z.string().trim().min(2).max(120).optional(),
  sizeSqm: z.coerce.number().min(1).optional(),
  pricePerNight: z.coerce.number().positive().optional(),
  currency: z.string().trim().min(3).max(5).optional(),
  totalRooms: z.coerce.number().int().min(1).max(500).optional(),
  availableRooms: z.coerce.number().int().min(0).max(500).optional(),
  amenities: z.array(z.string().trim().max(60)).optional(),
  images: z.array(urlValidator).max(12).optional(),
  isActive: z.boolean().optional(),
});

const reservationContactSchema = z.object({
  fullName: z.string().trim().min(2).max(160),
  email: z.string().trim().email().max(160),
  phone: z.string().trim().max(40).optional().default(''),
});

export const createHotelReservationSchema = z
  .object({
    hotelId: objectIdSchema,
    roomId: objectIdSchema,
    checkIn: z.coerce.date(),
    checkOut: z.coerce.date(),
    guests: z.coerce.number().int().min(1).max(20),
    rooms: z.coerce.number().int().min(1).max(10).optional().default(1),
    contactInfo: reservationContactSchema.optional(),
    specialRequests: z.string().trim().max(1000).optional().default(''),
    paymentMethod: z.enum(['card_simulated', 'bank_transfer', 'agency_cash']).optional().default('card_simulated'),
    clientUserId: objectIdSchema.optional(),
    idempotencyKey: z.string().trim().min(8).max(120).optional(),
  })
  .refine((data) => data.checkOut > data.checkIn, {
    message: 'Check-out date must be after check-in date',
    path: ['checkOut'],
  });

export const createFlightReservationSchema = z.object({
  flightId: objectIdSchema,
  passengers: z.coerce.number().int().min(1).max(20),
  cabinClass: z.enum(['economy', 'business', 'first']).optional(),
  passengerNames: z.array(z.string().trim().min(2).max(120)).max(20).optional().default([]),
  contactInfo: reservationContactSchema.optional(),
  specialRequests: z.string().trim().max(1000).optional().default(''),
  paymentMethod: z.enum(['card_simulated', 'bank_transfer', 'agency_cash']).optional().default('card_simulated'),
  clientUserId: objectIdSchema.optional(),
  idempotencyKey: z.string().trim().min(8).max(120).optional(),
});

export const createAirlineSchema = z.object({
  name: z.string().trim().min(2).max(120),
  iataCode: z.string().trim().min(2).max(3).toUpperCase(),
  country: localizedTextValidator,
  description: localizedTextValidator.optional(),
  logo: z.string().trim().max(500).optional().default(''),
  rating: z.coerce.number().min(0).max(10).optional().default(8),
  isActive: z.boolean().optional().default(true),
});

export const createFlightSchema = z
  .object({
    flightNumber: z.string().trim().min(3).max(12).toUpperCase(),
    airlineId: objectIdSchema,
    originCode: z.string().trim().length(3).toUpperCase(),
    originCity: localizedTextValidator,
    originAirport: z.string().trim().min(2).max(150),
    originCountry: localizedTextValidator.optional(),
    destinationCode: z.string().trim().length(3).toUpperCase(),
    destinationCity: localizedTextValidator,
    destinationAirport: z.string().trim().min(2).max(150),
    destinationCountry: localizedTextValidator.optional(),
    departureTime: z.coerce.date(),
    arrivalTime: z.coerce.date(),
    durationMinutes: z.coerce.number().int().min(30).max(2400),
    stops: z.coerce.number().int().min(0).max(4).optional().default(0),
    stopoverCity: z.string().trim().max(120).optional().default(''),
    cabinClass: z.enum(['economy', 'business', 'first']).optional().default('economy'),
    price: z.coerce.number().positive(),
    currency: z.string().trim().min(3).max(5).optional().default('TND'),
    totalSeats: z.coerce.number().int().min(1).max(600),
    availableSeats: z.coerce.number().int().min(0).max(600).optional(),
    baggageIncluded: z.string().trim().max(120).optional().default('1 bagage cabine 7kg'),
    refundable: z.boolean().optional().default(false),
    isDemo: z.boolean().optional().default(true),
    isActive: z.boolean().optional().default(true),
  })
  .refine((data) => data.arrivalTime > data.departureTime, {
    message: 'Arrival time must be after departure time',
    path: ['arrivalTime'],
  })
  .refine((data) => data.availableSeats === undefined || data.availableSeats <= data.totalSeats, {
    message: 'Available seats cannot exceed total seats',
    path: ['availableSeats'],
  });

export const updateFlightSchema = z.object({
  flightNumber: z.string().trim().min(3).max(12).toUpperCase().optional(),
  airlineId: objectIdSchema.optional(),
  originCode: z.string().trim().length(3).toUpperCase().optional(),
  originCity: localizedTextValidator.optional(),
  originAirport: z.string().trim().min(2).max(150).optional(),
  originCountry: localizedTextValidator.optional(),
  destinationCode: z.string().trim().length(3).toUpperCase().optional(),
  destinationCity: localizedTextValidator.optional(),
  destinationAirport: z.string().trim().min(2).max(150).optional(),
  destinationCountry: localizedTextValidator.optional(),
  departureTime: z.coerce.date().optional(),
  arrivalTime: z.coerce.date().optional(),
  durationMinutes: z.coerce.number().int().min(30).max(2400).optional(),
  stops: z.coerce.number().int().min(0).max(4).optional(),
  stopoverCity: z.string().trim().max(120).optional(),
  cabinClass: z.enum(['economy', 'business', 'first']).optional(),
  price: z.coerce.number().positive().optional(),
  currency: z.string().trim().min(3).max(5).optional(),
  totalSeats: z.coerce.number().int().min(1).max(600).optional(),
  availableSeats: z.coerce.number().int().min(0).max(600).optional(),
  baggageIncluded: z.string().trim().max(120).optional(),
  refundable: z.boolean().optional(),
  isDemo: z.boolean().optional(),
  isActive: z.boolean().optional(),
});

export const createReviewSchema = z.object({
  targetType: z.enum(['hotel', 'offer', 'destination', 'flight']),
  targetId: objectIdSchema,
  rating: z.coerce.number().int().min(1).max(5),
  title: z.string().trim().max(160).optional().default(''),
  comment: z.string().trim().min(3).max(2000),
  language: languageEnum.optional().default('fr'),
});

export const updateReviewSchema = z.object({
  status: z.enum(['published', 'pending', 'hidden']),
});

export const favoriteSchema = z.object({
  itemType: z.enum(['hotel', 'offer', 'destination', 'flight']),
  itemId: objectIdSchema,
});
