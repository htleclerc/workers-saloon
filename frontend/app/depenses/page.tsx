'use client';

import { useEffect, useState } from 'react';
import Layout from '@/components/Layout';
import DepenseForm from '@/components/DepenseForm';
import { getDepenses, deleteDepense } from '@/lib/storage';
import { Depense, CategorieDepense } from '@/types';
import { useTranslation } from '@/lib/i18n';
import { Plus, Edit, Trash2, Search, TrendingDown } from 'lucide-react';
import { formatDate, formatCurrency } from '@/lib/utils';
import { getWeekNumber } from '@/lib/calculations';

export default function DepensesPage() {
  const { t } = useTranslation();
  const [depenses, setDepenses] = useState<Depense[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [selectedDepense, setSelectedDepense] = useState<Depense | undefined>();
  const [searchTerm, setSearchTerm] = useState('');
  const [filterCategorie, setFilterCategorie] = useState<string>('toutes');
  const [viewType, setViewType] = useState<'hebdomadaire' | 'mensuel'>('hebdomadaire');
  const [selectedWeek, setSelectedWeek] = useState<number>(getWeekNumber(new Date()));
  const [selectedMonth, setSelectedMonth] = useState<number>(new Date().getMonth() + 1);
  const [selectedYear, setSelectedYear] = useState<number>(new Date().getFullYear());

  useEffect(() => {
    loadDepenses();
  }, []);

  const loadDepenses = () => {
    setDepenses(getDepenses());
  };

  const handleEdit = (depense: Depense) => {
    setSelectedDepense(depense);
    setShowForm(true);
  };

  const handleDelete = (id: string) => {
    if (confirm(t('expenses.confirm_delete'))) {
      deleteDepense(id);
      loadDepenses();
    }
  };

  const handleNew = () => {
    setSelectedDepense(undefined);
    setShowForm(true);
  };

  const categories = Array.from(new Set(depenses.map(d => d.categorie)));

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

  const filteredDepenses = depenses
    .filter(d => {
      // Filtre par catégorie
      if (filterCategorie !== 'toutes' && d.categorie !== filterCategorie) return false;
      
      // Filtre par période (semaine ou mois)
      const date = new Date(d.date);
      if (viewType === 'hebdomadaire') {
        const weekNum = getWeekNumber(date);
        if (weekNum !== selectedWeek) return false;
      } else {
        if (date.getMonth() + 1 !== selectedMonth || date.getFullYear() !== selectedYear) return false;
      }
      
      // Filtre par recherche
      const searchText = `${t(`expenseCategories.${d.categorie}`)} ${d.description || ''}`.toLowerCase();
      return searchText.includes(searchTerm.toLowerCase());
    })
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  const totalDepenses = filteredDepenses.reduce((sum, d) => sum + d.montant, 0);

  return (
    <Layout>
      <div className="px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100">{t('navigation.expenses')}</h1>
          <button
            onClick={handleNew}
            className="inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-primary-600 hover:bg-primary-700 dark:bg-primary-500 dark:hover:bg-primary-600 transition-colors"
          >
            <Plus className="w-5 h-5 mr-2" />
            {t('expenses.new')}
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

        {/* Statistique */}
        <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-4 mb-6">
          <div className="flex items-center">
            <TrendingDown className="h-8 w-8 text-red-500 dark:text-red-400 mr-3" />
            <div>
              <p className="text-sm text-gray-500 dark:text-gray-400">{t('expenses.total')}</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">{formatCurrency(totalDepenses)}</p>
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
          <select
            value={filterCategorie}
            onChange={(e) => setFilterCategorie(e.target.value)}
            className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100"
          >
            <option value="toutes">{t('expenses.all_categories')}</option>
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {t(`expenseCategories.${cat}`)}
              </option>
            ))}
          </select>
        </div>

        {/* Liste des dépenses */}
        {filteredDepenses.length === 0 ? (
          <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-8 text-center">
            <TrendingDown className="w-12 h-12 text-gray-400 dark:text-gray-500 mx-auto mb-4" />
            <p className="text-gray-500 dark:text-gray-400">
              {searchTerm || filterCategorie !== 'toutes' ? t('expenses.no_results') : t('expenses.none')}
            </p>
          </div>
        ) : (
          <div className="bg-white dark:bg-gray-800 shadow overflow-hidden sm:rounded-md">
            <ul className="divide-y divide-gray-200 dark:divide-gray-700">
              {filteredDepenses.map((depense) => (
                <li key={depense.id} className="px-6 py-4 hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors">
                  <div className="flex items-center justify-between">
                    <div className="flex-1">
                      <div className="flex items-center space-x-3">
                        <p className="text-lg font-medium text-gray-900 dark:text-gray-100">
                          {t(`expenseCategories.${depense.categorie}`)}
                        </p>
                        {depense.saloon && (
                          <span className="px-2 py-1 rounded-full text-xs font-medium bg-purple-100 dark:bg-purple-900/30 text-purple-800 dark:text-purple-300">
                            {depense.saloon === 'saloon1' ? t('expenses.saloon1') : depense.saloon === 'saloon2' ? t('expenses.saloon2') : t('expenses.saloon1_2')}
                          </span>
                        )}
                      </div>
                      <div className="mt-2 flex items-center text-sm text-gray-500 dark:text-gray-400 space-x-4">
                        <span>📅 {formatDate(depense.date)}</span>
                        <span className="text-lg font-semibold text-red-600 dark:text-red-400">
                          {formatCurrency(depense.montant)}
                        </span>
                      </div>
                      {depense.description && (
                        <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">{depense.description}</p>
                      )}
                    </div>
                    <div className="flex space-x-2">
                      <button
                        onClick={() => handleEdit(depense)}
                        className="p-2 text-primary-600 dark:text-primary-400 hover:text-primary-800 dark:hover:text-primary-300 transition-colors"
                        title={t('common.edit')}
                      >
                        <Edit className="w-5 h-5" />
                      </button>
                      <button
                        onClick={() => handleDelete(depense.id)}
                        className="p-2 text-red-600 dark:text-red-400 hover:text-red-800 dark:hover:text-red-300 transition-colors"
                        title={t('common.delete')}
                      >
                        <Trash2 className="w-5 h-5" />
                      </button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        )}

        {showForm && (
          <DepenseForm
            depense={selectedDepense}
            onClose={() => {
              setShowForm(false);
              setSelectedDepense(undefined);
            }}
            onSave={loadDepenses}
          />
        )}
      </div>
    </Layout>
  );
}

