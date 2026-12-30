import { PromotionalBar } from '../models/PromotionalBar.js';

export const samplePromotions = [
  {
    message: '✈️ Offre spéciale : Réservez votre prochain voyage avec YES INTERNET !',
    backgroundColor: '#0B2545',
    textColor: '#E0F2FE',
    linkUrl: '/offers',
    isActive: true,
    isFeatured: true,
    startDate: null,
    endDate: null,
    displayOrder: 0,
    displayDuration: 8,
    pages: ['all'],
  },
  {
    message: '🏨 Découvrez nos meilleurs hôtels en Tunisie à partir de 120 DT/nuit !',
    backgroundColor: '#0F766E',
    textColor: '#ECFDF5',
    linkUrl: '/hotels',
    isActive: true,
    isFeatured: false,
    startDate: null,
    endDate: null,
    displayOrder: 1,
    displayDuration: 7,
    pages: ['all'],
  },
  {
    message: '🌴 Profitez de nos offres exclusives pour vos prochaines vacances !',
    backgroundColor: '#1E3A8A',
    textColor: '#FEF3C7',
    linkUrl: '/offers',
    isActive: true,
    isFeatured: false,
    startDate: null,
    endDate: null,
    displayOrder: 2,
    displayDuration: 8,
    pages: ['all'],
  },
];

export const seedSamplePromotions = async ({ createdBy = null } = {}) => {
  const existing = await PromotionalBar.countDocuments();
  if (existing > 0) return { inserted: 0, skipped: true };
  const docs = await PromotionalBar.insertMany(
    samplePromotions.map((promotion) => ({ ...promotion, createdBy }))
  );
  return { inserted: docs.length, skipped: false };
};
