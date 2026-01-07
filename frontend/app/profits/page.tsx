'use client';

import { useEffect, useState } from 'react';
import Layout from '@/components/Layout';
import { getProfitsAnnuels, calculateProfitMensuel } from '@/lib/calculations';
import { ProfitMensuel } from '@/types';
import { useTranslation } from '@/lib/i18n';
import { TrendingUp, TrendingDown, DollarSign } from 'lucide-react';
import { formatCurrency } from '@/lib/utils';

export default function ProfitsPage() {
  const { t } = useTranslation();
  const [profits, setProfits] = useState<ProfitMensuel[]>([]);
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());

  useEffect(() => {
    const profitsAnnuels = getProfitsAnnuels(selectedYear);
    setProfits(profitsAnnuels);
  }, [selectedYear]);

  const totalRevenus = profits.reduce((sum, p) => sum + p.revenus, 0);
  const totalSalaires = profits.reduce((sum, p) => sum + p.salairesWorkers, 0);
  const totalDepenses = profits.reduce((sum, p) => sum + p.depenses, 0);
  const totalQuotePart = totalRevenus - totalSalaires; // Quote part gagné par le salon
  const totalTaxes = profits.reduce((sum, p) => sum + (p.taxes || 0), 0);
  const totalProfitNet = profits.reduce((sum, p) => sum + p.profitNet, 0);

  const years = Array.from({ length: 5 }, (_, i) => new Date().getFullYear() - 2 + i);

  return (
    <Layout>
      <div className="px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100">{t('navigation.taxAndProfit')}</h1>
          <select
            value={selectedYear}
            onChange={(e) => setSelectedYear(parseInt(e.target.value))}
            className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500 dark:focus:ring-primary-400 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100"
          >
            {years.map((year) => (
              <option key={year} value={year}>
                {year}
              </option>
            ))}
          </select>
        </div>

        {/* Net total gagné par le salon */}
        <div className="bg-gradient-to-r from-green-50 to-emerald-50 dark:from-green-900/20 dark:to-emerald-900/20 border-2 border-green-200 dark:border-green-800 rounded-lg p-6 mb-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-green-800 dark:text-green-300 mb-1">
                {t('profits.net_total')} ({selectedYear})
              </p>
              <p className={`text-4xl font-bold ${
                totalProfitNet >= 0 
                  ? 'text-green-600 dark:text-green-400' 
                  : 'text-red-600 dark:text-red-400'
              }`}>
                {formatCurrency(totalProfitNet)}
              </p>
              <p className="text-xs text-green-700 dark:text-green-400 mt-2">
                {t('profits.calculation')}
              </p>
            </div>
            <div className="flex-shrink-0">
              <TrendingUp className={`h-16 w-16 ${
                totalProfitNet >= 0 
                  ? 'text-green-500 dark:text-green-400' 
                  : 'text-red-500 dark:text-red-400'
              }`} />
            </div>
          </div>
        </div>

        {/* Résumé annuel */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-4 mb-6">
          <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-4">
            <div className="flex items-center">
              <TrendingUp className="h-8 w-8 text-green-500 dark:text-green-400 mr-3" />
              <div>
                <p className="text-sm text-gray-500 dark:text-gray-400">{t('common.revenues')}</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">{formatCurrency(totalRevenus)}</p>
              </div>
            </div>
          </div>
          <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-4">
            <div className="flex items-center">
              <DollarSign className="h-8 w-8 text-blue-500 dark:text-blue-400 mr-3" />
              <div>
                <p className="text-sm text-gray-500 dark:text-gray-400">{t('common.salaries')}</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">{formatCurrency(totalSalaires)}</p>
              </div>
            </div>
          </div>
          <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-4">
            <div className="flex items-center">
              <TrendingDown className="h-8 w-8 text-red-500 dark:text-red-400 mr-3" />
              <div>
                <p className="text-sm text-gray-500 dark:text-gray-400">{t('common.expenses')}</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">{formatCurrency(totalDepenses)}</p>
              </div>
            </div>
          </div>
          <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-4">
            <div className="flex items-center">
              <DollarSign className="h-8 w-8 text-indigo-500 dark:text-indigo-400 mr-3" />
              <div>
                <p className="text-sm text-gray-500 dark:text-gray-400">{t('profits.salon_share')}</p>
                <p className="text-2xl font-bold text-indigo-600 dark:text-indigo-400">{formatCurrency(totalQuotePart)}</p>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">{t('profits.revenues_minus_salaries')}</p>
              </div>
            </div>
          </div>
          <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-4">
            <div className="flex items-center">
              <DollarSign className="h-8 w-8 text-yellow-500 dark:text-yellow-400 mr-3" />
              <div>
                <p className="text-sm text-gray-500 dark:text-gray-400">{t('common.taxes')}</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">{formatCurrency(totalTaxes)}</p>
              </div>
            </div>
          </div>
          <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-4">
            <div className="flex items-center">
              <TrendingUp className="h-8 w-8 text-purple-500 dark:text-purple-400 mr-3" />
              <div>
                <p className="text-xs text-gray-500 dark:text-gray-400">{t('profits.net_profit')}</p>
                <p className={`text-lg font-bold ${totalProfitNet >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                  {formatCurrency(totalProfitNet)}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Tableau mensuel */}
        <div className="bg-white dark:bg-gray-800 shadow overflow-hidden sm:rounded-md">
          <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">{t('profits.monthly_overview')} - {selectedYear}</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
              <thead className="bg-gray-50 dark:bg-gray-700">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    {t('profits.month')}
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    {t('common.revenues')}
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    {t('common.salaries')}
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    {t('common.expenses')}
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    {t('profits.salon_share')}
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    {t('profits.profit_before_taxes')}
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    {t('common.taxes')}
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    {t('profits.net_profit')}
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                {profits.map((profit) => (
                  <tr key={profit.mois} className="hover:bg-gray-50 dark:hover:bg-gray-700/50">
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-gray-100">
                      {profit.mois} {profit.annee}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100 text-right">
                      {formatCurrency(profit.revenus)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100 text-right">
                      {formatCurrency(profit.salairesWorkers)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100 text-right">
                      {formatCurrency(profit.depenses)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-indigo-600 dark:text-indigo-400 text-right">
                      {formatCurrency(profit.revenus - profit.salairesWorkers)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100 text-right">
                      {formatCurrency(profit.profitAvantTaxes)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100 text-right">
                      {formatCurrency(profit.taxes || 0)}
                    </td>
                    <td className={`px-6 py-4 whitespace-nowrap text-sm font-semibold text-right ${
                      profit.profitNet >= 0 ? 'text-green-600' : 'text-red-600'
                    }`}>
                      {formatCurrency(profit.profitNet)}
                    </td>
                  </tr>
                ))}
                <tr className="bg-gray-50 dark:bg-gray-700 font-semibold">
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-gray-100">
                    {t('common.total')}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100 text-right">
                    {formatCurrency(totalRevenus)}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100 text-right">
                    {formatCurrency(totalSalaires)}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100 text-right">
                    {formatCurrency(totalDepenses)}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-semibold text-indigo-600 dark:text-indigo-400 text-right">
                    {formatCurrency(totalQuotePart)}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100 text-right">
                    {formatCurrency(totalRevenus - totalSalaires - totalDepenses)}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100 text-right">
                    {formatCurrency(totalTaxes)}
                  </td>
                  <td className={`px-6 py-4 whitespace-nowrap text-sm text-right ${
                    totalProfitNet >= 0 ? 'text-green-600' : 'text-red-600'
                  }`}>
                    {formatCurrency(totalProfitNet)}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </Layout>
  );
}
