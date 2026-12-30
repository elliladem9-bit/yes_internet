import { env, imageSearchProviders, isImageSearchConfigured } from '../config/env.js';
import { Hotel } from '../models/Hotel.js';
import { HotelImage } from '../models/HotelImage.js';
import { ApiError } from '../utils/ApiError.js';
import { downloadImageToUploads } from '../utils/uploads.js';

const GENERIC_HOTEL_WORDS = new Set([
  'hotel',
  'hotels',
  'resort',
  'resorts',
  'the',
  'and',
  'by',
  'la',
  'le',
  'les',
  'l',
  'de',
  'du',
  'des',
  'au',
  'aux',
]);

export const normalizeMatchText = (value) =>
  String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

const meaningfulTokens = (value) =>
  normalizeMatchText(value)
    .split(' ')
    .filter((token) => token && !GENERIC_HOTEL_WORDS.has(token));

export const evaluateHotelMatch = ({ candidateName, address, hotelName, city, country }) => {
  const target = normalizeMatchText(hotelName);
  const candidate = normalizeMatchText(candidateName);
  const targetTokens = meaningfulTokens(hotelName);
  const candidateTokens = new Set(meaningfulTokens(candidateName));
  const addressText = normalizeMatchText(address);
  const cityText = normalizeMatchText(city);
  const countryText = normalizeMatchText(country);
  const targetTokenSet = new Set(targetTokens);
  const locationTokens = new Set([
    ...meaningfulTokens(city),
    ...meaningfulTokens(country),
  ]);

  if (!target || !candidate || targetTokens.length === 0) {
    return { matched: false, score: 0, nameScore: 0, cityScore: 0, reason: 'NOM_INCOMPLET' };
  }

  let nameScore = 0;
  if (candidate === target) nameScore = 1;
  else if (candidate.includes(target)) nameScore = 0.96;
  else {
    const matchedTokens = targetTokens.filter((token) => candidateTokens.has(token)).length;
    nameScore = matchedTokens / targetTokens.length;
  }
  // Every meaningful word of the searched establishment must be present.
  if (nameScore < 0.8) {
    return { matched: false, score: Math.round(nameScore * 100), nameScore, cityScore: 0, reason: 'NOM_DIFFERENT' };
  }

  // A distinct extra word ("Résidence", "Palace", "Suites"...) means another
  // establishment unless it is only the city/country appended to the name.
  const extraTokens = [...candidateTokens].filter(
    (token) => !targetTokenSet.has(token) && !locationTokens.has(token)
  );
  if (extraTokens.length > 0) {
    return {
      matched: false,
      score: Math.round(nameScore * 60),
      nameScore,
      cityScore: 0,
      reason: 'NOM_DIFFERENT',
    };
  }

  const cityPresent = Boolean(cityText && addressText.includes(cityText));
  const countryPresent = Boolean(countryText && addressText.includes(countryText));
  const cityScore = cityPresent ? 1 : 0;
  if (!cityPresent) {
    return {
      matched: false,
      score: Math.round(nameScore * 80),
      nameScore,
      cityScore,
      reason: 'VILLE_NON_VERIFIEE',
    };
  }

  const score = Math.round(100 * (nameScore * 0.82 + cityScore * 0.15 + (countryPresent ? 0.03 : 0)));
  return {
    matched: score >= 82,
    score,
    nameScore: Number(nameScore.toFixed(2)),
    cityScore,
    reason: score >= 82 ? 'CORRESPONDANCE_VERIFIEE' : 'CORRESPONDANCE_INSUFFISANTE',
  };
};

const fetchJson = async (url, options = {}) => {
  const response = await fetch(url, {
    ...options,
    signal: AbortSignal.timeout(env.IMAGE_SEARCH_TIMEOUT_MS),
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    const detail =
      payload?.error?.message || payload?.error?.description || payload?.message || `HTTP ${response.status}`;
    throw new Error(detail);
  }
  return payload;
};

const googleLookup = async ({ hotelName, city, country, address }) => {
  const payload = await fetchJson('https://places.googleapis.com/v1/places:searchText', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Goog-Api-Key': env.GOOGLE_PLACES_API_KEY,
      'X-Goog-FieldMask':
        'places.id,places.displayName,places.formattedAddress,places.websiteUri,places.photos,places.primaryType',
    },
    body: JSON.stringify({
      textQuery: [hotelName, city, country].filter(Boolean).join(', '),
      maxResultCount: 5,
      languageCode: 'fr',
    }),
  });

  const matches = [];
  for (const place of payload.places || []) {
    const candidateName = place.displayName?.text || '';
    const match = evaluateHotelMatch({
      candidateName,
      address: place.formattedAddress || address,
      hotelName,
      city,
      country,
    });
    if (match.matched) {
      matches.push({ place, match });
    }
  }
  matches.sort((a, b) => b.match.score - a.match.score);
  return matches;
};

const googlePhotoCandidates = async ({ hotel, hotelName, city, country, limit }) => {
  if (!env.GOOGLE_PLACES_API_KEY) return { items: [], warning: null };
  const matches = await googleLookup({
    hotelName,
    city,
    country,
    address: hotel.address,
  });
  if (matches.length === 0) {
    return {
      items: [],
      warning:
        'Google Places n’a retourné aucun établissement dont le nom et la ville correspondent exactement. Aucune photo n’a été associée.',
    };
  }

  const items = [];
  const warnings = [];
  for (const { place, match } of matches.slice(0, 2)) {
    for (const photo of (place.photos || []).slice(0, Math.max(1, limit - items.length))) {
      if (items.length >= limit) break;
      try {
        const mediaUrl = `https://places.googleapis.com/v1/${photo.name}/media?maxWidthPx=1600&maxHeightPx=1200&key=${encodeURIComponent(
          env.GOOGLE_PLACES_API_KEY
        )}`;
        const downloaded = await downloadImageToUploads(
          mediaUrl,
          `google-${String(hotel.slug || hotelName).slice(0, 24)}`
        );
        const authors = (photo.authorAttributions || [])
          .map((author) => author.displayName)
          .filter(Boolean)
          .join(', ');
        items.push({
          imageUrl: downloaded.localUrl,
          thumbnailUrl: downloaded.localUrl,
          imageSource: 'google_places',
          imageType: 'other',
          isOfficial: true,
          matchScore: match.score,
          providerRef: photo.name,
          providerPlaceId: place.id,
          providerName: place.displayName?.text || hotelName,
          providerUrl: place.websiteUri || '',
          attribution: authors
            ? `Photo Google Places – ${authors}`
            : 'Photo Google Places – fiche de l’établissement',
          license:
            'Photo publiée sur la fiche Google Places de cet établissement. Attribution Google Maps Platform requise.',
          width: photo.widthPx || 0,
          height: photo.heightPx || 0,
          caption: `${place.displayName?.text || hotelName} — ${city}`,
          alt: `${hotelName} à ${city}`,
          match: {
            ...match,
            address: place.formattedAddress || '',
            provider: 'google_places',
          },
        });
      } catch (err) {
        warnings.push(`Photo Google ignorée : ${err.message}`);
      }
    }
  }

  return {
    items,
    warning:
      warnings.length > 0
        ? warnings.slice(0, 3).join(' · ')
        : items.length === 0
          ? 'Aucune photo exploitable n’a été trouvée sur la fiche Google Places vérifiée.'
          : null,
  };
};

const externalMetadataMatches = ({ item, hotelName, city, country, address }) =>
  evaluateHotelMatch({
    candidateName: `${item.alt || ''} ${item.description || ''} ${item.location || ''}`.trim(),
    address: [address, item.location, item.description, item.alt].filter(Boolean).join(' '),
    hotelName,
    city,
    country,
  });

const unsplashCandidates = async ({ hotelName, city, country, limit }) => {
  if (!env.UNSPLASH_ACCESS_KEY) return { items: [], warning: null };
  const params = new URLSearchParams({
    query: `"${hotelName}" ${city} ${country}`.trim(),
    per_page: '12',
    orientation: 'landscape',
    content_filter: 'high',
  });
  const payload = await fetchJson(`https://api.unsplash.com/search/photos?${params}`, {
    headers: {
      Authorization: `Client-ID ${env.UNSPLASH_ACCESS_KEY}`,
      'Accept-Version': 'v1',
    },
  });

  const items = [];
  for (const photo of payload.results || []) {
    if (items.length >= limit) break;
    const location = photo.location?.name || '';
    const alt = photo.alt_description || '';
    const description = photo.description || '';
    const match = externalMetadataMatches({
      item: { alt, description, location },
      hotelName,
      city,
      country,
      address: location,
    });
    if (!match.matched) continue;
    items.push({
      imageUrl: photo.urls?.regular || photo.urls?.full,
      thumbnailUrl: photo.urls?.small || photo.urls?.thumb,
      imageSource: 'unsplash',
      imageType: 'other',
      isOfficial: false,
      matchScore: match.score,
      providerRef: photo.id,
      providerPlaceId: null,
      providerName: photo.user?.name || 'Unsplash',
      providerUrl: photo.links?.html || '',
      attribution: `Photo : ${photo.user?.name || 'Auteur Unsplash'} / Unsplash`,
      license: 'Licence Unsplash – vérifier les conditions avant usage commercial.',
      width: photo.width || 0,
      height: photo.height || 0,
      caption: alt || `${hotelName} — ${city}`,
      alt: `${hotelName} à ${city}`,
      match: {
        ...match,
        address: location,
        provider: 'unsplash',
        nonOfficialWarning:
          'Image externe non certifiée comme photo officielle de l’établissement. Vérification manuelle obligatoire.',
      },
    });
  }

  return {
    items,
    warning:
      items.length === 0
        ? 'Unsplash n’a retourné aucune image dont les métadonnées mentionnent à la fois le nom exact de l’hôtel et sa ville.'
        : null,
  };
};

const pexelsCandidates = async ({ hotelName, city, country, limit }) => {
  if (!env.PEXELS_API_KEY) return { items: [], warning: null };
  const params = new URLSearchParams({
    query: `"${hotelName}" ${city} ${country}`.trim(),
    per_page: '12',
    orientation: 'landscape',
  });
  const payload = await fetchJson(`https://api.pexels.com/v1/search?${params}`, {
    headers: { Authorization: env.PEXELS_API_KEY },
  });

  const items = [];
  for (const photo of payload.photos || []) {
    if (items.length >= limit) break;
    const alt = photo.alt || '';
    const match = externalMetadataMatches({
      item: { alt, description: '', location: '' },
      hotelName,
      city,
      country,
      address: alt,
    });
    if (!match.matched) continue;
    items.push({
      imageUrl: photo.src?.large2x || photo.src?.large || photo.src?.original,
      thumbnailUrl: photo.src?.medium || photo.src?.small,
      imageSource: 'pexels',
      imageType: 'other',
      isOfficial: false,
      matchScore: match.score,
      providerRef: String(photo.id),
      providerPlaceId: null,
      providerName: photo.photographer || 'Pexels',
      providerUrl: photo.url || '',
      attribution: `Photo : ${photo.photographer || 'Auteur Pexels'} / Pexels`,
      license: 'Licence Pexels – vérifier les conditions avant usage commercial.',
      width: photo.width || 0,
      height: photo.height || 0,
      caption: alt || `${hotelName} — ${city}`,
      alt: `${hotelName} à ${city}`,
      match: {
        ...match,
        address: '',
        provider: 'pexels',
        nonOfficialWarning:
          'Image externe non certifiée comme photo officielle de l’établissement. Vérification manuelle obligatoire.',
      },
    });
  }

  return {
    items,
    warning:
      items.length === 0
        ? 'Pexels n’a retourné aucune image dont les métadonnées mentionnent à la fois le nom exact de l’hôtel et sa ville.'
        : null,
  };
};

export const serializeHotelImage = (image) => {
  const raw = image?.toObject ? image.toObject() : { ...image };
  raw.imageUrl = raw.imageUrl || raw.url;
  raw.url = raw.url || raw.imageUrl;
  raw.imageType = raw.imageType || raw.category || 'other';
  raw.category = raw.category || raw.imageType || 'other';
  const order = Number.isFinite(raw.displayOrder) ? raw.displayOrder : raw.order || 0;
  raw.displayOrder = order;
  raw.order = Number.isFinite(raw.order) ? raw.order : order;
  raw.isPrimary = Boolean(raw.isPrimary);
  raw.isOfficial = Boolean(raw.isOfficial);
  delete raw.__v;
  return raw;
};

export const listHotelImages = async (hotelId) => {
  const images = await HotelImage.find({ hotelId })
    .sort({ isPrimary: -1, displayOrder: 1, order: 1, createdAt: 1 })
    .lean();
  return images.map(serializeHotelImage);
};

export const getHotelImageSearchStatus = () => ({
  configured: isImageSearchConfigured(),
  providers: imageSearchProviders(),
  requirements: {
    google_places: 'GOOGLE_PLACES_API_KEY',
    unsplash: 'UNSPLASH_ACCESS_KEY',
    pexels: 'PEXELS_API_KEY',
  },
  notice: isImageSearchConfigured()
    ? 'Seules les photos dont le nom de l’établissement et la ville sont vérifiés sont proposées.'
    : 'Aucun fournisseur de photos n’est configuré. Aucune image générique ne sera associée automatiquement.',
});

export const searchHotelImages = async (hotelId, { limit = 8 } = {}) => {
  if (!isImageSearchConfigured()) {
    return {
      items: [],
      meta: {
        ...getHotelImageSearchStatus(),
        searched: false,
        warnings: [
          'Recherche non effectuée : configurez GOOGLE_PLACES_API_KEY, UNSPLASH_ACCESS_KEY ou PEXELS_API_KEY sur le serveur.',
        ],
      },
    };
  }

  const hotel = await Hotel.findById(hotelId).populate('destinationId').lean();
  if (!hotel) throw ApiError.notFound('Hotel not found');
  const destination = hotel.destinationId || {};
  const hotelName = hotel.name?.fr || hotel.name?.en || hotel.name?.ar || '';
  const city = destination.name?.fr || destination.name?.en || destination.name?.ar || '';
  const country = destination.country?.fr || destination.country?.en || destination.country?.ar || '';
  if (!hotelName || !city) {
    throw ApiError.badRequest(
      'Hotel name and destination city are required before searching for photos',
      undefined,
      'HOTEL_IDENTITY_INCOMPLETE'
    );
  }

  const max = Math.min(16, Math.max(1, Number(limit) || 8));
  const warnings = [];
  let items = [];
  const providerCounts = {};

  const providerTasks = [
    {
      key: 'google_places',
      label: 'Google Places',
      enabled: Boolean(env.GOOGLE_PLACES_API_KEY),
      run: (remaining) => googlePhotoCandidates({ hotel, hotelName, city, country, limit: remaining }),
    },
    {
      key: 'unsplash',
      label: 'Unsplash',
      enabled: Boolean(env.UNSPLASH_ACCESS_KEY),
      run: (remaining) => unsplashCandidates({ hotelName, city, country, limit: remaining }),
    },
    {
      key: 'pexels',
      label: 'Pexels',
      enabled: Boolean(env.PEXELS_API_KEY),
      run: (remaining) => pexelsCandidates({ hotelName, city, country, limit: remaining }),
    },
  ];

  for (const provider of providerTasks) {
    if (!provider.enabled || items.length >= max) continue;
    try {
      const result = await provider.run(max - items.length);
      items.push(...result.items);
      providerCounts[provider.key] = result.items.length;
      if (result.warning) warnings.push(result.warning);
    } catch (err) {
      warnings.push(`${provider.label} : ${err.message}`);
      providerCounts[provider.key] = 0;
    }
  }

  const seen = new Set();
  items = items.filter((item) => {
    const key = `${item.imageSource}:${item.providerRef || item.imageUrl}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });

  const existingRefs = new Set(
    (await HotelImage.find({ hotelId }).select('providerRef').lean())
      .map((image) => image.providerRef)
      .filter(Boolean)
  );

  return {
    items: items.map((item) => ({
      ...item,
      alreadyInGallery: Boolean(item.providerRef && existingRefs.has(item.providerRef)),
    })),
    meta: {
      ...getHotelImageSearchStatus(),
      searched: true,
      query: [hotelName, city, country].filter(Boolean).join(', '),
      providerCounts,
      warnings,
      verifiedRule:
        'Nom de l’établissement + ville obligatoires. Si la vérification échoue, aucune photo n’est renvoyée.',
    },
  };
};

export const autoImportVerifiedHotelImages = async (hotelId, { limit = 5 } = {}) => {
  if (!env.GOOGLE_PLACES_API_KEY) {
    return { imported: 0, skipped: 'GOOGLE_PLACES_API_KEY_NOT_CONFIGURED' };
  }
  const hotel = await Hotel.findById(hotelId);
  if (!hotel) return { imported: 0, skipped: 'HOTEL_NOT_FOUND' };

  const result = await searchHotelImages(hotelId, { limit });
  const eligible = result.items.filter(
    (item) => item.imageSource === 'google_places' && item.isOfficial && item.matchScore >= 82
  );
  if (eligible.length === 0) return { imported: 0, skipped: 'NO_VERIFIED_PHOTO' };

  const existingCount = await HotelImage.countDocuments({ hotelId });
  const existingRefs = new Set(
    (await HotelImage.find({ hotelId }).select('providerRef').lean())
      .map((image) => image.providerRef)
      .filter(Boolean)
  );
  let order = existingCount;
  let imported = 0;
  let firstImported = null;

  for (const item of eligible) {
    if (item.providerRef && existingRefs.has(item.providerRef)) continue;
    const image = await HotelImage.create({
      hotelId,
      imageUrl: item.imageUrl,
      url: item.imageUrl,
      imageSource: item.imageSource,
      imageType: item.imageType,
      category: item.imageType,
      isPrimary: existingCount === 0 && imported === 0,
      isOfficial: true,
      matchScore: item.matchScore,
      providerRef: item.providerRef,
      providerPlaceId: item.providerPlaceId,
      providerName: item.providerName,
      providerUrl: item.providerUrl,
      attribution: item.attribution,
      license: item.license,
      width: item.width,
      height: item.height,
      thumbnailUrl: item.thumbnailUrl,
      caption: item.caption,
      alt: item.alt,
      displayOrder: order,
      order,
    });
    if (!firstImported) firstImported = image;
    imported += 1;
    order += 1;
  }

  if (existingCount === 0 && firstImported) {
    hotel.coverImage = firstImported.imageUrl;
    await hotel.save();
  }

  return { imported, firstImage: firstImported ? serializeHotelImage(firstImported) : null };
};
