'use client';

import { useEffect, useState } from 'react';
import Layout from '@/components/Layout';
import { getRevenusQuotidiens, saveRevenuQuotidien, getWorkers } from '@/lib/storage';
import { RevenuQuotidien, StatutPrestation } from '@/types';
import { getSession } from '@/lib/auth';
import { deleteNotification, getNotifications } from '@/lib/notifications';
import { useTranslation } from '@/lib/i18n';
import { Check, X as XIcon, Clock, AlertCircle } from 'lucide-react';
import { formatDate, formatCurrency } from '@/lib/utils';
import { useRouter } from 'next/navigation';

export default function ValidationPage() {
  const { t } = useTranslation();
  const router = useRouter();
  const [session, setSession] = useState<ReturnType<typeof getSession> | null>(null);
  const [revenus, setRevenus] = useState<RevenuQuotidien[]>([]);
  const [workers, setWorkers] = useState<ReturnType<typeof getWorkers>>([]);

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
    // Filtrer uniquement les workers du salon actuel
    setWorkers(getWorkers().filter(w => w.tenantId === currentSession.user.currentTenantId));
    loadRevenus();
  }, [router]);

  const loadRevenus = () => {
    const allRevenus = getRevenusQuotidiens();
    // Filtrer uniquement les prestations en attente (support migration)
    const pendingRevenus = allRevenus.filter(r => {
      const status = r.status === 'pending' ? 'en_attente' : 
                     r.status === 'validated' ? 'validee' :
                     r.status === 'rejected' ? 'rejetee' : r.status;
      return status === 'en_attente';
    });
    setRevenus(pendingRevenus);
  };

  const handleValidate = (revenu: RevenuQuotidien, status: StatutPrestation) => {
    if (!session) return;

    const updatedRevenu: RevenuQuotidien = {
      ...revenu,
      status,
      validatedBy: session.user.id,
      validatedAt: new Date().toISOString(),
    };

    saveRevenuQuotidien(updatedRevenu);
    
    // Supprimer la notification associée si la prestation est validée ou rejetée
    if (status === 'validee' || status === 'rejetee') {
      try {
        const notifications = getNotifications();
        const notification = notifications.find((n) => n.revenuId === revenu.id && n.type === 'prestation_pending');
        if (notification) {
          deleteNotification(notification.id);
        }
      } catch (error) {
        console.error('Erreur lors de la suppression de la notification:', error);
      }
    }
    
    loadRevenus();
  };

  if (!session) {
    return (
      <Layout>
        <div className="px-4 sm:px-6 lg:px-8">
          <p className="text-gray-500 dark:text-gray-400">{t('common.loading')}</p>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="px-4 sm:px-6 lg:px-8">
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100">
            {t('validation.title')}
          </h1>
          <p className="text-gray-600 dark:text-gray-400 mt-1">
            {t('validation.description')}
          </p>
        </div>

        {revenus.length === 0 ? (
          <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-8 text-center">
            <Clock className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <p className="text-gray-500 dark:text-gray-400 text-lg">
              {t('validation.no_pending')}
            </p>
          </div>
        ) : (
          <div className="bg-white dark:bg-gray-800 shadow overflow-hidden sm:rounded-md">
            <ul className="divide-y divide-gray-200 dark:divide-gray-700">
              {revenus.map((revenu) => {
                const workerNames = revenu.workerIds
                  ? revenu.workerIds
                      .map(id => {
                        const worker = workers.find(w => w.id === id);
                        return worker ? worker.nomComplet : t('common.unknown');
                      })
                      .join(', ')
                  : revenu.workerId
                  ? workers.find(w => w.id === revenu.workerId)?.nomComplet || t('common.unknown')
                  : t('validation.no_worker');

                return (
                  <li key={revenu.id} className="px-6 py-4 hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center space-x-3 mb-2">
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-yellow-100 dark:bg-yellow-900/30 text-yellow-800 dark:text-yellow-300">
                            <Clock className="w-3 h-3 mr-1" />
                            {t('status.pending')}
                          </span>
                          <p className="text-lg font-medium text-gray-900 dark:text-gray-100">
                            {revenu.client}
                          </p>
                        </div>
                        <div className="mt-2 flex flex-wrap items-center text-sm text-gray-500 dark:text-gray-400 space-x-4">
                          <span>📅 {formatDate(revenu.date)}</span>
                          <span>💰 {t('validation.gross_price')}: {formatCurrency(revenu.prix)}</span>
                          <span>👥 {t('validation.workers')}: {workerNames}</span>
                          {revenu.createdBy && (
                            <span className="text-xs text-gray-400 dark:text-gray-500">
                              {t('validation.created_by')}: {revenu.createdBy}
                            </span>
                          )}
                        </div>
                        {revenu.salairesWorkers && revenu.salairesWorkers.length > 0 && (
                          <div className="mt-2 flex flex-wrap gap-2">
                            {revenu.salairesWorkers.map((salaireWorker) => {
                              const worker = workers.find(w => w.id === salaireWorker.workerId);
                              return (
                                <span
                                  key={salaireWorker.workerId}
                                  className="text-xs bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 px-2 py-1 rounded"
                                >
                                  {worker?.nomComplet || t('common.unknown')}: {formatCurrency(salaireWorker.salaire)}
                                </span>
                              );
                            })}
                          </div>
                        )}
                        {revenu.notes && (
                          <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">{revenu.notes}</p>
                        )}
                      </div>
                      <div className="flex space-x-2 ml-4">
                        <button
                          onClick={() => handleValidate(revenu, 'validee')}
                          className="inline-flex items-center px-3 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-green-600 hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500 transition-colors"
                          title={t('validation.validate')}
                        >
                          <Check className="w-4 h-4 mr-1" />
                          {t('validation.validate')}
                        </button>
                        <button
                          onClick={() => handleValidate(revenu, 'rejetee')}
                          className="inline-flex items-center px-3 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-red-600 hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500 transition-colors"
                          title={t('validation.reject')}
                        >
                          <XIcon className="w-4 h-4 mr-1" />
                          {t('validation.reject')}
                        </button>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </div>
    </Layout>
  );
}

