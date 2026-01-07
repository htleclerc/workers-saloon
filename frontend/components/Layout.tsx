'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Home, Users, Calendar, Scissors, UserCheck, Menu, X, DollarSign, TrendingDown, TrendingUp, Settings, LogOut, User as UserIcon, Shield } from 'lucide-react';
import ThemeToggle from './ThemeToggle';
import NotificationBell from './NotificationBell';
import LanguageSelector from './LanguageSelector';
import { getSession, deleteSession, switchTenant, getTenant } from '@/lib/auth';
import { getTenants } from '@/lib/auth';
import { UserRole } from '@/types';
import { canAccess } from '@/lib/permissions';
import { useTranslation } from '@/lib/i18n';
import { Building2, ChevronDown } from 'lucide-react';

// Navigation sera générée dynamiquement avec i18n
const getNavigation = (t: (key: string) => string) => [
  { name: t('navigation.dashboard'), href: '/', icon: Home, roles: ['owner', 'admin', 'user'] as UserRole[], hideIfWorker: true },
  { name: t('navigation.mySpace'), href: '/worker/profile', icon: UserIcon, roles: ['user'] as UserRole[], showIfWorker: true },
  { name: t('navigation.workers'), href: '/workers', icon: UserCheck, roles: ['owner', 'admin'] as UserRole[] },
  { name: t('navigation.revenues'), href: '/revenus', icon: DollarSign, roles: ['owner', 'admin'] as UserRole[], hideIfWorker: true },
  { name: t('navigation.expenses'), href: '/depenses', icon: TrendingDown, roles: ['owner', 'admin'] as UserRole[] },
  { name: t('navigation.salaries'), href: '/salaires', icon: DollarSign, roles: ['owner', 'admin'] as UserRole[], hideIfWorker: true },
  { name: t('navigation.validation'), href: '/validation', icon: UserCheck, roles: ['owner', 'admin'] as UserRole[] },
  { name: t('navigation.taxAndProfit'), href: '/profits', icon: TrendingUp, roles: ['owner', 'admin'] as UserRole[] },
  { name: t('navigation.settings'), href: '/parametres', icon: Settings, roles: ['owner', 'admin'] as UserRole[] },
  { name: t('navigation.clients'), href: '/clients', icon: Users, roles: ['owner', 'admin', 'user'] as UserRole[] },
  { name: t('navigation.appointments'), href: '/rendez-vous', icon: Calendar, roles: ['owner', 'admin', 'user'] as UserRole[] },
];

const getRoleLabels = (t: (key: string) => string): Record<UserRole, string> => ({
  owner: 'Propriétaire', // Peut être traduit plus tard
  admin: 'Administrateur',
  user: 'Utilisateur',
});

export default function Layout({ children }: { children: React.ReactNode }) {
  const { t } = useTranslation();
  const pathname = usePathname();
  const router = useRouter();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [saloonMenuOpen, setSaloonMenuOpen] = useState(false);
  const [session, setSession] = useState<ReturnType<typeof getSession> | null>(null);
  const [tenants, setTenants] = useState<ReturnType<typeof getTenants>>([]);
  const [logo, setLogo] = useState<string>('');
  const [primaryColor, setPrimaryColor] = useState<string>('#c026d3');
  const [secondaryColor, setSecondaryColor] = useState<string>('#e879f9');
  
  const navigation = getNavigation(t);
  const roleLabels = getRoleLabels(t);

  // Charger la session et les tenants au montage et quand le pathname change
  useEffect(() => {
    const currentSession = getSession();
    setSession(currentSession);
    if (currentSession) {
      // Charger les informations des saloons accessibles
      const allTenants = getTenants();
      const accessibleTenants = allTenants.filter(t => currentSession.user.tenantIds.includes(t.id));
      setTenants(accessibleTenants);
      
      // Charger les settings du saloon actuel
      const currentTenant = getTenant(currentSession.user.currentTenantId);
      if (currentTenant?.settings) {
        if (currentTenant.settings.logo) setLogo(currentTenant.settings.logo);
        if (currentTenant.settings.primaryColor) setPrimaryColor(currentTenant.settings.primaryColor);
        if (currentTenant.settings.secondaryColor) setSecondaryColor(currentTenant.settings.secondaryColor);
      }
    }
    // Ne dépendre que du pathname pour éviter les re-renders inutiles
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);

  // Écouter les changements de thème
  useEffect(() => {
    const handleThemeUpdate = () => {
      const currentSession = getSession();
      if (currentSession) {
        const currentTenant = getTenant(currentSession.user.currentTenantId);
        if (currentTenant?.settings) {
          if (currentTenant.settings.logo) setLogo(currentTenant.settings.logo);
          if (currentTenant.settings.primaryColor) setPrimaryColor(currentTenant.settings.primaryColor);
          if (currentTenant.settings.secondaryColor) setSecondaryColor(currentTenant.settings.secondaryColor);
        }
      }
    };

    window.addEventListener('themeUpdated', handleThemeUpdate);
    return () => window.removeEventListener('themeUpdated', handleThemeUpdate);
  }, []);

  // Appliquer les couleurs personnalisées
  useEffect(() => {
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
    const primaryShades = generateShades(primaryColor);
    root.style.setProperty('--color-primary', primaryColor);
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
    root.style.setProperty('--color-secondary', secondaryColor);
    
    // Stocker les couleurs pour utilisation dans les styles inline
    root.setAttribute('data-primary-color', primaryColor);
    root.setAttribute('data-secondary-color', secondaryColor);
  }, [primaryColor, secondaryColor]);

  const handleLogout = () => {
    deleteSession();
    router.push('/login');
  };

  const handleSwitchTenant = (tenantId: string) => {
    if (switchTenant(tenantId)) {
      setSaloonMenuOpen(false);
      // Recharger la session
      const currentSession = getSession();
      setSession(currentSession);
      // Utiliser router.replace pour éviter d'ajouter une entrée dans l'historique
      router.replace(pathname);
    }
  };

  const getCurrentTenantName = () => {
    if (!session) return '';
    const currentTenant = tenants.find(t => t.id === session.user.currentTenantId);
    return currentTenant?.name || 'Saloon';
  };

  const filteredNavigation = navigation.filter(item => {
    if (!session) return false;
    // Si l'item nécessite d'être worker, vérifier que l'utilisateur a un workerId
    if ((item as any).showIfWorker && !session.user.workerId) return false;
    // Si l'item doit être caché pour les workers normaux (user avec workerId)
    if ((item as any).hideIfWorker && session.user.role === 'user' && session.user.workerId) return false;
    return canAccess(item.roles);
  });

  const getRoleBadgeColor = (role: UserRole) => {
    switch (role) {
      case 'owner':
        return 'bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-400';
      case 'admin':
        return 'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400';
      default:
        return 'bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300';
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex flex-col">
      {/* Barre horizontale supérieure */}
      <header className="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 sticky top-0 z-50">
        <div className="flex items-center justify-between h-16 px-4 sm:px-6 lg:px-8">
          {/* Logo et bouton menu mobile */}
          <div className="flex items-center space-x-3">
            {/* Bouton menu mobile (visible uniquement sur mobile/tablette) */}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="lg:hidden p-2 rounded-md text-gray-500 hover:text-gray-700 hover:bg-gray-100 dark:hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-inset focus:ring-primary-500"
              aria-expanded="false"
            >
              <span className="sr-only">Ouvrir le menu principal</span>
              {mobileMenuOpen ? (
                <X className="block h-6 w-6" aria-hidden="true" />
              ) : (
                <Menu className="block h-6 w-6" aria-hidden="true" />
              )}
            </button>
            {/* Logo (visible sur mobile uniquement) */}
            <div className="lg:hidden">
              {logo ? (
                <img src={logo} alt="Logo" className="h-8 w-auto object-contain" />
              ) : (
                <h1 className="text-xl font-bold text-primary-600 dark:text-primary-400">Workshop</h1>
              )}
            </div>
          </div>
          
          {/* Menu horizontal avec sélecteur de saloon, paramètres, thème, profil et déconnexion */}
          <div className="flex items-center space-x-2 sm:space-x-4">
            {/* Sélecteur de saloon (si plusieurs saloons) */}
            {session && session.user.tenantIds.length > 1 && (
              <div className="relative">
                <button
                  onClick={() => setSaloonMenuOpen(!saloonMenuOpen)}
                  className="flex items-center space-x-2 px-3 py-2 rounded-md text-sm font-medium text-gray-700 dark:text-gray-300 bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
                  title="Changer de saloon"
                >
                  <Building2 className="w-4 h-4" />
                  <span className="hidden sm:inline max-w-[120px] truncate">{getCurrentTenantName()}</span>
                  <ChevronDown className="w-4 h-4" />
                </button>
                {saloonMenuOpen && (
                  <div className="absolute right-0 mt-2 w-56 rounded-md shadow-lg bg-white dark:bg-gray-800 ring-1 ring-black ring-opacity-5 z-50">
                    <div className="py-1">
                      <div className="px-4 py-2 border-b border-gray-200 dark:border-gray-700">
                        <p className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Salons disponibles</p>
                      </div>
                      {tenants.map((tenant) => (
                        <button
                          key={tenant.id}
                          onClick={() => handleSwitchTenant(tenant.id)}
                          className={`w-full text-left px-4 py-2 text-sm transition-colors ${
                            session.user.currentTenantId === tenant.id
                              ? 'bg-primary-50 dark:bg-primary-900/20 text-primary-700 dark:text-primary-400 font-medium'
                              : 'text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span>{tenant.name}</span>
                            {session.user.currentTenantId === tenant.id && (
                              <span className="text-primary-600 dark:text-primary-400">✓</span>
                            )}
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
            
            {/* Sélecteur de langue */}
            {session && (
              <LanguageSelector compact />
            )}
            
            {/* Notifications */}
            {session && canAccess(['owner', 'admin']) && (
              <NotificationBell />
            )}
            
            {/* Paramètres */}
            {session && canAccess(['owner', 'admin']) && (
              <Link
                href="/parametres"
                className={`p-2 rounded-md transition-colors ${
                  pathname === '/parametres'
                    ? 'bg-primary-50 dark:bg-primary-900/20 text-primary-600 dark:text-primary-400'
                    : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700'
                }`}
                title={t('navigation.settings')}
              >
                <Settings className="w-5 h-5" />
              </Link>
            )}
            
            {/* Toggle de thème */}
            <div className="flex items-center">
              <ThemeToggle />
            </div>
            
            {/* Menu utilisateur */}
            {session && (
              <div className="relative">
                <button
                  onClick={() => setUserMenuOpen(!userMenuOpen)}
                  className="flex items-center space-x-2 p-2 rounded-md hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
                >
                  {session.user.image ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={session.user.image}
                      alt={session.user.name}
                      className="h-8 w-8 rounded-full"
                    />
                  ) : (
                    <div className="h-8 w-8 rounded-full bg-primary-600 flex items-center justify-center">
                      <UserIcon className="h-5 w-5 text-white" />
                    </div>
                  )}
                  <span className="hidden sm:block text-sm font-medium text-gray-700 dark:text-gray-300">
                    {session.user.name}
                  </span>
                </button>
                {userMenuOpen && (
                  <div className="absolute right-0 mt-2 w-56 rounded-md shadow-lg bg-white dark:bg-gray-800 ring-1 ring-black ring-opacity-5 z-50">
                    <div className="py-1">
                      <div className="px-4 py-2 border-b border-gray-200 dark:border-gray-700">
                        <p className="text-sm font-medium text-gray-900 dark:text-gray-100">{session.user.name}</p>
                        <p className="text-xs text-gray-500 dark:text-gray-400">{session.user.email}</p>
                        <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium mt-1 ${getRoleBadgeColor(session.user.role)}`}>
                          <Shield className="w-3 h-3 mr-1" />
                          {roleLabels[session.user.role]}
                        </span>
                      </div>
                      <button
                        onClick={handleLogout}
                        className="w-full text-left px-4 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 flex items-center"
                      >
                        <LogOut className="w-4 h-4 mr-2" />
                        Déconnexion
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </header>

      <div className="flex flex-1 min-h-0">
        {/* Sidebar verticale pour desktop */}
        <aside className="hidden lg:flex lg:flex-shrink-0">
          <div className="flex flex-col w-64 bg-white dark:bg-gray-800 border-r border-gray-200 dark:border-gray-700">
            {/* Logo (visible sur desktop uniquement) */}
            <div className="flex items-center h-16 px-6 border-b border-gray-200 dark:border-gray-700">
              {logo ? (
                <img src={logo} alt="Logo" className="h-8 w-auto object-contain" />
              ) : (
                <h1 className="text-xl font-bold text-primary-600 dark:text-primary-400">Workshop</h1>
              )}
            </div>
            
            {/* Navigation */}
            <nav className="flex-1 px-4 py-6 space-y-1 overflow-y-auto">
              {filteredNavigation.map((item) => {
                const Icon = item.icon;
                const isActive = pathname === item.href;
                return (
                  <Link
                    key={item.name}
                    href={item.href}
                    className={`flex items-center px-4 py-3 rounded-lg text-sm font-medium transition-colors ${
                      isActive
                        ? 'bg-primary-50 dark:bg-primary-900/20 text-primary-700 dark:text-primary-400'
                        : 'text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700'
                    }`}
                  >
                    <Icon className="w-5 h-5 mr-3 flex-shrink-0" />
                    <span>{item.name}</span>
                  </Link>
                );
              })}
            </nav>
          </div>
        </aside>

        {/* Contenu principal */}
        <div className="flex-1 flex flex-col min-w-0">
          {/* Menu mobile déroulant (pour navigation principale) */}
          {mobileMenuOpen && (
            <div className="lg:hidden fixed inset-0 z-40 bg-black bg-opacity-50" onClick={() => setMobileMenuOpen(false)}>
              <div className="fixed inset-y-0 left-0 w-64 bg-white dark:bg-gray-800 shadow-lg" onClick={(e) => e.stopPropagation()}>
                <div className="flex items-center justify-between h-16 px-4 border-b border-gray-200 dark:border-gray-700">
                  {logo ? (
                    <img src={logo} alt="Logo" className="h-8 w-auto object-contain" />
                  ) : (
                    <h1 className="text-xl font-bold text-primary-600 dark:text-primary-400">Menu</h1>
                  )}
                  <button
                    onClick={() => setMobileMenuOpen(false)}
                    className="p-2 rounded-md text-gray-500 hover:text-gray-700 hover:bg-gray-100 dark:hover:bg-gray-700"
                  >
                    <X className="h-6 w-6" />
                  </button>
                </div>
                <div className="px-2 pt-2 pb-3 space-y-1 overflow-y-auto h-[calc(100vh-4rem)]">
                  {filteredNavigation.map((item) => {
                    const Icon = item.icon;
                    const isActive = pathname === item.href;
                    return (
                      <Link
                        key={item.name}
                        href={item.href}
                        onClick={() => setMobileMenuOpen(false)}
                        className={`flex items-center px-3 py-2 rounded-md text-base font-medium transition-colors ${
                          isActive
                            ? 'bg-primary-50 dark:bg-primary-900/20 text-primary-700 dark:text-primary-400 border-l-4 border-primary-500 dark:border-primary-400'
                            : 'text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 hover:text-gray-900 dark:hover:text-gray-100'
                        }`}
                      >
                        <Icon className="w-5 h-5 mr-3" />
                        {item.name}
                      </Link>
                    );
                  })}
                </div>
              </div>
            </div>
          )}


          {/* Contenu */}
          <main className="flex-1 max-w-7xl mx-auto w-full py-4 sm:py-6 px-4 sm:px-6 lg:px-8 bg-gray-50 dark:bg-gray-900 min-h-screen">
            {children}
          </main>
        </div>
      </div>

      {/* Overlay pour fermer les menus */}
      {(userMenuOpen || saloonMenuOpen) && (
        <div
          className="fixed inset-0 z-40"
          onClick={() => {
            setUserMenuOpen(false);
            setSaloonMenuOpen(false);
          }}
        />
      )}
    </div>
  );
}

