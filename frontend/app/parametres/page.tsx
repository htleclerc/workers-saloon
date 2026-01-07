'use client';

import { useEffect, useState, useRef } from 'react';
import Layout from '@/components/Layout';
import { useTheme } from '@/components/ThemeProvider';
import { Settings, Moon, Sun, Monitor, Trash2, Download, Upload, Users, Image, Palette, X, DollarSign, Globe } from 'lucide-react';
import { getWorkers, getRevenusQuotidiens, getDepenses, getClients } from '@/lib/storage';
import { getSession, getTenant, updateTenantSettings } from '@/lib/auth';
import { useTranslation } from '@/lib/i18n';
import LanguageSelector from '@/components/LanguageSelector';
import Link from 'next/link';

export default function ParametresPage() {
  const { t } = useTranslation();
  const { theme, setTheme } = useTheme();
  const [session, setSession] = useState<ReturnType<typeof getSession> | null>(null);
  const [stats, setStats] = useState({
    workers: 0,
    revenus: 0,
    depenses: 0,
    clients: 0,
  });
  const [logo, setLogo] = useState<string>('');
  const [primaryColor, setPrimaryColor] = useState<string>('#c026d3');
  const [secondaryColor, setSecondaryColor] = useState<string>('#e879f9');
  const [currency, setCurrency] = useState<string>('USD');
  const [saving, setSaving] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const currentSession = getSession();
    setSession(currentSession);
    
    if (currentSession) {
      const tenant = getTenant(currentSession.user.currentTenantId);
      if (tenant?.settings) {
        if (tenant.settings.logo) setLogo(tenant.settings.logo);
        if (tenant.settings.primaryColor) setPrimaryColor(tenant.settings.primaryColor);
        if (tenant.settings.secondaryColor) setSecondaryColor(tenant.settings.secondaryColor);
        if (tenant.settings.currency) setCurrency(tenant.settings.currency);
      }
    }
  }, []);

  useEffect(() => {
    const currentSession = getSession();
    if (!currentSession) return;

    // Filtrer uniquement les workers actifs du salon en cours
    const allWorkers = getWorkers();
    const workers = allWorkers.filter(w => 
      w.actif && w.tenantId === currentSession.user.currentTenantId
    );
    
    const revenus = getRevenusQuotidiens();
    const depenses = getDepenses();
    const clients = getClients();

    setStats({
      workers: workers.length,
      revenus: revenus.length,
      depenses: depenses.length,
      clients: clients.length,
    });
  }, [session, session?.user.currentTenantId]);

  const handleExportData = () => {
    const data = {
      workers: getWorkers(),
      revenus: getRevenusQuotidiens(),
      depenses: getDepenses(),
      clients: getClients(),
      exportDate: new Date().toISOString(),
    };

    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `workshop-backup-${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleImportData = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = JSON.parse(e.target?.result as string);
        
        if (confirm('Cette action va remplacer toutes vos données actuelles. Continuer ?')) {
          // Support migration: accepter aussi data.braiders
          if (data.workers) {
            const session = getSession();
            if (session) {
              const key = `salon_workers_${session.user.currentTenantId}`;
              localStorage.setItem(key, JSON.stringify(data.workers));
            }
          } else if (data.braiders) {
            // Migration depuis ancien format
            const session = getSession();
            if (session) {
              const key = `salon_workers_${session.user.currentTenantId}`;
              localStorage.setItem(key, JSON.stringify(data.braiders));
            }
          }
          if (data.revenus) {
            const session = getSession();
            if (session) {
              const key = `salon_revenus_quotidiens_${session.user.currentTenantId}`;
              localStorage.setItem(key, JSON.stringify(data.revenus));
            }
          }
          if (data.depenses) {
            const session = getSession();
            if (session) {
              const key = `salon_depenses_${session.user.currentTenantId}`;
              localStorage.setItem(key, JSON.stringify(data.depenses));
            }
          }
          if (data.clients) {
            const session = getSession();
            if (session) {
              const key = `salon_clients_${session.user.currentTenantId}`;
              localStorage.setItem(key, JSON.stringify(data.clients));
            }
          }
          
          alert('Données importées avec succès ! La page va se recharger.');
          window.location.reload();
        }
      } catch (error) {
        alert('Erreur lors de l\'importation des données. Vérifiez le format du fichier.');
      }
    };
    reader.readAsText(file);
  };

  const handleClearData = () => {
    if (confirm('Êtes-vous sûr de vouloir supprimer toutes les données ? Cette action est irréversible.')) {
      if (confirm('Dernière confirmation : toutes les données seront perdues.')) {
        localStorage.clear();
        alert('Toutes les données ont été supprimées. La page va se recharger.');
        window.location.reload();
      }
    }
  };

  const handleLogoUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    // Vérifier le type de fichier
    if (!file.type.startsWith('image/')) {
      alert('Veuillez sélectionner un fichier image.');
      return;
    }

    // Vérifier la taille (max 2MB)
    if (file.size > 2 * 1024 * 1024) {
      alert('L\'image ne doit pas dépasser 2MB.');
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      const result = e.target?.result as string;
      setLogo(result);
      if (session) {
        updateTenantSettings(session.user.currentTenantId, { logo: result });
        // Émettre un événement pour mettre à jour le layout
        window.dispatchEvent(new CustomEvent('themeUpdated'));
      }
    };
    reader.readAsDataURL(file);
  };

  const handleRemoveLogo = () => {
    setLogo('');
    if (session) {
      updateTenantSettings(session.user.currentTenantId, { logo: '' });
      window.dispatchEvent(new CustomEvent('themeUpdated'));
    }
  };

  const handleColorChange = (type: 'primary' | 'secondary', color: string) => {
    if (type === 'primary') {
      setPrimaryColor(color);
    } else {
      setSecondaryColor(color);
    }
  };

  const handleSaveColors = () => {
    if (!session) return;
    setSaving(true);
    updateTenantSettings(session.user.currentTenantId, {
      primaryColor,
      secondaryColor,
    });
    // Appliquer les couleurs immédiatement
    applyCustomColors(primaryColor, secondaryColor);
    window.dispatchEvent(new CustomEvent('themeUpdated'));
    setSaving(false);
    alert('Couleurs sauvegardées avec succès !');
  };

  const handleSaveCurrency = () => {
    if (!session) return;
    setSaving(true);
    updateTenantSettings(session.user.currentTenantId, {
      currency,
    });
    window.dispatchEvent(new CustomEvent('themeUpdated'));
    setSaving(false);
    alert('Devise sauvegardée avec succès !');
  };

  const applyCustomColors = (primary: string, secondary: string) => {
    if (typeof document === 'undefined') return;
    const root = document.documentElement;
    
    // Fonction pour générer les nuances d'une couleur
    const generateShades = (baseColor: string) => {
      const hex = baseColor.replace('#', '');
      const r = parseInt(hex.substring(0, 2), 16);
      const g = parseInt(hex.substring(2, 4), 16);
      const b = parseInt(hex.substring(4, 6), 16);

      const lighten = (amount: number) => {
        return `rgb(${Math.min(255, r + amount)}, ${Math.min(255, g + amount)}, ${Math.min(255, b + amount)})`;
      };

      const darken = (amount: number) => {
        return `rgb(${Math.max(0, r - amount)}, ${Math.max(0, g - amount)}, ${Math.max(0, b - amount)})`;
      };

      return {
        '50': lighten(200),
        '100': lighten(150),
        '200': lighten(100),
        '300': lighten(50),
        '400': lighten(25),
        '500': baseColor,
        '600': darken(25),
        '700': darken(50),
        '800': darken(100),
        '900': darken(150),
      };
    };

    // Générer et appliquer les nuances de la couleur primaire
    const primaryShades = generateShades(primary);
    root.style.setProperty('--color-primary', primary);
    root.style.setProperty('--color-primary-50', primaryShades['50']);
    root.style.setProperty('--color-primary-100', primaryShades['100']);
    root.style.setProperty('--color-primary-200', primaryShades['200']);
    root.style.setProperty('--color-primary-300', primaryShades['300']);
    root.style.setProperty('--color-primary-400', primaryShades['400']);
    root.style.setProperty('--color-primary-500', primaryShades['500']);
    root.style.setProperty('--color-primary-600', primaryShades['600']);
    root.style.setProperty('--color-primary-700', primaryShades['700']);
    root.style.setProperty('--color-primary-800', primaryShades['800']);
    root.style.setProperty('--color-primary-900', primaryShades['900']);

    // Appliquer la couleur secondaire
    root.style.setProperty('--color-secondary', secondary);
    
    // Stocker les couleurs pour utilisation dans les styles inline
    root.setAttribute('data-primary-color', primary);
    root.setAttribute('data-secondary-color', secondary);
  };

  useEffect(() => {
    if (session && (primaryColor || secondaryColor)) {
      applyCustomColors(primaryColor, secondaryColor);
    }
  }, [session, primaryColor, secondaryColor]);

  return (
    <Layout>
      <div className="px-4 sm:px-6 lg:px-8">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100 mb-8">Paramètres</h1>

        {/* Gestion des utilisateurs (propriétaire uniquement) */}
        {session?.user.role === 'owner' && (
          <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-6 mb-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mb-2">Gestion des utilisateurs</h2>
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  Ajoutez, modifiez ou supprimez les utilisateurs de votre salon
                </p>
              </div>
              <Link
                href="/parametres/utilisateurs"
                className="inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-primary-600 hover:bg-primary-700 dark:bg-primary-500 dark:hover:bg-primary-600"
              >
                <Users className="w-4 h-4 mr-2" />
                Gérer les utilisateurs
              </Link>
            </div>
          </div>
        )}

        {/* Apparence */}
        <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-6 mb-6">
          <div className="flex items-center mb-4">
            <Settings className="h-6 w-6 text-primary-600 dark:text-primary-400 mr-3" />
            <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100">Apparence</h2>
          </div>
          
          <div className="space-y-6">
            {/* Thème */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Thème
              </label>
              <div className="grid grid-cols-3 gap-4">
                <button
                  onClick={() => setTheme('light')}
                  className={`flex flex-col items-center p-4 rounded-lg border-2 transition-all ${
                    theme === 'light'
                      ? 'border-primary-500 dark:border-primary-400 bg-primary-50 dark:bg-primary-900/20'
                      : 'border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600'
                  }`}
                >
                  <Sun className={`h-8 w-8 mb-2 ${theme === 'light' ? 'text-primary-600 dark:text-primary-400' : 'text-gray-400'}`} />
                  <span className="text-sm font-medium text-gray-900 dark:text-gray-100">Clair</span>
                </button>
                
                <button
                  onClick={() => setTheme('dark')}
                  className={`flex flex-col items-center p-4 rounded-lg border-2 transition-all ${
                    theme === 'dark'
                      ? 'border-primary-500 dark:border-primary-400 bg-primary-50 dark:bg-primary-900/20'
                      : 'border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600'
                  }`}
                >
                  <Moon className={`h-8 w-8 mb-2 ${theme === 'dark' ? 'text-primary-600 dark:text-primary-400' : 'text-gray-400'}`} />
                  <span className="text-sm font-medium text-gray-900 dark:text-gray-100">Sombre</span>
                </button>
                
                <button
                  onClick={() => setTheme('system')}
                  className={`flex flex-col items-center p-4 rounded-lg border-2 transition-all ${
                    theme === 'system'
                      ? 'border-primary-500 dark:border-primary-400 bg-primary-50 dark:bg-primary-900/20'
                      : 'border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600'
                  }`}
                >
                  <Monitor className={`h-8 w-8 mb-2 ${theme === 'system' ? 'text-primary-600 dark:text-primary-400' : 'text-gray-400'}`} />
                  <span className="text-sm font-medium text-gray-900 dark:text-gray-100">Système</span>
                </button>
              </div>
            </div>

            {/* Logo */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Logo du salon
              </label>
              <div className="flex items-center space-x-4">
                {logo ? (
                  <div className="relative">
                    <img
                      src={logo}
                      alt="Logo du salon"
                      className="h-20 w-20 object-contain border border-gray-200 dark:border-gray-700 rounded-lg p-2 bg-white dark:bg-gray-900"
                    />
                    <button
                      onClick={handleRemoveLogo}
                      className="absolute -top-2 -right-2 p-1 bg-red-500 text-white rounded-full hover:bg-red-600 transition-colors"
                      title="Supprimer le logo"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ) : (
                  <div className="h-20 w-20 border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-lg flex items-center justify-center bg-gray-50 dark:bg-gray-900">
                    <Image className="w-8 h-8 text-gray-400" />
                  </div>
                )}
                <div className="flex-1">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleLogoUpload}
                    className="hidden"
                  />
                  <button
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm text-sm font-medium text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700"
                  >
                    <Upload className="w-4 h-4 mr-2" />
                    {logo ? 'Changer le logo' : 'Ajouter un logo'}
                  </button>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                    Formats acceptés: JPG, PNG, SVG (max 2MB)
                  </p>
                </div>
              </div>
            </div>

            {/* Couleurs */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                <Palette className="w-4 h-4 inline mr-2" />
                Palette de couleurs
              </label>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-2">
                    Couleur primaire
                  </label>
                  <div className="flex items-center space-x-3">
                    <input
                      type="color"
                      value={primaryColor}
                      onChange={(e) => handleColorChange('primary', e.target.value)}
                      className="h-10 w-20 rounded border border-gray-300 dark:border-gray-600 cursor-pointer"
                    />
                    <input
                      type="text"
                      value={primaryColor}
                      onChange={(e) => handleColorChange('primary', e.target.value)}
                      className="flex-1 px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 text-sm"
                      placeholder="#c026d3"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-2">
                    Couleur secondaire
                  </label>
                  <div className="flex items-center space-x-3">
                    <input
                      type="color"
                      value={secondaryColor}
                      onChange={(e) => handleColorChange('secondary', e.target.value)}
                      className="h-10 w-20 rounded border border-gray-300 dark:border-gray-600 cursor-pointer"
                    />
                    <input
                      type="text"
                      value={secondaryColor}
                      onChange={(e) => handleColorChange('secondary', e.target.value)}
                      className="flex-1 px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 text-sm"
                      placeholder="#e879f9"
                    />
                  </div>
                </div>
              </div>
              <button
                onClick={handleSaveColors}
                disabled={saving}
                className="mt-4 inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-primary-600 hover:bg-primary-700 dark:bg-primary-500 dark:hover:bg-primary-600 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {saving ? 'Sauvegarde...' : 'Sauvegarder les couleurs'}
              </button>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-2">
                Les couleurs seront appliquées à l'ensemble de l'interface du salon
              </p>
            </div>

            {/* Devise */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                <DollarSign className="w-4 h-4 inline mr-2" />
                Devise
              </label>
              <div className="flex items-center space-x-4">
                <select
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value)}
                  className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-primary-500 dark:focus:ring-primary-400"
                >
                  <option value="USD">USD - Dollar américain ($)</option>
                  <option value="EUR">EUR - Euro (€)</option>
                  <option value="GBP">GBP - Livre sterling (£)</option>
                  <option value="CAD">CAD - Dollar canadien (C$)</option>
                  <option value="AUD">AUD - Dollar australien (A$)</option>
                  <option value="CHF">CHF - Franc suisse (CHF)</option>
                  <option value="JPY">JPY - Yen japonais (¥)</option>
                  <option value="CNY">CNY - Yuan chinois (¥)</option>
                  <option value="MAD">MAD - Dirham marocain (MAD)</option>
                  <option value="XOF">XOF - Franc CFA Ouest (CFA)</option>
                  <option value="XAF">XAF - Franc CFA Centre (FCFA)</option>
                </select>
                <button
                  onClick={handleSaveCurrency}
                  disabled={saving}
                  className="inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-primary-600 hover:bg-primary-700 dark:bg-primary-500 dark:hover:bg-primary-600 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {saving ? 'Sauvegarde...' : 'Sauvegarder'}
                </button>
              </div>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-2">
                La devise sera utilisée pour tous les montants affichés dans le salon
              </p>
            </div>

            {/* Langue */}
            <div>
              <LanguageSelector />
            </div>
          </div>
        </div>

        {/* Statistiques */}
        <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-6 mb-6">
          <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mb-4">Statistiques</h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="text-center p-4 bg-gray-50 dark:bg-gray-700 rounded-lg">
              <p className="text-2xl font-bold text-primary-600 dark:text-primary-400">{stats.workers}</p>
              <p className="text-sm text-gray-600 dark:text-gray-400">{t('navigation.workers')}</p>
            </div>
            <div className="text-center p-4 bg-gray-50 dark:bg-gray-700 rounded-lg">
              <p className="text-2xl font-bold text-green-600 dark:text-green-400">{stats.revenus}</p>
              <p className="text-sm text-gray-600 dark:text-gray-400">Revenus</p>
            </div>
            <div className="text-center p-4 bg-gray-50 dark:bg-gray-700 rounded-lg">
              <p className="text-2xl font-bold text-red-600 dark:text-red-400">{stats.depenses}</p>
              <p className="text-sm text-gray-600 dark:text-gray-400">Dépenses</p>
            </div>
            <div className="text-center p-4 bg-gray-50 dark:bg-gray-700 rounded-lg">
              <p className="text-2xl font-bold text-blue-600 dark:text-blue-400">{stats.clients}</p>
              <p className="text-sm text-gray-600 dark:text-gray-400">Clients</p>
            </div>
          </div>
        </div>

        {/* Données */}
        <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-6 mb-6">
          <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mb-4">Gestion des données</h2>
          
          <div className="space-y-4">
            <div className="flex items-center justify-between p-4 border border-gray-200 dark:border-gray-700 rounded-lg">
              <div>
                <h3 className="font-medium text-gray-900 dark:text-gray-100">Exporter les données</h3>
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  Téléchargez une sauvegarde de toutes vos données
                </p>
              </div>
              <button
                onClick={handleExportData}
                className="inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-primary-600 hover:bg-primary-700 dark:bg-primary-500 dark:hover:bg-primary-600"
              >
                <Download className="w-4 h-4 mr-2" />
                Exporter
              </button>
            </div>

            <div className="flex items-center justify-between p-4 border border-gray-200 dark:border-gray-700 rounded-lg">
              <div>
                <h3 className="font-medium text-gray-900 dark:text-gray-100">Importer les données</h3>
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  Restaurez une sauvegarde précédente
                </p>
              </div>
              <label className="inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-primary-600 hover:bg-primary-700 dark:bg-primary-500 dark:hover:bg-primary-600 cursor-pointer">
                <Upload className="w-4 h-4 mr-2" />
                Importer
                <input
                  type="file"
                  accept=".json"
                  onChange={handleImportData}
                  className="hidden"
                />
              </label>
            </div>

            <div className="flex items-center justify-between p-4 border border-red-200 dark:border-red-800 rounded-lg bg-red-50 dark:bg-red-900/20">
              <div>
                <h3 className="font-medium text-red-900 dark:text-red-200">Supprimer toutes les données</h3>
                <p className="text-sm text-red-600 dark:text-red-400">
                  Cette action est irréversible. Pensez à exporter vos données avant.
                </p>
              </div>
              <button
                onClick={handleClearData}
                className="inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-red-600 hover:bg-red-700 dark:bg-red-500 dark:hover:bg-red-600"
              >
                <Trash2 className="w-4 h-4 mr-2" />
                Supprimer
              </button>
            </div>
          </div>
        </div>

        {/* Informations */}
        <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-6">
          <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mb-4">Informations</h2>
          <div className="space-y-2 text-sm text-gray-600 dark:text-gray-400">
            <p><strong className="text-gray-900 dark:text-gray-100">Version:</strong> 1.0.0</p>
            <p><strong className="text-gray-900 dark:text-gray-100">Stockage:</strong> Local (localStorage)</p>
            <p><strong className="text-gray-900 dark:text-gray-100">Navigateur:</strong> {typeof window !== 'undefined' ? navigator.userAgent.split(' ')[0] : 'N/A'}</p>
          </div>
        </div>
      </div>
    </Layout>
  );
}

