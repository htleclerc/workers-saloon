'use client';

import { useEffect, useState, useCallback, useRef } from 'react';
import Layout from '@/components/Layout';
import AuthGuard from '@/components/AuthGuard';
import { getWorkers, getRevenusQuotidiens, getDepenses } from '@/lib/storage';
import { getProfitsAnnuels } from '@/lib/calculations';
import { getSession } from '@/lib/auth';
import { formatCurrency, formatDate } from '@/lib/utils';
import { useTranslation } from '@/lib/i18n';
import { Users, DollarSign, TrendingUp, TrendingDown, Plus, UserCheck, Receipt, Calendar, RefreshCw } from 'lucide-react';
import { RevenuQuotidien } from '@/types';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

export default function Dashboard() {
  const { t } = useTranslation();
  const router = useRouter();
  const [session, setSession] = useState<ReturnType<typeof getSession> | null>(null);
  const [stats, setStats] = useState({
    workers: 0,
    revenus: 0,
    depenses: 0,
    salaires: 0,
    profitNet: 0,
  });
  const [derniersRevenus, setDerniersRevenus] = useState<RevenuQuotidien[]>([]);
  const [loading, setLoading] = useState(false);

  // Fonction pour charger les données du tableau de bord
  // Utilisation de useRef pour éviter les re-renders infinis
  const loadDashboardDataRef = useRef<() => void>();

  const loadDashboardData = useCallback(() => {
    const currentSession = getSession();
    if (!currentSession || !currentSession.user.currentTenantId) return;

    setLoading(true);
    
    // Filtrer uniquement les workers actifs du saloon en cours
    const allWorkers = getWorkers();
    const workers = allWorkers.filter(w => 
      w.actif && w.tenantId === currentSession.user.currentTenantId
    );
    
    // Les revenus et dépenses sont déjà filtrés par tenantId via les fonctions de storage
    const revenus = getRevenusQuotidiens();
    const depenses = getDepenses();
    
    const profits = getProfitsAnnuels(new Date().getFullYear());
    
    // Filtrer uniquement les revenus validés (support migration)
    const filteredRevenus = revenus.filter(r => {
      if (!r.status) return true; // Ancien format = validé par défaut
      // Support migration: accepter aussi 'pending', 'validated', 'rejected' (ancien format)
      const statusStr = r.status as string;
      const status = (statusStr === 'pending' || statusStr === 'en_attente') ? 'en_attente' : 
                     (statusStr === 'validated' || statusStr === 'validee') ? 'validee' :
                     (statusStr === 'rejected' || statusStr === 'rejetee') ? 'rejetee' : r.status;
      return status === 'validee';
    });

    // Calculer les totaux du mois en cours
    const moisActuel = new Date().getMonth() + 1;
    const anneeActuelle = new Date().getFullYear();

    const revenusMois = filteredRevenus.filter(r => {
      const date = new Date(r.date);
      return date.getMonth() + 1 === moisActuel && date.getFullYear() === anneeActuelle;
    });

    const depensesMois = depenses.filter(d => {
      const date = new Date(d.date);
      return date.getMonth() + 1 === moisActuel && date.getFullYear() === anneeActuelle;
    });

    const revenusTotal = revenusMois.reduce((sum, r) => sum + r.prix, 0);
    const salairesTotal = revenusMois.reduce((sum, r) => {
      if (r.salairesWorkers && r.salairesWorkers.length > 0) {
        return sum + r.salairesWorkers.reduce((s: number, sw: { salaire: number }) => s + sw.salaire, 0);
      }
      // Migration depuis salairesBraiders
      if ((r as any).salairesBraiders && (r as any).salairesBraiders.length > 0) {
        return sum + (r as any).salairesBraiders.reduce((s: number, sb: any) => s + sb.salaire, 0);
      }
      return sum + (r.salaire || 0);
    }, 0);
    const depensesTotal = depensesMois.reduce((sum, d) => sum + d.montant, 0);
    const profitMois = profits.find(p => {
      const monthNames = ['Jan', 'Fév', 'Mar', 'Avr', 'Mai', 'Jun', 'Jul', 'Aoû', 'Sep', 'Oct', 'Nov', 'Déc'];
      return p.mois === monthNames[moisActuel - 1];
    });

    // Derniers revenus - seulement validés
    const derniers = filteredRevenus
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
      .slice(0, 5);

    const newStats = {
      workers: workers.length,
      revenus: revenusTotal,
      depenses: depensesTotal,
      salaires: salairesTotal,
      profitNet: profitMois?.profitNet || 0,
    };

    // Ne mettre à jour que si les données ont changé
    setStats(prev => {
      if (JSON.stringify(prev) !== JSON.stringify(newStats)) {
        return newStats;
      }
      return prev;
    });

    setDerniersRevenus(prev => {
      const prevIds = prev.map(r => r.id).sort().join(',');
      const newIds = derniers.map(r => r.id).sort().join(',');
      if (prevIds !== newIds) {
        return derniers;
      }
      return prev;
    });

    setLoading(false);
  }, []);

  // Mettre à jour la référence dans un useEffect pour éviter les re-renders
  useEffect(() => {
    loadDashboardDataRef.current = loadDashboardData;
  }, [loadDashboardData]);

  // Initialiser la session une seule fois au montage
  useEffect(() => {
    const currentSession = getSession();
    if (!currentSession) {
      router.push('/login');
      return;
    }

    // Ne mettre à jour la session que si elle a vraiment changé
    setSession(prev => {
      if (!prev || 
          prev.user.id !== currentSession.user.id ||
          prev.user.currentTenantId !== currentSession.user.currentTenantId) {
        return currentSession;
      }
      return prev;
    });
    
    // Si c'est un worker, rediriger automatiquement vers son espace
    const workerId = currentSession.user.workerId || (currentSession.user as any).workerId; // Support migration
    if (currentSession.user.role === 'user' && workerId) {
      router.push('/worker/profile');
      return;
    }
    
    // Charger les données initiales
    loadDashboardData();
    // router est stable dans Next.js 13+, mais on évite de le mettre dans les dépendances
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Recharger les données quand le saloon change
  useEffect(() => {
    if (session && (session.user.role === 'admin' || session.user.role === 'owner')) {
      loadDashboardDataRef.current?.();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session?.user.currentTenantId]);

  // Recharger les données quand la page redevient visible (retour depuis une autre page)
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible' && session) {
        loadDashboardDataRef.current?.();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session]);

  // Écouter les changements dans localStorage pour recharger automatiquement
  useEffect(() => {
    if (!session) return;

    let timeoutId: NodeJS.Timeout | null = null;

    const handleStorageChange = (e: StorageEvent) => {
      // Recharger si les données du saloon actuel ont changé
      if (e.key && e.key.includes(session.user.currentTenantId)) {
        // Debounce pour éviter les appels multiples rapides
        if (timeoutId) clearTimeout(timeoutId);
        timeoutId = setTimeout(() => {
          loadDashboardDataRef.current?.();
        }, 300);
      }
    };

    // Écouter les événements de storage (pour les changements depuis d'autres onglets)
    window.addEventListener('storage', handleStorageChange);
    
    // Créer un événement personnalisé pour les changements dans le même onglet
    const handleCustomStorageChange = () => {
      // Debounce pour éviter les appels multiples rapides
      if (timeoutId) clearTimeout(timeoutId);
      timeoutId = setTimeout(() => {
        loadDashboardDataRef.current?.();
      }, 300);
    };
    
    // Écouter les événements personnalisés émis par d'autres composants
    window.addEventListener('dataUpdated', handleCustomStorageChange);

    return () => {
      if (timeoutId) clearTimeout(timeoutId);
      window.removeEventListener('storage', handleStorageChange);
      window.removeEventListener('dataUpdated', handleCustomStorageChange);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session]);

  const isWorker = session?.user.role === 'user' && (session.user.workerId || (session.user as any).workerId);
  
  const statCards = isWorker
    ? [
        { label: 'Mes prestations validées', value: stats.workers, icon: Calendar, color: 'bg-blue-500' },
        { label: 'Mes revenus validés', value: formatCurrency(stats.revenus), icon: DollarSign, color: 'bg-green-500' },
        { label: 'Mes salaires', value: formatCurrency(stats.salaires), icon: DollarSign, color: 'bg-purple-500' },
      ]
    : [
    { label: t('navigation.workers') + ' ' + t('common.active'), value: stats.workers, icon: Users, color: 'bg-blue-500' },
    { label: t('navigation.revenues') + ' (mois)', value: formatCurrency(stats.revenus), icon: DollarSign, color: 'bg-green-500' },
    { label: t('navigation.expenses') + ' (mois)', value: formatCurrency(stats.depenses), icon: TrendingDown, color: 'bg-red-500' },
    { label: t('navigation.salaries') + ' (mois)', value: formatCurrency(stats.salaires), icon: DollarSign, color: 'bg-purple-500' },
  ];

  return (
    <AuthGuard>
      <Layout>
        <div className="px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100">{t('navigation.dashboard')}</h1>
          <button
            onClick={loadDashboardData}
            disabled={loading}
            className="inline-flex items-center px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm text-sm font-medium text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
            title="Rafraîchir les données"
          >
            <RefreshCw className={`w-4 h-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
            Rafraîchir
          </button>
        </div>

        {/* Statistiques */}
        <div className="grid grid-cols-1 gap-4 sm:gap-5 sm:grid-cols-2 lg:grid-cols-4 mb-6 sm:mb-8">
          {statCards.map((stat) => {
            const Icon = stat.icon;
            return (
              <div key={stat.label} className="bg-white overflow-hidden shadow rounded-lg">
                <div className="p-5">
                  <div className="flex items-center">
                    <div className={`flex-shrink-0 ${stat.color} rounded-md p-3`}>
                      <Icon className="h-6 w-6 text-white" />
                    </div>
                    <div className="ml-5 w-0 flex-1">
                      <dl>
                        <dt className="text-sm font-medium text-gray-500 truncate">
                          {stat.label}
                        </dt>
                        <dd className={`text-lg font-semibold ${
                          typeof stat.value === 'string' ? 'text-gray-900' : 'text-gray-900'
                        }`}>
                          {stat.value}
                        </dd>
                      </dl>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Profit Net - seulement pour admins/owners */}
        {!isWorker && (
        <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-4 sm:p-6 mb-6 sm:mb-8">
          <div className="flex items-center">
            <TrendingUp className="h-8 w-8 text-green-500 dark:text-green-400 mr-3" />
            <div>
              <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100">Profit Net (mois en cours)</h2>
              <p className={`text-3xl font-bold mt-2 ${
                stats.profitNet >= 0 ? 'text-green-600' : 'text-red-600'
              }`}>
                {formatCurrency(stats.profitNet)}
              </p>
            </div>
          </div>
        </div>
        )}

        {/* Boutons d'accès rapide */}
        <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-6 mb-6 sm:mb-8">
          <h2 className="text-lg sm:text-xl font-semibold text-gray-900 dark:text-gray-100 mb-4">Accès rapide</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {session && (session.user.role === 'admin' || session.user.role === 'owner') && (
            <Link
              href="/revenus"
              className="flex items-center p-4 border-2 border-primary-200 dark:border-primary-800 rounded-lg hover:bg-primary-50 dark:hover:bg-primary-900/20 hover:border-primary-400 dark:hover:border-primary-600 transition-all group"
            >
              <div className="flex-shrink-0 bg-primary-100 dark:bg-primary-900/30 rounded-lg p-3 group-hover:bg-primary-200 dark:group-hover:bg-primary-900/40 transition-colors">
                <Plus className="w-6 h-6 text-primary-600 dark:text-primary-400" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-900 dark:text-gray-100">Nouvelle prestation</p>
                <p className="text-xs text-gray-500 dark:text-gray-400">Ajouter un revenu</p>
              </div>
            </Link>
            )}

            {session && (session.user.role === 'admin' || session.user.role === 'owner') && (
            <Link
              href="/depenses"
              className="flex items-center p-4 border-2 border-red-200 dark:border-red-800 rounded-lg hover:bg-red-50 dark:hover:bg-red-900/20 hover:border-red-400 dark:hover:border-red-600 transition-all group"
            >
              <div className="flex-shrink-0 bg-red-100 dark:bg-red-900/30 rounded-lg p-3 group-hover:bg-red-200 dark:group-hover:bg-red-900/40 transition-colors">
                <Receipt className="w-6 h-6 text-red-600 dark:text-red-400" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-900 dark:text-gray-100">Nouvelle dépense</p>
                <p className="text-xs text-gray-500 dark:text-gray-400">Enregistrer une dépense</p>
              </div>
            </Link>
            )}

            {session && (session.user.role === 'admin' || session.user.role === 'owner') && (
            <Link
                href="/workers"
              className="flex items-center p-4 border-2 border-blue-200 dark:border-blue-800 rounded-lg hover:bg-blue-50 dark:hover:bg-blue-900/20 hover:border-blue-400 dark:hover:border-blue-600 transition-all group"
            >
              <div className="flex-shrink-0 bg-blue-100 dark:bg-blue-900/30 rounded-lg p-3 group-hover:bg-blue-200 dark:group-hover:bg-blue-900/40 transition-colors">
                <UserCheck className="w-6 h-6 text-blue-600 dark:text-blue-400" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-900 dark:text-gray-100">Gérer les workers</p>
                <p className="text-xs text-gray-500 dark:text-gray-400">Ajouter/modifier</p>
              </div>
            </Link>
            )}

            {session && (session.user.role === 'admin' || session.user.role === 'owner') && (
            <Link
              href="/salaires"
              className="flex items-center p-4 border-2 border-green-200 dark:border-green-800 rounded-lg hover:bg-green-50 dark:hover:bg-green-900/20 hover:border-green-400 dark:hover:border-green-600 transition-all group"
            >
              <div className="flex-shrink-0 bg-green-100 dark:bg-green-900/30 rounded-lg p-3 group-hover:bg-green-200 dark:group-hover:bg-green-900/40 transition-colors">
                <DollarSign className="w-6 h-6 text-green-600 dark:text-green-400" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-900 dark:text-gray-100">Voir les salaires</p>
                <p className="text-xs text-gray-500 dark:text-gray-400">Hebdomadaire/mensuel</p>
              </div>
            </Link>
            )}

            {session && session.user.role === 'user' && session.user.workerId && (
              <Link
                href="/worker/profile"
                className="flex items-center p-4 border-2 border-primary-200 dark:border-primary-800 rounded-lg hover:bg-primary-50 dark:hover:bg-primary-900/20 hover:border-primary-400 dark:hover:border-primary-600 transition-all group"
              >
                <div className="flex-shrink-0 bg-primary-100 dark:bg-primary-900/30 rounded-lg p-3 group-hover:bg-primary-200 dark:group-hover:bg-primary-900/40 transition-colors">
                  <Plus className="w-6 h-6 text-primary-600 dark:text-primary-400" />
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-900 dark:text-gray-100">Ajouter une prestation</p>
                  <p className="text-xs text-gray-500 dark:text-gray-400">Mon espace worker</p>
                </div>
              </Link>
            )}
          </div>
        </div>

        {/* Derniers revenus */}
        <div className="bg-white dark:bg-gray-800 shadow rounded-lg">
          <div className="px-4 sm:px-6 py-4 border-b border-gray-200 dark:border-gray-700">
            <h2 className="text-lg sm:text-xl font-semibold text-gray-900 dark:text-gray-100">
              {isWorker ? 'Mes dernières prestations validées' : 'Derniers revenus'}
            </h2>
          </div>
          <div className="p-4 sm:p-6">
            {derniersRevenus.length === 0 ? (
              <p className="text-gray-500 text-center py-8">
                Aucun revenu enregistré
              </p>
            ) : (
              <div className="space-y-4">
                {derniersRevenus.map((revenu) => {
                  // Utiliser uniquement les workers actifs du saloon actuel
                  const currentSession = getSession();
                  const allWorkers = getWorkers();
                  const activeWorkers = allWorkers.filter(w => 
                    w.actif && (!currentSession || w.tenantId === currentSession.user.currentTenantId)
                  );
                  
                  // Support migration
                  const worker = (revenu.workerId || (revenu as any).workerId) ? activeWorkers.find(w => w.id === (revenu.workerId || (revenu as any).workerId)) : null;
                  
                  // Récupérer les noms des workers pour le nouveau format (support migration)
                  const workerNames = (revenu.salairesWorkers && revenu.salairesWorkers.length > 0)
                    ? revenu.salairesWorkers
                        .map(sw => {
                          const w = activeWorkers.find(wr => wr.id === sw.workerId);
                          return w ? w.nomComplet : t('common.unknown');
                        })
                        .join(', ')
                    : ((revenu as any).salairesBraiders && (revenu as any).salairesBraiders.length > 0)
                    ? (revenu as any).salairesBraiders
                        .map((sb: any) => {
                          const w = activeWorkers.find(wr => wr.id === (sb.workerId || sb.workerId));
                          return w ? w.nomComplet : t('common.unknown');
                        })
                        .join(', ')
                    : null;

                  return (
                    <div
                      key={revenu.id}
                      className="flex flex-col sm:flex-row sm:items-center sm:justify-between p-3 sm:p-4 border border-gray-200 dark:border-gray-700 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700/50 gap-2"
                    >
                      <div>
                        <p className="font-semibold text-gray-900 dark:text-gray-100">
                          {revenu.client}
                        </p>
                        <p className="text-sm text-gray-600 dark:text-gray-400">
                          {workerNames
                            ? `${workerNames} - ${revenu.semaine}`
                            : `${worker ? worker.nomComplet : t('common.unknown')} - ${revenu.semaine}`
                          }
                        </p>
                        <p className="text-sm text-gray-500 dark:text-gray-500">
                          {formatDate(revenu.date)}
                        </p>
                      </div>
                      <div className="flex flex-col sm:flex-row items-start sm:items-center space-y-2 sm:space-y-0 sm:space-x-3">
                        <span className="text-sm text-gray-600 dark:text-gray-400">
                          Prix brut: <span className="font-semibold">{formatCurrency(revenu.prix)}</span>
                        </span>
                        {(revenu.salairesWorkers && revenu.salairesWorkers.length > 0) ? (
                          <div className="flex flex-wrap gap-2">
                            {revenu.salairesWorkers.map((salaireWorker) => {
                              const w = activeWorkers.find(worker => worker.id === salaireWorker.workerId);
                              return (
                                <span key={salaireWorker.workerId} className="text-xs bg-green-50 dark:bg-green-900/30 text-green-700 dark:text-green-400 px-2 py-1 rounded">
                                  {w?.nomComplet || t('common.unknown')}: {formatCurrency(salaireWorker.salaire)}
                                </span>
                              );
                            })}
                          </div>
                        ) : ((revenu as any).salairesBraiders && (revenu as any).salairesBraiders.length > 0) ? (
                          // Migration depuis salairesBraiders
                          <div className="flex flex-wrap gap-2">
                            {(revenu as any).salairesBraiders.map((salaireBraider: any) => {
                              const w = activeWorkers.find(worker => worker.id === (salaireBraider.workerId || salaireBraider.workerId));
                              return (
                                <span key={salaireBraider.workerId || salaireBraider.workerId} className="text-xs bg-green-50 dark:bg-green-900/30 text-green-700 dark:text-green-400 px-2 py-1 rounded">
                                  {w?.nomComplet || t('common.unknown')}: {formatCurrency(salaireBraider.salaire)}
                                </span>
                              );
                            })}
                          </div>
                        ) : (
                          <span className="text-sm text-green-600 dark:text-green-400">
                            Salaire: <span className="font-semibold">{formatCurrency(revenu.salaire || 0)}</span>
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
      </Layout>
    </AuthGuard>
  );
}
