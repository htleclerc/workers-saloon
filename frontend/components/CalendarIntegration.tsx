'use client';

import { useState } from 'react';
import { Calendar, ExternalLink, Settings } from 'lucide-react';

/**
 * Composant pour l'intégration de calendrier externe
 * Prêt pour intégration future avec Google Calendar, Outlook, etc.
 */
export default function CalendarIntegration() {
  const [isOpen, setIsOpen] = useState(false);
  const [selectedProvider, setSelectedProvider] = useState<string | null>(null);

  const calendarProviders = [
    {
      id: 'google',
      name: 'Google Calendar',
      icon: '📅',
      description: 'Synchronisez vos rendez-vous avec Google Calendar',
      enabled: false, // À activer lors de l'intégration
    },
    {
      id: 'outlook',
      name: 'Microsoft Outlook',
      icon: '📆',
      description: 'Synchronisez vos rendez-vous avec Outlook',
      enabled: false, // À activer lors de l'intégration
    },
    {
      id: 'calendly',
      name: 'Calendly',
      icon: '🔗',
      description: 'Intégrez votre lien Calendly pour la prise de rendez-vous en ligne',
      enabled: false, // À activer lors de l'intégration
    },
  ];

  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center space-x-3">
          <Calendar className="h-6 w-6 text-primary-600 dark:text-primary-400" />
          <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
            Intégration Calendrier
          </h3>
        </div>
        <button
          onClick={() => setIsOpen(!isOpen)}
          className="p-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
        >
          <Settings className="h-5 w-5" />
        </button>
      </div>

      <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
        Connectez votre calendrier externe pour synchroniser automatiquement vos rendez-vous.
        Cette fonctionnalité sera disponible prochainement.
      </p>

      {isOpen && (
        <div className="mt-4 space-y-3">
          {calendarProviders.map((provider) => (
            <div
              key={provider.id}
              className={`p-4 border rounded-lg ${
                provider.enabled
                  ? 'border-primary-300 dark:border-primary-700 bg-primary-50 dark:bg-primary-900/20'
                  : 'border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-700/50 opacity-60'
              }`}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <span className="text-2xl">{provider.icon}</span>
                  <div>
                    <h4 className="font-medium text-gray-900 dark:text-gray-100">
                      {provider.name}
                    </h4>
                    <p className="text-sm text-gray-500 dark:text-gray-400">
                      {provider.description}
                    </p>
                  </div>
                </div>
                <button
                  disabled={!provider.enabled}
                  className={`px-4 py-2 rounded-md text-sm font-medium ${
                    provider.enabled
                      ? 'bg-primary-600 text-white hover:bg-primary-700'
                      : 'bg-gray-300 dark:bg-gray-600 text-gray-500 dark:text-gray-400 cursor-not-allowed'
                  }`}
                >
                  {provider.enabled ? 'Connecter' : 'Bientôt disponible'}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="mt-4 p-3 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg">
        <div className="flex items-start">
          <ExternalLink className="h-5 w-5 text-blue-600 dark:text-blue-400 mt-0.5 mr-2 flex-shrink-0" />
          <div className="text-sm text-blue-700 dark:text-blue-300">
            <p className="font-medium mb-1">Fonctionnalité à venir</p>
            <p>
              L&apos;intégration avec les calendriers externes permettra de :
            </p>
            <ul className="list-disc list-inside mt-1 space-y-1">
              <li>Synchroniser automatiquement les rendez-vous</li>
              <li>Permettre aux clients de prendre rendez-vous en ligne</li>
              <li>Recevoir des notifications de nouveaux rendez-vous</li>
              <li>Gérer les disponibilités en temps réel</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}

