// Ce fichier réexporte les fonctions depuis auth-storage pour la compatibilité
// Toutes les fonctions utilisent maintenant le système multi-tenant

export {
  getClients,
  saveClient,
  deleteClient,
  getStylistes,
  saveStyliste,
  deleteStyliste,
  getServices,
  saveService,
  deleteService,
  getRendezVous,
  saveRendezVous,
  deleteRendezVous,
  getPaiements,
  savePaiement,
  getWorkers,
  saveWorker,
  deleteWorker,
  getRevenusQuotidiens,
  saveRevenuQuotidien,
  deleteRevenuQuotidien,
  getDepenses,
  saveDepense,
  deleteDepense,
  initializeData,
} from './auth-storage';
