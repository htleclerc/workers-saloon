'use client';

import { useEffect, useState } from 'react';
import Layout from '@/components/Layout';
import { getWorkers } from '@/lib/storage';
import { calculateSalairesHebdomadaires, calculateSalairesMensuels } from '@/lib/calculations';
import { CalculSalaire, Worker } from '@/types';
import { getSession } from '@/lib/auth';
import { useTranslation } from '@/lib/i18n';
import { DollarSign, Calendar, Eye } from 'lucide-react';
import { formatCurrency } from '@/lib/utils';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { getWeekNumber } from '@/lib/calculations';

export default function SalairesPage() {
  const { t } = useTranslation();
  const router = useRouter();
  const [session, setSession] = useState<ReturnType<typeof getSession> | null>(null);
  const [workers, setWorkers] = useState<Worker[]>([]);
  const [viewType, setViewType] = useState<'hebdomadaire' | 'mensuel'>('hebdomadaire');
  const [selectedWeek, setSelectedWeek] = useState<number>(getWeekNumber(new Date()));
  const [selectedMonth, setSelectedMonth] = useState<number>(new Date().getMonth() + 1);
  const [selectedYear, setSelectedYear] = useState<number>(new Date().getFullYear());
  const [salaires, setSalaires] = useState<CalculSalaire[]>([]);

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
    // Filtrer uniquement les workers actifs du saloon actuel
    setWorkers(getWorkers().filter(w => 
      w.actif && w.tenantId === currentSession.user.currentTenantId
    ));
  }, [router]);

  useEffect(() => {
    if (viewType === 'hebdomadaire') {
      setSalaires(calculateSalairesHebdomadaires(selectedWeek));
    } else {
      setSalaires(calculateSalairesMensuels(selectedMonth, selectedYear));
    }
  }, [viewType, selectedWeek, selectedMonth, selectedYear]);

  const totalSalaires = salaires.reduce((sum, s) => sum + s.salaire, 0);
  const totalRevenus = salaires.reduce((sum, s) => sum + s.revenusTotal, 0);
  const totalQuotePart = totalRevenus - totalSalaires; // Quote part du saloon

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

  return (
    <Layout>
      <div className="px-4 sm:px-6 lg:px-8">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100 mb-6">{t('navigation.salaries')}</h1>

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
              <DollarSign className="h-8 w-8 text-blue-500 dark:text-blue-400 mr-3" />
              <div>
                <p className="text-sm text-gray-500 dark:text-gray-400">{t('salaries.total_revenues')}</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">{formatCurrency(totalRevenus)}</p>
              </div>
            </div>
          </div>
          <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-4">
            <div className="flex items-center">
              <DollarSign className="h-8 w-8 text-green-500 dark:text-green-400 mr-3" />
              <div>
                <p className="text-sm text-gray-500 dark:text-gray-400">{t('salaries.total_salaries')}</p>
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

        {/* Tableau des salaires */}
        <div className="bg-white dark:bg-gray-800 shadow overflow-hidden sm:rounded-md">
          <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
              {t('salaries.title')} {viewType === 'hebdomadaire' ? `- ${t('week.week')} ${selectedWeek}` : `- ${months[selectedMonth - 1].label} ${selectedYear}`}
            </h2>
          </div>
          {salaires.length === 0 ? (
            <div className="p-8 text-center">
              <Calendar className="w-12 h-12 text-gray-400 dark:text-gray-500 mx-auto mb-4" />
              <p className="text-gray-500 dark:text-gray-400">{t('salaries.no_salaries')}</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                <thead className="bg-gray-50 dark:bg-gray-700">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                      {t('common.worker')}
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                      {t('salaries.sharing_rate')}
                    </th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                      {t('common.revenues')}
                    </th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                      {t('common.salary')}
                    </th>
                    <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                      {t('salaries.actions')}
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                  {salaires.map((salaire) => {
                    // Support migration: accepter aussi workerId
                    const worker = workers.find(w => w.id === salaire.workerId || w.id === (salaire as any).workerId);
                    if (!worker) return null;

                    const workerId = salaire.workerId || (salaire as any).workerId;

                    return (
                      <tr key={workerId} className="hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors">
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-gray-100">
                          <Link 
                            href={`/worker/${workerId}`}
                            className="hover:text-primary-600 dark:hover:text-primary-400 transition-colors"
                          >
                            {worker.nomComplet}
                          </Link>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                          {(worker.sharingKey * 100).toFixed(0)}%
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100 text-right">
                          {formatCurrency(salaire.revenusTotal)}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-semibold text-green-600 dark:text-green-400 text-right">
                          {formatCurrency(salaire.salaire)}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-center">
                          <Link
                            href={`/worker/${workerId}`}
                            className="inline-flex items-center px-3 py-1.5 border border-transparent text-xs font-medium rounded-md text-primary-700 dark:text-primary-400 bg-primary-100 dark:bg-primary-900/30 hover:bg-primary-200 dark:hover:bg-primary-900/50 transition-colors"
                            title={t('salaries.view_details')}
                          >
                            <Eye className="w-4 h-4 mr-1" />
                            {t('salaries.view_details')}
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
                  <tr className="bg-gray-50 dark:bg-gray-700 font-semibold">
                    <td colSpan={3} className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100">
                      {t('common.total')}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100 text-right">
                      {formatCurrency(totalRevenus)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-green-600 dark:text-green-400 text-right">
                      {formatCurrency(totalSalaires)}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
}

