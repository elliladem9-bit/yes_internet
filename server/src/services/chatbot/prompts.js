import { getLocalizedText, normalizeLang } from '../../utils/localize.js';

const LANGUAGE_NAME = { fr: 'French', en: 'English', ar: 'Arabic' };

const AMENITY_LABELS = {
  wifi: { fr: 'Wi-Fi', en: 'Wi-Fi', ar: 'واي فاي' },
  pool: { fr: 'piscine', en: 'pool', ar: 'مسبح' },
  restaurant: { fr: 'restaurant', en: 'restaurant', ar: 'مطعم' },
  parking: { fr: 'parking', en: 'parking', ar: 'موقف' },
  air_conditioning: { fr: 'climatisation', en: 'air conditioning', ar: 'تكييف' },
  spa: { fr: 'spa', en: 'spa', ar: 'سبا' },
  gym: { fr: 'salle de sport', en: 'gym', ar: 'قاعة رياضة' },
  beach_front: { fr: 'accès plage', en: 'beachfront', ar: 'على الشاطئ' },
  bar: { fr: 'bar', en: 'bar', ar: 'بار' },
  airport_shuttle: { fr: 'navette aéroport', en: 'airport shuttle', ar: 'نقل المطار' },
  breakfast: { fr: 'petit-déjeuner', en: 'breakfast', ar: 'فطور' },
  family_rooms: { fr: 'chambres familiales', en: 'family rooms', ar: 'غرف عائلية' },
};

export const formatMoney = (amount, currency = 'TND') => {
  const value = Number(amount || 0);
  const formatted = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 2 }).format(value).replace(/\u202f|\u00a0/g, ' ');
  return `${formatted} ${currency === 'TND' ? 'DT' : currency}`;
};

const dateOnly = (value) => {
  if (!value) return '';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '';
  return d.toISOString().slice(0, 10);
};

const timeOnly = (value) => {
  if (!value) return '';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '';
  return `${String(d.getUTCHours()).padStart(2, '0')}:${String(d.getUTCMinutes()).padStart(2, '0')}`;
};

const formatDuration = (minutes, lang) => {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (lang === 'ar') return `${h} س ${m ? ` ${m} د` : ''}`.trim();
  if (lang === 'en') return `${h}h${m ? ` ${m}m` : ''}`;
  return `${h}h${m ? `${String(m).padStart(2, '0')}` : ''}`;
};

const bestSeasonLabel = (season, lang) => {
  const map = {
    spring: { fr: 'printemps', en: 'spring', ar: 'الربيع' },
    summer: { fr: 'été', en: 'summer', ar: 'الصيف' },
    autumn: { fr: 'automne', en: 'autumn', ar: 'الخريف' },
    winter: { fr: 'hiver', en: 'winter', ar: 'الشتاء' },
    spring_autumn: { fr: 'printemps et automne', en: 'spring and autumn', ar: 'الربيع والخريف' },
    year_round: { fr: 'toute l’année', en: 'year-round', ar: 'طوال السنة' },
  };
  return map[season]?.[lang] || map.year_round[lang];
};

export const buildGroundedSystemPrompt = ({ context, language = 'fr' }) => {
  const lang = normalizeLang(language);
  const offersSnapshot = context.offers.map((o) => ({
    id: String(o._id),
    title: getLocalizedText(o.title, lang),
    destination: o.destinationId ? getLocalizedText(o.destinationId.name, lang) : '',
    country: o.destinationId ? getLocalizedText(o.destinationId.country, lang) : '',
    pricePerPerson: o.pricePerPerson,
    currency: o.currency || 'TND',
    durationDays: o.durationDays,
    departureDate: dateOnly(o.departureDate),
    returnDate: dateOnly(o.returnDate),
    availableSeats: o.availableSeats,
    category: o.category,
    tags: o.tags,
    link: `/offers/${o.slug || o._id}`,
  }));
  const hotelsSnapshot = context.hotels.map((h) => ({
    id: String(h._id),
    name: getLocalizedText(h.name, lang),
    destination: h.destinationId ? getLocalizedText(h.destinationId.name, lang) : '',
    address: h.address,
    starRating: h.starRating,
    guestRating: h.guestRating,
    pricePerNight: h.pricePerNight,
    currency: h.currency || 'TND',
    amenities: h.amenities,
    link: `/hotels/${h.slug || h._id}`,
  }));
  const flightsSnapshot = context.flights.map((f) => ({
    id: String(f._id),
    flightNumber: f.flightNumber,
    airline: f.airlineId?.name || '',
    originCode: f.originCode,
    destinationCode: f.destinationCode,
    originCity: getLocalizedText(f.originCity, lang),
    destinationCity: getLocalizedText(f.destinationCity, lang),
    departureTime: dateOnly(f.departureTime),
    arrivalTime: dateOnly(f.arrivalTime),
    durationMinutes: f.durationMinutes,
    stops: f.stops,
    cabinClass: f.cabinClass,
    price: f.price,
    currency: f.currency || 'TND',
    availableSeats: f.availableSeats,
    isDemo: f.isDemo !== false,
    link: `/flights?origin=${f.originCode}&destination=${f.destinationCode}&class=${f.cabinClass}`,
  }));

  return [
    'You are the official AI Travel Assistant for YES INTERNET – Smart Travel Agency (Tunisia).',
    `Respond strictly in ${LANGUAGE_NAME[lang]}. Be warm, concise, structured, and helpful.`,
    'The platform currency is Tunisian Dinar (TND / DT). Never present EUR as the primary currency.',
    '',
    'ABSOLUTE ANTI-HALLUCINATION RULES:',
    '1. ONLY cite offers, hotels, flights, destinations, prices, dates, durations, and availability present in the VERIFIED_* sections below.',
    '2. NEVER invent offers, hotels, flight numbers, prices, promotions, or availability.',
    '3. If the request cannot be fully satisfied with the verified records, say so clearly and offer the closest verified alternatives.',
    '4. Always note clearly when an offer has 0 available seats, and always state when flights are demo data (demoMode = true).',
    '5. For hotel requests with a total budget and number of nights, compute the average budget per night (budget / nights) and explain it.',
    '6. Include direct relative links (e.g. /hotels/slug, /offers/slug, /destinations/slug, /flights?...).',
    '7. For a country request such as Turkey, suggest the verified destinations in that country (e.g. Istanbul, Antalya, Cappadocia) and ask about travel preferences.',
    '8. Booking steps: choose an offer/hotel/flight, select dates and travelers, submit the booking form, confirm the simulated payment, then track it in the client space.',
    '',
    `NO_EXACT_MATCH_FOR_USER_FILTERS: ${context.noExactMatch ? 'true' : 'false'}`,
    `USER_INTENT: ${JSON.stringify(context.intent)}`,
    `EXTRACTED: ${JSON.stringify(context.extracted)}`,
    `VERIFIED_DESTINATIONS: ${JSON.stringify(context.allDestinationsSummary)}`,
    `VERIFIED_OFFERS: ${JSON.stringify(offersSnapshot)}`,
    `VERIFIED_HOTELS: ${JSON.stringify(hotelsSnapshot)}`,
    `VERIFIED_FLIGHTS: ${JSON.stringify(flightsSnapshot)}`,
  ].join('\n');
};

const buildHotelFallback = ({ context, language }) => {
  const lang = normalizeLang(language);
  const hotels = context.hotels || [];
  const dest = context.matchedDestinations?.[0];
  const destName = dest ? getLocalizedText(dest.name, lang) : '';
  const { budget, currency, nights, nightlyBudget } = context.extracted;

  if (hotels.length === 0) {
    if (lang === 'ar') {
      return 'لا توجد حالياً فنادق نشطة في قاعدة بيانات YES INTERNET تطابق طلبك. يمكنك تغيير الوجهة أو الميزانية أو استشارة صفحة العروض.';
    }
    if (lang === 'en') {
      return 'There are currently no active hotels in the YES INTERNET database matching your request. Try another destination or budget, or browse our offers page.';
    }
    return 'Aucun hôtel actif de notre base de données ne correspond actuellement à votre demande. Essayez une autre destination ou un autre budget, ou consultez nos offres.';
  }

  const budgetCurrency = currency || 'TND';
  const lines = [];
  if (lang === 'ar') {
    lines.push(
      destName
        ? `يمكنني اقتراح عدة فنادق في ${destName}${budget && nights ? ` ضمن ميزانيتك.` : '.'}`
        : 'إليك الفنادق المتوفرة حالياً في قاعدة البيانات:'
    );
    if (budget && nights) {
      lines.push(
        `ميزانيتك هي ${formatMoney(budget, budgetCurrency)} لمدة ${nights} ليالٍ، أي بمعدل ${formatMoney(nightlyBudget, budgetCurrency)} لليلة الواحدة.`
      );
    }
    if (context.noExactHotelMatch) {
      lines.push('لا يوجد فندق ضمن الميزانية المطلوبة بالضبط، إليك أقرب الخيارات المتوفرة:');
    }
    lines.push('');
    for (const h of hotels.slice(0, 4)) {
      const name = getLocalizedText(h.name, lang);
      const amenities = (h.amenities || [])
        .filter((a) => ['pool', 'spa', 'beach_front', 'wifi', 'restaurant'].includes(a))
        .slice(0, 3)
        .map((a) => AMENITY_LABELS[a]?.[lang] || a)
        .join('، ');
      lines.push(
        `• **${name}** — ${h.starRating}★ | تقييم ${h.guestRating}/10 | من ${formatMoney(h.pricePerNight, h.currency)} / ليلة${amenities ? ` | ${amenities}` : ''}\n  الرابط: /hotels/${h.slug}`
      );
    }
  } else if (lang === 'en') {
    lines.push(
      destName
        ? `I can recommend several hotels in ${destName}${budget && nights ? ' within your budget.' : '.'}`
        : 'Here are the verified hotels currently available in our database:'
    );
    if (budget && nights) {
      lines.push(
        `With your budget of ${formatMoney(budget, budgetCurrency)} for ${nights} night(s), your average budget is ${formatMoney(nightlyBudget, budgetCurrency)} per night.`
      );
    }
    if (context.noExactHotelMatch) {
      lines.push('No hotel fits the exact budget, so here are the closest available options:');
    }
    lines.push('');
    for (const h of hotels.slice(0, 4)) {
      const name = getLocalizedText(h.name, lang);
      const amenities = (h.amenities || [])
        .filter((a) => ['pool', 'spa', 'beach_front', 'wifi', 'restaurant'].includes(a))
        .slice(0, 3)
        .map((a) => AMENITY_LABELS[a]?.[lang] || a)
        .join(', ');
      lines.push(
        `• **${name}** — ${h.starRating}★ | rating ${h.guestRating}/10 | from ${formatMoney(h.pricePerNight, h.currency)} / night${amenities ? ` | ${amenities}` : ''}\n  Link: /hotels/${h.slug}`
      );
    }
  } else {
    lines.push(
      destName
        ? `Je peux vous proposer plusieurs hôtels à ${destName}${budget && nights ? ' correspondant à votre budget.' : '.'}`
        : 'Voici les hôtels vérifiés actuellement disponibles dans notre base :'
    );
    if (budget && nights) {
      lines.push(
        `Avec votre budget de ${formatMoney(budget, budgetCurrency)} pour ${nights} nuit(s), votre budget moyen est de ${formatMoney(nightlyBudget, budgetCurrency)} par nuit.`
      );
    }
    if (context.noExactHotelMatch) {
      lines.push('Aucun hôtel ne correspond exactement à ce budget : voici les options disponibles les plus proches :');
    }
    lines.push('');
    for (const h of hotels.slice(0, 4)) {
      const name = getLocalizedText(h.name, lang);
      const amenities = (h.amenities || [])
        .filter((a) => ['pool', 'spa', 'beach_front', 'wifi', 'restaurant'].includes(a))
        .slice(0, 3)
        .map((a) => AMENITY_LABELS[a]?.[lang] || a)
        .join(', ');
      lines.push(
        `• **${name}** — ${h.starRating}★ | note ${h.guestRating}/10 | à partir de ${formatMoney(h.pricePerNight, h.currency)} / nuit${amenities ? ` | ${amenities}` : ''}\n  Lien : /hotels/${h.slug}`
      );
    }
  }

  if (context.intent?.compareHotels && hotels.length >= 2) {
    const cheapest = hotels.reduce((a, b) => (a.pricePerNight <= b.pricePerNight ? a : b));
    const bestRated = hotels.reduce((a, b) => (a.guestRating >= b.guestRating ? a : b));
    if (lang === 'ar') {
      lines.push(
        '',
        `للمقارنة: ${getLocalizedText(cheapest.name, lang)} هو الأقل سعراً (${formatMoney(cheapest.pricePerNight, cheapest.currency)}/ليلة)، بينما ${getLocalizedText(bestRated.name, lang)} يحصل على أعلى تقييم (${bestRated.guestRating}/10).`
      );
    } else if (lang === 'en') {
      lines.push(
        '',
        `Comparison: ${getLocalizedText(cheapest.name, lang)} is the cheapest (${formatMoney(cheapest.pricePerNight, cheapest.currency)}/night), while ${getLocalizedText(bestRated.name, lang)} has the best rating (${bestRated.guestRating}/10).`
      );
    } else {
      lines.push(
        '',
        `Comparaison : ${getLocalizedText(cheapest.name, lang)} est le moins cher (${formatMoney(cheapest.pricePerNight, cheapest.currency)}/nuit), tandis que ${getLocalizedText(bestRated.name, lang)} obtient la meilleure note (${bestRated.guestRating}/10).`
      );
    }
  }

  if (lang === 'ar') {
    lines.push('', 'يمكنك فتح صفحة الفندق لاختيار نوع الغرفة والتواريخ وحساب السعر الإجمالي تلقائياً.');
  } else if (lang === 'en') {
    lines.push('', 'Open a hotel page to choose your room type and dates; the total price is calculated automatically.');
  } else {
    lines.push('', 'Ouvrez la fiche d’un hôtel pour choisir le type de chambre et les dates : le prix total est calculé automatiquement.');
  }
  return lines.join('\n');
};

const buildFlightFallback = ({ context, language }) => {
  const lang = normalizeLang(language);
  const flights = context.flights || [];
  const demoNotice =
    lang === 'ar'
      ? 'وضع العرض التجريبي: الرحلات والأسعار المعروضة بيانات تجريبية مخزنة في قاعدة البيانات وليست توفراً حقيقياً مباشراً.'
      : lang === 'en'
        ? 'Demo mode: the flights and fares shown are sample data stored in our database, not live real-time availability.'
        : 'Mode démonstration : les vols et tarifs affichés sont des données de démonstration stockées dans notre base, pas une disponibilité réelle en direct.';

  if (flights.length === 0) {
    if (lang === 'ar') return `${demoNotice}\n\nلا توجد رحلات تجريبية مطابقة حالياً. جرّب وجهة أخرى أو استعمل صفحة الرحلات.`;
    if (lang === 'en') return `${demoNotice}\n\nNo matching demo flights are currently available. Try another destination or use the Flights page.`;
    return `${demoNotice}\n\nAucun vol de démonstration ne correspond actuellement à votre recherche. Essayez une autre destination ou consultez la page Vols.`;
  }

  const lines = [demoNotice, ''];
  for (const f of flights) {
    const airline = f.airlineId?.name || '';
    const origin = getLocalizedText(f.originCity, lang);
    const destination = getLocalizedText(f.destinationCity, lang);
    const stops = f.stops === 0
      ? (lang === 'ar' ? 'مباشر' : lang === 'en' ? 'direct' : 'direct')
      : `${f.stops} ${lang === 'ar' ? 'توقف' : lang === 'en' ? 'stop(s)' : 'escale(s)'}`;
    lines.push(
      `• **${airline} ${f.flightNumber}** — ${origin} (${f.originCode}) → ${destination} (${f.destinationCode}) | ${dateOnly(f.departureTime)} ${timeOnly(f.departureTime)} → ${timeOnly(f.arrivalTime)} | ${formatDuration(f.durationMinutes, lang)} | ${stops} | ${f.cabinClass} | ${formatMoney(f.price, f.currency)} | ${f.availableSeats} ${lang === 'ar' ? 'مقعد' : lang === 'en' ? 'seat(s)' : 'place(s)'}\n  ${lang === 'ar' ? 'الرابط' : lang === 'en' ? 'Link' : 'Lien'} : /flights?origin=${f.originCode}&destination=${f.destinationCode}&class=${f.cabinClass}`
    );
  }
  if (lang === 'ar') lines.push('', 'يمكنك الحجز مباشرة من صفحة الرحلات.');
  else if (lang === 'en') lines.push('', 'You can book directly from the Flights page.');
  else lines.push('', 'Vous pouvez réserver directement depuis la page Vols.');
  return lines.join('\n');
};

const buildDestinationFallback = ({ context, language }) => {
  const lang = normalizeLang(language);
  const destinations = context.matchedDestinations?.length ? context.matchedDestinations : context.destinations || [];
  if (destinations.length === 0) return null;

  const names = destinations.slice(0, 3).map((d) => getLocalizedText(d.name, lang));
  const isCountryScope = destinations.length > 1 || (context.matchedDestinations?.[0] && context.matchedDestinations.length === 1 && !String(context.matchedDestinations[0].slug).includes(''));

  const lines = [];
  if (destinations.length > 1) {
    const country = destinations[0].country ? getLocalizedText(destinations[0].country, lang) : '';
    if (lang === 'ar') {
      lines.push(`اختيار رائع! يمكنني اقتراح ${names.join('، ')} في ${country}. ما نوع الرحلة التي تفضلها: شاطئ، ثقافة، عائلة، أو رفاهية؟`);
    } else if (lang === 'en') {
      lines.push(`Great choice! I can suggest ${names.join(', ')} in ${country}. What kind of trip do you prefer: beach, culture, family, or luxury?`);
    } else {
      lines.push(`Très bon choix ! Je peux vous proposer ${names.join(', ')} en ${country}. Quel type de voyage préférez-vous : plage, culture, famille ou luxe ?`);
    }
    lines.push('');
    for (const d of destinations.slice(0, 4)) {
      const name = getLocalizedText(d.name, lang);
      const desc = getLocalizedText(d.description, lang);
      const shortDesc = desc.length > 140 ? `${desc.slice(0, 137)}...` : desc;
      const season = bestSeasonLabel(d.bestSeason, lang);
      lines.push(
        `• **${name}** — ${shortDesc} (${lang === 'ar' ? 'أفضل موسم' : lang === 'en' ? 'best season' : 'meilleure saison'} : ${season})\n  ${lang === 'ar' ? 'الرابط' : lang === 'en' ? 'Link' : 'Lien'} : /destinations/${d.slug}`
      );
    }
  } else {
    const d = destinations[0];
    const name = getLocalizedText(d.name, lang);
    const desc = getLocalizedText(d.description, lang);
    const season = bestSeasonLabel(d.bestSeason, lang);
    if (lang === 'ar') {
      lines.push(`**${name}** : ${desc}`, '', `أفضل موسم للزيارة: ${season}. الرابط: /destinations/${d.slug}`);
    } else if (lang === 'en') {
      lines.push(`**${name}**: ${desc}`, '', `Best season: ${season}. Link: /destinations/${d.slug}`);
    } else {
      lines.push(`**${name}** : ${desc}`, '', `Meilleure saison : ${season}. Lien : /destinations/${d.slug}`);
    }
    if (context.extracted?.tags?.length) {
      lines.push(
        lang === 'ar'
          ? 'يمكنك أيضاً استكشاف الفنادق والعروض المتوفرة في هذه الوجهة من صفحتها.'
          : lang === 'en'
            ? 'You can also explore available hotels and offers for this destination from its page.'
            : 'Vous pouvez aussi explorer les hôtels et offres disponibles pour cette destination depuis sa page.'
      );
    }
  }
  return lines.join('\n');
};

const buildBookingHelpFallback = ({ language }) => {
  const lang = normalizeLang(language);
  if (lang === 'ar') {
    return [
      'خطوات الحجز في YES INTERNET:',
      '1. اختر فندقاً أو عرضاً أو رحلة من الصفحات المخصصة (/hotels، /offers، /flights).',
      '2. حدد التواريخ وعدد المسافرين ونوع الغرفة أو الدرجة.',
      '3. املأ نموذج الحجز بمعلومات الاتصال.',
      '4. أكّد الدفع التجريبي (بطاقة تجريبية أو تحويل بنكي أو نقداً في الوكالة).',
      '5. تابع حالة الحجز والفاتورة من فضائك الشخصي.',
    ].join('\n');
  }
  if (lang === 'en') {
    return [
      'How booking works on YES INTERNET:',
      '1. Choose a hotel, offer, or flight from the dedicated pages (/hotels, /offers, /flights).',
      '2. Select your dates, number of travelers, and room type or cabin class.',
      '3. Fill in the booking form with your contact details.',
      '4. Confirm the simulated payment (test card, bank transfer, or agency cash).',
      '5. Track your booking status and invoice in your client space.',
    ].join('\n');
  }
  return [
    'Les étapes de réservation sur YES INTERNET :',
    '1. Choisissez un hôtel, un séjour ou un vol depuis les pages dédiées (/hotels, /offers, /flights).',
    '2. Sélectionnez vos dates, le nombre de voyageurs et le type de chambre ou la classe.',
    '3. Complétez le formulaire de réservation avec vos coordonnées.',
    '4. Confirmez le paiement simulé (carte de test, virement ou espèces en agence).',
    '5. Suivez le statut de votre réservation et votre facture dans votre espace client.',
  ].join('\n');
};

const buildAgencyFallback = ({ language }) => {
  const lang = normalizeLang(language);
  if (lang === 'ar') {
    return [
      'تقدم وكالة YES INTERNET:',
      '• حجز الفنادق والمنتجعات في تونس والعالم مع تأكيد فوري.',
      '• عروض سياحية منظمة تشمل النقل والإقامة والأنشطة.',
      '• حجز تذاكر الطيران (وضع تجريبي حالياً للرحلات).',
      '• مساعد سفر ذكي بالذكاء الاصطناعي لاختيار الوجهة والميزانية.',
      '• متابعة الملفات والفواتير من الفضاء الشخصي وخدمة العملاء.',
      'روابط: /hotels • /flights • /offers • /contact',
    ].join('\n');
  }
  if (lang === 'en') {
    return [
      'YES INTERNET agency services:',
      '• Hotel and resort booking in Tunisia and worldwide with confirmation.',
      '• Curated travel packages including transport, stay, and activities.',
      '• Flight booking (flights currently shown in clearly labeled demo mode).',
      '• AI travel assistant to match destinations with your budget.',
      '• Client space for bookings, invoices, and customer support.',
      'Links: /hotels • /flights • /offers • /contact',
    ].join('\n');
  }
  return [
    'Les services de l’agence YES INTERNET :',
    '• Réservation d’hôtels et de resorts en Tunisie et à l’international avec confirmation.',
    '• Séjours organisés incluant transport, hébergement et activités.',
    '• Réservation de vols (les vols sont actuellement proposés en mode démonstration identifié).',
    '• Assistant de voyage IA pour choisir destination et budget.',
    '• Espace client pour suivre réservations, factures et demandes.',
    'Liens : /hotels • /flights • /offers • /contact',
  ].join('\n');
};

const buildDatesFallback = ({ context, language }) => {
  const lang = normalizeLang(language);
  const destinations = context.matchedDestinations?.length ? context.matchedDestinations : (context.destinations || []).slice(0, 3);
  if (destinations.length === 0) return null;
  const lines = [];
  if (lang === 'ar') {
    lines.push('إليك أفضل المواسم للوجهات المتوفرة:');
    for (const d of destinations.slice(0, 4)) {
      lines.push(`• ${getLocalizedText(d.name, lang)} : ${bestSeasonLabel(d.bestSeason, lang)} — /destinations/${d.slug}`);
    }
  } else if (lang === 'en') {
    lines.push('Here are the best seasons for the available destinations:');
    for (const d of destinations.slice(0, 4)) {
      lines.push(`• ${getLocalizedText(d.name, lang)}: ${bestSeasonLabel(d.bestSeason, lang)} — /destinations/${d.slug}`);
    }
  } else {
    lines.push('Voici les meilleures saisons pour les destinations disponibles :');
    for (const d of destinations.slice(0, 4)) {
      lines.push(`• ${getLocalizedText(d.name, lang)} : ${bestSeasonLabel(d.bestSeason, lang)} — /destinations/${d.slug}`);
    }
  }
  return lines.join('\n');
};

const buildOffersFallback = ({ context, language }) => {
  const lang = normalizeLang(language);
  const offers = context.offers || [];
  if (offers.length === 0) return null;

  const bulletLines = offers.slice(0, 4).map((o) => {
    const title = getLocalizedText(o.title, lang);
    const dest = o.destinationId ? getLocalizedText(o.destinationId.name, lang) : '';
    const date = dateOnly(o.departureDate);
    const price = formatMoney(o.pricePerPerson, o.currency || 'TND');
    if (lang === 'ar') {
      return `• **${title}** (${dest}) — ${price} / شخص | ${o.durationDays} أيام | المغادرة: ${date} | المقاعد المتبقية: ${o.availableSeats}\n  الرابط : /offers/${o.slug}`;
    }
    if (lang === 'en') {
      return `• **${title}** (${dest}) — ${price} / person | ${o.durationDays} days | Departure: ${date} | Seats left: ${o.availableSeats}\n  Link: /offers/${o.slug}`;
    }
    return `• **${title}** (${dest}) — ${price} / personne | ${o.durationDays} jours | Départ : ${date} | Places restantes : ${o.availableSeats}\n  Lien : /offers/${o.slug}`;
  });

  if (lang === 'ar') {
    const intro = context.noExactMatch
      ? 'لم نجد تطابقاً حرفياً في قاعدة البيانات لجميع المعايير، لكن إليك أقرب العروض المتوفرة فعلياً حالياً:'
      : 'إليك العروض الحقيقية المتوفرة حالياً في قاعدة بيانات YES INTERNET (بيانات تجريبية):';
    return `${intro}\n\n${bulletLines.join('\n')}`;
  }
  if (lang === 'en') {
    const intro = context.noExactMatch
      ? 'I could not find an exact database match for every criterion, so here are the closest verified offers currently available:'
      : 'Here are verified offers currently available in the YES INTERNET database (sample demo data):';
    return `${intro}\n\n${bulletLines.join('\n')}`;
  }
  const intro = context.noExactMatch
    ? 'Je n’ai pas trouvé de correspondance exacte pour tous vos critères, mais voici les offres vérifiées les plus proches dans notre base :'
    : 'Voici les offres vérifiées actuellement disponibles dans la base YES INTERNET (données de démonstration) :';
  return `${intro}\n\n${bulletLines.join('\n')}`;
};

export const buildFallbackChatReply = ({ context, language = 'fr' }) => {
  const lang = normalizeLang(language);
  const intent = context.intent || {};

  if (intent.hotel) {
    return buildHotelFallback({ context, language: lang });
  }
  if (intent.flight) {
    return buildFlightFallback({ context, language: lang });
  }
  if (intent.compareHotels) {
    return buildHotelFallback({ context, language: lang });
  }
  if (intent.bookingHelp) {
    return buildBookingHelpFallback({ language: lang });
  }
  if (intent.agency) {
    return buildAgencyFallback({ language: lang });
  }
  if (intent.dates) {
    const reply = buildDatesFallback({ context, language: lang });
    if (reply) return reply;
  }
  if (context.matchedDestinations?.length > 0) {
    const reply = buildDestinationFallback({ context, language: lang });
    if (reply) return reply;
  }
  const offersReply = buildOffersFallback({ context, language: lang });
  if (offersReply) return offersReply;
  const destinationsReply = buildDestinationFallback({ context, language: lang });
  if (destinationsReply) return destinationsReply;

  if (lang === 'ar') {
    return 'مرحباً! أنا مساعد السفر الذكي لـ YES INTERNET. يمكنني مساعدتك في اختيار وجهة أو فندق أو عرض أو رحلة حسب ميزانيتك. جرّب مثلاً: «أبحث عن فندق في الحمامات لـ 3 ليالٍ بميزانية 500 دينار».';
  }
  if (lang === 'en') {
    return 'Hello! I am the YES INTERNET smart travel assistant. I can help you choose a destination, hotel, offer, or flight based on your budget. Try: “I am looking for a hotel in Hammamet for 3 nights with a budget of 500 DT”.';
  }
  return 'Bonjour ! Je suis l’assistant de voyage intelligent YES INTERNET. Je peux vous aider à choisir une destination, un hôtel, un séjour ou un vol selon votre budget. Essayez par exemple : « Je cherche un hôtel à Hammamet pour 3 nuits avec un budget de 500 DT ».';
};
