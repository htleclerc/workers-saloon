'use client';

import { useEffect, useState } from 'react';
import Layout from '@/components/Layout';
import RendezVousForm from '@/components/RendezVousForm';
import { getRendezVous, deleteRendezVous, getClients, getServices, getWorkers } from '@/lib/storage';
import { RendezVous, Client, Service, Worker } from '@/types';
import { useTranslation } from '@/lib/i18n';
import { Plus, Edit, Trash2, Search, Calendar } from 'lucide-react';
import { formatDate, formatCurrency, getStatusColor } from '@/lib/utils';
import CalendarIntegration from '@/components/CalendarIntegration';

export default function RendezVousPage() {
  const { t } = useTranslation();
  const [rendezVous, setRendezVous] = useState<RendezVous[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [selectedRendezVous, setSelectedRendezVous] = useState<RendezVous | undefined>();
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatut, setFilterStatut] = useState<string>('tous');

  useEffect(() => {
    loadRendezVous();
  }, []);

  const loadRendezVous = () => {
    setRendezVous(getRendezVous());
  };

  const handleEdit = (rdv: RendezVous) => {
    setSelectedRendezVous(rdv);
    setShowForm(true);
  };

  const handleDelete = (id: string) => {
    if (confirm(t('appointments.confirm_delete'))) {
      deleteRendezVous(id);
      loadRendezVous();
    }
  };

  const handleNew = () => {
    setSelectedRendezVous(undefined);
    setShowForm(true);
  };

  const clients = getClients();
  const services = getServices();
  const workers = getWorkers();

  const filteredRendezVous = rendezVous
    .filter(rdv => {
      if (filterStatut !== 'tous' && rdv.statut !== filterStatut) return false;
      
      const client = clients.find(c => c.id === rdv.clientId);
      const service = services.find(s => s.id === rdv.serviceId);
      const worker = workers.find(w => w.id === rdv.stylisteId);
      
      const searchText = `${client?.nomComplet || ''} ${service?.nom || ''} ${worker?.nomComplet || ''}`.toLowerCase();
      return searchText.includes(searchTerm.toLowerCase());
    })
    .sort((a, b) => {
      const dateA = new Date(`${a.date}T${a.heure}`);
      const dateB = new Date(`${b.date}T${b.heure}`);
      return dateB.getTime() - dateA.getTime();
    });

  return (
    <Layout>
      <div className="px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100">{t('navigation.appointments')}</h1>
          <button
            onClick={handleNew}
            className="inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-primary-600 hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500 transition-all hover:scale-105"
          >
            <Plus className="w-5 h-5 mr-2" />
            {t('appointments.new')}
          </button>
        </div>

        {/* Intégration calendrier */}
        <div className="mb-6">
          <CalendarIntegration />
        </div>

        {/* Filtres */}
        <div className="mb-6 space-y-4 sm:space-y-0 sm:flex sm:space-x-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
            <input
              type="text"
              placeholder={t('common.search')}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500"
            />
          </div>
          <select
            value={filterStatut}
            onChange={(e) => setFilterStatut(e.target.value)}
            className="px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500"
          >
            <option value="tous">{t('appointments.all_statuses')}</option>
            <option value="planifie">{t('appointments.status.planned')}</option>
            <option value="confirme">{t('appointments.status.confirmed')}</option>
            <option value="en_cours">{t('appointments.status.in_progress')}</option>
            <option value="termine">{t('appointments.status.completed')}</option>
            <option value="annule">{t('appointments.status.cancelled')}</option>
          </select>
        </div>

        {/* Liste des rendez-vous */}
        {filteredRendezVous.length === 0 ? (
          <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-8 text-center transition-all">
            <Calendar className="w-12 h-12 text-gray-400 dark:text-gray-500 mx-auto mb-4" />
            <p className="text-gray-500 dark:text-gray-400">
              {searchTerm || filterStatut !== 'tous' ? t('appointments.no_results') : t('appointments.none')}
            </p>
          </div>
        ) : (
          <div className="bg-white dark:bg-gray-800 shadow overflow-hidden sm:rounded-md transition-all">
            <ul className="divide-y divide-gray-200 dark:divide-gray-700">
              {filteredRendezVous.map((rdv) => {
                const client = clients.find(c => c.id === rdv.clientId);
                const service = services.find(s => s.id === rdv.serviceId);
                const worker = workers.find(w => w.id === rdv.stylisteId);

                return (
                  <li key={rdv.id} className="px-6 py-4 hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors">
                    <div className="flex items-center justify-between">
                      <div className="flex-1">
                        <div className="flex items-center space-x-4">
                          <div className="flex-shrink-0">
                            <Calendar className="w-8 h-8 text-primary-500" />
                          </div>
                          <div className="flex-1">
                            <div className="flex items-center space-x-3">
                              <p className="text-lg font-medium text-gray-900 dark:text-gray-100">
                                {client ? client.nomComplet : t('appointments.unknown_client')}
                              </p>
                              <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(rdv.statut)}`}>
                                {t(`appointments.status.${rdv.statut}`)}
                              </span>
                              {rdv.paye && (
                                <span className="px-2 py-1 rounded-full text-xs font-medium bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300">
                                  {t('appointments.paid')}
                                </span>
                              )}
                            </div>
                            <div className="mt-2 flex items-center text-sm text-gray-500 dark:text-gray-400 space-x-4">
                              <span>📅 {formatDate(rdv.date)} {t('appointments.at')} {rdv.heure}</span>
                              <span>✂️ {service?.nom || t('appointments.unknown_service')}</span>
                              <span>👤 {worker ? worker.nomComplet : t('appointments.unknown_worker')}</span>
                              {rdv.prix && <span>💰 {formatCurrency(rdv.prix)}</span>}
                            </div>
                            {rdv.notes && (
                              <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">{rdv.notes}</p>
                            )}
                          </div>
                        </div>
                      </div>
                      <div className="flex space-x-2">
                        <button
                          onClick={() => handleEdit(rdv)}
                          className="p-2 text-primary-600 dark:text-primary-400 hover:text-primary-800 dark:hover:text-primary-300 hover:bg-primary-50 dark:hover:bg-primary-900/20 rounded-md transition-all"
                          title={t('common.edit')}
                        >
                          <Edit className="w-5 h-5" />
                        </button>
                        <button
                          onClick={() => handleDelete(rdv.id)}
                          className="p-2 text-red-600 dark:text-red-400 hover:text-red-800 dark:hover:text-red-300 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-md transition-all"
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
          <RendezVousForm
            rendezVous={selectedRendezVous}
            onClose={() => {
              setShowForm(false);
              setSelectedRendezVous(undefined);
            }}
            onSave={loadRendezVous}
          />
        )}
      </div>
    </Layout>
  );
}

