'use client';

import { useEffect, useState } from 'react';
import Layout from '@/components/Layout';
import { getRevenusQuotidiens, getWorkers } from '@/lib/storage';
import { RevenuQuotidien, Worker } from '@/types';
import { getSession } from '@/lib/auth';
import { DollarSign, Calendar, TrendingUp, ArrowLeft, User, Clock, CheckCircle, XCircle } from 'lucide-react';
import { formatDate, formatCurrency } from '@/lib/utils';
import { useRouter, useParams } from 'next/navigation';
import Link from 'next/link';

export default function WorkerActivityPage() {
  const router = useRouter();
  const params = useParams();
  const workerId = params.id as string;
  
  const [session, setSession] = useState<ReturnType<typeof getSession> | null>(null);
  const [worker, setWorker] = useState<Worker | null>(null);
  const [revenus, setRevenus] = useState<RevenuQuotidien[]>([]);
  const [pendingRevenus, setPendingRevenus] = useState<RevenuQuotidien[]>([]);

  useEffect(() => {
    const currentSession = getSession();
    if (!currentSession) {
      router.push('/login');
      return;
    }

    // Vérifier que l'utilisateur est admin ou owner
    if (currentSession.user.role !== 'admin' && currentSession.user.role !== 'owner') {
      router.push('/');
      return;
    }

    setSession(currentSession);
    const workers = getWorkers();
    const selectedWorker = workers.find(b => 
      b.id === workerId && b.tenantId === currentSession.user.currentTenantId
    );
    
    if (!selectedWorker) {
      router.push('/workers');
      return;
    }

    setWorker(selectedWorker);
    loadRevenus(workerId);
  }, [router, workerId]);

  const loadRevenus = (workerId: string) => {
    const allRevenus = getRevenusQuotidiens();
    
    // Séparer les revenus validés et en attente
    const workerRevenus: RevenuQuotidien[] = [];
    const pending: RevenuQuotidien[] = [];
    
    allRevenus.forEach(r => {
      // Vérifier si ce revenu concerne ce worker
      const isWorkerRevenu = 
        r.workerId === workerId ||
        (r.workerIds && r.workerIds.includes(workerId)) ||
        (r.salairesWorkers && r.salairesWorkers.some(sb => sb.workerId === workerId));
      
      if (!isWorkerRevenu) return;
      
      // Vérifier le statut
      if (r.status === 'pending') {
        pending.push(r);
      } else if (r.status === 'rejected') {
        // Les revenus rejetés ne sont pas inclus dans les statistiques
      } else if (!r.status || r.status === 'validated') {
        // Seuls les revenus validés (ou sans statut = ancien format) sont inclus dans les statistiques
        workerRevenus.push(r);
      }
    });
    
    setRevenus(workerRevenus);
    setPendingRevenus(pending);
  };

  // Calculer les statistiques
  const totalRevenus = revenus.reduce((sum, r) => sum + r.prix, 0);
  const totalSalaires = revenus.reduce((sum, r) => {
    if (r.salairesWorkers && r.salairesWorkers.length > 0) {
      const workerSalaire = r.salairesWorkers.find(sb => sb.workerId === workerId);
      return sum + (workerSalaire?.salaire || 0);
    }
    // Ancien format
    if (r.workerId === workerId && r.salaire) {
      return sum + r.salaire;
    }
    return sum;
  }, 0);

  // Grouper par semaine
  const revenusParSemaine = revenus.reduce((acc, r) => {
    if (!acc[r.semaine]) {
      acc[r.semaine] = [];
    }
    acc[r.semaine].push(r);
    return acc;
  }, {} as Record<string, RevenuQuotidien[]>);

  if (!session || !worker) {
    return (
      <Layout>
        <div className="px-4 sm:px-6 lg:px-8">
          <p className="text-gray-500 dark:text-gray-400">Chargement...</p>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="px-4 sm:px-6 lg:px-8">
        <div className="mb-6">
          <Link
            href="/workers"
            className="inline-flex items-center text-sm text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100 mb-4"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Retour aux workers
          </Link>
        </div>

        <div className="flex justify-between items-center mb-6">
          <div>
            <div className="flex items-center space-x-3 mb-2">
              <User className="h-8 w-8 text-primary-600 dark:text-primary-400" />
              <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100">
                Activité du Worker
              </h1>
            </div>
            <p className="text-gray-600 dark:text-gray-400 mt-1">
              {worker.nomComplet}
            </p>
            <div className="mt-2 flex items-center space-x-4 text-sm">
              {worker.telephone && (
                <span className="text-gray-500 dark:text-gray-400">📞 {worker.telephone}</span>
              )}
              {worker.email && (
                <span className="text-gray-500 dark:text-gray-400">✉️ {worker.email}</span>
              )}
              <span className="px-2 py-1 rounded-full text-xs font-medium bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-300">
                Partage: {(worker.sharingKey * 100).toFixed(0)}%
              </span>
              {worker.actif ? (
                <span className="px-2 py-1 rounded-full text-xs font-medium bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300">
                  Actif
                </span>
              ) : (
                <span className="px-2 py-1 rounded-full text-xs font-medium bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-300">
                  Inactif
                </span>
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
                <p className="text-sm text-gray-500 dark:text-gray-400">Revenus totaux</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">{formatCurrency(totalRevenus)}</p>
              </div>
            </div>
          </div>
          <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-4">
            <div className="flex items-center">
              <TrendingUp className="h-8 w-8 text-blue-500 dark:text-blue-400 mr-3" />
              <div>
                <p className="text-sm text-gray-500 dark:text-gray-400">Salaires totaux</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">{formatCurrency(totalSalaires)}</p>
              </div>
            </div>
          </div>
          <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-4">
            <div className="flex items-center">
              <Calendar className="h-8 w-8 text-purple-500 dark:text-purple-400 mr-3" />
              <div>
                <p className="text-sm text-gray-500 dark:text-gray-400">Prestations validées</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">{revenus.length}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Prestations en attente de validation */}
        {pendingRevenus.length > 0 && (
          <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg p-6 mb-6">
            <div className="flex items-center mb-4">
              <Clock className="h-6 w-6 text-yellow-600 dark:text-yellow-400 mr-2" />
              <h2 className="text-lg font-semibold text-yellow-900 dark:text-yellow-100">
                Prestations en attente de validation ({pendingRevenus.length})
              </h2>
            </div>
            <p className="text-sm text-yellow-700 dark:text-yellow-300 mb-4">
              Ces prestations sont en attente de validation par un administrateur. Elles n'apparaîtront dans les statistiques qu'une fois validées.
            </p>
            <div className="space-y-3">
              {pendingRevenus.map((revenu) => {
                const workerSalaire = revenu.salairesWorkers?.find(sb => sb.workerId === workerId);
                const salaire = workerSalaire?.salaire || (revenu.workerId === workerId ? revenu.salaire : 0);
                
                return (
                  <div key={revenu.id} className="bg-white dark:bg-gray-800 rounded-md p-4 border border-yellow-200 dark:border-yellow-800">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-medium text-gray-900 dark:text-gray-100">{revenu.client}</p>
                        <div className="mt-1 flex items-center space-x-4 text-sm text-gray-600 dark:text-gray-400">
                          <span>📅 {formatDate(revenu.date)}</span>
                          <span>💰 {formatCurrency(revenu.prix)}</span>
                          <span>💵 Salaire: {formatCurrency(salaire || 0)}</span>
                        </div>
                      </div>
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-yellow-100 dark:bg-yellow-900/30 text-yellow-800 dark:text-yellow-300">
                        <Clock className="w-3 h-3 mr-1" />
                        En attente
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Revenus par semaine */}
        {Object.keys(revenusParSemaine).length === 0 ? (
          <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-8 text-center">
            <DollarSign className="w-12 h-12 text-gray-400 dark:text-gray-500 mx-auto mb-4" />
            <p className="text-gray-500 dark:text-gray-400">
              Aucune prestation enregistrée pour ce worker
            </p>
          </div>
        ) : (
          <div className="space-y-6">
            {Object.entries(revenusParSemaine)
              .sort(([a], [b]) => b.localeCompare(a))
              .map(([semaine, revenusSemaine]) => {
                const totalSemaine = revenusSemaine.reduce((sum, r) => sum + r.prix, 0);
                const salaireSemaine = revenusSemaine.reduce((sum, r) => {
                  if (r.salairesWorkers && r.salairesWorkers.length > 0) {
                    const workerSalaire = r.salairesWorkers.find(sb => sb.workerId === workerId);
                    return sum + (workerSalaire?.salaire || 0);
                  }
                  if (r.workerId === workerId && r.salaire) {
                    return sum + r.salaire;
                  }
                  return sum;
                }, 0);

                return (
                  <div key={semaine} className="bg-white dark:bg-gray-800 shadow rounded-lg overflow-hidden">
                    <div className="bg-primary-50 dark:bg-primary-900/20 px-6 py-4 border-b border-primary-200 dark:border-primary-800">
                      <div className="flex justify-between items-center">
                        <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">{semaine}</h3>
                        <div className="flex space-x-4 text-sm">
                          <span className="text-gray-600 dark:text-gray-400">
                            Revenus: <span className="font-semibold text-gray-900 dark:text-gray-100">{formatCurrency(totalSemaine)}</span>
                          </span>
                          <span className="text-gray-600 dark:text-gray-400">
                            Salaire: <span className="font-semibold text-primary-600 dark:text-primary-400">{formatCurrency(salaireSemaine)}</span>
                          </span>
                        </div>
                      </div>
                    </div>
                    <ul className="divide-y divide-gray-200 dark:divide-gray-700">
                      {revenusSemaine
                        .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
                        .map((revenu) => {
                          const workerSalaire = revenu.salairesWorkers?.find(sb => sb.workerId === workerId);
                          const salaire = workerSalaire?.salaire || (revenu.workerId === workerId ? revenu.salaire : 0);

                          // Déterminer le statut de la prestation
                          const status = revenu.status || 'validated'; // Par défaut, considérer comme validée si pas de statut (ancien format)
                          const isPending = status === 'pending';
                          const isValidated = status === 'validated';
                          const isRejected = status === 'rejected';

                          return (
                            <li key={revenu.id} className="px-6 py-4 hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors">
                              <div className="flex items-center justify-between">
                                <div className="flex-1">
                                  <div className="flex items-center space-x-3">
                                    <p className="text-lg font-medium text-gray-900 dark:text-gray-100">
                                      {revenu.client}
                                    </p>
                                    {/* Badge de statut */}
                                    {isValidated && (
                                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300">
                                        <CheckCircle className="w-3 h-3 mr-1" />
                                        Validée
                                      </span>
                                    )}
                                    {isPending && (
                                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-yellow-100 dark:bg-yellow-900/30 text-yellow-800 dark:text-yellow-300">
                                        <Clock className="w-3 h-3 mr-1" />
                                        En attente
                                      </span>
                                    )}
                                    {isRejected && (
                                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-300">
                                        <XCircle className="w-3 h-3 mr-1" />
                                        Rejetée
                                      </span>
                                    )}
                                  </div>
                                  <div className="mt-2 flex flex-wrap items-center text-sm text-gray-500 dark:text-gray-400 space-x-4">
                                    <span>📅 {formatDate(revenu.date)}</span>
                                    <span>💰 Prix brut: {formatCurrency(revenu.prix)}</span>
                                    <span>💵 Salaire: {formatCurrency(salaire || 0)}</span>
                                    {revenu.salairesWorkers && revenu.salairesWorkers.length > 1 && (
                                      <span className="text-xs text-gray-400 dark:text-gray-500">
                                        ({revenu.salairesWorkers.length} worker{revenu.salairesWorkers.length > 1 ? 's' : ''})
                                      </span>
                                    )}
                                  </div>
                                  {revenu.notes && (
                                    <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">{revenu.notes}</p>
                                  )}
                                </div>
                              </div>
                            </li>
                          );
                        })}
                    </ul>
                  </div>
                );
              })}
          </div>
        )}
      </div>
    </Layout>
  );
}

