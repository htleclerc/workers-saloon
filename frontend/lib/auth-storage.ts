// Adapter le système de storage pour supporter le multi-tenant
// Toutes les données sont maintenant scoped par tenantId

import { Client, Worker, Service, RendezVous, Paiement, RevenuQuotidien, Depense, User } from '@/types';
import { getSession } from './auth';

const getTenantStorageKey = (key: string, tenantId: string): string => {
  return `${key}_${tenantId}`;
};

// Helper pour obtenir le tenantId de la session actuelle
const getCurrentTenantId = (): string | null => {
  const session = getSession();
  return session?.user.currentTenantId || null;
};

// Clients
export const getClients = (tenantId?: string): Client[] => {
  if (typeof window === 'undefined') return [];
  const currentTenantId = tenantId || getCurrentTenantId();
  if (!currentTenantId) return [];
  
  const data = localStorage.getItem(getTenantStorageKey('saloon_clients', currentTenantId));
  return data ? JSON.parse(data) : [];
};

export const saveClient = (client: Client, tenantId?: string): void => {
  const currentTenantId = tenantId || getCurrentTenantId();
  if (!currentTenantId) return;
  
  const clients = getClients(currentTenantId);
  const index = clients.findIndex(c => c.id === client.id);
  if (index >= 0) {
    clients[index] = client;
  } else {
    clients.push(client);
  }
  localStorage.setItem(getTenantStorageKey('saloon_clients', currentTenantId), JSON.stringify(clients));
};

export const deleteClient = (id: string, tenantId?: string): void => {
  const currentTenantId = tenantId || getCurrentTenantId();
  if (!currentTenantId) return;
  
  const clients = getClients(currentTenantId).filter(c => c.id !== id);
  localStorage.setItem(getTenantStorageKey('saloon_clients', currentTenantId), JSON.stringify(clients));
};

// Workers
export const getWorkers = (tenantId?: string): Worker[] => {
  if (typeof window === 'undefined') return [];
  const currentTenantId = tenantId || getCurrentTenantId();
  if (!currentTenantId) return [];
  
  // Support migration: vérifier d'abord 'saloon_workers', puis l'ancien format pour compatibilité
  const workersKey = getTenantStorageKey('saloon_workers', currentTenantId);
  const oldWorkersKey = 'saloon_workers'; // Ancien format sans tenant
  
  let data = localStorage.getItem(workersKey);
  if (!data) {
    // Migration depuis l'ancien format
    const oldData = localStorage.getItem(oldWorkersKey);
    if (oldData) {
      try {
        const oldWorkers = JSON.parse(oldData);
        const migratedWorkers = oldWorkers.map((b: any) => ({
          ...b,
          // Pas besoin de renommer les champs, ils sont déjà compatibles
        }));
        localStorage.setItem(workersKey, JSON.stringify(migratedWorkers));
        // Ne pas supprimer l'ancien pour permettre rollback si nécessaire
        data = localStorage.getItem(workersKey);
      } catch (e) {
        console.error('Erreur lors de la migration des workers:', e);
      }
    }
  }
  
  return data ? JSON.parse(data) : [];
};

export const saveWorker = (worker: Worker, tenantId?: string): void => {
  const currentTenantId = tenantId || getCurrentTenantId();
  if (!currentTenantId) return;
  
  // S'assurer que le worker a le bon tenantId
  const workerToSave: Worker = {
    ...worker,
    tenantId: currentTenantId,
  };
  
  const workers = getWorkers(currentTenantId);
  const index = workers.findIndex(w => w.id === workerToSave.id);
  if (index >= 0) {
    workers[index] = workerToSave;
  } else {
    workers.push(workerToSave);
  }
  localStorage.setItem(getTenantStorageKey('saloon_workers', currentTenantId), JSON.stringify(workers));
};

export const deleteWorker = (id: string, tenantId?: string): void => {
  const currentTenantId = tenantId || getCurrentTenantId();
  if (!currentTenantId) return;
  
  // Supprimer les utilisateurs associés à ce worker
  if (typeof window !== 'undefined') {
    const { getUsers, deleteUser } = require('./auth');
    const users: User[] = getUsers();
    const usersToDelete = users.filter((u: User) => u.workerId === id);
    usersToDelete.forEach((user: User) => {
      deleteUser(user.id);
    });
  }
  
  const workers = getWorkers(currentTenantId).filter(w => w.id !== id);
  localStorage.setItem(getTenantStorageKey('saloon_workers', currentTenantId), JSON.stringify(workers));
};

// Stylistes (alias pour compatibilité - déprécié)
export const getStylistes = (tenantId?: string): Worker[] => {
  return getWorkers(tenantId);
};

export const saveStyliste = (styliste: Worker, tenantId?: string): void => {
  saveWorker(styliste, tenantId);
};

export const deleteStyliste = (id: string, tenantId?: string): void => {
  deleteWorker(id, tenantId);
};

// Services
export const getServices = (tenantId?: string): Service[] => {
  if (typeof window === 'undefined') return [];
  const currentTenantId = tenantId || getCurrentTenantId();
  if (!currentTenantId) return [];
  
  const data = localStorage.getItem(getTenantStorageKey('saloon_services', currentTenantId));
  return data ? JSON.parse(data) : [];
};

export const saveService = (service: Service, tenantId?: string): void => {
  const currentTenantId = tenantId || getCurrentTenantId();
  if (!currentTenantId) return;
  
  const services = getServices(currentTenantId);
  const index = services.findIndex(s => s.id === service.id);
  if (index >= 0) {
    services[index] = service;
  } else {
    services.push(service);
  }
  localStorage.setItem(getTenantStorageKey('saloon_services', currentTenantId), JSON.stringify(services));
};

export const deleteService = (id: string, tenantId?: string): void => {
  const currentTenantId = tenantId || getCurrentTenantId();
  if (!currentTenantId) return;
  
  const services = getServices(currentTenantId).filter(s => s.id !== id);
  localStorage.setItem(getTenantStorageKey('saloon_services', currentTenantId), JSON.stringify(services));
};

// Rendez-vous
export const getRendezVous = (tenantId?: string): RendezVous[] => {
  if (typeof window === 'undefined') return [];
  const currentTenantId = tenantId || getCurrentTenantId();
  if (!currentTenantId) return [];
  
  const data = localStorage.getItem(getTenantStorageKey('saloon_rendez_vous', currentTenantId));
  return data ? JSON.parse(data) : [];
};

export const saveRendezVous = (rendezVous: RendezVous, tenantId?: string): void => {
  const currentTenantId = tenantId || getCurrentTenantId();
  if (!currentTenantId) return;
  
  const rendezVousList = getRendezVous(currentTenantId);
  const index = rendezVousList.findIndex(r => r.id === rendezVous.id);
  if (index >= 0) {
    rendezVousList[index] = rendezVous;
  } else {
    rendezVousList.push(rendezVous);
  }
  localStorage.setItem(getTenantStorageKey('saloon_rendez_vous', currentTenantId), JSON.stringify(rendezVousList));
};

export const deleteRendezVous = (id: string, tenantId?: string): void => {
  const currentTenantId = tenantId || getCurrentTenantId();
  if (!currentTenantId) return;
  
  const rendezVousList = getRendezVous(currentTenantId).filter(r => r.id !== id);
  localStorage.setItem(getTenantStorageKey('saloon_rendez_vous', currentTenantId), JSON.stringify(rendezVousList));
};

// Paiements
export const getPaiements = (tenantId?: string): Paiement[] => {
  if (typeof window === 'undefined') return [];
  const currentTenantId = tenantId || getCurrentTenantId();
  if (!currentTenantId) return [];
  
  const data = localStorage.getItem(getTenantStorageKey('saloon_paiements', currentTenantId));
  return data ? JSON.parse(data) : [];
};

export const savePaiement = (paiement: Paiement, tenantId?: string): void => {
  const currentTenantId = tenantId || getCurrentTenantId();
  if (!currentTenantId) return;
  
  const paiements = getPaiements(currentTenantId);
  paiements.push(paiement);
  localStorage.setItem(getTenantStorageKey('saloon_paiements', currentTenantId), JSON.stringify(paiements));
};

// Revenus quotidiens
export const getRevenusQuotidiens = (tenantId?: string): RevenuQuotidien[] => {
  if (typeof window === 'undefined') return [];
  const currentTenantId = tenantId || getCurrentTenantId();
  if (!currentTenantId) return [];
  
  const data = localStorage.getItem(getTenantStorageKey('saloon_revenus_quotidiens', currentTenantId));
  return data ? JSON.parse(data) : [];
};

export const saveRevenuQuotidien = (revenu: RevenuQuotidien, tenantId?: string): void => {
  const currentTenantId = tenantId || getCurrentTenantId();
  if (!currentTenantId) return;
  
  const revenus = getRevenusQuotidiens(currentTenantId);
  const index = revenus.findIndex(r => r.id === revenu.id);
  if (index >= 0) {
    revenus[index] = revenu;
  } else {
    revenus.push(revenu);
  }
  localStorage.setItem(getTenantStorageKey('saloon_revenus_quotidiens', currentTenantId), JSON.stringify(revenus));
};

export const deleteRevenuQuotidien = (id: string, tenantId?: string): void => {
  const currentTenantId = tenantId || getCurrentTenantId();
  if (!currentTenantId) return;
  
  const revenus = getRevenusQuotidiens(currentTenantId).filter(r => r.id !== id);
  localStorage.setItem(getTenantStorageKey('saloon_revenus_quotidiens', currentTenantId), JSON.stringify(revenus));
};

// Dépenses
export const getDepenses = (tenantId?: string): Depense[] => {
  if (typeof window === 'undefined') return [];
  const currentTenantId = tenantId || getCurrentTenantId();
  if (!currentTenantId) return [];
  
  const data = localStorage.getItem(getTenantStorageKey('saloon_depenses', currentTenantId));
  return data ? JSON.parse(data) : [];
};

export const saveDepense = (depense: Depense, tenantId?: string): void => {
  const currentTenantId = tenantId || getCurrentTenantId();
  if (!currentTenantId) return;
  
  const depenses = getDepenses(currentTenantId);
  const index = depenses.findIndex(d => d.id === depense.id);
  if (index >= 0) {
    depenses[index] = depense;
  } else {
    depenses.push(depense);
  }
  localStorage.setItem(getTenantStorageKey('saloon_depenses', currentTenantId), JSON.stringify(depenses));
};

export const deleteDepense = (id: string, tenantId?: string): void => {
  const currentTenantId = tenantId || getCurrentTenantId();
  if (!currentTenantId) return;
  
  const depenses = getDepenses(currentTenantId).filter(d => d.id !== id);
  localStorage.setItem(getTenantStorageKey('saloon_depenses', currentTenantId), JSON.stringify(depenses));
};

// Initialisation des données
export const initializeData = (tenantId?: string): void => {
  if (typeof window === 'undefined') return;
  const currentTenantId = tenantId || getCurrentTenantId();
  if (!currentTenantId) return;
  
  const initializedKey = getTenantStorageKey('saloon_initialized', currentTenantId);
  if (localStorage.getItem(initializedKey)) return;
  
  // Services d'exemple
  const servicesExemple: Service[] = [
    { id: '1', nom: 'Coupe femme', description: 'Coupe de cheveux pour femme', duree: 45, prix: 35, categorie: 'Coupe' },
    { id: '2', nom: 'Coupe homme', description: 'Coupe de cheveux pour homme', duree: 30, prix: 25, categorie: 'Coupe' },
    { id: '3', nom: 'Coloration', description: 'Coloration complète', duree: 120, prix: 80, categorie: 'Couleur' },
    { id: '4', nom: 'Brushing', description: 'Mise en forme et brushing', duree: 30, prix: 20, categorie: 'Soin' },
    { id: '5', nom: 'Tresses', description: 'Pose de tresses', duree: 180, prix: 100, categorie: 'Tresses' },
  ];
  localStorage.setItem(getTenantStorageKey('saloon_services', currentTenantId), JSON.stringify(servicesExemple));
  
  // Workers d'exemple
  const workersExemple: Worker[] = [
    { id: '1', nomComplet: 'Orphelia', sharingKey: 0.7, actif: true, tenantId: currentTenantId },
    { id: '2', nomComplet: 'Worker 2', sharingKey: 0.55, actif: true, tenantId: currentTenantId },
    { id: '3', nomComplet: 'Worker 3', sharingKey: 0.6, actif: true, tenantId: currentTenantId },
    { id: '4', nomComplet: 'Worker 4', sharingKey: 0.55, actif: true, tenantId: currentTenantId },
  ];
  localStorage.setItem(getTenantStorageKey('saloon_workers', currentTenantId), JSON.stringify(workersExemple));
  
  localStorage.setItem(initializedKey, 'true');
};
