import { getLocalizedText, normalizeLang } from '../../utils/localize.js';

export const ALGORITHM_VERSION = '1.0.0';

export const SCORE_WEIGHTS = {
  budget: 0.30,
  destination: 0.25,
  duration: 0.20,
  preferences: 0.20,
  date: 0.05,
};

/**
 * Pure deterministic scoring function for a single MongoDB offer against criteria.
 * No randomness, no LLM involvement.
 */
export const scoreOffer = (offer, criteria) => {
  const travelers = Math.max(1, Number(criteria.travelers) || 1);
  const budget = Number(criteria.budget) || 0;
  const totalCost = offer.pricePerPerson * travelers;

  // 1. Budget score (30%)
  let budgetScore = 0;
  if (budget <= 0) {
    budgetScore = 50;
  } else if (totalCost <= budget) {
    // High score for fitting within budget; gentle preference for well-matched value (60%-100% of budget)
    const ratio = totalCost / budget;
    budgetScore = ratio >= 0.55 ? 100 : Math.round(82 + ratio * 32);
  } else if (totalCost <= budget * 1.15) {
    const overRatio = (totalCost - budget) / (budget * 0.15);
    budgetScore = Math.round(70 - overRatio * 50);
  } else {
    budgetScore = 0;
  }

  // 2. Destination / region score (25%)
  let destinationScore = 100; // neutral if no filter
  const offerDestId = String(offer.destinationId?._id || offer.destinationId || '');
  const offerRegion = offer.destinationId?.region || offer.region || null;

  if (criteria.destinationId) {
    destinationScore = offerDestId === String(criteria.destinationId) ? 100 : 0;
    if (destinationScore === 0 && criteria.region && offerRegion === criteria.region) {
      destinationScore = 55;
    }
  } else if (criteria.region) {
    destinationScore = offerRegion === criteria.region ? 100 : 10;
  }

  // 3. Duration score (20%)
  let durationScore = 100; // neutral if omitted
  if (criteria.durationDays) {
    const diff = Math.abs(offer.durationDays - Number(criteria.durationDays));
    durationScore = diff === 0 ? 100 : Math.max(0, 100 - diff * 20);
  }

  // 4. Preferences & travel type score (20%)
  const requestedTags = Array.from(
    new Set(
      [
        ...(Array.isArray(criteria.preferences) ? criteria.preferences : []),
        ...(criteria.travelType ? [criteria.travelType] : []),
      ]
        .map((t) => String(t).trim().toLowerCase())
        .filter(Boolean)
    )
  );

  let preferenceScore = 100; // neutral if omitted
  if (requestedTags.length > 0) {
    const offerTokens = new Set([
      ...(Array.isArray(offer.tags) ? offer.tags.map((t) => t.toLowerCase()) : []),
      ...(offer.category ? [offer.category.toLowerCase()] : []),
      ...(offer.destinationId?.tags ? offer.destinationId.tags.map((t) => t.toLowerCase()) : []),
    ]);

    // Map "cultural" <-> "culture"
    if (offerTokens.has('cultural')) offerTokens.add('culture');
    if (offerTokens.has('culture')) offerTokens.add('cultural');

    const matches = requestedTags.filter((tag) => {
      if (offerTokens.has(tag)) return true;
      if (tag === 'cultural' && offerTokens.has('culture')) return true;
      if (tag === 'culture' && offerTokens.has('cultural')) return true;
      return false;
    }).length;

    preferenceScore = Math.round((matches / requestedTags.length) * 100);
  }

  // 5. Departure month score (5%)
  let dateScore = 100; // neutral if omitted
  if (criteria.departureMonth && offer.departureDate) {
    const offerMonth = new Date(offer.departureDate).getUTCMonth() + 1;
    const targetMonth = Number(criteria.departureMonth);
    const circularDiff = Math.min(
      Math.abs(offerMonth - targetMonth),
      12 - Math.abs(offerMonth - targetMonth)
    );
    dateScore = circularDiff === 0 ? 100 : circularDiff === 1 ? 65 : 20;
  }

  const totalScore = Math.round(
    budgetScore * SCORE_WEIGHTS.budget +
      destinationScore * SCORE_WEIGHTS.destination +
      durationScore * SCORE_WEIGHTS.duration +
      preferenceScore * SCORE_WEIGHTS.preferences +
      dateScore * SCORE_WEIGHTS.date
  );

  return {
    offer,
    score: Math.min(100, Math.max(0, totalScore)),
    totalCost,
    scoreBreakdown: {
      budgetScore,
      destinationScore,
      durationScore,
      preferenceScore,
      dateScore,
    },
    isRelaxedAlternative: totalCost > budget,
  };
};

/**
 * Ranks offers deterministically:
 *  1) Primary pass: active, sufficient seats, strictly within budget
 *  2) If empty: relaxed pass (still active & sufficient seats, labeled isRelaxedAlternative)
 * Tie-break: score DESC -> pricePerPerson ASC -> _id ASC
 */
export const rankOffersDeterministically = (offers, criteria, maxResults = 5) => {
  const travelers = Math.max(1, Number(criteria.travelers) || 1);
  const budget = Number(criteria.budget) || 0;

  const eligible = (offers || []).filter(
    (offer) =>
      offer &&
      offer.isActive !== false &&
      Number(offer.availableSeats) >= travelers
  );

  if (eligible.length === 0) {
    return { results: [], usedRelaxedBudget: false };
  }

  const sortDeterministic = (a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    if (a.offer.pricePerPerson !== b.offer.pricePerPerson) {
      return a.offer.pricePerPerson - b.offer.pricePerPerson;
    }
    return String(a.offer._id).localeCompare(String(b.offer._id));
  };

  const withinBudget = eligible.filter(
    (offer) => offer.pricePerPerson * travelers <= budget
  );

  if (withinBudget.length > 0) {
    const scored = withinBudget
      .map((offer) => scoreOffer(offer, criteria))
      .sort(sortDeterministic)
      .slice(0, maxResults);

    return { results: scored, usedRelaxedBudget: false };
  }

  // Fallback: closest alternatives exceeding budget (clearly flagged)
  const relaxed = eligible
    .map((offer) => ({
      ...scoreOffer(offer, criteria),
      isRelaxedAlternative: true,
    }))
    .sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      if (a.totalCost !== b.totalCost) return a.totalCost - b.totalCost;
      return String(a.offer._id).localeCompare(String(b.offer._id));
    })
    .slice(0, Math.min(3, maxResults));

  return { results: relaxed, usedRelaxedBudget: true };
};

/**
 * Deterministic localized explanation builder (used when LLM is unavailable or fails).
 */
export const buildDeterministicExplanation = ({ results, criteria, usedRelaxedBudget, language = 'fr' }) => {
  const lang = normalizeLang(language);
  const travelers = criteria.travelers || 1;

  if (!results || results.length === 0) {
    if (lang === 'ar') {
      return `لم نجد حالياً أي عرض نشط في قاعدة البيانات يكفي لـ ${travelers} مسافر(ين) ضمن المعايير المطلوبة. جرّب تعديل الميزانية أو عدد الأيام أو تواصل مع أحد مستشارينا.`;
    }
    if (lang === 'en') {
      return `No active offers in our database currently have enough availability for ${travelers} traveler(s) matching your request. Try adjusting your budget, duration, or contact an advisor.`;
    }
    return `Aucune offre active dans notre base de données ne dispose actuellement de places suffisantes pour ${travelers} voyageur(s) selon vos critères. Essayez d'ajuster votre budget ou votre durée.`;
  }

  const lines = results.map((item, idx) => {
    const title = getLocalizedText(item.offer.title, lang);
    const dest = item.offer.destinationId ? getLocalizedText(item.offer.destinationId.name, lang) : '';
    const currency = item.offer.currency || 'EUR';
    const total = `${item.totalCost} ${currency}`;
    const days = item.offer.durationDays;
    const seats = item.offer.availableSeats;

    if (lang === 'ar') {
      return `${idx + 1}. ${title}${dest ? ` (${dest})` : ''} — توافق ${item.score}/100 | التكلفة الإجمالية: ${total} لـ ${travelers} مسافر(ين) | المدة: ${days} أيام | المقاعد المتبقية: ${seats}.`;
    }
    if (lang === 'en') {
      return `${idx + 1}. ${title}${dest ? ` (${dest})` : ''} — match ${item.score}/100 | Total: ${total} for ${travelers} traveler(s) | Duration: ${days} days | Available seats: ${seats}.`;
    }
    return `${idx + 1}. ${title}${dest ? ` (${dest})` : ''} — score ${item.score}/100 | Total : ${total} pour ${travelers} voyageur(s) | Durée : ${days} jours | Places restantes : ${seats}.`;
  });

  if (lang === 'ar') {
    const header = usedRelaxedBudget
      ? `لا توجد عروض مطابقة تماماً لميزانية ${criteria.budget} لـ ${travelers} مسافر(ين). إليك أقرب البدائل المتوفرة فعلياً في قاعدة البيانات:`
      : `بناءً على خوارزمية المطابقة لدينا (الميزانية، الوجهة، المدة، التفضيلات)، هذه أفضل العروض المتوفرة فعلياً:`;
    return `${header}\n\n${lines.join('\n')}`;
  }

  if (lang === 'en') {
    const header = usedRelaxedBudget
      ? `No active offer fits strictly within your ${criteria.budget} budget for ${travelers} traveler(s). Here are the closest verified alternatives available right now:`
      : `Based on our deterministic scoring (budget, destination, duration, preferences), here are the best verified matches from our database:`;
    return `${header}\n\n${lines.join('\n')}`;
  }

  const header = usedRelaxedBudget
    ? `Aucune offre active ne rentre strictement dans votre budget de ${criteria.budget} pour ${travelers} voyageur(s). Voici les alternatives vérifiées les plus proches :`
    : `Selon notre algorithme déterministe (budget, destination, durée, préférences), voici les meilleures offres vérifiées de notre base de données :`;
  return `${header}\n\n${lines.join('\n')}`;
};
