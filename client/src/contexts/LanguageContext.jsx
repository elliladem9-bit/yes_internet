import { createContext, useContext, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { authService } from '../services/api.js';

const LanguageContext = createContext(null);

export const LanguageProvider = ({ children }) => {
  const { i18n } = useTranslation();
  const [language, setLanguageState] = useState(i18n.language || 'fr');
  const isRTL = language === 'ar';

  useEffect(() => {
    document.documentElement.lang = language;
    document.documentElement.dir = isRTL ? 'rtl' : 'ltr';
    try {
      localStorage.setItem('yi_lang', language);
    } catch {
      // Storage may be unavailable in private browsing mode.
    }
  }, [language, isRTL]);

  const setLanguage = async (nextLang, persistRemote = true) => {
    if (!['fr', 'en', 'ar'].includes(nextLang)) return;
    await i18n.changeLanguage(nextLang);
    setLanguageState(nextLang);

    if (persistRemote && localStorage.getItem('yi_token')) {
      authService.updateMe({ preferredLanguage: nextLang }).catch(() => {});
    }
  };

  return (
    <LanguageContext.Provider value={{ language, setLanguage, isRTL }}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = () => useContext(LanguageContext);
