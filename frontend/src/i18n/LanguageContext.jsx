import { createContext, useCallback, useContext, useEffect, useMemo } from 'react';
import { useLocalStorage } from '../hooks/useLocalStorage';
import en from './en';
import te from './te';

const dictionaries = { en, te };
const LanguageContext = createContext(null);

function resolveKey(dict, path) {
  return path.split('.').reduce((acc, part) => (acc && acc[part] !== undefined ? acc[part] : undefined), dict);
}

export function LanguageProvider({ children }) {
  const [lang, setLang] = useLocalStorage('intellilearn_lang', 'en');
  const activeLang = dictionaries[lang] ? lang : 'en';

  useEffect(() => {
    document.documentElement.lang = activeLang;
  }, [activeLang]);

  const t = useCallback(
    (key, fallback) => {
      const primary = resolveKey(dictionaries[activeLang], key);
      if (primary !== undefined) return primary;
      const englishFallback = resolveKey(dictionaries.en, key);
      return englishFallback !== undefined ? englishFallback : fallback ?? key;
    },
    [activeLang]
  );

  const toggleLanguage = useCallback(() => {
    setLang((prev) => (prev === 'en' ? 'te' : 'en'));
  }, [setLang]);

  const value = useMemo(
    () => ({ lang: activeLang, setLang, toggleLanguage, t }),
    [activeLang, setLang, toggleLanguage, t]
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
}
