import { getSession, getTenant } from './auth';
import type { Language } from './i18n';

export function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).substr(2);
}

/**
 * Obtient la langue du saloon actuel (par défaut: fr)
 */
export function getCurrentLanguage(): Language {
  if (typeof window === 'undefined') return 'fr';
  
  try {
    const session = getSession();
    if (!session) return 'fr';
    
    const tenant = getTenant(session.user.currentTenantId);
    return (tenant?.settings?.language as Language) || 'fr';
  } catch {
    return 'fr';
  }
}

/**
 * Obtient la locale appropriée pour la langue
 */
function getLocaleForLanguage(lang: Language): string {
  const localeMap: Record<Language, string> = {
    'fr': 'fr-FR',
    'en': 'en-US',
    'es': 'es-ES',
  };
  return localeMap[lang] || 'fr-FR';
}

/**
 * Formate une date selon la langue du saloon actuel
 */
export function formatDate(date: string, language?: Language): string {
  const lang = language || getCurrentLanguage();
  const locale = getLocaleForLanguage(lang);
  return new Date(date).toLocaleDateString(locale);
}

export function formatTime(time: string): string {
  return time;
}

/**
 * Obtient la devise du saloon actuel (par défaut: USD)
 */
export function getCurrentCurrency(): string {
  if (typeof window === 'undefined') return 'USD';
  
  try {
    const session = getSession();
    if (!session) return 'USD';
    
    const tenant = getTenant(session.user.currentTenantId);
    return tenant?.settings?.currency || 'USD';
  } catch {
    return 'USD';
  }
}

/**
 * Formate un montant selon la devise et la langue du saloon actuel
 */
export function formatCurrency(amount: number, currency?: string, language?: Language): string {
  const currencyCode = currency || getCurrentCurrency();
  const lang = language || getCurrentLanguage();
  const locale = getLocaleForLanguage(lang);
  
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency: currencyCode,
  }).format(amount);
}

/**
 * Traduit un statut de prestation
 */
export function translateStatus(status: string, t?: (key: string) => string): string {
  if (!t) {
    // Fallback sans i18n
    const statusMap: Record<string, string> = {
      'pending': 'En attente',
      'validated': 'Validée',
      'rejected': 'Rejetée',
      'en_attente': 'En attente',
      'validee': 'Validée',
      'rejetee': 'Rejetée',
    };
    return statusMap[status] || status;
  }
  
  const statusKeyMap: Record<string, string> = {
    'pending': 'status.pending',
    'validated': 'status.validated',
    'rejected': 'status.rejected',
    'en_attente': 'status.pending',
    'validee': 'status.validated',
    'rejetee': 'status.rejected',
  };
  
  const key = statusKeyMap[status] || `status.${status}`;
  return t(key);
}

export function getStatusColor(status: string): string {
  const colors: Record<string, string> = {
    planifie: 'bg-blue-100 text-blue-800',
    confirme: 'bg-green-100 text-green-800',
    en_cours: 'bg-yellow-100 text-yellow-800',
    termine: 'bg-gray-100 text-gray-800',
    annule: 'bg-red-100 text-red-800',
  };
  return colors[status] || 'bg-gray-100 text-gray-800';
}

