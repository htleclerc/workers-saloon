'use client';

import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { getSession, getTenant, updateTenantSettings } from './auth';
import { frTranslations as frTranslationsData, enTranslations as enTranslationsData, esTranslations as esTranslationsData } from './translations';

// #region agent log
fetch('http://127.0.0.1:7242/ingest/d331dc5c-d585-45a6-857e-08841c69d2e0',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'lib/i18n.ts:7',message:'Starting i18n module load',data:{hasFr:!!frTranslationsData,hasEn:!!enTranslationsData,hasEs:!!esTranslationsData},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'B'})}).catch(()=>{});
// #endregion

export type Language = 'fr' | 'en' | 'es';

interface Translations {
  [key: string]: string | Translations;
}

interface I18nContextType {
  language: Language;
  translations: Translations;
  t: (key: string, params?: Record<string, string | number>) => string;
  changeLanguage: (lang: Language) => void;
  currentLanguage: Language;
}

const I18nContext = createContext<I18nContextType | undefined>(undefined);

// Traductions par défaut - importées via un fichier TypeScript intermédiaire
const frTranslations: Translations = frTranslationsData as Translations;
const enTranslations: Translations = enTranslationsData as Translations;
const esTranslations: Translations = esTranslationsData as Translations;

// #region agent log
fetch('http://127.0.0.1:7242/ingest/d331dc5c-d585-45a6-857e-08841c69d2e0',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'lib/i18n.ts:28',message:'Translations initialized',data:{frKeys:Object.keys(frTranslations).length,enKeys:Object.keys(enTranslations).length,esKeys:Object.keys(esTranslations).length},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'B'})}).catch(()=>{});
// #endregion

// Charger les traductions de manière synchrone
const loadTranslations = (lang: Language): Translations => {
  switch (lang) {
    case 'en':
      return enTranslations;
    case 'es':
      return esTranslations;
    case 'fr':
    default:
      return frTranslations;
  }
};

const getTranslations = (lang: Language): Translations => {
  switch (lang) {
    case 'en':
      return enTranslations;
    case 'es':
      return esTranslations;
    case 'fr':
    default:
      return frTranslations;
  }
};

const getNestedValue = (obj: Translations, path: string): string => {
  const keys = path.split('.');
  let value: any = obj;
  
  for (const key of keys) {
    if (value && typeof value === 'object' && key in value) {
      value = value[key];
    } else {
      return path; // Retourner la clé si non trouvée
    }
  }
  
  return typeof value === 'string' ? value : path;
};

export function I18nProvider({ children }: { children: ReactNode }) {
  const [language, setLanguage] = useState<Language>('fr');
  const [translations, setTranslations] = useState<Translations>(frTranslations);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // Charger la langue depuis le tenant
    const loadLanguage = () => {
      const session = getSession();
      if (session) {
        const tenant = getTenant(session.user.currentTenantId);
        const savedLanguage = (tenant?.settings?.language as Language) || 'fr';
        setLanguage(savedLanguage);
        setTranslations(getTranslations(savedLanguage));
      }
      setIsLoading(false);
    };

    loadLanguage();

    // Écouter les changements de langue depuis d'autres composants
    const handleLanguageChange = (event: CustomEvent) => {
      const newLanguage = (event.detail?.language as Language) || 'fr';
      setLanguage(newLanguage);
      setTranslations(getTranslations(newLanguage));
    };

    // Écouter les changements de thème (qui peuvent inclure des changements de langue)
    const handleThemeUpdate = () => {
      loadLanguage();
    };

    if (typeof window !== 'undefined') {
      window.addEventListener('languageChanged', handleLanguageChange as EventListener);
      window.addEventListener('themeUpdated', handleThemeUpdate);
      
      return () => {
        window.removeEventListener('languageChanged', handleLanguageChange as EventListener);
        window.removeEventListener('themeUpdated', handleThemeUpdate);
      };
    }
  }, []);

  const changeLanguage = (lang: Language) => {
    setLanguage(lang);
    const newTranslations = loadTranslations(lang);
    setTranslations(newTranslations);
    
    // Sauvegarder dans le tenant
    const session = getSession();
    if (session) {
      updateTenantSettings(session.user.currentTenantId, { language: lang });
      // Émettre un événement pour mettre à jour les autres composants
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('languageChanged', { detail: { language: lang } }));
      }
    }
  };

  const t = (key: string, params?: Record<string, string | number>): string => {
    let translation = getNestedValue(translations, key);
    
    // Remplacer les paramètres
    if (params) {
      Object.entries(params).forEach(([paramKey, paramValue]) => {
        translation = translation.replace(`{${paramKey}}`, String(paramValue));
      });
    }
    
    return translation;
  };

  if (isLoading) {
    return React.createElement(React.Fragment, null, children);
  }

  return React.createElement(
    I18nContext.Provider,
    { value: { language, translations, t, changeLanguage, currentLanguage: language } },
    children
  );
}

export function useTranslation() {
  const context = useContext(I18nContext);
  if (!context) {
    // Fallback si le contexte n'est pas disponible
    const fallbackT = (key: string, params?: Record<string, string | number>): string => {
      let translation = getNestedValue(frTranslations, key);
      if (params) {
        Object.entries(params).forEach(([paramKey, paramValue]) => {
          translation = translation.replace(`{${paramKey}}`, String(paramValue));
        });
      }
      return translation;
    };
    return {
      language: 'fr' as Language,
      translations: frTranslations,
      t: fallbackT,
      changeLanguage: () => {},
      currentLanguage: 'fr' as Language,
    };
  }
  return context;
}

