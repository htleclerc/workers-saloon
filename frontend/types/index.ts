export interface Client {
  id: string;
  nomComplet: string;
  telephone?: string;
  email?: string;
  dateCreation: string;
  notes?: string;
}

export interface Worker {
  id: string;
  nomComplet: string;
  telephone?: string;
  email?: string;
  sharingKey: number; // Taux de partage entre 0 et 1 (ex: 0.7 = 70%)
  actif: boolean;
  notes?: string;
  tenantId: string; // Salon auquel appartient ce worker
}

export interface Service {
  id: string;
  nom: string;
  description?: string;
  duree: number; // en minutes
  prix: number;
  categorie: string;
}

export interface RendezVous {
  id: string;
  clientId: string;
  stylisteId: string;
  serviceId: string;
  date: string; // ISO string
  heure: string; // HH:mm
  statut: 'planifie' | 'confirme' | 'en_cours' | 'termine' | 'annule';
  notes?: string;
  prix?: number;
  paye: boolean;
}

export interface Paiement {
  id: string;
  rendezVousId: string;
  montant: number;
  methode: 'especes' | 'carte' | 'cheque' | 'virement';
  date: string;
  notes?: string;
}

// Attribution de salaire à un worker dans une prestation
export interface WorkerSalaire {
  workerId: string;
  montantBrut: number; // Montant brut (prix / nombre de workers)
  salaire: number; // Montant net calculé : montantBrut × sharingKey
}

// Statut de validation d'une prestation
export type StatutPrestation = 'en_attente' | 'validee' | 'rejetee';

// Revenu quotidien avec attribution aux workers
export interface RevenuQuotidien {
  id: string;
  date: string; // ISO string
  client: string;
  prix: number; // Montant brut total (sans part de saloon)
  workerId?: string; // Ancien format (pour compatibilité)
  workerIds?: string[]; // Nouveaux workers (array)
  salairesWorkers?: WorkerSalaire[]; // Calculs détaillés par worker
  salaire?: number; // Ancien format (pour compatibilité)
  semaine: string; // Format: "Semaine 1", "Semaine 2", etc.
  notes?: string;
  status?: StatutPrestation; // Statut de validation (par défaut: 'validee' pour les admins/owners, 'en_attente' pour les workers)
  createdBy?: string; // ID de l'utilisateur qui a créé la prestation
  validatedBy?: string; // ID de l'utilisateur qui a validé la prestation
  validatedAt?: string; // Date de validation
}

// Catégories de dépenses
export type CategorieDepense = 
  | 'loyer_bureau'
  | 'frais_loyer'
  | 'electricite'
  | 'reseaux_sociaux'
  | 'publicite_google'
  | 'nettoyage'
  | 'internet'
  | 'television'
  | 'autre'
  | 'fournitures';

export interface Depense {
  id: string;
  date: string; // ISO string
  categorie: CategorieDepense;
  montant: number;
  description?: string;
  saloon?: 'saloon1' | 'saloon2' | 'saloon1_2'; // Support multi-saloons
}

// Calcul de salaire pour une période
export interface CalculSalaire {
  workerId: string;
  periode: string; // "W1", "W2", "Jan", "Fév", etc.
  type: 'hebdomadaire' | 'mensuel';
  revenusTotal: number;
  salaire: number; // RevenusTotal × sharingKey
}

// Vue d'ensemble des profits
export interface ProfitMensuel {
  mois: string; // "Jan", "Fév", etc.
  annee: number;
  revenus: number; // Total des revenus
  salairesWorkers: number; // Total des salaires
  depenses: number; // Total des dépenses
  profitAvantTaxes: number; // Revenus - Salaires - Dépenses
  taxes?: number; // Taxes calculées
  profitNet: number; // Profit après taxes
}

// Types pour l'authentification et le multi-tenant
export type UserRole = 'owner' | 'admin' | 'user';

export interface Tenant {
  id: string;
  name: string;
  slug: string;
  createdAt: string;
  settings?: {
    theme?: string;
    logo?: string; // Base64 ou URL
    primaryColor?: string; // Couleur primaire (hex)
    secondaryColor?: string; // Couleur secondaire (hex)
    currency?: string; // Code devise ISO (ex: USD, EUR, CAD)
    language?: 'fr' | 'en' | 'es'; // Langue de l'interface
  };
}

export interface User {
  id: string;
  email: string;
  name: string;
  password?: string; // Hashé, seulement pour email/password
  image?: string;
  tenantIds: string[]; // Liste des saloons auxquels l'utilisateur a accès
  role: UserRole;
  workerId?: string; // Si l'utilisateur est aussi un worker
  createdAt: string;
  emailVerified?: string;
}

// Notification pour les prestations en attente
export interface Notification {
  id: string;
  type: 'prestation_pending';
  revenuId: string;
  workerName: string;
  clientName: string;
  prix: number;
  date: string; // Date de création de la notification
  read: boolean;
  tenantId: string; // Salon concerné
}
