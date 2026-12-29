import { Destination } from '../../models/Destination.js';
import { Flight } from '../../models/Flight.js';
import { Hotel } from '../../models/Hotel.js';
import { HotelRoom } from '../../models/HotelRoom.js';
import { Offer } from '../../models/Offer.js';
import { getLocalizedText } from '../../utils/localize.js';

const TAG_SYNONYMS = {
  beach: ['beach', 'plage', 'mer', 'sea', 'coast', 'soleil', 'شاطئ', 'بحر', 'ساحل', 'صيف'],
  culture: ['culture', 'cultural', 'culturel', 'histoire', 'history', 'museum', 'musée', 'ثقافة', 'تاريخ', 'متاحف'],
  adventure: ['adventure', 'aventure', 'trek', 'montagne', 'mountain', 'hiking', 'مغامرة', 'جبال', 'رحلة'],
  family: ['family', 'famille', 'enfants', 'kids', 'children', 'عائلة', 'عائلي', 'أطفال'],
  luxury: ['luxury', 'luxe', 'vip', '5 stars', '5 étoiles', 'فاخر', 'فخم', 'رفاهية'],
  honeymoon: ['honeymoon', 'lune de miel', 'couple', 'romantic', 'romantique', 'شهر العسل', 'عرسان', 'رومانسي'],
  city_break: ['city', 'ville', 'weekend', 'week-end', 'shopping', 'مدينة', 'ويكند', 'عطلة قصيرة'],
  desert: ['desert', 'désert', 'sahara', 'dunes', 'صحراء', 'كثبان'],
  nature: ['nature', 'parc', 'park', 'lake', 'lac', 'طبيعة', 'غابات'],
  gastronomy: ['food', 'gastronomy', 'gastronomie', 'cuisine', 'طعام', 'مطبخ', 'أكل'],
};

const HOTEL_AMENITY_SYNONYMS = {
  pool: ['piscine', 'pool', 'swimming', 'مسبح'],
  spa: ['spa', 'hammam', 'wellness', 'استرخاء', 'سبا'],
  beach: ['plage', 'beach', 'mer', 'sea', 'شاطئ', 'بحر'],
  wifi: ['wifi', 'wi-fi', 'internet', 'واي فاي'],
  restaurant: ['restaurant', 'restauration', 'مطعم'],
  parking: ['parking', 'stationnement', 'موقف'],
  family_rooms: ['family', 'famille', 'enfants', 'kids', 'عائلة', 'أطفال'],
  breakfast: ['petit-déjeuner', 'petit dejeuner', 'breakfast', 'فطور'],
  gym: ['gym', 'fitness', 'salle de sport', 'رياضة', 'جيم'],
  bar: ['bar', 'rooftop', 'بار'],
  air_conditioning: ['climatisation', 'clim', 'air conditioning', 'تكييف'],
  airport_shuttle: ['navette', 'shuttle', 'transfert', 'نقل'],
};

const normalizeNumber = (raw) => {
  const cleaned = String(raw).replace(/[\s\u00a0]/g, '');
  if (/^\d{1,3}(,\d{3})+$/.test(cleaned)) return Number(cleaned.replace(/,/g, ''));
  return Number(cleaned.replace(',', '.'));
};

const detectCurrency = (token) => {
  const t = String(token || '').toLowerCase();
  if (/dt|tnd|dinar|دينار/.test(t)) return 'TND';
  if (/€|eur|euro/.test(t)) return 'EUR';
  if (/\$|usd|dollar/.test(t)) return 'USD';
  if (/mad|dh|dhs|درهم/.test(t)) return 'MAD';
  return null;
};

const extractBudget = (message) => {
  const lower = String(message || '').toLowerCase();
  const withCurrency = lower.match(
    /(?:budget|under|max|moins de|maximum|<=?|de|of|ميزانية|أقل من|بحدود|avec)?\s*:?\s*(\d[\d\s.,]*\d|\d{2,7})\s*(dt|tnd|dinar(?:s)?|دينار|€|eur|euros?|euro|\$|usd|mad|dh|dhs|درهم)/i
  );
  if (withCurrency) {
    const amount = normalizeNumber(withCurrency[1]);
    if (Number.isFinite(amount) && amount >= 10) {
      return { amount, currency: detectCurrency(withCurrency[2]) };
    }
  }
  const phrase = lower.match(/(?:budget|max|under|moins de|maximum|ميزانية|أقل من)\s*(?:of|de|is|:)?\s*(\d[\d\s.,]*\d|\d{3,7})/i);
  if (phrase) {
    const amount = normalizeNumber(phrase[1]);
    if (Number.isFinite(amount)) return { amount, currency: null };
  }
  return { amount: null, currency: null };
};

const extractNights = (message) => {
  const match = String(message || '')
    .toLowerCase()
    .match(/(\d{1,2})\s*(?:nuits?|nights?|ليال(?:ي)?|ليلة)/i);
  return match ? Number(match[1]) : null;
};

const extractDuration = (message) => {
  const match = String(message || '')
    .toLowerCase()
    .match(/(\d{1,2})\s*(?:days?|jours?|j\b|أيام|يوم)/i);
  return match ? Number(match[1]) : null;
};

const extractTravelers = (message) => {
  const match = String(message || '')
    .toLowerCase()
    .match(/(\d{1,2})\s*(?:travelers?|voyageurs?|persons?|personnes?|people|adults?|مسافر(?:ين)?|أشخاص|شخص)/i);
  return match ? Number(match[1]) : null;
};

const extractTags = (message) => {
  const lower = String(message || '').toLowerCase();
  const matched = [];
  for (const [tag, keywords] of Object.entries(TAG_SYNONYMS)) {
    if (keywords.some((kw) => lower.includes(kw))) matched.push(tag);
  }
  return matched;
};

const extractHotelAmenities = (message) => {
  const lower = String(message || '').toLowerCase();
  const matched = [];
  for (const [amenity, keywords] of Object.entries(HOTEL_AMENITY_SYNONYMS)) {
    if (keywords.some((kw) => lower.includes(kw))) matched.push(amenity);
  }
  return matched;
};

export const detectIntent = (message) => {
  const lower = String(message || '').toLowerCase();
  const has = (re) => re.test(lower);
  const hotel = has(/\b(h[oô]tels?|hebergement|hébergement|séjours?|sejours?|nuits?|chambres?|rooms?|stay|accommodation|فندق|فنادق|إقامة|غرفة|ليال)/i);
  const flight = has(/\b(vols?|flights?|billets?|avion|aérien|aerien|طيران|تذكرة|رحلة جوية)/i);
  const compareHotels = has(/\b(diff[ée]rences?|comparer|compare|difference|quelle diff[ée]rence|meilleur h[oô]tel|فرق|مقارنة|أفضل فندق)/i);
  const bookingHelp = has(/\b(comment r[ée]server|comment reserver|r[ée]server|reserver|r[ée]servation|reservation|booking|how to book|كيف أحجز|حجز|خطوات الحجز)/i);
  const agency = has(/\b(services?|agence|yes internet|conseiller|contact|أساس|خدمات|وكالة|تواصل)/i);
  const dates = has(/\b(quand partir|meilleure p[ée]riode|meilleures dates|quelle date|when to go|when should|أفضل وقت|متى يسافر|متى أزور)/i);
  const destinationInfo = has(/\b(parle[- ]moi de|informations? sur|info sur|d[ée]couvrir|visiter|que faire|tell me about|about|معلومات عن|ماذا أفعل|اكتشف)/i);
  return {
    hotel: hotel || compareHotels,
    flight,
    compareHotels,
    bookingHelp,
    agency,
    dates,
    destinationInfo,
  };
};

const matchDestinationTerms = (destinations, lower) =>
  destinations.filter((d) => {
    const candidates = [
      d.slug,
      d.name?.fr,
      d.name?.en,
      d.name?.ar,
      d.country?.fr,
      d.country?.en,
      d.country?.ar,
    ]
      .filter(Boolean)
      .map((s) => s.toLowerCase());
    return candidates.some((term) => term.length >= 3 && lower.includes(term));
  });

const matchCountryTerms = (destinations, lower) =>
  destinations.filter((d) => {
    const candidates = [d.country?.fr, d.country?.en, d.country?.ar]
      .filter(Boolean)
      .map((s) => s.toLowerCase());
    return candidates.some((term) => term.length >= 4 && lower.includes(term));
  });

const narrowFlightDestinationScope = (destinations, lower) => {
  if (destinations.length <= 1) return destinations;
  const connectorBefore = /(?:^|\s)(?:to|vers|pour|towards|à|a|إلى|الى|نحو)\s+$/;
  const afterConnector = destinations.filter((d) =>
    [d.slug, d.name?.fr, d.name?.en, d.name?.ar]
      .filter(Boolean)
      .some((name) => {
        const term = name.toLowerCase();
        let idx = lower.lastIndexOf(term);
        while (idx >= 0) {
          if (connectorBefore.test(lower.slice(0, idx))) return true;
          idx = lower.lastIndexOf(term, idx - 1);
        }
        return false;
      })
  );
  if (afterConnector.length > 0) return afterConnector;
  const nonOrigin = destinations.filter((d) => d.slug !== 'tunis');
  return nonOrigin.length > 0 ? nonOrigin : destinations;
};

export const retrieveGroundedContext = async ({ message, language = 'fr' }) => {
  const lower = String(message || '').toLowerCase();
  const budgetInfo = extractBudget(message);
  const budget = budgetInfo.amount;
  const budgetCurrency = budgetInfo.currency;
  const nights = extractNights(message);
  const durationDays = extractDuration(message);
  const travelers = extractTravelers(message);
  const tags = extractTags(message);
  const hotelAmenities = extractHotelAmenities(message);
  const intent = detectIntent(message);

  const [destinations, activeOffers, activeHotels, activeFlights, roomCounts] = await Promise.all([
    Destination.find({ isActive: true }).lean(),
    Offer.find({ isActive: true }).populate('destinationId').lean(),
    Hotel.find({ isActive: true }).populate('destinationId').lean(),
    Flight.find({ isActive: true }).populate('airlineId').sort({ price: 1 }).limit(400).lean(),
    HotelRoom.aggregate([
      { $match: { isActive: true } },
      { $group: { _id: '$hotelId', rooms: { $sum: '$totalRooms' }, available: { $sum: '$availableRooms' }, minRoomPrice: { $min: '$pricePerNight' } } },
    ]),
  ]);

  const roomMap = new Map(roomCounts.map((r) => [String(r._id), r]));
  const matchedDestinations = matchDestinationTerms(destinations, lower);
  const matchedCountryDestinations = matchCountryTerms(destinations, lower);
  const destinationScope = matchedDestinations.length > 0 ? matchedDestinations : matchedCountryDestinations;
  const flightDestinationScope = intent.flight
    ? narrowFlightDestinationScope(destinationScope, lower)
    : destinationScope;
  const matchedDestIds = new Set(destinationScope.map((d) => String(d._id)));

  // ---- Offers scoring (preserved for existing grounded recommendation behavior) ----
  const scoredOffers = activeOffers.map((offer) => {
    let relevance = 0;

    if (matchedDestIds.has(String(offer.destinationId?._id || offer.destinationId))) relevance += 100;

    const offerTitleTokens = [offer.slug, offer.title?.fr, offer.title?.en, offer.title?.ar]
      .filter(Boolean)
      .map((s) => s.toLowerCase());
    if (offerTitleTokens.some((t) => t.length >= 4 && lower.includes(t))) relevance += 80;

    if (tags.length > 0) {
      const offerTags = new Set([...(offer.tags || []), offer.category]);
      relevance += tags.filter((t) => offerTags.has(t)).length * 25;
    }

    if (budget !== null) {
      const total = offer.pricePerPerson * (travelers || 1);
      if (total <= budget) relevance += 35;
      else if (total <= budget * 1.15) relevance += 10;
      else relevance -= 25;
    }

    if (durationDays !== null) {
      const diff = Math.abs(offer.durationDays - durationDays);
      if (diff === 0) relevance += 30;
      else if (diff <= 2) relevance += 15;
    }

    if (travelers !== null && offer.availableSeats >= travelers) relevance += 15;
    else if (travelers !== null && offer.availableSeats < travelers) relevance -= 40;

    if (offer.isFeatured) relevance += 5;

    return { offer, relevance };
  });

  scoredOffers.sort((a, b) => {
    if (b.relevance !== a.relevance) return b.relevance - a.relevance;
    const aAvail = a.offer.availableSeats > 0 ? 1 : 0;
    const bAvail = b.offer.availableSeats > 0 ? 1 : 0;
    if (bAvail !== aAvail) return bAvail - aAvail;
    return a.offer.pricePerPerson - b.offer.pricePerPerson;
  });

  const strictMatches = scoredOffers.filter((s) => s.relevance >= 25);
  const selectedOffers = (strictMatches.length > 0 ? strictMatches : scoredOffers)
    .slice(0, 6)
    .map((s) => s.offer);

  const hasSpecificCriteria =
    matchedDestinations.length > 0 || budget !== null || durationDays !== null || tags.length > 0;
  const noExactMatch = hasSpecificCriteria && strictMatches.length === 0;

  // ---- Hotels scoring ----
  const currencyForBudget = budgetCurrency || 'TND';
  const nightlyBudget = budget !== null && intent.hotel ? budget / (nights || 1) : null;
  const scoredHotels = activeHotels.map((hotel) => {
    const destId = String(hotel.destinationId?._id || hotel.destinationId);
    const roomInfo = roomMap.get(String(hotel._id));
    const roomsAvailable = roomInfo ? roomInfo.available : 0;
    let relevance = 0;

    if (matchedDestIds.has(destId)) relevance += 100;

    const nameAndPlace = [
      hotel.slug,
      hotel.name?.fr,
      hotel.name?.en,
      hotel.name?.ar,
      hotel.address,
      hotel.district,
      hotel.destinationId?.name?.fr,
      hotel.destinationId?.name?.en,
    ]
      .filter(Boolean)
      .map((s) => s.toLowerCase());
    if (nameAndPlace.some((t) => t.length >= 4 && lower.includes(t))) relevance += 70;

    if (tags.length > 0) relevance += tags.filter((t) => (hotel.tags || []).includes(t)).length * 25;

    if (hotelAmenities.length > 0) {
      relevance += hotelAmenities.filter((a) => (hotel.amenities || []).includes(a)).length * 25;
    }

    if (nightlyBudget !== null && currencyForBudget === (hotel.currency || 'TND')) {
      if (hotel.pricePerNight <= nightlyBudget) relevance += 45;
      else if (hotel.pricePerNight <= nightlyBudget * 1.1) relevance += 10;
      else relevance -= 30;
    }

    if (travelers !== null && roomsAvailable > 0) relevance += 5;
    if (hotel.isFeatured) relevance += 5;

    return { hotel, relevance, roomInfo };
  });

  scoredHotels.sort((a, b) => {
    if (b.relevance !== a.relevance) return b.relevance - a.relevance;
    const aAvail = (a.roomInfo?.available || 0) > 0 ? 1 : 0;
    const bAvail = (b.roomInfo?.available || 0) > 0 ? 1 : 0;
    if (bAvail !== aAvail) return bAvail - aAvail;
    return a.hotel.pricePerNight - b.hotel.pricePerNight;
  });

  const hotelStrict = scoredHotels.filter((s) => s.relevance >= 25);
  const hotelDestScope = matchedDestIds.size > 0
    ? scoredHotels.filter((s) => matchedDestIds.has(String(s.hotel.destinationId?._id || s.hotel.destinationId)))
    : [];
  let hotelSelection = hotelDestScope.length > 0
    ? hotelDestScope
    : hotelStrict.length > 0
      ? hotelStrict
      : scoredHotels;
  let noExactHotelMatch = false;
  if (intent.hotel && nightlyBudget !== null) {
    const withinBudget = hotelSelection.filter((s) => s.hotel.pricePerNight <= nightlyBudget);
    if (withinBudget.length > 0) {
      hotelSelection = [
        ...withinBudget,
        ...hotelSelection.filter((s) => s.hotel.pricePerNight > nightlyBudget),
      ];
    } else if (hotelSelection.length > 0) {
      noExactHotelMatch = true;
    }
  }
  const selectedHotels = (intent.hotel ? hotelSelection : [])
    .slice(0, 6)
    .map((s) => ({
      ...s.hotel,
      roomsCount: s.roomInfo?.rooms || 0,
      availableRooms: s.roomInfo?.available || 0,
      minRoomPrice: s.roomInfo?.minRoomPrice || s.hotel.pricePerNight,
    }));

  // ---- Flights selection ----
  const destCityTerms = new Set();
  for (const d of flightDestinationScope) {
    for (const n of [d.name?.fr, d.name?.en, d.name?.ar, d.slug]) {
      if (n) destCityTerms.add(n.toLowerCase());
    }
  }
  const originHints = ['tunis', 'tunisie', 'tunisia', 'تونس', 'tun'];
  const originMentioned = originHints.some((h) => lower.includes(h));
  let matchedFlights = activeFlights.filter((f) => {
    if (destCityTerms.size === 0) return false;
    const flightTerms = [
      f.destinationCode,
      f.destinationCity?.fr,
      f.destinationCity?.en,
      f.destinationCity?.ar,
      f.destinationAirport,
      f.destinationCountry?.fr,
      f.destinationCountry?.en,
      f.destinationCountry?.ar,
    ]
      .filter(Boolean)
      .map((s) => s.toLowerCase());
    return flightTerms.some((t) => destCityTerms.has(t) || (t.length >= 4 && [...destCityTerms].some((d) => d.includes(t) || t.includes(d))));
  });
  if (intent.flight && matchedFlights.length === 0) {
    matchedFlights = originMentioned
      ? activeFlights.filter((f) => f.originCode === 'TUN' || f.originCity?.fr?.toLowerCase().includes('tunis'))
      : activeFlights;
  }
  const selectedFlights = intent.flight
    ? [...matchedFlights].sort((a, b) => a.price - b.price).slice(0, 4)
    : [];

  // ---- Destinations recommendation ----
  const destinationRecScope = intent.flight ? flightDestinationScope : destinationScope;
  const selectedDestinations = destinationRecScope.length > 0
    ? destinationRecScope.slice(0, 6)
    : destinations
        .map((d) => ({
          dest: d,
          score: (tags.filter((t) => (d.tags || []).includes(t)).length * 10) + (d.isFeatured ? 3 : 0),
        }))
        .sort((a, b) => b.score - a.score)
        .slice(0, 6)
        .map((x) => x.dest);

  return {
    intent,
    extracted: {
      budget,
      budgetCurrency,
      nights,
      durationDays,
      travelers,
      tags,
      hotelAmenities,
      nightlyBudget,
    },
    matchedDestinations,
    destinationScope,
    offers: selectedOffers,
    hotels: selectedHotels,
    flights: selectedFlights,
    destinations: selectedDestinations,
    noExactMatch,
    noExactHotelMatch,
    totalHotelsInDb: activeHotels.length,
    totalFlightsInDb: activeFlights.length,
    currency: 'TND',
    allDestinationsSummary: destinations.map((d) => ({
      _id: d._id,
      slug: d.slug,
      name: getLocalizedText(d.name, language),
      country: getLocalizedText(d.country, language),
      region: d.region,
      bestSeason: d.bestSeason,
      tags: d.tags,
      description: getLocalizedText(d.description, language),
      latitude: d.latitude,
      longitude: d.longitude,
    })),
  };
};

export const serializeOfferCard = (offer, language = 'fr') => ({
  _id: offer._id,
  slug: offer.slug,
  title: getLocalizedText(offer.title, language),
  destination: offer.destinationId ? getLocalizedText(offer.destinationId.name, language) : '',
  country: offer.destinationId ? getLocalizedText(offer.destinationId.country, language) : '',
  pricePerPerson: offer.pricePerPerson,
  currency: offer.currency || 'TND',
  durationDays: offer.durationDays,
  departureDate: offer.departureDate,
  returnDate: offer.returnDate,
  availableSeats: offer.availableSeats,
  totalSeats: offer.totalSeats,
  category: offer.category,
  image: offer.images?.[0] || offer.destinationId?.coverImage || '',
  href: `/offers/${offer.slug || offer._id}`,
});

export const serializeHotelCard = (hotel, language = 'fr') => ({
  _id: hotel._id,
  slug: hotel.slug,
  name: getLocalizedText(hotel.name, language),
  destination: hotel.destinationId ? getLocalizedText(hotel.destinationId.name, language) : '',
  country: hotel.destinationId ? getLocalizedText(hotel.destinationId.country, language) : '',
  address: hotel.address,
  starRating: hotel.starRating,
  guestRating: hotel.guestRating,
  reviewCount: hotel.reviewCount,
  pricePerNight: hotel.pricePerNight,
  minRoomPrice: hotel.minRoomPrice || hotel.pricePerNight,
  currency: hotel.currency || 'TND',
  amenities: hotel.amenities || [],
  image: hotel.coverImage || '',
  latitude: hotel.latitude,
  longitude: hotel.longitude,
  availableRooms: hotel.availableRooms,
  href: `/hotels/${hotel.slug || hotel._id}`,
});

export const serializeFlightCard = (flight, language = 'fr') => ({
  _id: flight._id,
  flightNumber: flight.flightNumber,
  airline: flight.airlineId?.name || '',
  airlineCode: flight.airlineId?.iataCode || '',
  originCode: flight.originCode,
  destinationCode: flight.destinationCode,
  originCity: getLocalizedText(flight.originCity, language),
  destinationCity: getLocalizedText(flight.destinationCity, language),
  departureTime: flight.departureTime,
  arrivalTime: flight.arrivalTime,
  durationMinutes: flight.durationMinutes,
  stops: flight.stops,
  cabinClass: flight.cabinClass,
  price: flight.price,
  currency: flight.currency || 'TND',
  availableSeats: flight.availableSeats,
  isDemo: flight.isDemo !== false,
  href: `/flights?origin=${flight.originCode}&destination=${flight.destinationCode}&class=${flight.cabinClass}`,
});

export const serializeDestinationCard = (destination, language = 'fr') => ({
  _id: destination._id,
  slug: destination.slug,
  name: getLocalizedText(destination.name, language),
  country: getLocalizedText(destination.country, language),
  coverImage: destination.coverImage,
  latitude: destination.latitude,
  longitude: destination.longitude,
  tags: destination.tags || [],
  href: `/destinations/${destination.slug}`,
});
