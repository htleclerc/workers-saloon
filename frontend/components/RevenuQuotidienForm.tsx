'use client';

import { useState, useEffect } from 'react';
import { RevenuQuotidien, Worker, Client } from '@/types';
import { generateId, getCurrentCurrency } from '@/lib/utils';
import { saveRevenuQuotidien, getWorkers, getClients, saveClient } from '@/lib/storage';
import { getWeekName, calculateSalairesMultiplesWorkers } from '@/lib/calculations';
import { getSession } from '@/lib/auth';
import { createNotification } from '@/lib/notifications';
import { useTranslation } from '@/lib/i18n';
import { X, UserPlus, Search, CheckSquare, Square } from 'lucide-react';
import { StatutPrestation } from '@/types';

interface RevenuQuotidienFormProps {
  revenu?: RevenuQuotidien;
  onClose: () => void;
  onSave: () => void;
  autoSelectCurrentWorker?: boolean; // Pour pré-sélectionner le worker connecté
}

export default function RevenuQuotidienForm({ revenu, onClose, onSave, autoSelectCurrentWorker = false }: RevenuQuotidienFormProps) {
  const { t } = useTranslation();
  const [workers, setWorkers] = useState<Worker[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [clientSearch, setClientSearch] = useState('');
  const [isNewClient, setIsNewClient] = useState(false);
  const [showClientForm, setShowClientForm] = useState(false);
  const [newClientData, setNewClientData] = useState({ nomComplet: '', telephone: '' });
  const [workerSearch, setWorkerSearch] = useState('');
  const [formData, setFormData] = useState<Omit<RevenuQuotidien, 'id' | 'salaire' | 'semaine' | 'salairesWorkers'>>({
    date: new Date().toISOString().split('T')[0],
    client: '',
    prix: 0,
    workerIds: [],
    notes: '',
  });

  useEffect(() => {
    const session = getSession();
    if (!session) return;
    
    // Filtrer uniquement les workers actifs du salon actuel
    const activeWorkers = getWorkers().filter(w => 
      w.actif && w.tenantId === session.user.currentTenantId
    );
    setWorkers(activeWorkers);
    setClients(getClients());
    
    // Pré-sélectionner le worker connecté si demandé et si pas de revenu existant
    if (autoSelectCurrentWorker && !revenu) {
      const workerId = session?.user.workerId || (session?.user as any).braiderId; // Support migration
      if (workerId && activeWorkers.some(w => w.id === workerId)) {
        setFormData(prev => ({
          ...prev,
          workerIds: [workerId]
        }));
      }
    }
  }, [autoSelectCurrentWorker, revenu]);

  useEffect(() => {
    if (revenu) {
      // Migration depuis l'ancien format
      const workerIds = revenu.workerIds || 
                       revenu.braiderIds || 
                       (revenu.workerId ? [revenu.workerId] : []) ||
                       (revenu.braiderId ? [revenu.braiderId] : []);
      setFormData({
        date: revenu.date.split('T')[0],
        client: revenu.client,
        prix: revenu.prix,
        workerIds,
        notes: revenu.notes || '',
      });
    }
  }, [revenu]);

  const handleWorkerToggle = (workerId: string) => {
    setFormData(prev => {
      const currentIds = prev.workerIds || [];
      const newIds = currentIds.includes(workerId)
        ? currentIds.filter(id => id !== workerId)
        : [...currentIds, workerId];
      return { ...prev, workerIds: newIds };
    });
  };

  const filteredWorkers = workers.filter(worker =>
    `${worker.nomComplet} ${worker.telephone || ''} ${worker.email || ''}`
      .toLowerCase()
      .includes(workerSearch.toLowerCase())
  );

  const handleSelectAllWorkers = () => {
    setFormData(prev => ({
      ...prev,
      workerIds: filteredWorkers.map(w => w.id)
    }));
  };

  const handleDeselectAllWorkers = () => {
    setFormData(prev => ({
      ...prev,
      workerIds: (prev.workerIds || []).filter(id => !filteredWorkers.some(w => w.id === id))
    }));
  };

  const allFilteredSelected = filteredWorkers.length > 0 && filteredWorkers.every(w => formData.workerIds?.includes(w.id));
  const someFilteredSelected = filteredWorkers.some(w => formData.workerIds?.includes(w.id));

  const filteredClients = clients.filter(client =>
    `${client.nomComplet} ${client.telephone || ''}`.toLowerCase().includes(clientSearch.toLowerCase())
  );

  const handleClientSelect = (client: Client) => {
    setFormData({ ...formData, client: client.nomComplet });
    setClientSearch('');
    setIsNewClient(false);
  };

  const handleCreateNewClient = () => {
    if (!newClientData.nomComplet) {
      alert('Veuillez remplir le nom complet (obligatoire)');
      return;
    }
    const newClient: Client = {
      id: generateId(),
      nomComplet: newClientData.nomComplet,
      telephone: newClientData.telephone || undefined,
      dateCreation: new Date().toISOString(),
    };
    saveClient(newClient);
    setClients([...clients, newClient]);
    setFormData({ ...formData, client: newClient.nomComplet });
    setNewClientData({ nomComplet: '', telephone: '' });
    setShowClientForm(false);
    setIsNewClient(false);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.workerIds || formData.workerIds.length === 0) {
      alert(`Veuillez sélectionner au moins un ${t('common.worker').toLowerCase()}`);
      return;
    }

    const date = new Date(formData.date);
    const semaine = getWeekName(date, t('week.week'));
    const salairesWorkers = calculateSalairesMultiplesWorkers(
      formData.prix,
      formData.workerIds,
      workers
    );

    const session = getSession();
    const isWorker = session?.user.role === 'user' && (session.user.workerId || (session.user as any).braiderId);
    
    // Migration: convertir workerIds en format compatible
    const revenuToSave: RevenuQuotidien = {
      id: revenu?.id || generateId(),
      ...formData,
      date: date.toISOString(),
      semaine,
      workerIds: formData.workerIds,
      salairesWorkers,
      // Migration: garder aussi salairesBraiders pour compatibilité
      salairesBraiders: salairesWorkers.map(sw => ({
        braiderId: sw.workerId, // Migration
        montantBrut: sw.montantBrut,
        salaire: sw.salaire,
      })) as any,
      // Calculer le salaire total pour compatibilité
      salaire: salairesWorkers.reduce((sum, s) => sum + s.salaire, 0),
      // Gestion du statut : 'en_attente' pour les workers, 'validee' pour les admins/owners
      status: isWorker ? 'en_attente' : (revenu?.status === 'pending' ? 'en_attente' : 
                                         revenu?.status === 'validated' ? 'validee' :
                                         revenu?.status === 'rejected' ? 'rejetee' :
                                         revenu?.status || 'validee'),
      createdBy: session?.user.id,
      // Si c'est une modification par un admin/owner, garder les infos de validation existantes
      validatedBy: revenu?.validatedBy,
      validatedAt: revenu?.validatedAt,
    };

    saveRevenuQuotidien(revenuToSave);
    
    // Créer une notification si c'est un worker qui crée une nouvelle prestation
    if (isWorker && !revenu && revenuToSave.status === 'en_attente') {
      // Trouver le(s) nom(s) du(des) worker(s)
      let workerName = t('common.unknown');
      if (formData.workerIds && formData.workerIds.length > 0) {
        const workerNames = formData.workerIds
          .map(id => {
            const worker = workers.find(w => w.id === id);
            return worker ? worker.nomComplet : null;
          })
          .filter(name => name !== null);
        
        if (workerNames.length > 0) {
          workerName = workerNames.length === 1 
            ? workerNames[0] 
            : `${workerNames[0]} et ${workerNames.length - 1} autre${workerNames.length > 2 ? 's' : ''}`;
        }
      } else {
        const workerId = session.user.workerId || (session.user as any).braiderId;
        if (workerId) {
          const worker = workers.find(w => w.id === workerId);
          workerName = worker ? worker.nomComplet : t('common.unknown');
        }
      }
      
      try {
        createNotification({
          type: 'prestation_pending',
          revenuId: revenuToSave.id,
          workerName,
          clientName: formData.client,
          prix: formData.prix,
        });
      } catch (error) {
        console.error('Erreur lors de la création de la notification:', error);
      }
    }
    
    onSave();
    onClose();
  };

  // Calculer les prévisualisations des salaires
  const salairesPreview = formData.prix > 0 && formData.workerIds && formData.workerIds.length > 0
    ? calculateSalairesMultiplesWorkers(formData.prix, formData.workerIds, workers)
    : [];
  const montantBrutParWorker = formData.prix > 0 && formData.workerIds && formData.workerIds.length > 0
    ? formData.prix / formData.workerIds.length
    : 0;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 dark:bg-opacity-70 flex items-center justify-center z-50 p-4 overflow-y-auto">
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-md w-full mx-auto my-auto">
        <div className="flex justify-between items-center p-6 border-b border-gray-200 dark:border-gray-700">
          <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100">
            {revenu ? t('common.edit') + ' ' + t('common.revenue') : t('common.add') + ' ' + t('common.revenue')}
          </h2>
          <button
            onClick={onClose}
            className="text-gray-400 dark:text-gray-500 hover:text-gray-600 dark:hover:text-gray-300"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Date *
            </label>
            <input
              type="date"
              required
              value={formData.date}
              onChange={(e) => setFormData({ ...formData, date: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              {t('common.client')} *
            </label>
            <div className="space-y-2">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                <input
                  type="text"
                  required
                  value={isNewClient ? '' : formData.client}
                  onChange={(e) => {
                    if (!isNewClient) {
                      setFormData({ ...formData, client: e.target.value });
                      setClientSearch(e.target.value);
                    }
                  }}
                  onFocus={() => setClientSearch(formData.client)}
                  placeholder={`${t('common.search')} ${t('common.client').toLowerCase()}...`}
                  className="w-full pl-10 pr-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100"
                />
              </div>
              {!isNewClient && clientSearch && filteredClients.length > 0 && (
                <div className="relative z-10">
                  <div className="absolute mt-1 w-full bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-md shadow-lg max-h-48 overflow-y-auto">
                    {filteredClients.map((client) => (
                    <button
                      key={client.id}
                      type="button"
                      onClick={() => handleClientSelect(client)}
                      className="w-full text-left px-4 py-2 hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-900 dark:text-gray-100 transition-colors"
                    >
                      <div className="font-medium">{client.nomComplet}</div>
                      {client.telephone && <div className="text-sm text-gray-500 dark:text-gray-400">{client.telephone}</div>}
                    </button>
                    ))}
                  </div>
                </div>
              )}
              <label className="flex items-center space-x-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isNewClient}
                  onChange={(e) => {
                    setIsNewClient(e.target.checked);
                    setShowClientForm(e.target.checked);
                    if (e.target.checked) {
                      setFormData({ ...formData, client: '' });
                      setClientSearch('');
                    } else {
                      setNewClientData({ nomComplet: '', telephone: '' });
                    }
                  }}
                  className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
                />
                <span className="text-sm text-gray-700 dark:text-gray-300 flex items-center">
                  <UserPlus className="w-4 h-4 mr-1" />
                  {t('common.add')} {t('common.client')}
                </span>
              </label>
              {isNewClient && showClientForm && (
                <div className="bg-gray-50 dark:bg-gray-700/50 p-4 rounded-md space-y-3 border border-gray-200 dark:border-gray-600">
                  <div>
                    <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Nom complet *
                    </label>
                    <input
                      type="text"
                      required
                      value={newClientData.nomComplet}
                      onChange={(e) => setNewClientData({ ...newClientData, nomComplet: e.target.value })}
                      className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500 bg-white dark:bg-gray-800"
                      placeholder="Nom complet du client"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Téléphone
                    </label>
                    <input
                      type="tel"
                      value={newClientData.telephone}
                      onChange={(e) => setNewClientData({ ...newClientData, telephone: e.target.value })}
                      className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500 bg-white dark:bg-gray-800"
                      placeholder="Téléphone (optionnel)"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={handleCreateNewClient}
                    className="w-full px-3 py-2 text-sm bg-primary-600 text-white rounded-md hover:bg-primary-700 transition-colors"
                  >
                    {t('common.save')} {t('common.client')} {t('common.and')} continuer
                  </button>
                </div>
              )}
            </div>
          </div>
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                {t('navigation.workers')} * ({t('common.filter')})
              </label>
              {workers.length > 0 && (
                <div className="flex items-center space-x-2">
                  {filteredWorkers.length > 0 && (
                    <>
                      <button
                        type="button"
                        onClick={allFilteredSelected ? handleDeselectAllWorkers : handleSelectAllWorkers}
                        className="text-xs text-primary-600 dark:text-primary-400 hover:text-primary-800 dark:hover:text-primary-300 flex items-center space-x-1"
                      >
                        {allFilteredSelected ? (
                          <>
                            <Square className="w-3 h-3" />
                            <span>Tout désélectionner</span>
                          </>
                        ) : (
                          <>
                            <CheckSquare className="w-3 h-3" />
                            <span>Tout sélectionner</span>
                          </>
                        )}
                      </button>
                    </>
                  )}
                  <span className="text-xs text-gray-500 dark:text-gray-400">
                    {formData.workerIds?.length || 0} / {workers.length} sélectionné{formData.workerIds && formData.workerIds.length > 1 ? 's' : ''}
                  </span>
                </div>
              )}
            </div>
            
            {/* Barre de recherche pour les workers */}
            {workers.length > 5 && (
              <div className="mb-3 relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                <input
                  type="text"
                  placeholder={`${t('common.search')} ${t('common.worker').toLowerCase()}...`}
                  value={workerSearch}
                  onChange={(e) => setWorkerSearch(e.target.value)}
                  className="w-full pl-10 pr-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100"
                />
                {workerSearch && (
                  <button
                    type="button"
                    onClick={() => setWorkerSearch('')}
                    className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>
            )}

            <div className="border border-gray-300 dark:border-gray-600 rounded-md p-3 max-h-64 overflow-y-auto bg-white dark:bg-gray-800">
              {workers.length === 0 ? (
                <p className="text-sm text-gray-500 dark:text-gray-400">Aucun {t('common.worker').toLowerCase()} {t('common.active')} disponible</p>
              ) : filteredWorkers.length === 0 ? (
                <p className="text-sm text-gray-500 dark:text-gray-400">Aucun {t('common.worker').toLowerCase()} trouvé avec &quot;{workerSearch}&quot;</p>
              ) : (
                <div className="space-y-2">
                  {filteredWorkers.map((worker) => {
                    const isSelected = formData.workerIds?.includes(worker.id) || false;
                    return (
                      <label
                        key={worker.id}
                        className={`flex items-center p-2 rounded-md cursor-pointer transition-colors ${
                          isSelected
                            ? 'bg-primary-50 dark:bg-primary-900/20 border-2 border-primary-500 dark:border-primary-400'
                            : 'bg-gray-50 dark:bg-gray-700/50 border-2 border-transparent hover:bg-gray-100 dark:hover:bg-gray-700'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => handleWorkerToggle(worker.id)}
                          className="h-4 w-4 text-primary-600 dark:text-primary-400 focus:ring-primary-500 dark:focus:ring-primary-400 border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-800"
                        />
                        <div className="ml-3 flex-1 min-w-0">
                          <p className="text-sm font-medium text-gray-900 dark:text-gray-100 truncate">
                            {worker.nomComplet}
                          </p>
                          <div className="flex items-center space-x-2 mt-0.5">
                            <p className="text-xs text-gray-500 dark:text-gray-400">
                              Partage: {(worker.sharingKey * 100).toFixed(0)}%
                            </p>
                            {!worker.actif && (
                              <span className="text-xs text-red-500 dark:text-red-400">({t('common.inactive')})</span>
                            )}
                          </div>
                        </div>
                      </label>
                    );
                  })}
                </div>
              )}
            </div>
            {formData.workerIds && formData.workerIds.length > 0 && (
              <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">
                {formData.workerIds.length} {t('common.worker')}{formData.workerIds.length > 1 ? 's' : ''} sélectionné{formData.workerIds.length > 1 ? 's' : ''}
              </p>
            )}
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Prix brut * ({getCurrentCurrency()})
            </label>
            <input
              type="number"
              required
              min="0"
              step="0.01"
              value={formData.prix}
              onChange={(e) => setFormData({ ...formData, prix: parseFloat(e.target.value) || 0 })}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500"
            />
          </div>
          {formData.prix > 0 && salairesPreview.length > 0 && (
            <div className="bg-primary-50 dark:bg-primary-900/20 p-3 rounded-md space-y-2">
              <p className="text-sm font-medium text-gray-900 dark:text-gray-100 mb-2">
                Calcul des {t('common.salaries').toLowerCase()} :
              </p>
              <div className="space-y-1">
                <p className="text-xs text-gray-600 dark:text-gray-400">
                  Montant brut total: <span className="font-semibold">{formData.prix.toFixed(2)} €</span>
                </p>
                <p className="text-xs text-gray-600 dark:text-gray-400">
                  Montant brut par {t('common.worker').toLowerCase()}: <span className="font-semibold">{montantBrutParWorker.toFixed(2)} €</span>
                  {' '}({formData.prix.toFixed(2)} € ÷ {formData.workerIds?.length || 0})
                </p>
              </div>
              <div className="mt-2 pt-2 border-t border-primary-200 dark:border-primary-800">
                {salairesPreview.map((salaire) => {
                  const worker = workers.find(w => w.id === salaire.workerId);
                  return (
                    <div key={salaire.workerId} className="flex justify-between items-center text-sm mb-1">
                      <span className="text-gray-700 dark:text-gray-300">
                        {worker?.nomComplet || t('common.unknown')}:
                      </span>
                      <span className="text-primary-700 dark:text-primary-400 font-semibold">
                        {salaire.salaire.toFixed(2)} €
                      </span>
                    </div>
                  );
                })}
                <div className="flex justify-between items-center text-sm font-semibold mt-2 pt-2 border-t border-primary-300 dark:border-primary-700">
                  <span className="text-gray-900 dark:text-gray-100">Total {t('common.salaries').toLowerCase()}:</span>
                  <span className="text-primary-800 dark:text-primary-300">
                    {salairesPreview.reduce((sum, s) => sum + s.salaire, 0).toFixed(2)} €
                  </span>
                </div>
              </div>
            </div>
          )}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Notes
            </label>
            <textarea
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              rows={3}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500"
            />
          </div>
          <div className="flex justify-end space-x-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-gray-700 dark:text-gray-300 bg-gray-100 dark:bg-gray-700 rounded-md hover:bg-gray-200 dark:hover:bg-gray-600"
            >
              {t('common.cancel')}
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-white bg-primary-600 dark:bg-primary-500 rounded-md hover:bg-primary-700 dark:hover:bg-primary-600"
            >
              {t('common.save')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

