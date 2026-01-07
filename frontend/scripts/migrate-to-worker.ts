/**
 * Script de migration : Braider → Worker
 * 
 * Ce script migre toutes les données de "braider" vers "worker" :
 * - Renomme les clés de stockage
 * - Met à jour les références dans les données
 * - Migre les statuts (pending → en_attente, validated → validee, rejected → rejetee)
 * - Migre les catégories de dépenses
 * - Ajoute language: 'fr' par défaut dans Tenant.settings
 */

if (typeof window === 'undefined') {
  console.log('Ce script doit être exécuté dans le navigateur');
  process.exit(1);
}

function migrateStorageKeys() {
  console.log('Migration des clés de stockage...');
  
  // Migrer salon_braiders → salon_workers pour tous les tenants
  const allKeys = Object.keys(localStorage);
  const braiderKeys = allKeys.filter(key => key.startsWith('salon_braiders_'));
  
  braiderKeys.forEach(oldKey => {
    const tenantId = oldKey.replace('salon_braiders_', '');
    const newKey = `salon_workers_${tenantId}`;
    
    const data = localStorage.getItem(oldKey);
    if (data) {
      try {
        const braiders = JSON.parse(data);
        // Migrer les données si nécessaire (nom → nomComplet, etc.)
        const workers = braiders.map((b: any) => {
          if (b.nom && !b.nomComplet) {
            b.nomComplet = b.nom + (b.prenom ? ` ${b.prenom}` : '');
            delete b.nom;
            delete b.prenom;
          }
          return b;
        });
        localStorage.setItem(newKey, JSON.stringify(workers));
        console.log(`Migré: ${oldKey} → ${newKey}`);
      } catch (e) {
        console.error(`Erreur lors de la migration de ${oldKey}:`, e);
      }
    }
  });
}

function migrateRevenus() {
  console.log('Migration des revenus...');
  
  const allKeys = Object.keys(localStorage);
  const revenuKeys = allKeys.filter(key => key.startsWith('salon_revenus_quotidiens_'));
  
  revenuKeys.forEach(key => {
    const data = localStorage.getItem(key);
    if (data) {
      try {
        const revenus = JSON.parse(data);
        let updated = false;
        
        const migratedRevenus = revenus.map((r: any) => {
          const newR = { ...r };
          
          // Migrer braiderId → workerId
          if (r.braiderId && !r.workerId) {
            newR.workerId = r.braiderId;
            updated = true;
          }
          
          // Migrer braiderIds → workerIds
          if (r.braiderIds && !r.workerIds) {
            newR.workerIds = r.braiderIds;
            updated = true;
          }
          
          // Migrer salairesBraiders → salairesWorkers
          if (r.salairesBraiders && !r.salairesWorkers) {
            newR.salairesWorkers = r.salairesBraiders.map((sb: any) => ({
              workerId: sb.braiderId || sb.workerId,
              montantBrut: sb.montantBrut,
              salaire: sb.salaire,
            }));
            updated = true;
          }
          
          // Migrer les statuts
          if (r.status === 'pending') {
            newR.status = 'en_attente';
            updated = true;
          } else if (r.status === 'validated') {
            newR.status = 'validee';
            updated = true;
          } else if (r.status === 'rejected') {
            newR.status = 'rejetee';
            updated = true;
          }
          
          // Migrer les semaines
          if (r.semaine && r.semaine.startsWith('Week ')) {
            const weekNum = r.semaine.replace('Week ', '');
            newR.semaine = `Semaine ${weekNum}`;
            updated = true;
          }
          
          return newR;
        });
        
        if (updated) {
          localStorage.setItem(key, JSON.stringify(migratedRevenus));
          console.log(`Migré: ${key}`);
        }
      } catch (e) {
        console.error(`Erreur lors de la migration de ${key}:`, e);
      }
    }
  });
}

function migrateNotifications() {
  console.log('Migration des notifications...');
  
  const allKeys = Object.keys(localStorage);
  const notifKeys = allKeys.filter(key => key.startsWith('notifications_'));
  
  notifKeys.forEach(key => {
    const data = localStorage.getItem(key);
    if (data) {
      try {
        const notifications = JSON.parse(data);
        let updated = false;
        
        const migratedNotifications = notifications.map((n: any) => {
          if (n.braiderName && !n.workerName) {
            n.workerName = n.braiderName;
            delete n.braiderName;
            updated = true;
          }
          return n;
        });
        
        if (updated) {
          localStorage.setItem(key, JSON.stringify(migratedNotifications));
          console.log(`Migré: ${key}`);
        }
      } catch (e) {
        console.error(`Erreur lors de la migration de ${key}:`, e);
      }
    }
  });
}

function migrateUsers() {
  console.log('Migration des utilisateurs...');
  
  const usersKey = 'auth_users';
  const data = localStorage.getItem(usersKey);
  if (data) {
    try {
      const users = JSON.parse(data);
      let updated = false;
      
      const migratedUsers = users.map((u: any) => {
        if (u.braiderId && !u.workerId) {
          u.workerId = u.braiderId;
          delete u.braiderId;
          updated = true;
        }
        return u;
      });
      
      if (updated) {
        localStorage.setItem(usersKey, JSON.stringify(migratedUsers));
        console.log('Utilisateurs migrés');
      }
    } catch (e) {
      console.error('Erreur lors de la migration des utilisateurs:', e);
    }
  }
}

function migrateSessions() {
  console.log('Migration des sessions...');
  
  const sessionKey = 'auth_session';
  const data = localStorage.getItem(sessionKey);
  if (data) {
    try {
      const session = JSON.parse(data);
      let updated = false;
      
      if (session.user && session.user.braiderId && !session.user.workerId) {
        session.user.workerId = session.user.braiderId;
        delete session.user.braiderId;
        updated = true;
      }
      
      if (updated) {
        localStorage.setItem(sessionKey, JSON.stringify(session));
        console.log('Session migrée');
      }
    } catch (e) {
      console.error('Erreur lors de la migration de la session:', e);
    }
  }
}

function migrateDepenses() {
  console.log('Migration des dépenses...');
  
  const allKeys = Object.keys(localStorage);
  const depenseKeys = allKeys.filter(key => key.startsWith('salon_depenses_'));
  
  const categoryMap: Record<string, string> = {
    'office_rental': 'loyer_bureau',
    'rental_expenses': 'frais_loyer',
    'electricity': 'electricite',
    'social_media': 'reseaux_sociaux',
    'google_ads': 'publicite_google',
    'cleaning': 'nettoyage',
    'tv': 'television',
    'other': 'autre',
    'beauty_supply': 'fournitures',
  };
  
  depenseKeys.forEach(key => {
    const data = localStorage.getItem(key);
    if (data) {
      try {
        const depenses = JSON.parse(data);
        let updated = false;
        
        const migratedDepenses = depenses.map((d: any) => {
          if (d.categorie && categoryMap[d.categorie] && d.categorie !== categoryMap[d.categorie]) {
            d.categorie = categoryMap[d.categorie];
            updated = true;
          }
          return d;
        });
        
        if (updated) {
          localStorage.setItem(key, JSON.stringify(migratedDepenses));
          console.log(`Migré: ${key}`);
        }
      } catch (e) {
        console.error(`Erreur lors de la migration de ${key}:`, e);
      }
    }
  });
}

function migrateTenants() {
  console.log('Migration des tenants...');
  
  const tenantsKey = 'auth_tenants';
  const data = localStorage.getItem(tenantsKey);
  if (data) {
    try {
      const tenants = JSON.parse(data);
      let updated = false;
      
      const migratedTenants = tenants.map((t: any) => {
        if (!t.settings) {
          t.settings = {};
          updated = true;
        }
        if (!t.settings.language) {
          t.settings.language = 'fr';
          updated = true;
        }
        return t;
      });
      
      if (updated) {
        localStorage.setItem(tenantsKey, JSON.stringify(migratedTenants));
        console.log('Tenants migrés');
      }
    } catch (e) {
      console.error('Erreur lors de la migration des tenants:', e);
    }
  }
}

export function runMigration() {
  console.log('Début de la migration Braider → Worker...');
  
  migrateStorageKeys();
  migrateRevenus();
  migrateNotifications();
  migrateUsers();
  migrateSessions();
  migrateDepenses();
  migrateTenants();
  
  console.log('Migration terminée!');
  console.log('Veuillez recharger la page pour voir les changements.');
}

// Exécuter automatiquement si appelé directement
if (typeof window !== 'undefined') {
  // Exposer la fonction globalement pour pouvoir l'appeler depuis la console
  (window as any).migrateToWorker = runMigration;
}

