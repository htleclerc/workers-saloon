'use client';

import { useState, useEffect } from 'react';
import { Globe, ChevronDown } from 'lucide-react';
import { useTranslation, Language } from '@/lib/i18n';
import { getSession, getTenant } from '@/lib/auth';

const languageNames: Record<Language, string> = {
  fr: 'FR',
  en: 'EN',
  es: 'ES',
};

const languageFullNames: Record<Language, string> = {
  fr: 'Français',
  en: 'English',
  es: 'Español',
};

export default function LanguageSelector({ compact = false }: { compact?: boolean }) {
  const { currentLanguage, changeLanguage, t } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);
  const [session, setSession] = useState<ReturnType<typeof getSession> | null>(null);

  useEffect(() => {
    const currentSession = getSession();
    setSession(currentSession);
  }, []);

  useEffect(() => {
    // Écouter les changements de langue
    const handleLanguageChange = () => {
      const currentSession = getSession();
      if (currentSession) {
        const tenant = getTenant(currentSession.user.currentTenantId);
        const savedLanguage = (tenant?.settings?.language as Language) || 'fr';
        if (savedLanguage !== currentLanguage) {
          changeLanguage(savedLanguage);
        }
      }
    };

    window.addEventListener('languageChanged', handleLanguageChange);
    return () => window.removeEventListener('languageChanged', handleLanguageChange);
  }, [currentLanguage, changeLanguage]);

  const handleLanguageSelect = (lang: Language) => {
    changeLanguage(lang);
    setIsOpen(false);
  };

  if (compact) {
    // Version compacte pour le menu horizontal
    return (
      <div className="relative">
        <button
          onClick={() => setIsOpen(!isOpen)}
          className="flex items-center space-x-1 px-2 py-2 rounded-md text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
          title={t('language.selectLanguage')}
        >
          <Globe className="w-4 h-4" />
          <span className="text-sm font-medium">{languageNames[currentLanguage]}</span>
          <ChevronDown className="w-3 h-3" />
        </button>

        {isOpen && (
          <>
            <div
              className="fixed inset-0 z-40"
              onClick={() => setIsOpen(false)}
            />
            <div className="absolute right-0 mt-2 w-40 rounded-md shadow-lg bg-white dark:bg-gray-800 ring-1 ring-black ring-opacity-5 z-50">
              <div className="py-1">
                {(['fr', 'en', 'es'] as Language[]).map((lang) => (
                  <button
                    key={lang}
                    onClick={() => handleLanguageSelect(lang)}
                    className={`w-full text-left px-4 py-2 text-sm transition-colors ${
                      currentLanguage === lang
                        ? 'bg-primary-50 dark:bg-primary-900/20 text-primary-700 dark:text-primary-400 font-medium'
                        : 'text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span>{languageFullNames[lang]}</span>
                      {currentLanguage === lang && (
                        <span className="text-primary-600 dark:text-primary-400">✓</span>
                      )}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </>
        )}
      </div>
    );
  }

  // Version complète pour les paramètres
  return (
    <div>
      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
        <Globe className="w-4 h-4 inline mr-2" />
        {t('language.selectLanguage')}
      </label>
      <div className="relative">
        <button
          onClick={() => setIsOpen(!isOpen)}
          className="w-full flex items-center justify-between px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-primary-500 dark:focus:ring-primary-400"
        >
          <span>{languageFullNames[currentLanguage]}</span>
          <ChevronDown className="w-4 h-4" />
        </button>

        {isOpen && (
          <>
            <div
              className="fixed inset-0 z-40"
              onClick={() => setIsOpen(false)}
            />
            <div className="absolute z-50 mt-1 w-full rounded-md shadow-lg bg-white dark:bg-gray-800 ring-1 ring-black ring-opacity-5">
              <div className="py-1">
                {(['fr', 'en', 'es'] as Language[]).map((lang) => (
                  <button
                    key={lang}
                    onClick={() => handleLanguageSelect(lang)}
                    className={`w-full text-left px-4 py-2 text-sm transition-colors ${
                      currentLanguage === lang
                        ? 'bg-primary-50 dark:bg-primary-900/20 text-primary-700 dark:text-primary-400 font-medium'
                        : 'text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span>{languageFullNames[lang]}</span>
                      {currentLanguage === lang && (
                        <span className="text-primary-600 dark:text-primary-400">✓</span>
                      )}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </>
        )}
      </div>
      <p className="text-xs text-gray-500 dark:text-gray-400 mt-2">
        La langue sera appliquée à l&apos;ensemble de l&apos;interface
      </p>
    </div>
  );
}

