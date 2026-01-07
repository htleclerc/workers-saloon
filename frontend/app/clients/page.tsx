'use client';

import { useEffect, useState } from 'react';
import Layout from '@/components/Layout';
import ClientForm from '@/components/ClientForm';
import { getClients, deleteClient } from '@/lib/storage';
import { Client } from '@/types';
import { useTranslation } from '@/lib/i18n';
import { Plus, Edit, Trash2, Search } from 'lucide-react';
import { formatDate } from '@/lib/utils';

export default function ClientsPage() {
  const { t } = useTranslation();
  const [clients, setClients] = useState<Client[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [selectedClient, setSelectedClient] = useState<Client | undefined>();
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    loadClients();
  }, []);

  const loadClients = () => {
    setClients(getClients());
  };

  const handleEdit = (client: Client) => {
    setSelectedClient(client);
    setShowForm(true);
  };

  const handleDelete = (id: string) => {
    if (confirm(t('clients.confirm_delete'))) {
      deleteClient(id);
      loadClients();
    }
  };

  const handleNew = () => {
    setSelectedClient(undefined);
    setShowForm(true);
  };

  const filteredClients = clients.filter(client =>
    `${client.nomComplet} ${client.telephone || ''} ${client.email || ''}`
      .toLowerCase()
      .includes(searchTerm.toLowerCase())
  );

  return (
    <Layout>
      <div className="px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100">{t('navigation.clients')}</h1>
          <button
            onClick={handleNew}
            className="inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-primary-600 hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500 transition-all hover:scale-105"
          >
            <Plus className="w-5 h-5 mr-2" />
            {t('clients.new')}
          </button>
        </div>

        {/* Barre de recherche */}
        <div className="mb-6">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
            <input
              type="text"
              placeholder={t('clients.search_placeholder')}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100"
            />
          </div>
        </div>

        {/* Liste des clients */}
        {filteredClients.length === 0 ? (
          <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-8 text-center transition-all">
            <p className="text-gray-500 dark:text-gray-400">
              {searchTerm ? t('clients.no_results') : t('clients.none')}
            </p>
          </div>
        ) : (
          <div className="bg-white dark:bg-gray-800 shadow overflow-hidden sm:rounded-md transition-all">
            <ul className="divide-y divide-gray-200 dark:divide-gray-700">
              {filteredClients.map((client) => (
                <li key={client.id} className="px-6 py-4 hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors">
                  <div className="flex items-center justify-between">
                    <div className="flex-1">
                      <div className="flex items-center">
                        <p className="text-lg font-medium text-gray-900 dark:text-gray-100">
                          {client.nomComplet}
                        </p>
                      </div>
                      <div className="mt-2 flex items-center text-sm text-gray-500 dark:text-gray-400 space-x-4">
                        {client.telephone && <span>📞 {client.telephone}</span>}
                        {client.email && <span>✉️ {client.email}</span>}
                        <span>📅 {t('clients.added_on')} {formatDate(client.dateCreation)}</span>
                      </div>
                      {client.notes && (
                        <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">{client.notes}</p>
                      )}
                    </div>
                    <div className="flex space-x-2">
                        <button
                          onClick={() => handleEdit(client)}
                          className="p-2 text-primary-600 dark:text-primary-400 hover:text-primary-800 dark:hover:text-primary-300 hover:bg-primary-50 dark:hover:bg-primary-900/20 rounded-md transition-all"
                          title={t('common.edit')}
                        >
                          <Edit className="w-5 h-5" />
                        </button>
                        <button
                          onClick={() => handleDelete(client.id)}
                          className="p-2 text-red-600 dark:text-red-400 hover:text-red-800 dark:hover:text-red-300 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-md transition-all"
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
          <ClientForm
            client={selectedClient}
            onClose={() => {
              setShowForm(false);
              setSelectedClient(undefined);
            }}
            onSave={loadClients}
          />
        )}
      </div>
    </Layout>
  );
}

