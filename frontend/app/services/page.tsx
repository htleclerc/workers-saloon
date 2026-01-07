'use client';

import { useEffect, useState } from 'react';
import Layout from '@/components/Layout';
import ServiceForm from '@/components/ServiceForm';
import { getServices, deleteService } from '@/lib/storage';
import { Service } from '@/types';
import { Plus, Edit, Trash2, Search, Scissors } from 'lucide-react';
import { formatCurrency } from '@/lib/utils';

export default function ServicesPage() {
  const [services, setServices] = useState<Service[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [selectedService, setSelectedService] = useState<Service | undefined>();
  const [searchTerm, setSearchTerm] = useState('');
  const [filterCategorie, setFilterCategorie] = useState<string>('toutes');

  useEffect(() => {
    loadServices();
  }, []);

  const loadServices = () => {
    setServices(getServices());
  };

  const handleEdit = (service: Service) => {
    setSelectedService(service);
    setShowForm(true);
  };

  const handleDelete = (id: string) => {
    if (confirm('Êtes-vous sûr de vouloir supprimer ce service ?')) {
      deleteService(id);
      loadServices();
    }
  };

  const handleNew = () => {
    setSelectedService(undefined);
    setShowForm(true);
  };

  const categories = Array.from(new Set(services.map(s => s.categorie)));

  const filteredServices = services.filter(service => {
    if (filterCategorie !== 'toutes' && service.categorie !== filterCategorie) return false;
    return service.nom.toLowerCase().includes(searchTerm.toLowerCase()) ||
           service.description?.toLowerCase().includes(searchTerm.toLowerCase());
  });

  return (
    <Layout>
      <div className="px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-3xl font-bold text-gray-900">Services</h1>
          <button
            onClick={handleNew}
            className="inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-primary-600 hover:bg-primary-700"
          >
            <Plus className="w-5 h-5 mr-2" />
            Nouveau service
          </button>
        </div>

        {/* Filtres */}
        <div className="mb-6 space-y-4 sm:space-y-0 sm:flex sm:space-x-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
            <input
              type="text"
              placeholder="Rechercher un service..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500"
            />
          </div>
          <select
            value={filterCategorie}
            onChange={(e) => setFilterCategorie(e.target.value)}
            className="px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500"
          >
            <option value="toutes">Toutes les catégories</option>
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        {/* Liste des services */}
        {filteredServices.length === 0 ? (
          <div className="bg-white shadow rounded-lg p-8 text-center">
            <Scissors className="w-12 h-12 text-gray-400 mx-auto mb-4" />
            <p className="text-gray-500">
              {searchTerm || filterCategorie !== 'toutes' ? 'Aucun service trouvé' : 'Aucun service enregistré'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredServices.map((service) => (
              <div
                key={service.id}
                className="bg-white shadow rounded-lg p-6 hover:shadow-lg transition-shadow"
              >
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900">{service.nom}</h3>
                    <span className="inline-block mt-1 px-2 py-1 text-xs font-medium bg-primary-100 text-primary-800 rounded">
                      {service.categorie}
                    </span>
                  </div>
                  <div className="flex space-x-2">
                    <button
                      onClick={() => handleEdit(service)}
                      className="p-1 text-primary-600 hover:text-primary-800"
                      title="Modifier"
                    >
                      <Edit className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDelete(service.id)}
                      className="p-1 text-red-600 hover:text-red-800"
                      title="Supprimer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
                {service.description && (
                  <p className="text-sm text-gray-600 mb-4">{service.description}</p>
                )}
                <div className="flex justify-between items-center text-sm">
                  <span className="text-gray-500">⏱️ {service.duree} min</span>
                  <span className="text-lg font-semibold text-gray-900">
                    {formatCurrency(service.prix)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}

        {showForm && (
          <ServiceForm
            service={selectedService}
            onClose={() => {
              setShowForm(false);
              setSelectedService(undefined);
            }}
            onSave={loadServices}
          />
        )}
      </div>
    </Layout>
  );
}

