export const getLocalized = (field, lang = 'fr') => {
  if (!field) return '';
  if (typeof field === 'string') return field;
  return field[lang] || field.fr || field.en || field.ar || '';
};

const LOCALES = { fr: 'fr-FR', en: 'en-US', ar: 'ar-TN' };

const formatNumber = (value, lang, maxDigits = 2) => {
  const locale = LOCALES[lang] || LOCALES.fr;
  try {
    return new Intl.NumberFormat(locale === 'ar-TN' ? 'fr-FR' : locale, {
      maximumFractionDigits: maxDigits,
      minimumFractionDigits: 0,
    }).format(Number(value) || 0);
  } catch {
    return String(Number(value) || 0);
  }
};

export const formatCurrency = (amount, currency = 'TND', lang = 'fr') => {
  const numeric = Number(amount);
  if (!Number.isFinite(numeric)) return '—';
  const code = String(currency || 'TND').toUpperCase();
  const number = formatNumber(numeric, lang, 2);
  if (code === 'TND') {
    return lang === 'ar' ? `${number} د.ت` : `${number} DT`;
  }
  return `${number} ${code}`;
};

export const formatNumberLocalized = (value, lang = 'fr') => formatNumber(value, lang, 2);

export const formatDate = (dateStr, lang = 'fr') => {
  if (!dateStr) return '—';
  const locale = LOCALES[lang] || LOCALES.fr;
  try {
    return new Intl.DateTimeFormat(locale, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    }).format(new Date(dateStr));
  } catch {
    return String(dateStr).slice(0, 10);
  }
};

export const formatDateTime = (dateStr, lang = 'fr') => {
  if (!dateStr) return '—';
  const locale = LOCALES[lang] || LOCALES.fr;
  try {
    return new Intl.DateTimeFormat(locale, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(dateStr));
  } catch {
    return String(dateStr);
  }
};

export const formatTime = (dateStr, lang = 'fr') => {
  if (!dateStr) return '—';
  const locale = LOCALES[lang] || LOCALES.fr;
  try {
    return new Intl.DateTimeFormat(locale, { hour: '2-digit', minute: '2-digit' }).format(
      new Date(dateStr)
    );
  } catch {
    return '—';
  }
};

export const formatDuration = (minutes) => {
  const total = Math.max(0, Number(minutes) || 0);
  const h = Math.floor(total / 60);
  const m = total % 60;
  return `${h}h${String(m).padStart(2, '0')}`;
};

export const toISODate = (date) => {
  const d = date instanceof Date ? new Date(date) : new Date(date);
  if (Number.isNaN(d.getTime())) return '';
  return d.toISOString().slice(0, 10);
};

export const addDaysISO = (dateInput, days) => {
  const d = dateInput ? new Date(dateInput) : new Date();
  d.setUTCHours(0, 0, 0, 0);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
};

export const todayISO = () => addDaysISO(new Date(), 0);

export const countNights = (checkIn, checkOut) => {
  if (!checkIn || !checkOut) return 0;
  const a = new Date(checkIn);
  const b = new Date(checkOut);
  if (Number.isNaN(a.getTime()) || Number.isNaN(b.getTime())) return 0;
  a.setUTCHours(0, 0, 0, 0);
  b.setUTCHours(0, 0, 0, 0);
  return Math.round((b.getTime() - a.getTime()) / 86400000);
};

export const getStatusClasses = (status) => {
  const map = {
    pending: 'bg-amber-50 text-amber-700 border-amber-200',
    confirmed: 'bg-sky-50 text-sky-700 border-sky-200',
    completed: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    paid: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    cancelled: 'bg-slate-100 text-slate-600 border-slate-200',
    rejected: 'bg-red-50 text-red-700 border-red-200',
    failed: 'bg-red-50 text-red-700 border-red-200',
    refunded: 'bg-purple-50 text-purple-700 border-purple-200',
    published: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    hidden: 'bg-slate-100 text-slate-600 border-slate-200',
    new: 'bg-amber-50 text-amber-700 border-amber-200',
    in_progress: 'bg-sky-50 text-sky-700 border-sky-200',
    resolved: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  };
  return map[status] || 'bg-slate-100 text-slate-700 border-slate-200';
};

export const AMENITY_KEYS = [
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
];

export const cabinClassLabel = (value, t) => {
  const map = {
    economy: t ? t('flights.economy', 'Économique') : 'Économique',
    business: t ? t('flights.business', 'Affaires') : 'Affaires',
    first: t ? t('flights.first', 'Première') : 'Première',
  };
  return map[value] || value;
};

export const statusLabel = (value, t) => {
  if (!t) return value;
  return t(`reservationStatuses.${value}`, t(`statuses.${value}`, value));
};
