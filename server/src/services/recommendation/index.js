import { Offer } from '../../models/Offer.js';
import { Recommendation } from '../../models/Recommendation.js';
import { getLocalizedText, normalizeLang } from '../../utils/localize.js';
import { generateLlmResponse } from '../llm/index.js';
import {
  ALGORITHM_VERSION,
  buildDeterministicExplanation,
  rankOffersDeterministically,
} from './scorer.js';

const LANGUAGE_NAME = { fr: 'French', en: 'English', ar: 'Arabic' };

const explainWithLlm = async ({ results, criteria, usedRelaxedBudget, language }) => {
  if (!results || results.length === 0) {
    return {
      text: buildDeterministicExplanation({ results, criteria, usedRelaxedBudget, language }),
      provider: 'deterministic',
      model: '',
      fallbackUsed: true,
    };
  }

  const lang = normalizeLang(language);
  const groundedFacts = results.map((r, index) => ({
    rank: index + 1,
    title: getLocalizedText(r.offer.title, lang),
    destination: r.offer.destinationId ? getLocalizedText(r.offer.destinationId.name, lang) : '',
    pricePerPerson: r.offer.pricePerPerson,
    totalCostForGroup: r.totalCost,
    currency: r.offer.currency,
    durationDays: r.offer.durationDays,
    availableSeats: r.offer.availableSeats,
    category: r.offer.category,
    tags: r.offer.tags,
    score: r.score,
    scoreBreakdown: r.scoreBreakdown,
    exceedsBudget: r.isRelaxedAlternative,
  }));

  const systemPrompt = [
    'You are the YES INTERNET Smart Travel Agency recommendation explainer.',
    `Always write strictly in ${LANGUAGE_NAME[lang]}.`,
    'CRITICAL RULES:',
    '1. Use ONLY the verified offer facts provided in JSON below.',
    '2. NEVER invent offers, discounts, dates, seat counts, or prices.',
    '3. Keep prices, durations, scores, and seat counts exact.',
    '4. Explain concisely (max 180 words) why each recommended offer fits the traveler criteria.',
    usedRelaxedBudget
      ? '5. Clearly state that no offer fit strictly within the budget and these are the closest alternatives.'
      : '5. Highlight the top match first and briefly summarize the other options.',
  ].join('\n');

  const userPrompt = JSON.stringify({
    travelerCriteria: {
      budget: criteria.budget,
      travelers: criteria.travelers,
      durationDays: criteria.durationDays || null,
      travelType: criteria.travelType || null,
      region: criteria.region || null,
      preferences: criteria.preferences || [],
      departureMonth: criteria.departureMonth || null,
    },
    verifiedRankedOffers: groundedFacts,
  });

  const llm = await generateLlmResponse({
    systemPrompt,
    messages: [{ role: 'user', content: userPrompt }],
    temperature: 0.25,
    maxTokens: 450,
  });

  if (llm.ok && llm.text) {
    return {
      text: llm.text,
      provider: llm.provider,
      model: llm.model,
      fallbackUsed: false,
    };
  }

  return {
    text: buildDeterministicExplanation({ results, criteria, usedRelaxedBudget, language: lang }),
    provider: 'deterministic',
    model: '',
    fallbackUsed: true,
  };
};

export const generateAndSaveRecommendation = async ({ criteria, userId = null, sessionId = null }) => {
  const language = normalizeLang(criteria.language);

  // Pull real active offers from MongoDB
  const startOfToday = new Date();
  startOfToday.setUTCHours(0, 0, 0, 0);

  const candidateOffers = await Offer.find({
    isActive: true,
    availableSeats: { $gte: criteria.travelers || 1 },
    departureDate: { $gte: startOfToday },
  })
    .populate('destinationId')
    .lean();

  const { results, usedRelaxedBudget } = rankOffersDeterministically(candidateOffers, criteria, 5);

  const explanationObj = await explainWithLlm({
    results,
    criteria,
    usedRelaxedBudget,
    language,
  });

  const saved = await Recommendation.create({
    userId,
    sessionId: sessionId || null,
    language,
    criteria: {
      budget: criteria.budget,
      destinationId: criteria.destinationId || null,
      region: criteria.region || null,
      durationDays: criteria.durationDays || null,
      travelType: criteria.travelType || null,
      travelers: criteria.travelers || 1,
      preferences: criteria.preferences || [],
      departureMonth: criteria.departureMonth || null,
    },
    results: results.map((r) => ({
      offerId: r.offer._id,
      score: r.score,
      scoreBreakdown: r.scoreBreakdown,
      pricePerPersonSnapshot: r.offer.pricePerPerson,
      totalCostSnapshot: r.totalCost,
      currencySnapshot: r.offer.currency,
      availableSeatsSnapshot: r.offer.availableSeats,
      isRelaxedAlternative: Boolean(r.isRelaxedAlternative),
    })),
    explanation: explanationObj.text,
    meta: {
      algorithmVersion: ALGORITHM_VERSION,
      provider: explanationObj.provider,
      model: explanationObj.model,
      fallbackUsed: explanationObj.fallbackUsed,
    },
  });

  return {
    recommendation: saved,
    usedRelaxedBudget,
    enrichedResults: results.map((r) => ({
      offer: r.offer,
      score: r.score,
      totalCost: r.totalCost,
      scoreBreakdown: r.scoreBreakdown,
      isRelaxedAlternative: Boolean(r.isRelaxedAlternative),
    })),
  };
};
