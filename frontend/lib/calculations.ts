import { RevenuQuotidien, Depense, Worker, CalculSalaire, ProfitMensuel } from '@/types';
import { getRevenusQuotidiens, getDepenses, getWorkers } from './storage';
import { getSession } from './auth';

/**
 * Calcule le numéro de semaine à partir d'une date
 */
export function getWeekNumber(date: Date): number {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  return Math.ceil((((d.getTime() - yearStart.getTime()) / 86400000) + 1) / 7);
}

/**
 * Obtient le nom de la semaine (Semaine 1, Semaine 2, etc.)
 * Note: Pour utiliser i18n, il faudra passer la fonction t() depuis le composant
 */
export function getWeekName(date: Date, weekLabel: string = 'Semaine'): string {
  const weekNum = getWeekNumber(date);
  return `${weekLabel} ${weekNum}`;
}

/**
 * Calcule le salaire d'un worker pour un revenu donné
 */
export function calculateSalaire(prix: number, sharingKey: number): number {
  return Math.round(prix * sharingKey * 100) / 100; // Arrondi à 2 décimales
}

/**
 * Calcule les salaires pour plusieurs workers
 * Le montant brut est divisé à parts égales, puis le net est calculé selon le sharing key
 */
export function calculateSalairesMultiplesWorkers(
  prixBrut: number,
  workerIds: string[],
  workers: { id: string; sharingKey: number }[]
): { workerId: string; montantBrut: number; salaire: number }[] {
  if (workerIds.length === 0) return [];
  
  const montantBrutParWorker = prixBrut / workerIds.length;
  
  return workerIds.map(workerId => {
    const worker = workers.find(w => w.id === workerId);
    if (!worker) {
      return {
        workerId,
        montantBrut: 0,
        salaire: 0,
      };
    }
    
    const salaire = calculateSalaire(montantBrutParWorker, worker.sharingKey);
    
    return {
      workerId,
      montantBrut: Math.round(montantBrutParWorker * 100) / 100,
      salaire,
    };
  });
}

/**
 * Calcule les salaires hebdomadaires pour tous les workers
 */
export function calculateSalairesHebdomadaires(weekNumber: number): CalculSalaire[] {
  const session = getSession();
  if (!session) return [];
  
  const allRevenus = getRevenusQuotidiens();
  // Filtrer uniquement les revenus validés (ou sans statut = ancien format = validé par défaut)
  const revenus = allRevenus.filter(r => !r.status || r.status === 'validee');
  // Filtrer uniquement les workers actifs du saloon actuel
  const workers = getWorkers().filter(w => 
    w.actif && w.tenantId === session.user.currentTenantId
  );
  // Support migration: accepter "Week X" et "Semaine X"
  const weekNameOld = `Week ${weekNumber}`;
  const weekNameNew = `Semaine ${weekNumber}`;
  
  const revenusSemaine = revenus.filter(r => r.semaine === weekNameOld || r.semaine === weekNameNew);
  
  return workers
    .map(worker => {
      // Calculer les revenus pour ce worker (nouveau format avec salairesWorkers)
      let revenusTotal = 0;
      let salaireTotal = 0;
      
      revenusSemaine.forEach(r => {
        if (r.salairesWorkers) {
          // Nouveau format : plusieurs workers
          const salaireWorker = r.salairesWorkers.find((s: { workerId: string }) => s.workerId === worker.id);
          if (salaireWorker) {
            revenusTotal += salaireWorker.montantBrut;
            salaireTotal += salaireWorker.salaire;
          }
        } else if ((r as any).salairesBraiders) {
          // Migration depuis ancien format avec salairesBraiders
          const salaireBraider = (r as any).salairesBraiders.find((s: any) => s.workerId === worker.id || s.workerId === worker.id);
          if (salaireBraider) {
            revenusTotal += salaireBraider.montantBrut;
            salaireTotal += salaireBraider.salaire;
          }
        } else if (r.workerId === worker.id || (r as any).workerId === worker.id) {
          // Ancien format : un seul worker (support migration)
          revenusTotal += r.prix;
          salaireTotal += r.salaire || 0;
        }
      });
      
      return {
        workerId: worker.id,
        periode: `W${weekNumber}`,
        type: 'hebdomadaire' as const,
        revenusTotal,
        salaire: salaireTotal,
      };
    });
}

/**
 * Calcule les salaires mensuels pour tous les workers
 */
export function calculateSalairesMensuels(month: number, year: number): CalculSalaire[] {
  const session = getSession();
  if (!session) return [];
  
  const allRevenus = getRevenusQuotidiens();
  // Filtrer uniquement les revenus validés (ou sans statut = ancien format = validé par défaut)
  const revenus = allRevenus.filter(r => !r.status || r.status === 'validee');
  // Filtrer uniquement les workers actifs du saloon actuel
  const workers = getWorkers().filter(w => 
    w.actif && w.tenantId === session.user.currentTenantId
  );
  
  const monthNames = ['Jan', 'Fév', 'Mar', 'Avr', 'Mai', 'Jun', 'Jul', 'Aoû', 'Sep', 'Oct', 'Nov', 'Déc'];
  const monthName = monthNames[month - 1];
  
  // Filtrer les revenus du mois
  const revenusMois = revenus.filter(r => {
    const date = new Date(r.date);
    return date.getMonth() + 1 === month && date.getFullYear() === year;
  });
  
  return workers
    .map(worker => {
      // Calculer les revenus pour ce worker (nouveau format avec salairesWorkers)
      let revenusTotal = 0;
      let salaireTotal = 0;
      
      revenusMois.forEach(r => {
        if (r.salairesWorkers) {
          // Nouveau format : plusieurs workers
          const salaireWorker = r.salairesWorkers.find((s: { workerId: string }) => s.workerId === worker.id);
          if (salaireWorker) {
            revenusTotal += salaireWorker.montantBrut;
            salaireTotal += salaireWorker.salaire;
          }
        } else if ((r as any).salairesBraiders) {
          // Migration depuis ancien format avec salairesBraiders
          const salaireBraider = (r as any).salairesBraiders.find((s: any) => s.workerId === worker.id || s.workerId === worker.id);
          if (salaireBraider) {
            revenusTotal += salaireBraider.montantBrut;
            salaireTotal += salaireBraider.salaire;
          }
        } else if (r.workerId === worker.id || (r as any).workerId === worker.id) {
          // Ancien format : un seul worker (support migration)
          revenusTotal += r.prix;
          salaireTotal += r.salaire || 0;
        }
      });
      
      return {
        workerId: worker.id,
        periode: monthName,
        type: 'mensuel' as const,
        revenusTotal,
        salaire: salaireTotal,
      };
    });
}

/**
 * Calcule le profit mensuel
 */
export function calculateProfitMensuel(month: number, year: number): ProfitMensuel {
  const monthNames = ['Jan', 'Fév', 'Mar', 'Avr', 'Mai', 'Jun', 'Jul', 'Aoû', 'Sep', 'Oct', 'Nov', 'Déc'];
  const monthName = monthNames[month - 1];
  
  // Revenus - uniquement validés
  const allRevenus = getRevenusQuotidiens();
  const validatedRevenus = allRevenus.filter(r => !r.status || r.status === 'validee');
  const revenusMois = validatedRevenus.filter(r => {
    const date = new Date(r.date);
    return date.getMonth() + 1 === month && date.getFullYear() === year;
  });
  const revenusTotal = revenusMois.reduce((sum, r) => sum + r.prix, 0);
  
  // Salaires
  const salairesMois = calculateSalairesMensuels(month, year);
  const salairesTotal = salairesMois.reduce((sum, s) => sum + s.salaire, 0);
  
  // Dépenses
  const depenses = getDepenses();
  const depensesMois = depenses.filter(d => {
    const date = new Date(d.date);
    return date.getMonth() + 1 === month && date.getFullYear() === year;
  });
  const depensesTotal = depensesMois.reduce((sum, d) => sum + d.montant, 0);
  
  // Calculs
  const profitAvantTaxes = revenusTotal - salairesTotal - depensesTotal;
  const taxes = profitAvantTaxes > 0 ? Math.round(profitAvantTaxes * 0.2 * 100) / 100 : 0; // 20% de taxes (exemple)
  const profitNet = profitAvantTaxes - taxes;
  
  return {
    mois: monthName,
    annee: year,
    revenus: revenusTotal,
    salairesWorkers: salairesTotal,
    depenses: depensesTotal,
    profitAvantTaxes,
    taxes,
    profitNet,
  };
}

/**
 * Obtient tous les profits mensuels pour une année
 */
export function getProfitsAnnuels(year: number): ProfitMensuel[] {
  return Array.from({ length: 12 }, (_, i) => calculateProfitMensuel(i + 1, year));
}

