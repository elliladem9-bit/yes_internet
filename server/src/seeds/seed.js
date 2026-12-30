import bcrypt from 'bcryptjs';
import { connectDB, disconnectDB } from '../config/db.js';
import { Airline } from '../models/Airline.js';
import { Booking } from '../models/Booking.js';
import { ContactRequest } from '../models/ContactRequest.js';
import { Conversation } from '../models/Conversation.js';
import { Destination } from '../models/Destination.js';
import { Favorite } from '../models/Favorite.js';
import { Flight } from '../models/Flight.js';
import { FlightReservation } from '../models/FlightReservation.js';
import { Hotel } from '../models/Hotel.js';
import { HotelImage } from '../models/HotelImage.js';
import { HotelReservation } from '../models/HotelReservation.js';
import { HotelRoom } from '../models/HotelRoom.js';
import { Offer } from '../models/Offer.js';
import { Payment } from '../models/Payment.js';
import { Recommendation } from '../models/Recommendation.js';
import { Review } from '../models/Review.js';
import { User } from '../models/User.js';
import { seedSamplePromotions } from './samplePromotions.js';
import {
  TND_PER_LEGACY_EUR,
  buildSampleFlights,
  destinationGeo,
  extraDestinations,
  hotelImagesForIndex,
  sampleAirlines,
  sampleHotels,
} from './travelData.js';

const OFFER_TND_PRICES = {
  'demo-marrakech-riad-desert-4d': 1428,
  'demo-istanbul-bosphorus-6d': 2346,
  'demo-paris-romantic-weekend-4d': 1904,
  'demo-dubai-luxury-desert-5d': 4012,
  'demo-bali-nature-adventure-9d': 4930,
  'demo-lisbon-atlantic-break-5d': 1666,
  'demo-cairo-pyramids-nile-5d': 1802,
  'demo-maldives-honeymoon-7d': 7310,
  'demo-marrakech-luxury-spa-5d': 2686,
  'demo-istanbul-express-4d': 1343,
};

const legacyCurrencyMigration = async () => {
  const rate = TND_PER_LEGACY_EUR;
  const mul = (field) => ({ $round: [{ $multiply: [field, rate] }, 0] });

  const offers = await Offer.updateMany(
    { currency: { $ne: 'TND' }, pricePerPerson: { $type: 'number' } },
    [{ $set: { pricePerPerson: mul('$pricePerPerson'), currency: 'TND' } }]
  );
  const bookings = await Booking.updateMany(
    { currency: { $ne: 'TND' } },
    [
      {
        $set: {
          unitPrice: mul('$unitPrice'),
          totalPrice: mul('$totalPrice'),
          currency: 'TND',
        },
      },
    ]
  );
  const payments = await Payment.updateMany(
    { currency: { $ne: 'TND' } },
    [{ $set: { amount: mul('$amount'), currency: 'TND' } }]
  );

  const recs = await Recommendation.find({ 'results.currencySnapshot': { $ne: 'TND' } });
  for (const rec of recs) {
    const criteria = rec.criteria ? { ...(rec.criteria.toObject?.() ?? rec.criteria) } : rec.criteria;
    const rawResults = rec.results || [];
    const hasLegacyCurrency = rawResults.some((r) => r.currencySnapshot && r.currencySnapshot !== 'TND');
    if (hasLegacyCurrency && criteria && typeof criteria.budget === 'number') {
      criteria.budget = Math.round(criteria.budget * rate);
    }
    const results = rawResults.map((r) => {
      const item = r.toObject ? r.toObject() : { ...r };
      if (item.currencySnapshot !== 'TND') {
        item.pricePerPersonSnapshot = Math.round((item.pricePerPersonSnapshot || 0) * rate);
        item.totalCostSnapshot = Math.round((item.totalCostSnapshot || 0) * rate);
        item.currencySnapshot = 'TND';
      }
      return item;
    });
    await Recommendation.updateOne({ _id: rec._id }, { $set: { criteria, results } });
  }

  const legacyConversations = await Conversation.find({ 'messages.content': /500 EUR/ });
  for (const conv of legacyConversations) {
    conv.messages.forEach((m) => {
      if (m.content?.includes('500 EUR')) {
        m.content = m.content.replace('500 EUR', '1 700 DT');
      }
    });
    await conv.save();
  }

  return {
    offers: offers.modifiedCount || 0,
    bookings: bookings.modifiedCount || 0,
    payments: payments.modifiedCount || 0,
    recommendations: recs.length,
  };
};

const reviewTexts = [
  {
    lang: 'fr',
    title: 'Séjour très agréable',
    comment: (hotel) => `Excellent accueil à ${hotel.name.fr}. Chambre impeccable, petit-déjeuner généreux et emplacement pratique pour visiter la destination.`,
  },
  {
    lang: 'ar',
    title: 'إقامة رائعة',
    comment: (hotel) => `تجربة ممتازة في ${hotel.name.ar}. الخدمة راقية والغرف نظيفة والمطعم لذيذ. أنصح به بشدة.`,
  },
  {
    lang: 'en',
    title: 'Great stay',
    comment: (hotel) => `Really enjoyed our stay at ${hotel.name.en}. Friendly staff, clean rooms and a very convenient location.`,
  },
];

const daysFromNow = (days) => {
  const d = new Date();
  d.setUTCHours(9, 0, 0, 0);
  d.setUTCDate(d.getUTCDate() + days);
  return d;
};

const sampleDestinations = [
  {
    slug: 'marrakech',
    name: { fr: 'Marrakech', en: 'Marrakech', ar: 'مراكش' },
    country: { fr: 'Maroc', en: 'Morocco', ar: 'المغرب' },
    region: 'north_africa',
    bestSeason: 'spring_autumn',
    tags: ['culture', 'desert', 'gastronomy', 'luxury'],
    coverImage: 'https://images.unsplash.com/photo-1597212618440-806262de4f6b?auto=format&fit=crop&w=1200&q=80',
    gallery: [
      'https://images.unsplash.com/photo-1539020140153-e479b8c22e70?auto=format&fit=crop&w=1200&q=80',
    ],
    description: {
      fr: 'Ville ocre emblématique mêlant médina historique, riads raffinés, palmeraies et excursions vers le désert d’Agafay (données de démonstration).',
      en: 'Iconic ochre city blending a historic medina, boutique riads, palm groves, and Agafay desert escapes (sample demonstration data).',
      ar: 'المدينة الحمراء الساحرة التي تجمع بين المدينة القديمة والرياضات الأصيلة ورحلات الصحراء (بيانات تجريبية).',
    },
    highlights: [
      { fr: 'Médina & souks traditionnels', en: 'Historic medina & souks', ar: 'المدينة القديمة والأسواق التقليدية' },
      { fr: 'Dîner sous les étoiles au désert', en: 'Starlit desert camp dinner', ar: 'عشاء تحت النجوم في الصحراء' },
      { fr: 'Jardins de la Ménara et Majorelle', en: 'Iconic botanical gardens', ar: 'الحدائق النباتية الشهيرة' },
    ],
    isFeatured: true,
  },
  {
    slug: 'istanbul',
    name: { fr: 'Istanbul', en: 'Istanbul', ar: 'إسطنبول' },
    country: { fr: 'Turquie', en: 'Turkey', ar: 'تركيا' },
    region: 'middle_east',
    bestSeason: 'spring_autumn',
    tags: ['culture', 'city_break', 'gastronomy', 'family'],
    coverImage: 'https://images.unsplash.com/photo-1524231757912-21f4fe3a7200?auto=format&fit=crop&w=1200&q=80',
    gallery: [],
    description: {
      fr: 'Pont fascinant entre l’Europe et l’Asie, célèbre pour le Bosphore, Sainte-Sophie et ses marchés animés (données de démonstration).',
      en: 'A captivating bridge between Europe and Asia, famed for the Bosphorus, historic mosques, and vibrant bazaars (sample demo data).',
      ar: 'جسر ساحر بين أوروبا وآسيا يشتهر بمضيق البوسفور والمعالم التاريخية والأسواق الحيوية (بيانات تجريبية).',
    },
    highlights: [
      { fr: 'Croisière sur le Bosphore', en: 'Bosphorus sunset cruise', ar: 'رحلة بحرية في البوسفور' },
      { fr: 'Grand Bazar & Palais Topkapi', en: 'Grand Bazaar & Topkapi Palace', ar: 'البازار الكبير وقصر طوب قابي' },
    ],
    isFeatured: true,
  },
  {
    slug: 'paris',
    name: { fr: 'Paris', en: 'Paris', ar: 'باريس' },
    country: { fr: 'France', en: 'France', ar: 'فرنسا' },
    region: 'europe',
    bestSeason: 'spring_autumn',
    tags: ['culture', 'city_break', 'honeymoon', 'gastronomy'],
    coverImage: 'https://images.unsplash.com/photo-1502602898657-3e91760cbb34?auto=format&fit=crop&w=1200&q=80',
    gallery: [],
    description: {
      fr: 'Capitale intemporelle de l’art, de la gastronomie et du romantisme le long de la Seine (données de démonstration).',
      en: 'Timeless capital of art, gastronomy, and romance along the Seine River (sample demonstration data).',
      ar: 'عاصمة الفن والثقافة والرومانسية على ضفاف نهر السين (بيانات تجريبية).',
    },
    highlights: [
      { fr: 'Croisière panoramique sur la Seine', en: 'Panoramic Seine cruise', ar: 'جولة بانورامية في نهر السين' },
      { fr: 'Musée du Louvre & Montmartre', en: 'Louvre Museum & Montmartre', ar: 'متحف اللوفر وحي مونمارتر' },
    ],
    isFeatured: true,
  },
  {
    slug: 'dubai',
    name: { fr: 'Dubaï', en: 'Dubai', ar: 'دبي' },
    country: { fr: 'Émirats Arabes Unis', en: 'United Arab Emirates', ar: 'الإمارات العربية المتحدة' },
    region: 'middle_east',
    bestSeason: 'winter',
    tags: ['luxury', 'family', 'desert', 'beach', 'city_break'],
    coverImage: 'https://images.unsplash.com/photo-1512453979798-5ea266f8880c?auto=format&fit=crop&w=1200&q=80',
    gallery: [],
    description: {
      fr: 'Métropole futuriste alliant plages dorées, gratte-ciel iconiques et safaris dans le désert (données de démonstration).',
      en: 'Futuristic metropolis combining golden beaches, iconic skyscrapers, and luxury desert safaris (sample demo data).',
      ar: 'مدينة عصرية تجمع بين الشواطئ الذهبية وناطحات السحاب ورحلات السفاري الصحراوية (بيانات تجريبية).',
    },
    highlights: [
      { fr: 'Safari 4x4 dans les dunes', en: '4x4 dune desert safari', ar: 'رحلة سفاري بالصحراء' },
      { fr: 'Panorama Burj Khalifa & Marina', en: 'Skyline views & Marina', ar: 'إطلالات بانورامية والمارينا' },
    ],
    isFeatured: true,
  },
  {
    slug: 'bali',
    name: { fr: 'Bali', en: 'Bali', ar: 'بالي' },
    country: { fr: 'Indonésie', en: 'Indonesia', ar: 'إندونيسيا' },
    region: 'asia',
    bestSeason: 'summer',
    tags: ['beach', 'nature', 'honeymoon', 'adventure'],
    coverImage: 'https://images.unsplash.com/photo-1537996194471-e657df975ab4?auto=format&fit=crop&w=1200&q=80',
    gallery: [],
    description: {
      fr: 'Île tropicale réputée pour ses rizières en terrasses, ses temples sereins et ses plages volcaniques (données de démonstration).',
      en: 'Tropical island famed for terraced rice fields, serene temples, and lush coastal retreats (sample demo data).',
      ar: 'جزيرة استوائية معروفة بمدرجات الأرز الخضراء والشواطئ الهادئة والطبيعة الساحرة (بيانات تجريبية).',
    },
    highlights: [
      { fr: 'Rizières d’Ubud & cascades', en: 'Ubud rice terraces & waterfalls', ar: 'مدرجات أرز أوبود والشلالات' },
      { fr: 'Couchers de soleil à Uluwatu', en: 'Uluwatu cliffside sunsets', ar: 'غروب الشمس في أولواتو' },
    ],
    isFeatured: true,
  },
  {
    slug: 'lisbon',
    name: { fr: 'Lisbonne', en: 'Lisbon', ar: 'لشبونة' },
    country: { fr: 'Portugal', en: 'Portugal', ar: 'البرتغال' },
    region: 'europe',
    bestSeason: 'spring_autumn',
    tags: ['city_break', 'culture', 'gastronomy', 'beach'],
    coverImage: 'https://images.unsplash.com/photo-1555881400-74d7acaacd8b?auto=format&fit=crop&w=1200&q=80',
    gallery: [],
    description: {
      fr: 'Ville lumineuse aux tramways jaunes, façades en azulejos et panoramas sur l’Atlantique (données de démonstration).',
      en: 'Sun-drenched hillside city known for yellow trams, tiled facades, and Atlantic viewpoints (sample demo data).',
      ar: 'مدينة مشمسة تشتهر بالترام الأصفر والواجهات المزخرفة وإطلالات المحيط الأطلسي (بيانات تجريبية).',
    },
    highlights: [
      { fr: 'Quartier historique d’Alfama', en: 'Historic Alfama district', ar: 'حي ألفاما التاريخي' },
      { fr: 'Excursion à Sintra', en: 'Sintra fairytale day trip', ar: 'رحلة يومية إلى سينترا' },
    ],
    isFeatured: false,
  },
  {
    slug: 'cairo',
    name: { fr: 'Le Caire', en: 'Cairo', ar: 'القاهرة' },
    country: { fr: 'Égypte', en: 'Egypt', ar: 'مصر' },
    region: 'north_africa',
    bestSeason: 'winter',
    tags: ['culture', 'family', 'adventure'],
    coverImage: 'https://images.unsplash.com/photo-1539650116574-8efeb43e2750?auto=format&fit=crop&w=1200&q=80',
    gallery: [],
    description: {
      fr: 'Berceau de l’histoire antique au bord du Nil, entre les pyramides de Gizeh et le Grand Musée égyptien (données de démonstration).',
      en: 'Cradle of ancient history along the Nile, home to the Giza Pyramids and timeless museums (sample demo data).',
      ar: 'مهد الحضارة القديمة على ضفاف النيل حيث أهرامات الجيزة والمتاحف التاريخية (بيانات تجريبية).',
    },
    highlights: [
      { fr: 'Pyramides de Gizeh & Sphinx', en: 'Giza Pyramids & Sphinx', ar: 'أهرامات الجيزة وأبو الهول' },
      { fr: 'Croisière dîner sur le Nil', en: 'Evening Nile dinner cruise', ar: 'عشاء بحري على النيل' },
    ],
    isFeatured: false,
  },
  {
    slug: 'maldives',
    name: { fr: 'Maldives', en: 'Maldives', ar: 'المالديف' },
    country: { fr: 'Maldives', en: 'Maldives', ar: 'المالديف' },
    region: 'indian_ocean',
    bestSeason: 'winter',
    tags: ['beach', 'honeymoon', 'luxury', 'nature'],
    coverImage: 'https://images.unsplash.com/photo-1514282401047-d79a71a590e8?auto=format&fit=crop&w=1200&q=80',
    gallery: [],
    description: {
      fr: 'Archipel paradisiaque aux lagons turquoise et villas sur pilotis pour une évasion totale (données de démonstration).',
      en: 'Paradise archipelago with turquoise lagoons and overwater retreats for ultimate relaxation (sample demo data).',
      ar: 'أرخبيل ساحر بمياه فيروزية وفيلات فوق الماء للاسترخاء التام (بيانات تجريبية).',
    },
    highlights: [
      { fr: 'Plongée & récifs coralliens', en: 'Coral reef snorkeling', ar: 'الغطس واستكشاف الشعاب المرجانية' },
      { fr: 'Villas privées au bord du lagon', en: 'Private lagoon villas', ar: 'فيلات خاصة على البحيرة' },
    ],
    isFeatured: true,
  },
];

const buildOffersForDestinations = (destMap, adminId) => [
  {
    slug: 'demo-marrakech-riad-desert-4d',
    destinationId: destMap.get('marrakech'),
    title: {
      fr: '[Démo] Évasion Riad & Désert à Marrakech',
      en: '[Demo] Marrakech Riad & Desert Escape',
      ar: '[تجريبي] رحلة رياض وصحراء مراكش',
    },
    summary: {
      fr: '4 jours entre médina impériale, gastronomie locale et nuit sous les étoiles.',
      en: '4 days of imperial medina charm, local flavors, and a starlit desert evening.',
      ar: '4 أيام بين سحر المدينة القديمة والمأكولات التقليدية وأمسية صحراوية.',
    },
    description: {
      fr: 'Offre de démonstration pour tester la plateforme YES INTERNET. Inclut hébergement en riad boutique (exemple), petits-déjeuners, visite guidée et excursion désert d’Agafay.',
      en: 'Sample demonstration offer created for testing YES INTERNET. Includes boutique riad stay (sample), breakfasts, guided medina walk, and Agafay desert excursion.',
      ar: 'عرض تجريبي لاختبار منصة YES INTERNET يشمل الإقامة في رياض تقليدي والفطور وجولة في المدينة القديمة ورحلة صحراء أكافاي.',
    },
    pricePerPerson: 420,
    currency: 'TND',
    durationDays: 4,
    departureDate: daysFromNow(22),
    returnDate: daysFromNow(26),
    totalSeats: 20,
    availableSeats: 16,
    category: 'cultural',
    tags: ['culture', 'desert', 'gastronomy'],
    inclusions: [
      { fr: 'Hébergement 3 nuits avec petit-déjeuner', en: '3 nights stay with breakfast', ar: 'إقامة 3 ليالٍ مع الفطور' },
      { fr: 'Excursion désert & dîner', en: 'Desert excursion & dinner', ar: 'رحلة صحراوية مع عشاء' },
      { fr: 'Transferts aéroport inclus', en: 'Airport transfers included', ar: 'النقل من وإلى المطار' },
    ],
    exclusions: [
      { fr: 'Dépenses personnelles', en: 'Personal expenses', ar: 'المصاريف الشخصية' },
      { fr: 'Assurance voyage optionnelle', en: 'Optional travel insurance', ar: 'تأمين السفر الاختياري' },
    ],
    itinerary: [
      {
        day: 1,
        title: { fr: 'Arrivée & installation au riad', en: 'Arrival & riad check-in', ar: 'الوصول والاستقرار في الرياض' },
        description: { fr: 'Accueil et promenade libre vers la place Jemaa el-Fna.', en: 'Welcome tea and evening stroll around Jemaa el-Fna.', ar: 'استقبال وجولة حرة في ساحة جامع الفنا.' },
      },
      {
        day: 2,
        title: { fr: 'Trésors culturels de la médina', en: 'Cultural treasures of the medina', ar: 'كنوز المدينة القديمة' },
        description: { fr: 'Visite guidée des palais, jardins et souks artisanaux.', en: 'Guided visit of palaces, gardens, and artisan souks.', ar: 'جولة مرشدة في القصور والحدائق والأسواق.' },
      },
    ],
    images: ['https://images.unsplash.com/photo-1597212618440-806262de4f6b?auto=format&fit=crop&w=1200&q=80'],
    isFeatured: true,
    createdBy: adminId,
  },
  {
    slug: 'demo-istanbul-bosphorus-6d',
    destinationId: destMap.get('istanbul'),
    title: {
      fr: '[Démo] Merveilles d’Istanbul & Bosphore',
      en: '[Demo] Istanbul & Bosphorus Wonders',
      ar: '[تجريبي] روائع إسطنبول ومضيق البوسفور',
    },
    summary: {
      fr: '6 jours culturels avec croisière sur le Bosphore et découverte des deux rives.',
      en: '6 cultural days featuring a Bosphorus cruise and both European and Asian shores.',
      ar: '6 أيام ثقافية مع رحلة بحرية في البوسفور واكتشاف الضفتين.',
    },
    description: {
      fr: 'Circuit d’exemple idéal pour les familles et amateurs d’histoire. Prix et disponibilités fictifs à des fins de test uniquement.',
      en: 'Sample itinerary ideal for families and history lovers. Prices and availability are fictional demo values for testing only.',
      ar: 'برنامج تجريبي مثالي للعائلات وعشاق التاريخ. الأسعار والمقاعد بيانات تجريبية فقط.',
    },
    pricePerPerson: 690,
    currency: 'TND',
    durationDays: 6,
    departureDate: daysFromNow(30),
    returnDate: daysFromNow(36),
    totalSeats: 24,
    availableSeats: 19,
    category: 'family',
    tags: ['culture', 'family', 'city_break', 'gastronomy'],
    inclusions: [
      { fr: '5 nuits en hôtel 4★ (exemple)', en: '5 nights in a 4★ hotel (sample)', ar: '5 ليالٍ في فندق 4 نجوم (تجريبي)' },
      { fr: 'Croisière sur le Bosphore', en: 'Bosphorus sightseeing cruise', ar: 'رحلة بحرية في البوسفور' },
    ],
    exclusions: [{ fr: 'Déjeuners libres', en: 'Lunches at leisure', ar: 'وجبات الغداء غير مشمولة' }],
    itinerary: [
      {
        day: 1,
        title: { fr: 'Arrivée à Istanbul', en: 'Arrival in Istanbul', ar: 'الوصول إلى إسطنبول' },
        description: { fr: 'Transfert à l’hôtel et découverte du quartier Sultanahmet.', en: 'Hotel transfer and Sultanahmet walk.', ar: 'الانتقال للفندق وجولة في السلطان أحمد.' },
      },
    ],
    images: ['https://images.unsplash.com/photo-1524231757912-21f4fe3a7200?auto=format&fit=crop&w=1200&q=80'],
    isFeatured: true,
    createdBy: adminId,
  },
  {
    slug: 'demo-paris-romantic-weekend-4d',
    destinationId: destMap.get('paris'),
    title: {
      fr: '[Démo] Escapade Romantique à Paris',
      en: '[Demo] Romantic Paris City Break',
      ar: '[تجريبي] عطلة رومانسية في باريس',
    },
    summary: {
      fr: '4 jours au cœur de Paris avec croisière sur la Seine et quartier Montmartre.',
      en: '4 days in central Paris featuring a Seine cruise and Montmartre stroll.',
      ar: '4 أيام في قلب باريس مع رحلة في نهر السين وزيارة مونمارتر.',
    },
    description: {
      fr: 'Séjour court de démonstration conçu pour les couples et escapades urbaines.',
      en: 'Sample short-break package crafted for couples and city-break travelers.',
      ar: 'باقة تجريبية قصيرة مصممة للأزواج وعشاق المدن.',
    },
    pricePerPerson: 560,
    currency: 'TND',
    durationDays: 4,
    departureDate: daysFromNow(18),
    returnDate: daysFromNow(22),
    totalSeats: 14,
    availableSeats: 10,
    category: 'weekend',
    tags: ['city_break', 'honeymoon', 'culture', 'gastronomy'],
    inclusions: [
      { fr: '3 nuits en hôtel central (exemple)', en: '3 nights central hotel (sample)', ar: '3 ليالٍ في فندق مركزي' },
      { fr: 'Croisière sur la Seine', en: 'Seine river cruise', ar: 'رحلة نهر السين' },
    ],
    exclusions: [{ fr: 'Taxe de séjour', en: 'City tourist tax', ar: 'ضريبة المدينة' }],
    itinerary: [],
    images: ['https://images.unsplash.com/photo-1502602898657-3e91760cbb34?auto=format&fit=crop&w=1200&q=80'],
    isFeatured: true,
    createdBy: adminId,
  },
  {
    slug: 'demo-dubai-luxury-desert-5d',
    destinationId: destMap.get('dubai'),
    title: {
      fr: '[Démo] Dubaï Moderne & Safari Prestige',
      en: '[Demo] Modern Dubai & Desert Safari',
      ar: '[تجريبي] دبي العصرية وسفاري الصحراء',
    },
    summary: {
      fr: '5 jours entre plages, gratte-ciel vertigineux et aventure en 4x4.',
      en: '5 days blending beaches, iconic skylines, and 4x4 dune adventure.',
      ar: '5 أيام تجمع بين الشواطئ وناطحات السحاب ومغامرات الصحراء.',
    },
    description: {
      fr: 'Forfait de démonstration combinant détente urbaine et expérience désert.',
      en: 'Sample package combining luxury urban stays with a classic desert experience.',
      ar: 'باقة تجريبية تجمع بين الفخامة العصرية وتجربة السفاري الصحراوية.',
    },
    pricePerPerson: 1180,
    currency: 'TND',
    durationDays: 5,
    departureDate: daysFromNow(40),
    returnDate: daysFromNow(45),
    totalSeats: 18,
    availableSeats: 12,
    category: 'luxury',
    tags: ['luxury', 'desert', 'family', 'beach', 'city_break'],
    inclusions: [
      { fr: '4 nuits avec petit-déjeuner (exemple)', en: '4 nights with breakfast (sample)', ar: '4 ليالٍ مع الفطور' },
      { fr: 'Safari désert avec dîner barbecue', en: 'Desert safari with BBQ dinner', ar: 'سفاري صحراوي مع عشاء' },
    ],
    exclusions: [{ fr: 'Visa éventuel', en: 'Applicable visa fees', ar: 'رسوم التأشيرة' }],
    itinerary: [],
    images: ['https://images.unsplash.com/photo-1512453979798-5ea266f8880c?auto=format&fit=crop&w=1200&q=80'],
    isFeatured: true,
    createdBy: adminId,
  },
  {
    slug: 'demo-bali-nature-adventure-9d',
    destinationId: destMap.get('bali'),
    title: {
      fr: '[Démo] Bali Nature, Plages & Rizières',
      en: '[Demo] Bali Nature, Beaches & Rice Terraces',
      ar: '[تجريبي] بالي للطبيعة والشواطئ ومدرجات الأرز',
    },
    summary: {
      fr: '9 jours d’immersion tropicale entre Ubud, cascades secrètes et plages.',
      en: '9 tropical days across Ubud, hidden waterfalls, and golden beaches.',
      ar: '9 أيام استوائية بين أوبود والشلالات والشواطئ الذهبية.',
    },
    description: {
      fr: 'Circuit d’exemple mêlant aventure douce, nature luxuriante et farniente côtier.',
      en: 'Sample tour mixing soft adventure, lush scenery, and coastal relaxation.',
      ar: 'رحلة تجريبية تمزج بين المغامرة الهادئة والطبيعة الخضراء والاسترخاء.',
    },
    pricePerPerson: 1450,
    currency: 'TND',
    durationDays: 9,
    departureDate: daysFromNow(55),
    returnDate: daysFromNow(64),
    totalSeats: 16,
    availableSeats: 11,
    category: 'adventure',
    tags: ['adventure', 'nature', 'beach', 'honeymoon'],
    inclusions: [
      { fr: '8 nuits hôtels & éco-lodges (exemple)', en: '8 nights hotels & eco-lodges (sample)', ar: '8 ليالٍ في فنادق ومنتجعات بيئية' },
      { fr: 'Excursion rizières d’Ubud', en: 'Ubud rice terraces day tour', ar: 'جولة مدرجات الأرز في أوبود' },
    ],
    exclusions: [{ fr: 'Repas non mentionnés', en: 'Unlisted meals', ar: 'الوجبات غير المذكورة' }],
    itinerary: [],
    images: ['https://images.unsplash.com/photo-1537996194471-e657df975ab4?auto=format&fit=crop&w=1200&q=80'],
    isFeatured: true,
    createdBy: adminId,
  },
  {
    slug: 'demo-lisbon-atlantic-break-5d',
    destinationId: destMap.get('lisbon'),
    title: {
      fr: '[Démo] Douceur de Lisbonne & Sintra',
      en: '[Demo] Lisbon & Sintra Coastal Break',
      ar: '[تجريبي] جولة لشبونة وسينترا الساحلية',
    },
    summary: {
      fr: '5 jours de lumière atlantique, cuisine locale et palais de Sintra.',
      en: '5 days of Atlantic sunshine, local cuisine, and Sintra palaces.',
      ar: '5 أيام من الأجواء الساحلية والمطبخ البرتغالي وقصور سينترا.',
    },
    description: {
      fr: 'Offre de démonstration abordable idéale pour un city-break culturel en Europe.',
      en: 'Affordable sample offer ideal for a sunny European cultural break.',
      ar: 'عرض تجريبي اقتصادي مثالي لعطلة ثقافية أوروبية.',
    },
    pricePerPerson: 490,
    currency: 'TND',
    durationDays: 5,
    departureDate: daysFromNow(25),
    returnDate: daysFromNow(30),
    totalSeats: 20,
    availableSeats: 15,
    category: 'package',
    tags: ['city_break', 'culture', 'gastronomy', 'beach'],
    inclusions: [{ fr: '4 nuits avec petit-déjeuner', en: '4 nights with breakfast', ar: '4 ليالٍ مع الفطور' }],
    exclusions: [{ fr: 'Billets musées optionnels', en: 'Optional museum tickets', ar: 'تذاكر المتاحف الاختيارية' }],
    itinerary: [],
    images: ['https://images.unsplash.com/photo-1555881400-74d7acaacd8b?auto=format&fit=crop&w=1200&q=80'],
    isFeatured: false,
    createdBy: adminId,
  },
  {
    slug: 'demo-cairo-pyramids-nile-5d',
    destinationId: destMap.get('cairo'),
    title: {
      fr: '[Démo] Trésors du Caire & Pyramides',
      en: '[Demo] Cairo Pyramids & Nile Experience',
      ar: '[تجريبي] كنوز القاهرة وأهرامات الجيزة',
    },
    summary: {
      fr: '5 jours à la découverte de Gizeh, des musées et d’un dîner sur le Nil.',
      en: '5 days discovering Giza, classic museums, and an evening Nile cruise.',
      ar: '5 أيام لاستكشاف الجيزة والمتاحف وأمسية على النيل.',
    },
    description: {
      fr: 'Séjour culturel de démonstration conçu pour découvrir l’Égypte antique.',
      en: 'Sample cultural journey crafted to explore ancient Egypt.',
      ar: 'رحلة ثقافية تجريبية لاستكشاف مصر القديمة.',
    },
    pricePerPerson: 530,
    currency: 'TND',
    durationDays: 5,
    departureDate: daysFromNow(35),
    returnDate: daysFromNow(40),
    totalSeats: 22,
    availableSeats: 18,
    category: 'cultural',
    tags: ['culture', 'family', 'adventure'],
    inclusions: [{ fr: 'Guide francophone/anglophone/arabophone', en: 'Multilingual guided tours', ar: 'جولات مع مرشد متعدد اللغات' }],
    exclusions: [{ fr: 'Entrées sites premium', en: 'Optional tomb entries', ar: 'تذاكر إضافية اختيارية' }],
    itinerary: [],
    images: ['https://images.unsplash.com/photo-1539650116574-8efeb43e2750?auto=format&fit=crop&w=1200&q=80'],
    isFeatured: false,
    createdBy: adminId,
  },
  {
    slug: 'demo-maldives-honeymoon-7d',
    destinationId: destMap.get('maldives'),
    title: {
      fr: '[Démo] Lune de Miel aux Maldives',
      en: '[Demo] Maldives Lagoon Honeymoon',
      ar: '[تجريبي] شهر العسل في المالديف',
    },
    summary: {
      fr: '7 jours d’évasion absolue au bord du lagon avec formule demi-pension.',
      en: '7 days of pure lagoon serenity with half-board resort dining.',
      ar: '7 أيام من الهدوء والاستجمام على شاطئ البحيرة مع إقامة نصف شاملة.',
    },
    description: {
      fr: 'Séjour de démonstration haut de gamme destiné aux couples et lunes de miel.',
      en: 'High-end sample retreat designed for couples and honeymooners.',
      ar: 'عرض تجريبي فاخر مخصص للأزواج ورحلات شهر العسل.',
    },
    pricePerPerson: 2150,
    currency: 'TND',
    durationDays: 7,
    departureDate: daysFromNow(48),
    returnDate: daysFromNow(55),
    totalSeats: 10,
    availableSeats: 6,
    category: 'honeymoon',
    tags: ['honeymoon', 'beach', 'luxury', 'nature'],
    inclusions: [
      { fr: '6 nuits en resort lagon (exemple)', en: '6 nights lagoon resort (sample)', ar: '6 ليالٍ في منتجع شاطئي' },
      { fr: 'Transfert bateau rapide inclus', en: 'Speedboat transfer included', ar: 'نقل بالقارب السريع' },
    ],
    exclusions: [{ fr: 'Activités nautiques motorisées', en: 'Motorized water sports', ar: 'الأنشطة البحرية الإضافية' }],
    itinerary: [],
    images: ['https://images.unsplash.com/photo-1514282401047-d79a71a590e8?auto=format&fit=crop&w=1200&q=80'],
    isFeatured: true,
    createdBy: adminId,
  },
  {
    slug: 'demo-marrakech-luxury-spa-5d',
    destinationId: destMap.get('marrakech'),
    title: {
      fr: '[Démo] Parenthèse Bien-être & Spa à Marrakech',
      en: '[Demo] Marrakech Luxury Wellness Retreat',
      ar: '[تجريبي] رحلة استجمام وسبا فاخرة في مراكش',
    },
    summary: {
      fr: '5 jours de détente en resort avec hammam traditionnel et cuisine raffinée.',
      en: '5 relaxing resort days featuring traditional hammam and fine dining.',
      ar: '5 أيام من الاسترخاء مع الحمام التقليدي والمأكولات الراقية.',
    },
    description: {
      fr: 'Offre de démonstration pour les voyageurs recherchant calme, confort et raffinement.',
      en: 'Sample wellness offer designed for travelers seeking calm and comfort.',
      ar: 'عرض تجريبي مصمم للمسافرين الباحثين عن الراحة والرفاهية.',
    },
    pricePerPerson: 790,
    currency: 'TND',
    durationDays: 5,
    departureDate: daysFromNow(44),
    returnDate: daysFromNow(49),
    totalSeats: 12,
    availableSeats: 9,
    category: 'luxury',
    tags: ['luxury', 'honeymoon', 'gastronomy'],
    inclusions: [{ fr: 'Accès spa & hammam', en: 'Spa & hammam access', ar: 'دخول السبا والحمام التقليدي' }],
    exclusions: [{ fr: 'Soins additionnels', en: 'Additional treatments', ar: 'جلسات إضافية' }],
    itinerary: [],
    images: ['https://images.unsplash.com/photo-1539020140153-e479b8c22e70?auto=format&fit=crop&w=1200&q=80'],
    isFeatured: false,
    createdBy: adminId,
  },
  {
    slug: 'demo-istanbul-express-4d',
    destinationId: destMap.get('istanbul'),
    title: {
      fr: '[Démo] Express Shopping & Culture à Istanbul',
      en: '[Demo] Istanbul Express City Break',
      ar: '[تجريبي] عطلة سريعة للتسوق والثقافة في إسطنبول',
    },
    summary: {
      fr: '4 jours dynamiques pour découvrir les quartiers emblématiques d’Istanbul.',
      en: '4 vibrant days exploring Istanbul’s iconic neighborhoods and bazaars.',
      ar: '4 أيام حافلة لاستكشاف أحياء إسطنبول وأسواقها الشهيرة.',
    },
    description: {
      fr: 'Offre économique de démonstration pour petit budget et court séjour.',
      en: 'Budget-friendly sample offer ideal for a quick city break.',
      ar: 'عرض تجريبي اقتصادي مثالي لرحلة قصيرة.',
    },
    pricePerPerson: 395,
    currency: 'TND',
    durationDays: 4,
    departureDate: daysFromNow(16),
    returnDate: daysFromNow(20),
    totalSeats: 16,
    availableSeats: 0, // intentionally sold out to test UI unavailable state & anti-overbooking
    category: 'weekend',
    tags: ['city_break', 'culture', 'gastronomy'],
    inclusions: [{ fr: '3 nuits petit-déjeuner inclus', en: '3 nights breakfast included', ar: '3 ليالٍ مع الفطور' }],
    exclusions: [{ fr: 'Excursions optionnelles', en: 'Optional excursions', ar: 'جولات اختيارية' }],
    itinerary: [],
    images: ['https://images.unsplash.com/photo-1541432901042-2d8bd64b4a9b?auto=format&fit=crop&w=1200&q=80'],
    isFeatured: false,
    createdBy: adminId,
  },
];

const runSeed = async () => {
  try {
    await connectDB();
    console.log('[Seed] Connected to MongoDB...');

    const migration = await legacyCurrencyMigration();
    console.log('[Seed] Legacy currency migration (EUR -> TND):', migration);

    const [adminHash, agentHash, clientHash] = await Promise.all([
      bcrypt.hash('Admin1234!', 10),
      bcrypt.hash('Agent1234!', 10),
      bcrypt.hash('Client1234!', 10),
    ]);

    const upsertUser = async (data) =>
      User.findOneAndUpdate(
        { email: data.email },
        { $setOnInsert: data },
        { upsert: true, new: true }
      );

    const admin = await upsertUser({
      firstName: 'Youssef',
      lastName: 'Admin',
      email: 'admin@yesinternet.demo',
      passwordHash: adminHash,
      phone: '+000 000 000 001',
      role: 'admin',
      preferredLanguage: 'fr',
      isActive: true,
    });

    const agent = await upsertUser({
      firstName: 'Sara',
      lastName: 'Agent',
      email: 'agent@yesinternet.demo',
      passwordHash: agentHash,
      phone: '+000 000 000 002',
      role: 'agent',
      preferredLanguage: 'fr',
      isActive: true,
      createdBy: admin._id,
    });

    const client1 = await upsertUser({
      firstName: 'Karim',
      lastName: 'Client',
      email: 'client@yesinternet.demo',
      passwordHash: clientHash,
      phone: '+000 000 000 003',
      role: 'client',
      preferredLanguage: 'fr',
      isActive: true,
    });

    const lina = await upsertUser({
      firstName: 'Lina',
      lastName: 'Traveler',
      email: 'lina@yesinternet.demo',
      passwordHash: clientHash,
      phone: '+000 000 000 004',
      role: 'client',
      preferredLanguage: 'ar',
      isActive: true,
    });

    const amira = await upsertUser({
      firstName: 'Amira',
      lastName: 'Traveler',
      email: 'amira@yesinternet.demo',
      passwordHash: clientHash,
      phone: '+000 000 000 005',
      role: 'client',
      preferredLanguage: 'en',
      isActive: true,
    });

    // Destinations: existing sample destinations receive geo data; 8 new destinations are added.
    const allDestinations = [
      ...sampleDestinations.map((d) => ({
        ...d,
        gallery: destinationGeo[d.slug]?.gallery ?? d.gallery,
      })),
      ...extraDestinations.map((d) => ({ ...d, ...(destinationGeo[d.slug] || {}) })),
    ];
    const destMap = new Map();
    for (const d of allDestinations) {
      const { gallery, latitude, longitude, attractions, ...insertFields } = d;
      const geo = destinationGeo[d.slug] || {};
      void latitude;
      void longitude;
      void attractions;
      const doc = await Destination.findOneAndUpdate(
        { slug: d.slug },
        {
          $setOnInsert: { ...insertFields, isSampleData: true, isActive: true },
          $set: {
            latitude: geo.latitude ?? d.latitude ?? null,
            longitude: geo.longitude ?? d.longitude ?? null,
            attractions: geo.attractions ?? d.attractions ?? [],
            gallery: gallery ?? d.gallery ?? [],
          },
        },
        { upsert: true, new: true, setDefaultsOnInsert: true }
      );
      destMap.set(d.slug, doc._id);
    }
    console.log(`[Seed] Destinations ready: ${destMap.size}`);

    const offersData = buildOffersForDestinations(destMap, admin._id);
    const offerMap = new Map();
    for (const o of offersData) {
      const tndPrice = OFFER_TND_PRICES[o.slug];
      const payload = {
        ...o,
        pricePerPerson: tndPrice ?? o.pricePerPerson,
        currency: 'TND',
      };
      const doc = await Offer.findOneAndUpdate(
        { slug: payload.slug },
        { $setOnInsert: { ...payload, isSampleData: true, isActive: true } },
        { upsert: true, new: true }
      );
      offerMap.set(payload.slug, doc);
    }
    console.log(`[Seed] Offers ready: ${offerMap.size}`);

    const promotionsSeed = await seedSamplePromotions({ createdBy: admin._id });
    console.log(
      promotionsSeed.skipped
        ? '[Seed] Promotional bar already has entries, sample promotions skipped.'
        : `[Seed] Sample promotions inserted: ${promotionsSeed.inserted}`
    );

    const hotelMap = new Map();
    for (let i = 0; i < sampleHotels.length; i += 1) {
      const h = sampleHotels[i];
      const destinationId = destMap.get(h.destinationSlug);
      if (!destinationId) {
        console.warn(`[Seed] Missing destination for hotel ${h.slug}, skipped.`);
        continue;
      }
      const images = hotelImagesForIndex(i);
      const { rooms, ...hotelFields } = h;
      delete hotelFields.destinationSlug;
      const hotelDoc = await Hotel.findOneAndUpdate(
        { slug: h.slug },
        {
          $setOnInsert: {
            ...hotelFields,
            destinationId,
            coverImage: images[0].url,
            currency: 'TND',
            isSampleData: true,
            isActive: true,
            createdBy: admin._id,
          },
        },
        { upsert: true, new: true, setDefaultsOnInsert: true }
      );

      if ((await HotelImage.countDocuments({ hotelId: hotelDoc._id })) === 0) {
        await HotelImage.insertMany(images.map((im) => ({ ...im, hotelId: hotelDoc._id })));
      }
      if ((await HotelRoom.countDocuments({ hotelId: hotelDoc._id })) === 0) {
        await HotelRoom.insertMany(
          rooms.map((r) => ({
            ...r,
            hotelId: hotelDoc._id,
            currency: 'TND',
            availableRooms: r.totalRooms,
            amenities: ['wifi', 'air_conditioning', 'minibar', 'coffre-fort'],
            images: [images[1].url],
            isActive: true,
          }))
        );
      }
      const roomDocs = await HotelRoom.find({ hotelId: hotelDoc._id, isActive: true }).sort({
        pricePerNight: 1,
      });
      hotelMap.set(h.slug, { hotel: hotelDoc, rooms: roomDocs, images });
    }
    console.log(`[Seed] Hotels ready: ${hotelMap.size}`);

    const airlineByCode = new Map();
    for (const a of sampleAirlines) {
      const doc = await Airline.findOneAndUpdate(
        { iataCode: a.iataCode },
        { $setOnInsert: { ...a, isActive: true } },
        { upsert: true, new: true, setDefaultsOnInsert: true }
      );
      airlineByCode.set(a.iataCode, doc);
    }
    console.log(`[Seed] Airlines ready: ${airlineByCode.size}`);

    // Demo flights (explicitly flagged isDemo=true). Only inserted when the flights collection is empty.
    if ((await Flight.countDocuments()) === 0) {
      const flights = buildSampleFlights({ airlineByCode, adminId: admin._id });
      if (flights.length > 0) {
        await Flight.insertMany(flights, { ordered: false });
      }
      console.log(`[Seed] Demo flights created: ${flights.length}`);
    }

    if ((await Review.countDocuments({ isSampleData: true })) === 0) {
      const reviewAuthors = [
        { user: client1, text: reviewTexts[0] },
        { user: lina, text: reviewTexts[1] },
        { user: amira, text: reviewTexts[2] },
      ];
      for (const h of sampleHotels) {
        const entry = hotelMap.get(h.slug);
        if (!entry) continue;
        const ratings = entry.hotel.guestRating >= 8.8 ? [5, 5, 4] : [5, 4, 4];
        const docs = reviewAuthors.map(({ user, text }, idx) => ({
          userId: user._id,
          authorName: `${user.firstName} ${user.lastName}`,
          targetType: 'hotel',
          targetId: entry.hotel._id,
          rating: ratings[idx],
          title: text.title,
          comment: text.comment(h),
          language: text.lang,
          status: 'published',
          isSampleData: true,
        }));
        await Review.insertMany(docs);
      }
    }
    for (const h of sampleHotels) {
      const entry = hotelMap.get(h.slug);
      if (!entry) continue;
      const reviews = await Review.find({
        targetType: 'hotel',
        targetId: entry.hotel._id,
        status: 'published',
      }).select('rating');
      if (reviews.length > 0) {
        const avg = reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length;
        await Hotel.updateOne(
          { _id: entry.hotel._id },
          { $set: { reviewCount: reviews.length, guestRating: Number((avg * 2).toFixed(1)) } }
        );
      }
    }

    const favoriteSeeds = [
      ['hotel', hotelMap.get('la-badira-hammamet')?.hotel._id],
      ['hotel', hotelMap.get('le-meurice-paris')?.hotel._id],
      ['hotel', hotelMap.get('four-seasons-istanbul-sultan-ahmet')?.hotel._id],
      ['destination', destMap.get('istanbul')],
      ['offer', offerMap.get('demo-marrakech-riad-desert-4d')?._id],
    ];
    for (const [itemType, itemId] of favoriteSeeds) {
      if (!itemId) continue;
      await Favorite.updateOne(
        { userId: client1._id, itemType, itemId },
        { $setOnInsert: { userId: client1._id, itemType, itemId } },
        { upsert: true }
      );
    }

    // Demo hotel reservations + payments (payouts in TND)
    if ((await HotelReservation.countDocuments()) === 0) {
      const badira = hotelMap.get('la-badira-hammamet');
      const belAzur = hotelMap.get('hotel-bel-azur-hammamet');
      if (badira?.rooms?.length) {
        const room = badira.rooms.find((r) => r.roomType === 'deluxe') || badira.rooms[0];
        const nights = 2;
        const hr1 = await HotelReservation.create({
          reservationRef: 'YES-HTL-1001',
          userId: client1._id,
          hotelId: badira.hotel._id,
          roomId: room._id,
          checkIn: daysFromNow(14),
          checkOut: daysFromNow(14 + nights),
          nights,
          guests: 2,
          rooms: 1,
          pricePerNight: room.pricePerNight,
          totalPrice: room.pricePerNight * nights,
          currency: 'TND',
          status: 'confirmed',
          contactInfo: {
            fullName: `${client1.firstName} ${client1.lastName}`,
            email: client1.email,
            phone: client1.phone,
          },
          specialRequests: 'Chambre calme si possible.',
          idempotencyKey: 'seed-htl-1001',
          handledBy: agent._id,
        });
        await HotelRoom.updateOne(
          { _id: room._id, availableRooms: { $gte: 1 } },
          { $inc: { availableRooms: -1 } }
        );
        await Payment.create({
          bookingId: null,
          referenceType: 'HotelReservation',
          referenceId: hr1._id,
          userId: client1._id,
          amount: hr1.totalPrice,
          currency: 'TND',
          method: 'card_simulated',
          provider: 'simulated',
          status: 'paid',
          transactionRef: 'SIM-HTL-1001',
          paidAt: new Date(),
          confirmedBy: agent._id,
          notes: 'Paiement de démonstration pour une réservation hôtel.',
        });
      }
      if (belAzur?.rooms?.length) {
        const room = belAzur.rooms.find((r) => r.roomType === 'standard') || belAzur.rooms[0];
        const hr2 = await HotelReservation.create({
          reservationRef: 'YES-HTL-1002',
          userId: client1._id,
          hotelId: belAzur.hotel._id,
          roomId: room._id,
          checkIn: daysFromNow(20),
          checkOut: daysFromNow(21),
          nights: 1,
          guests: 2,
          rooms: 1,
          pricePerNight: room.pricePerNight,
          totalPrice: room.pricePerNight,
          currency: 'TND',
          status: 'pending',
          contactInfo: {
            fullName: `${client1.firstName} ${client1.lastName}`,
            email: client1.email,
            phone: client1.phone,
          },
          idempotencyKey: 'seed-htl-1002',
        });
        await HotelRoom.updateOne(
          { _id: room._id, availableRooms: { $gte: 1 } },
          { $inc: { availableRooms: -1 } }
        );
        await Payment.create({
          bookingId: null,
          referenceType: 'HotelReservation',
          referenceId: hr2._id,
          userId: client1._id,
          amount: hr2.totalPrice,
          currency: 'TND',
          method: 'agency_cash',
          provider: 'simulated',
          status: 'pending',
          transactionRef: 'SIM-HTL-1002',
          notes: 'Paiement en agence en attente de confirmation.',
        });
      }
    }

    // Demo flight reservations + payments
    if ((await FlightReservation.countDocuments()) === 0) {
      const flightConfirmed = await Flight.findOne({
        originCode: 'TUN',
        destinationCode: 'IST',
        cabinClass: 'economy',
        isActive: true,
        availableSeats: { $gte: 2 },
      }).sort({ departureTime: 1 });
      if (flightConfirmed) {
        const fr1 = await FlightReservation.create({
          reservationRef: 'YES-FLT-1001',
          userId: client1._id,
          flightId: flightConfirmed._id,
          passengers: 2,
          cabinClass: 'economy',
          passengerNames: [`${client1.firstName} ${client1.lastName}`, 'Nadia Client'],
          unitPrice: flightConfirmed.price,
          totalPrice: flightConfirmed.price * 2,
          currency: 'TND',
          status: 'confirmed',
          contactInfo: {
            fullName: `${client1.firstName} ${client1.lastName}`,
            email: client1.email,
            phone: client1.phone,
          },
          idempotencyKey: 'seed-flt-1001',
          handledBy: agent._id,
        });
        await Flight.updateOne(
          { _id: flightConfirmed._id, availableSeats: { $gte: 2 } },
          { $inc: { availableSeats: -2 } }
        );
        await Payment.create({
          bookingId: null,
          referenceType: 'FlightReservation',
          referenceId: fr1._id,
          userId: client1._id,
          amount: fr1.totalPrice,
          currency: 'TND',
          method: 'card_simulated',
          provider: 'simulated',
          status: 'paid',
          transactionRef: 'SIM-FLT-1001',
          paidAt: new Date(),
          confirmedBy: agent._id,
          notes: 'Paiement de démonstration pour une réservation de vol.',
        });
      }
      const flightPending = await Flight.findOne({
        originCode: 'TUN',
        destinationCode: 'CDG',
        cabinClass: 'economy',
        isActive: true,
        availableSeats: { $gte: 1 },
      }).sort({ departureTime: 1 });
      if (flightPending) {
        const fr2 = await FlightReservation.create({
          reservationRef: 'YES-FLT-1002',
          userId: client1._id,
          flightId: flightPending._id,
          passengers: 1,
          cabinClass: 'economy',
          passengerNames: [`${client1.firstName} ${client1.lastName}`],
          unitPrice: flightPending.price,
          totalPrice: flightPending.price,
          currency: 'TND',
          status: 'pending',
          contactInfo: {
            fullName: `${client1.firstName} ${client1.lastName}`,
            email: client1.email,
            phone: client1.phone,
          },
          idempotencyKey: 'seed-flt-1002',
        });
        await Flight.updateOne(
          { _id: flightPending._id, availableSeats: { $gte: 1 } },
          { $inc: { availableSeats: -1 } }
        );
        await Payment.create({
          bookingId: null,
          referenceType: 'FlightReservation',
          referenceId: fr2._id,
          userId: client1._id,
          amount: fr2.totalPrice,
          currency: 'TND',
          method: 'agency_cash',
          provider: 'simulated',
          status: 'pending',
          transactionRef: 'SIM-FLT-1002',
          notes: 'Paiement en agence en attente.',
        });
      }
    }

    // Seed sample bookings & payments only if none exist yet
    const bookingCount = await Booking.countDocuments();
    if (bookingCount === 0) {
      const istanbulOffer = offerMap.get('demo-istanbul-bosphorus-6d');
      const marrakechOffer = offerMap.get('demo-marrakech-riad-desert-4d');
      const parisOffer = offerMap.get('demo-paris-romantic-weekend-4d');

      const b1 = await Booking.create({
        bookingRef: 'YES-DEMO-1001',
        userId: client1._id,
        offerId: istanbulOffer._id,
        travelers: 2,
        requestedDepartureDate: istanbulOffer.departureDate,
        unitPrice: istanbulOffer.pricePerPerson,
        totalPrice: istanbulOffer.pricePerPerson * 2,
        currency: istanbulOffer.currency,
        status: 'confirmed',
        contactInfo: {
          fullName: `${client1.firstName} ${client1.lastName}`,
          email: client1.email,
          phone: client1.phone,
        },
        specialRequests: 'Demo request: adjacent seats if possible.',
        handledBy: agent._id,
      });

      await Payment.create({
        bookingId: b1._id,
        referenceType: 'Booking',
        referenceId: b1._id,
        userId: client1._id,
        amount: b1.totalPrice,
        currency: b1.currency,
        method: 'card_simulated',
        provider: 'simulated',
        status: 'paid',
        transactionRef: 'SIM-DEMO-1001',
        paidAt: new Date(),
        confirmedBy: agent._id,
        notes: 'Demonstration paid payment record.',
      });

      const b2 = await Booking.create({
        bookingRef: 'YES-DEMO-1002',
        userId: client1._id,
        offerId: marrakechOffer._id,
        travelers: 1,
        requestedDepartureDate: marrakechOffer.departureDate,
        unitPrice: marrakechOffer.pricePerPerson,
        totalPrice: marrakechOffer.pricePerPerson,
        currency: marrakechOffer.currency,
        status: 'pending',
        contactInfo: {
          fullName: `${client1.firstName} ${client1.lastName}`,
          email: client1.email,
          phone: client1.phone,
        },
      });

      await Payment.create({
        bookingId: b2._id,
        referenceType: 'Booking',
        referenceId: b2._id,
        userId: client1._id,
        amount: b2.totalPrice,
        currency: b2.currency,
        method: 'agency_cash',
        provider: 'simulated',
        status: 'pending',
        transactionRef: 'SIM-DEMO-1002',
        notes: 'Demonstration pending offline payment.',
      });

      const b3 = await Booking.create({
        bookingRef: 'YES-DEMO-1003',
        userId: client1._id,
        offerId: parisOffer._id,
        travelers: 2,
        requestedDepartureDate: parisOffer.departureDate,
        unitPrice: parisOffer.pricePerPerson,
        totalPrice: parisOffer.pricePerPerson * 2,
        currency: parisOffer.currency,
        status: 'completed',
        contactInfo: {
          fullName: `${client1.firstName} ${client1.lastName}`,
          email: client1.email,
          phone: client1.phone,
        },
        handledBy: agent._id,
      });

      await Payment.create({
        bookingId: b3._id,
        referenceType: 'Booking',
        referenceId: b3._id,
        userId: client1._id,
        amount: b3.totalPrice,
        currency: b3.currency,
        method: 'bank_transfer',
        provider: 'simulated',
        status: 'paid',
        transactionRef: 'SIM-DEMO-1003',
        paidAt: new Date(Date.now() - 32 * 24 * 60 * 60 * 1000),
        confirmedBy: agent._id,
        notes: 'Historical demonstration payment for chart analytics.',
      });
    }

    const convCount = await Conversation.countDocuments();
    if (convCount === 0) {
      const mOffer = offerMap.get('demo-marrakech-riad-desert-4d');
      await Conversation.create({
        userId: client1._id,
        sessionId: `demo-session-${client1._id}`,
        title: 'Idée de voyage culturel',
        language: 'fr',
        messages: [
          {
            role: 'user',
            content: 'Avez-vous une offre culturelle autour de 1 700 DT ?',
            language: 'fr',
          },
          {
            role: 'assistant',
            content: `Voici notre offre vérifiée [Démo] Évasion Riad & Désert à Marrakech : ${mOffer.pricePerPerson} DT/personne, ${mOffer.durationDays} jours, ${mOffer.availableSeats} places restantes.`,
            language: 'fr',
            referencedOfferIds: [mOffer._id],
            meta: { provider: 'mongodb_fallback', grounded: true, fallbackUsed: true },
          },
        ],
        lastMessageAt: new Date(),
      });
    }

    const recCount = await Recommendation.countDocuments();
    if (recCount === 0) {
      const mOffer = offerMap.get('demo-marrakech-riad-desert-4d');
      await Recommendation.create({
        userId: client1._id,
        language: 'fr',
        criteria: {
          budget: 1700,
          travelers: 2,
          durationDays: 4,
          preferences: ['culture', 'desert'],
        },
        results: [
          {
            offerId: mOffer._id,
            score: 96,
            scoreBreakdown: {
              budgetScore: 100,
              destinationScore: 100,
              durationScore: 100,
              preferenceScore: 100,
              dateScore: 100,
            },
            pricePerPersonSnapshot: mOffer.pricePerPerson,
            totalCostSnapshot: mOffer.pricePerPerson * 2,
            currencySnapshot: mOffer.currency,
            availableSeatsSnapshot: mOffer.availableSeats,
            isRelaxedAlternative: false,
          },
        ],
        explanation: 'Exemple de recommandation déterministe enregistrée lors du seed initial.',
        meta: { algorithmVersion: '1.1.0', provider: 'deterministic', fallbackUsed: true },
      });
    }

    const reqCount = await ContactRequest.countDocuments();
    if (reqCount === 0) {
      await ContactRequest.create({
        userId: client1._id,
        fullName: `${client1.firstName} ${client1.lastName}`,
        email: client1.email,
        phone: client1.phone,
        subject: '[Demo] Question sur les départs de groupe',
        message: 'Bonjour, proposez-vous des devis personnalisés pour un groupe de 10 personnes ?',
        language: 'fr',
        status: 'new',
      });
    }

    console.log('[Seed] Done! Demo accounts created:');
    console.log('  Admin  : admin@yesinternet.demo  / Admin1234!');
    console.log('  Agent  : agent@yesinternet.demo  / Agent1234!');
    console.log('  Client : client@yesinternet.demo / Client1234!');
    console.log('  Client : lina@yesinternet.demo   / Client1234!');
    console.log('  Client : amira@yesinternet.demo  / Client1234!');
  } catch (err) {
    console.error('[Seed Error]', err);
    process.exitCode = 1;
  } finally {
    await disconnectDB();
  }
};

runSeed();
