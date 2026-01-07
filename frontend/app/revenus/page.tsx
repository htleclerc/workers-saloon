'use client';

import { useEffect, useState } from 'react';
import Layout from '@/components/Layout';
import RevenuQuotidienForm from '@/components/RevenuQuotidienForm';
import { getRevenusQuotidiens, deleteRevenuQuotidien, getWorkers } from '@/lib/storage';
import { RevenuQuotidien, Worker } from '@/types';
import { getSession } from '@/lib/auth';
import { useTranslation } from '@/lib/i18n';
import { Plus, Edit, Trash2, Search, DollarSign } from 'lucide-react';
import { formatDate, formatCurrency } from '@/lib/utils';
import { useRouter } from 'next/navigation';
import { getWeekNumber } from '@/lib/calculations';

export default function RevenusPage() {
  const { t } = useTranslation();
  const router = useRouter();
  const [session, setSession] = useState<ReturnType<typeof getSession> | null>(null);
  const [revenus, setRevenus] = useState<RevenuQuotidien[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [selectedRevenu, setSelectedRevenu] = useState<RevenuQuotidien | undefined>();
  const [searchTerm, setSearchTerm] = useState('');
  const [viewType, setViewType] = useState<'hebdomadaire' | 'mensuel'>('hebdomadaire');
  const [selectedWeek, setSelectedWeek] = useState<number>(getWeekNumber(new Date()));
  const [selectedMonth, setSelectedMonth] = useState<number>(new Date().getMonth() + 1);
  const [selectedYear, setSelectedYear] = useState<number>(new Date().getFullYear());

  useEffect(() => {
    const currentSession = getSession();
    if (!currentSession) {
      router.push('/login');
      return;
    }

    // Seuls les admins et owners peuvent accéder
    if (currentSession.user.role !== 'admin' && currentSession.user.role !== 'owner') {
      router.push('/');
      return;
    }

    setSession(currentSession);
    
    // Charger les revenus après avoir défini la session
    const allRevenus = getRevenusQuotidiens();
    // Filtrer uniquement les revenus validés (ou sans statut = ancien format = validé par défaut)
    // Support migration: accepter aussi 'validated' (ancien format)
    const validatedRevenus = allRevenus.filter(r => {
      if (!r.status) return true; // Ancien format = validé par défaut
      const status = r.status === 'validated' ? 'validee' : r.status;
      return status === 'validee';
    });
    setRevenus(validatedRevenus);
  }, [router]);

  const loadRevenus = () => {
    const allRevenus = getRevenusQuotidiens();
    // Filtrer uniquement les revenus validés (ou sans statut = ancien format = validé par défaut)
    // Support migration: accepter aussi 'validated' (ancien format)
    const validatedRevenus = allRevenus.filter(r => {
      if (!r.status) return true; // Ancien format = validé par défaut
      const status = r.status === 'validated' ? 'validee' : r.status;
      return status === 'validee';
    });
    setRevenus(validatedRevenus);
  };

  const handleEdit = (revenu: RevenuQuotidien) => {
    setSelectedRevenu(revenu);
    setShowForm(true);
  };

  const handleDelete = (id: string) => {
    if (confirm(t('revenues.confirm_delete'))) {
      deleteRevenuQuotidien(id);
      loadRevenus();
    }
  };

  const handleNew = () => {
    setSelectedRevenu(undefined);
    setShowForm(true);
  };

  const workers = session 
    ? getWorkers().filter(w => w.tenantId === session.user.currentTenantId)
    : [];

  const weeks = Array.from({ length: 52 }, (_, i) => i + 1);
  const months = [
    { value: 1, label: t('months.jan') },
    { value: 2, label: t('months.feb') },
    { value: 3, label: t('months.mar') },
    { value: 4, label: t('months.apr') },
    { value: 5, label: t('months.may') },
    { value: 6, label: t('months.jun') },
    { value: 7, label: t('months.jul') },
    { value: 8, label: t('months.aug') },
    { value: 9, label: t('months.sep') },
    { value: 10, label: t('months.oct') },
    { value: 11, label: t('months.nov') },
    { value: 12, label: t('months.dec') },
  ];
  const years = Array.from({ length: 5 }, (_, i) => new Date().getFullYear() - 2 + i);

  const filteredRevenus = revenus
    .filter(r => {
      // Filtre par période (semaine ou mois)
      const date = new Date(r.date);
      if (viewType === 'hebdomadaire') {
        const weekNum = getWeekNumber(date);
        if (weekNum !== selectedWeek) return false;
      } else {
        if (date.getMonth() + 1 !== selectedMonth || date.getFullYear() !== selectedYear) return false;
      }
      
      // Recherche dans les workers (nouveau et ancien format - support migration)
      const workerNames = r.salairesWorkers
        ? r.salairesWorkers.map(s => workers.find(w => w.id === s.workerId)?.nomComplet || '').join(' ')
        : r.salairesBraiders // Migration
        ? r.salairesBraiders.map((s: any) => workers.find(w => w.id === (s.workerId || s.workerId))?.nomComplet || '').join(' ')
        : r.workerId
        ? workers.find(w => w.id === r.workerId)?.nomComplet || ''
        : r.workerId // Migration
        ? workers.find(w => w.id === r.workerId)?.nomComplet || ''
        : '';
      
      const searchText = `${r.client} ${workerNames} ${r.semaine}`.toLowerCase();
      return searchText.includes(searchTerm.toLowerCase());
    })
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  const totalRevenus = filteredRevenus.reduce((sum, r) => sum + r.prix, 0);
  const totalSalaires = filteredRevenus.reduce((sum, r) => {
    if (r.salairesWorkers && r.salairesWorkers.length > 0) {
      return sum + r.salairesWorkers.reduce((s, sw) => s + sw.salaire, 0);
    }
    // Migration depuis salairesBraiders
    if (r.salairesBraiders && r.salairesBraiders.length > 0) {
      return sum + r.salairesBraiders.reduce((s: number, sb: any) => s + sb.salaire, 0);
    }
    return sum + (r.salaire || 0);
  }, 0);
  const totalQuotePart = totalRevenus - totalSalaires; // Quote part du saloon

  return (
    <Layout>
      <div className="px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100">{t('revenues.title')}</h1>
          <button
            onClick={handleNew}
            className="inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-primary-600 hover:bg-primary-700"
          >
            <Plus className="w-5 h-5 mr-2" />
            {t('revenues.add_new')}
          </button>
        </div>

        {/* Sélecteur de vue */}
        <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-4 mb-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between space-y-4 sm:space-y-0">
            <div className="flex space-x-2">
              <button
                onClick={() => setViewType('hebdomadaire')}
                className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                  viewType === 'hebdomadaire'
                    ? 'bg-primary-600 text-white'
                    : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600'
                }`}
              >
                {t('salaries.weekly')}
              </button>
              <button
                onClick={() => setViewType('mensuel')}
                className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                  viewType === 'mensuel'
                    ? 'bg-primary-600 text-white'
                    : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600'
                }`}
              >
                {t('salaries.monthly')}
              </button>
            </div>
            <div className="flex space-x-2">
              {viewType === 'hebdomadaire' ? (
                <select
                  value={selectedWeek}
                  onChange={(e) => setSelectedWeek(parseInt(e.target.value))}
                  className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100"
                >
                  {weeks.map((week) => (
                    <option key={week} value={week}>
                      {t('week.week')} {week} (W{week})
                    </option>
                  ))}
                </select>
              ) : (
                <>
                  <select
                    value={selectedMonth}
                    onChange={(e) => setSelectedMonth(parseInt(e.target.value))}
                    className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100"
                  >
                    {months.map((month) => (
                      <option key={month.value} value={month.value}>
                        {month.label}
                      </option>
                    ))}
                  </select>
                  <select
                    value={selectedYear}
                    onChange={(e) => setSelectedYear(parseInt(e.target.value))}
                    className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100"
                  >
                    {years.map((year) => (
                      <option key={year} value={year}>
                        {year}
                      </option>
                    ))}
                  </select>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Statistiques */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
          <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-4">
            <div className="flex items-center">
              <DollarSign className="h-8 w-8 text-green-500 dark:text-green-400 mr-3" />
              <div>
                <p className="text-sm text-gray-500 dark:text-gray-400">{t('revenues.total_revenues')}</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">{formatCurrency(totalRevenus)}</p>
              </div>
            </div>
          </div>
          <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-4">
            <div className="flex items-center">
              <DollarSign className="h-8 w-8 text-blue-500 dark:text-blue-400 mr-3" />
              <div>
                <p className="text-sm text-gray-500 dark:text-gray-400">{t('revenues.total_salaries')}</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">{formatCurrency(totalSalaires)}</p>
              </div>
            </div>
          </div>
          <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-4">
            <div className="flex items-center">
              <DollarSign className="h-8 w-8 text-purple-500 dark:text-purple-400 mr-3" />
              <div>
                <p className="text-sm text-gray-500 dark:text-gray-400">{t('salaries.saloon_share')}</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">{formatCurrency(totalQuotePart)}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Filtres */}
        <div className="mb-6 space-y-4 sm:space-y-0 sm:flex sm:space-x-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 dark:text-gray-500 w-5 h-5" />
            <input
              type="text"
              placeholder={t('common.search')}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100"
            />
          </div>
        </div>

        {/* Liste des revenus */}
        {filteredRevenus.length === 0 ? (
          <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-8 text-center">
            <DollarSign className="w-12 h-12 text-gray-400 dark:text-gray-500 mx-auto mb-4" />
            <p className="text-gray-500 dark:text-gray-400">
              {searchTerm ? t('revenues.no_results') : t('revenues.no_revenues')}
            </p>
          </div>
        ) : (
          <div className="bg-white dark:bg-gray-800 shadow overflow-hidden sm:rounded-md">
            <ul className="divide-y divide-gray-200 dark:divide-gray-700">
              {filteredRevenus.map((revenu) => {
                // Support migration: accepter aussi ancien format
                const worker = revenu.workerId 
                  ? workers.find(w => w.id === revenu.workerId) 
                  : revenu.workerId 
                  ? workers.find(w => w.id === revenu.workerId) 
                  : null;

                return (
                  <li key={revenu.id} className="px-6 py-4 hover:bg-gray-50 dark:hover:bg-gray-700/50">
                    <div className="flex items-center justify-between">
                      <div className="flex-1">
                        <div className="flex items-center space-x-3">
                          <p className="text-lg font-medium text-gray-900 dark:text-gray-100">
                            {revenu.client}
                          </p>
                          <span className="px-2 py-1 rounded-full text-xs font-medium bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-300">
                            {revenu.semaine}
                          </span>
                        </div>
                        <div className="mt-2 flex flex-wrap items-center text-sm text-gray-500 dark:text-gray-400 space-x-4">
                          <span>📅 {formatDate(revenu.date)}</span>
                          <span>💰 {t('revenues.gross_price')}: {formatCurrency(revenu.prix)}</span>
                          {revenu.salairesWorkers && revenu.salairesWorkers.length > 0 ? (
                            <>
                              <span>👥 {revenu.salairesWorkers.length} {t('common.workers')}</span>
                              <div className="w-full flex flex-wrap gap-2 mt-2">
                                {revenu.salairesWorkers.map((salaireWorker) => {
                                  const w = workers.find(worker => worker.id === salaireWorker.workerId);
                                  return (
                                    <span key={salaireWorker.workerId} className="text-xs bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 px-2 py-1 rounded">
                                      {w?.nomComplet || t('common.unknown')}: {formatCurrency(salaireWorker.salaire)}
                                    </span>
                                  );
                                })}
                              </div>
                            </>
                          ) : (revenu.salairesBraiders && revenu.salairesBraiders.length > 0) ? (
                            // Migration depuis salairesBraiders
                            <>
                              <span>👥 {revenu.salairesBraiders.length} {t('common.workers')}</span>
                              <div className="w-full flex flex-wrap gap-2 mt-2">
                                {revenu.salairesBraiders.map((salaireBraider: any) => {
                                  const w = workers.find(worker => worker.id === (salaireBraider.workerId || salaireBraider.workerId));
                                  return (
                                    <span key={salaireBraider.workerId || salaireBraider.workerId} className="text-xs bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 px-2 py-1 rounded">
                                      {w?.nomComplet || t('common.unknown')}: {formatCurrency(salaireBraider.salaire)}
                                    </span>
                                  );
                                })}
                              </div>
                            </>
                          ) : (
                            <>
                              <span>👤 {worker ? worker.nomComplet : t('revenues.unknown_worker')}</span>
                              <span>💵 {t('common.salary')}: {formatCurrency(revenu.salaire || 0)}</span>
                            </>
                          )}
                        </div>
                        {revenu.notes && (
                          <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">{revenu.notes}</p>
                        )}
                      </div>
                      <div className="flex space-x-2">
                        <button
                          onClick={() => handleEdit(revenu)}
                          className="p-2 text-primary-600 hover:text-primary-800"
                          title={t('common.edit')}
                        >
                          <Edit className="w-5 h-5" />
                        </button>
                        <button
                          onClick={() => handleDelete(revenu.id)}
                          className="p-2 text-red-600 hover:text-red-800"
                          title={t('common.delete')}
                        >
                          <Trash2 className="w-5 h-5" />
                        </button>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        )}

        {showForm && (
          <RevenuQuotidienForm
            revenu={selectedRevenu}
            onClose={() => {
              setShowForm(false);
              setSelectedRevenu(undefined);
            }}
            onSave={loadRevenus}
          />
        )}

        {/* Bouton flottant pour ajouter une nouvelle prestation */}
        <button
          onClick={handleNew}
          className="fixed bottom-6 right-6 bg-primary-600 text-white p-4 rounded-full shadow-lg hover:bg-primary-700 transition-all hover:scale-110 z-40 flex items-center justify-center"
          title={t('revenues.add_new')}
        >
          <Plus className="w-6 h-6" />
          <span className="ml-2 font-medium hidden sm:inline">{t('revenues.new_service')}</span>
        </button>
      </div>
    </Layout>
  );
}

