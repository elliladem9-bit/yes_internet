import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildDeterministicExplanation,
  rankOffersDeterministically,
  scoreOffer,
} from '../services/recommendation/scorer.js';

const baseOffers = [
  {
    _id: '660000000000000000000001',
    title: { fr: 'Marrakech Culture', en: 'Marrakech Culture', ar: 'مراكش الثقافية' },
    destinationId: { _id: '661111111111111111111101', name: { fr: 'Marrakech', en: 'Marrakech', ar: 'مراكش' }, region: 'north_africa', tags: ['culture', 'desert'] },
    pricePerPerson: 400,
    currency: 'EUR',
    durationDays: 4,
    departureDate: new Date('2027-04-15T09:00:00Z'),
    availableSeats: 10,
    category: 'cultural',
    tags: ['culture', 'desert'],
    isActive: true,
  },
  {
    _id: '660000000000000000000002',
    title: { fr: 'Maldives Luxe', en: 'Maldives Luxury', ar: 'المالديف الفاخرة' },
    destinationId: { _id: '661111111111111111111102', name: { fr: 'Maldives', en: 'Maldives', ar: 'المالديف' }, region: 'indian_ocean', tags: ['beach', 'honeymoon', 'luxury'] },
    pricePerPerson: 2200,
    currency: 'EUR',
    durationDays: 7,
    departureDate: new Date('2027-05-10T09:00:00Z'),
    availableSeats: 4,
    category: 'honeymoon',
    tags: ['beach', 'honeymoon', 'luxury'],
    isActive: true,
  },
  {
    _id: '660000000000000000000003',
    title: { fr: 'Istanbul Complet', en: 'Istanbul Sold Out', ar: 'إسطنبول مكتمل' },
    destinationId: { _id: '661111111111111111111103', name: { fr: 'Istanbul', en: 'Istanbul', ar: 'إسطنبول' }, region: 'middle_east', tags: ['culture'] },
    pricePerPerson: 350,
    currency: 'EUR',
    durationDays: 4,
    departureDate: new Date('2027-04-20T09:00:00Z'),
    availableSeats: 0,
    category: 'cultural',
    tags: ['culture'],
    isActive: true,
  },
];

test('scoreOffer produces identical deterministic scores on repeated runs', () => {
  const criteria = {
    budget: 900,
    travelers: 2,
    durationDays: 4,
    region: 'north_africa',
    preferences: ['culture', 'desert'],
    departureMonth: 4,
  };
  const run1 = scoreOffer(baseOffers[0], criteria);
  const run2 = scoreOffer(baseOffers[0], criteria);
  assert.deepEqual(run1.scoreBreakdown, run2.scoreBreakdown);
  assert.equal(run1.score, run2.score);
  assert.ok(run1.score >= 95, `Expected high match score, got ${run1.score}`);
});

test('rankOffersDeterministically excludes sold-out offers and obeys budget', () => {
  const { results, usedRelaxedBudget } = rankOffersDeterministically(baseOffers, {
    budget: 1000,
    travelers: 2,
    durationDays: 4,
    preferences: ['culture'],
  });
  assert.equal(usedRelaxedBudget, false);
  assert.equal(results.length, 1);
  assert.equal(String(results[0].offer._id), '660000000000000000000001');
});

test('rankOffersDeterministically returns flagged relaxed alternatives when budget is too low', () => {
  const { results, usedRelaxedBudget } = rankOffersDeterministically(baseOffers, {
    budget: 200,
    travelers: 2,
    preferences: ['culture'],
  });
  assert.equal(usedRelaxedBudget, true);
  assert.ok(results.length > 0);
  assert.equal(results[0].isRelaxedAlternative, true);
});

test('buildDeterministicExplanation supports fr, en, and ar without inventing data', () => {
  const ranked = rankOffersDeterministically(baseOffers, {
    budget: 1000,
    travelers: 2,
    durationDays: 4,
    preferences: ['culture'],
  });

  const fr = buildDeterministicExplanation({ ...ranked, criteria: { budget: 1000, travelers: 2 }, language: 'fr' });
  const en = buildDeterministicExplanation({ ...ranked, criteria: { budget: 1000, travelers: 2 }, language: 'en' });
  const ar = buildDeterministicExplanation({ ...ranked, criteria: { budget: 1000, travelers: 2 }, language: 'ar' });

  assert.match(fr, /Marrakech Culture/);
  assert.match(fr, /800 EUR/);
  assert.match(en, /Marrakech Culture/);
  assert.match(ar, /مراكش الثقافية/);
});
