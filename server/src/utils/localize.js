export const SUPPORTED_LANGUAGES = ['fr', 'en', 'ar'];

export const normalizeLang = (lang, fallback = 'fr') => {
  if (!lang || typeof lang !== 'string') return fallback;
  const code = lang.toLowerCase().slice(0, 2);
  return SUPPORTED_LANGUAGES.includes(code) ? code : fallback;
};

export const getLocalizedText = (field, lang = 'fr') => {
  if (!field) return '';
  if (typeof field === 'string') return field;
  const safeLang = normalizeLang(lang);
  return field[safeLang] || field.fr || field.en || field.ar || '';
};

export const slugify = (text) =>
  String(text || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);

export const escapeRegex = (str) => String(str || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
