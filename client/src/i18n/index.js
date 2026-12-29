import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import ar from './locales/ar.json';
import en from './locales/en.json';
import fr from './locales/fr.json';

const savedLang = (() => {
  try {
    const raw = localStorage.getItem('yi_lang');
    return ['fr', 'en', 'ar'].includes(raw) ? raw : 'fr';
  } catch {
    return 'fr';
  }
})();

i18n.use(initReactI18next).init({
  resources: {
    fr: { translation: fr },
    en: { translation: en },
    ar: { translation: ar },
  },
  lng: savedLang,
  fallbackLng: 'fr',
  interpolation: { escapeValue: false },
});

export default i18n;
