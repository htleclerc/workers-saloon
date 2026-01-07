// Système d'authentification avec localStorage
// Fonctionne entièrement côté client

import { User, Tenant, UserRole, Worker } from '@/types';
import bcrypt from 'bcryptjs';
import { getWorkers } from './auth-storage';

const STORAGE_KEYS = {
  users: 'auth_users',
  tenants: 'auth_tenants',
  session: 'auth_session',
};

// Gestion des tenants
export function getTenants(): Tenant[] {
  if (typeof window === 'undefined') return [];
  const data = localStorage.getItem(STORAGE_KEYS.tenants);
  return data ? JSON.parse(data) : [];
}

export function getTenant(id: string): Tenant | null {
  const tenants = getTenants();
  return tenants.find(t => t.id === id) || null;
}

export function getTenantBySlug(slug: string): Tenant | null {
  const tenants = getTenants();
  return tenants.find(t => t.slug === slug) || null;
}

export function createTenant(name: string, slug: string): Tenant {
  const tenants = getTenants();
  const tenant: Tenant = {
    id: `tenant_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
    name,
    slug,
    createdAt: new Date().toISOString(),
  };
  tenants.push(tenant);
  localStorage.setItem(STORAGE_KEYS.tenants, JSON.stringify(tenants));
  return tenant;
}

export function updateTenantSettings(tenantId: string, settings: Partial<Tenant['settings']>): void {
  const tenants = getTenants();
  const tenantIndex = tenants.findIndex(t => t.id === tenantId);
  if (tenantIndex === -1) return;
  
  tenants[tenantIndex].settings = {
    ...tenants[tenantIndex].settings,
    ...settings,
  };
  localStorage.setItem(STORAGE_KEYS.tenants, JSON.stringify(tenants));
}

// Gestion des utilisateurs
export function getUsers(): User[] {
  if (typeof window === 'undefined') return [];
  const data = localStorage.getItem(STORAGE_KEYS.users);
  return data ? JSON.parse(data) : [];
}

export function getUser(id: string): User | null {
  const users = getUsers();
  return users.find(u => u.id === id) || null;
}

export function getUserByEmail(email: string): User | null {
  const users = getUsers();
  return users.find(u => u.email.toLowerCase() === email.toLowerCase()) || null;
}

export async function createUser(
  email: string,
  password: string,
  name: string,
  tenantId: string,
  role: UserRole = 'user',
  workerId?: string
): Promise<User> {
  const users = getUsers();
  
  const existingUser = getUserByEmail(email);
  if (existingUser) {
    // Si l'utilisateur existe déjà, ajouter le nouveau saloon à sa liste
    if (!existingUser.tenantIds.includes(tenantId)) {
      existingUser.tenantIds.push(tenantId);
      const userIndex = users.findIndex(u => u.id === existingUser.id);
      if (userIndex >= 0) {
        users[userIndex] = existingUser;
        localStorage.setItem(STORAGE_KEYS.users, JSON.stringify(users));
      }
      return existingUser;
    } else {
      throw new Error('Cet utilisateur a déjà accès à ce saloon');
    }
  }

  // Vérifier que le worker appartient au même saloon si un workerId est fourni
  if (workerId) {
    const workers = getWorkers(tenantId);
    const worker = workers.find(w => w.id === workerId);
    if (!worker) {
      throw new Error('Worker introuvable dans ce saloon');
    }
    if (worker.tenantId !== tenantId) {
      throw new Error('Ce worker appartient à un autre saloon');
    }
  }

  const hashedPassword = await bcrypt.hash(password, 10);

  const user: User = {
    id: `user_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
    email: email.toLowerCase(),
    name,
    password: hashedPassword,
    tenantIds: [tenantId], // Liste des saloons, commence avec un seul
    role,
    workerId: workerId && workerId.trim() !== '' ? workerId : undefined, // S'assurer qu'une chaîne vide devient undefined
    createdAt: new Date().toISOString(),
  };

  users.push(user);
  localStorage.setItem(STORAGE_KEYS.users, JSON.stringify(users));
  return user;
}

// Fonction pour ajouter un saloon à un utilisateur existant
export function addTenantToUser(userId: string, tenantId: string): void {
  const users = getUsers();
  const userIndex = users.findIndex(u => u.id === userId);
  if (userIndex === -1) {
    throw new Error('Utilisateur introuvable');
  }
  
  if (!users[userIndex].tenantIds.includes(tenantId)) {
    users[userIndex].tenantIds.push(tenantId);
    localStorage.setItem(STORAGE_KEYS.users, JSON.stringify(users));
  }
}

// Fonction pour retirer un saloon d'un utilisateur
export function removeTenantFromUser(userId: string, tenantId: string): boolean {
  const users = getUsers();
  const userIndex = users.findIndex(u => u.id === userId);
  if (userIndex === -1) {
    return false;
  }
  
  const user = users[userIndex];
  if (!user.tenantIds.includes(tenantId)) {
    return false;
  }
  
  // Retirer le saloon de la liste
  user.tenantIds = user.tenantIds.filter(tid => tid !== tenantId);
  
  // Si plus aucun saloon, supprimer l'utilisateur
  if (user.tenantIds.length === 0) {
    deleteUser(userId);
  } else {
    // Sauvegarder les modifications
    users[userIndex] = user;
    localStorage.setItem(STORAGE_KEYS.users, JSON.stringify(users));
  }
  
  return true;
}

export async function verifyPassword(password: string, hashedPassword: string): Promise<boolean> {
  return bcrypt.compare(password, hashedPassword);
}

// Gestion des sessions
export interface Session {
  user: {
    id: string;
    email: string;
    name: string;
    image?: string;
    role: UserRole;
    tenantIds: string[]; // Liste des saloons accessibles
    currentTenantId: string; // Salon actuellement actif
    workerId?: string;
  };
  expires: string;
}

export function getSession(): Session | null {
  if (typeof window === 'undefined') return null;
  const data = localStorage.getItem(STORAGE_KEYS.session);
  if (!data) return null;
  
  let session: Session = JSON.parse(data);
  
  // Migration: si la session a l'ancien format, la convertir
  if ((session.user as any).tenantId && !session.user.tenantIds) {
    session.user.tenantIds = [(session.user as any).tenantId];
    session.user.currentTenantId = (session.user as any).tenantId;
    delete (session.user as any).tenantId;
    // Sauvegarder la session migrée
    localStorage.setItem(STORAGE_KEYS.session, JSON.stringify(session));
  }
  
  // Vérifier que currentTenantId existe
  if (!session.user.currentTenantId && session.user.tenantIds && session.user.tenantIds.length > 0) {
    session.user.currentTenantId = session.user.tenantIds[0];
    localStorage.setItem(STORAGE_KEYS.session, JSON.stringify(session));
  }
  
  if (new Date(session.expires) < new Date()) {
    localStorage.removeItem(STORAGE_KEYS.session);
    return null;
  }
  return session;
}

export function createSession(user: User, initialTenantId?: string): Session {
  // S'assurer que user.tenantIds existe (migration pour anciens utilisateurs)
  if (!user.tenantIds || user.tenantIds.length === 0) {
    // Si l'utilisateur a l'ancien format, le convertir
    if ((user as any).tenantId) {
      user.tenantIds = [(user as any).tenantId];
    } else {
      throw new Error('L\'utilisateur n\'a aucun saloon associé');
    }
  }
  
  // Si l'utilisateur a plusieurs saloons, utiliser le premier ou celui spécifié
  const currentTenantId = initialTenantId || user.tenantIds[0] || '';
  
  if (!currentTenantId) {
    throw new Error('Impossible de déterminer le saloon actif');
  }
  
  const session: Session = {
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
      image: user.image,
      role: user.role,
      tenantIds: user.tenantIds,
      currentTenantId: currentTenantId,
      workerId: user.workerId,
    },
    expires: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(), // 30 jours
  };
  localStorage.setItem(STORAGE_KEYS.session, JSON.stringify(session));
  return session;
}

// Fonction pour changer de saloon
export function switchTenant(tenantId: string): boolean {
  const session = getSession();
  if (!session) return false;
  
  // Vérifier que l'utilisateur a accès à ce saloon
  if (!session.user.tenantIds.includes(tenantId)) {
    return false;
  }
  
  // Mettre à jour le saloon actif
  session.user.currentTenantId = tenantId;
  localStorage.setItem(STORAGE_KEYS.session, JSON.stringify(session));
  return true;
}

export function deleteSession(): void {
  localStorage.removeItem(STORAGE_KEYS.session);
}

// Fonction pour nettoyer toutes les sessions et données d'authentification
export function clearAllAuthData(): void {
  if (typeof window === 'undefined') return;
  localStorage.removeItem(STORAGE_KEYS.session);
  localStorage.removeItem(STORAGE_KEYS.users);
  localStorage.removeItem(STORAGE_KEYS.tenants);
}

// Fonction pour nettoyer uniquement les sessions
export function clearSessions(): void {
  if (typeof window === 'undefined') return;
  localStorage.removeItem(STORAGE_KEYS.session);
}

export async function updateUserPassword(userId: string, newPassword: string): Promise<void> {
  const users = getUsers();
  const userIndex = users.findIndex(u => u.id === userId);
  if (userIndex === -1) {
    throw new Error('Utilisateur introuvable');
  }
  
  const hashedPassword = await bcrypt.hash(newPassword, 10);
  users[userIndex].password = hashedPassword;
  localStorage.setItem(STORAGE_KEYS.users, JSON.stringify(users));
}

export function deleteUser(userId: string): void {
  const users = getUsers();
  const filteredUsers = users.filter(u => u.id !== userId);
  localStorage.setItem(STORAGE_KEYS.users, JSON.stringify(filteredUsers));
}

