'use client';

import { useEffect, useState } from 'react';
import Layout from '@/components/Layout';
import WorkerForm from '@/components/WorkerForm';
import { getWorkers, deleteWorker } from '@/lib/storage';
import { Worker, User } from '@/types';
import { Plus, Edit, Trash2, Search, UserCheck, Eye } from 'lucide-react';
import { getSession, getUsers } from '@/lib/auth';
import { useTranslation } from '@/lib/i18n';
import Link from 'next/link';

export default function WorkersPage() {
  const { t } = useTranslation();
  const [workers, setWorkers] = useState<Worker[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [selectedWorker, setSelectedWorker] = useState<Worker | undefined>();
  const [searchTerm, setSearchTerm] = useState('');
  const [filterActif, setFilterActif] = useState<string>('actifs'); // Par défaut, afficher uniquement les actifs
  const [session, setSession] = useState<ReturnType<typeof getSession> | null>(null);

  useEffect(() => {
    setSession(getSession());
  }, []);

  useEffect(() => {
    loadWorkers();
  }, []);

  const loadWorkers = () => {
    const session = getSession();
    if (!session) return;
    
    // Charger tous les workers du même salon (le filtrage actif/inactif se fait dans filteredWorkers)
    const allWorkers = getWorkers();
    const filteredWorkers = allWorkers.filter(w => w.tenantId === session.user.currentTenantId);
    setWorkers(filteredWorkers);
  };

  const handleEdit = (worker: Worker) => {
    setSelectedWorker(worker);
    setShowForm(true);
  };

  const handleDelete = (id: string) => {
    // Vérifier s'il y a un utilisateur associé
    const users = getUsers();
    const associatedUsers = users.filter((u: User) => u.workerId === id);
    
    let message = `Êtes-vous sûr de vouloir supprimer ce ${t('common.worker').toLowerCase()} ?`;
    if (associatedUsers.length > 0) {
      message += `\n\nAttention : ${associatedUsers.length} utilisateur(s) associé(s) sera(ont) également supprimé(s) :\n${associatedUsers.map((u: User) => `- ${u.name} (${u.email})`).join('\n')}`;
    }
    
    if (confirm(message)) {
      deleteWorker(id);
      loadWorkers();
      if (associatedUsers.length > 0) {
        alert(`${t('common.worker')} et ${associatedUsers.length} utilisateur(s) associé(s) supprimé(s) avec succès.`);
      }
    }
  };

  const handleNew = () => {
    setSelectedWorker(undefined);
    setShowForm(true);
  };

  const filteredWorkers = workers.filter(worker => {
    // Appliquer le filtre actif/inactif
    if (filterActif === 'actifs' && !worker.actif) return false;
    if (filterActif === 'inactifs' && worker.actif) return false;
    
    // Appliquer la recherche
    return `${worker.nomComplet} ${worker.telephone || ''} ${worker.email || ''}`
      .toLowerCase()
      .includes(searchTerm.toLowerCase());
  });

  return (
    <Layout>
      <div className="px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100">{t('navigation.workers')}</h1>
          <button
            onClick={handleNew}
            className="inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-primary-600 hover:bg-primary-700 dark:bg-primary-500 dark:hover:bg-primary-600 transition-colors"
          >
            <Plus className="w-5 h-5 mr-2" />
            {t('common.add')} {t('common.worker')}
          </button>
        </div>

        {/* Filtres */}
        <div className="mb-6 space-y-4 sm:space-y-0 sm:flex sm:space-x-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 dark:text-gray-500 w-5 h-5" />
            <input
              type="text"
              placeholder={`${t('common.search')} ${t('common.worker').toLowerCase()}...`}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500 dark:focus:ring-primary-400 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100"
            />
          </div>
          <select
            value={filterActif}
            onChange={(e) => setFilterActif(e.target.value)}
            className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500 dark:focus:ring-primary-400 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100"
          >
            <option value="tous">{t('common.all')}</option>
            <option value="actifs">{t('common.active')} uniquement</option>
            <option value="inactifs">{t('common.inactive')} uniquement</option>
          </select>
        </div>

        {/* Liste des workers */}
        {filteredWorkers.length === 0 ? (
          <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-8 text-center">
            <UserCheck className="w-12 h-12 text-gray-400 dark:text-gray-500 mx-auto mb-4" />
            <p className="text-gray-500 dark:text-gray-400">
              {searchTerm || filterActif !== 'tous' ? `Aucun ${t('common.worker').toLowerCase()} trouvé` : `Aucun ${t('common.worker').toLowerCase()} enregistré`}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredWorkers.map((worker) => (
              <div
                key={worker.id}
                className="bg-white dark:bg-gray-800 shadow rounded-lg p-6 hover:shadow-lg transition-shadow"
              >
                <div className="flex justify-between items-start mb-4">
                  <div className="flex-1">
                    <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
                      {worker.nomComplet}
                    </h3>
                    <div className="mt-2 flex items-center space-x-2">
                      {worker.actif ? (
                        <span className="px-2 py-1 text-xs font-medium bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300 rounded">
                          {t('common.active')}
                        </span>
                      ) : (
                        <span className="px-2 py-1 text-xs font-medium bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-300 rounded">
                          {t('common.inactive')}
                        </span>
                      )}
                      <span className="px-2 py-1 text-xs font-medium bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-300 rounded">
                        Partage: {((worker.sharingKey || 0) * 100).toFixed(0)}%
                      </span>
                    </div>
                  </div>
                  <div className="flex space-x-2">
                    {(session?.user.role === 'admin' || session?.user.role === 'owner') && (
                      <Link
                        href={`/worker/${worker.id}`}
                        className="p-2 text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded-md transition-all"
                        title="Voir l'activité"
                      >
                        <Eye className="w-4 h-4" />
                      </Link>
                    )}
                    <button
                      onClick={() => handleEdit(worker)}
                      className="p-2 text-primary-600 dark:text-primary-400 hover:text-primary-800 dark:hover:text-primary-300 hover:bg-primary-50 dark:hover:bg-primary-900/20 rounded-md transition-all"
                      title={t('common.edit')}
                    >
                      <Edit className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDelete(worker.id)}
                      className="p-2 text-red-600 dark:text-red-400 hover:text-red-800 dark:hover:text-red-300 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-md transition-all"
                      title={t('common.delete')}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
                <div className="space-y-2 text-sm">
                  {worker.telephone && (
                    <p className="text-gray-600 dark:text-gray-400">📞 {worker.telephone}</p>
                  )}
                  {worker.email && (
                    <p className="text-gray-600 dark:text-gray-400">✉️ {worker.email}</p>
                  )}
                  {worker.notes && (
                    <p className="text-gray-600 dark:text-gray-400 text-xs mt-2">{worker.notes}</p>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {showForm && (
          <WorkerForm
            worker={selectedWorker}
            onClose={() => {
              setShowForm(false);
              setSelectedWorker(undefined);
            }}
            onSave={loadWorkers}
          />
        )}
      </div>
    </Layout>
  );
}

