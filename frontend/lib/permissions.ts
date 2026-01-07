import { UserRole } from '@/types';
import { getSession } from './auth';

// Définition des permissions par rôle
export const PERMISSIONS = {
  owner: {
    canViewAll: true,
    canEditAll: true,
    canDeleteAll: true,
    canManageUsers: true,
    canManageSettings: true,
    canViewAllRevenus: true,
    canViewAllSalaires: true,
    canViewAllDepenses: true,
    canViewProfits: true,
  },
  admin: {
    canViewAll: true,
    canEditAll: true,
    canDeleteAll: true,
    canManageUsers: true,
    canManageSettings: false,
    canViewAllRevenus: true,
    canViewAllSalaires: true,
    canViewAllDepenses: true,
    canViewProfits: true,
  },
  user: {
    canViewAll: false,
    canEditAll: false,
    canDeleteAll: false,
    canManageUsers: false,
    canManageSettings: false,
    canViewAllRevenus: false,
    canViewAllSalaires: false,
    canViewAllDepenses: false,
    canViewProfits: false,
  },
};

export function hasPermission(permission: keyof typeof PERMISSIONS.owner): boolean {
  const session = getSession();
  if (!session) return false;
  
  const role = session.user.role;
  return PERMISSIONS[role]?.[permission] || false;
}

export function canAccess(requiredRole: UserRole | UserRole[]): boolean {
  const session = getSession();
  if (!session) return false;
  
  const userRole = session.user.role;
  const roles = Array.isArray(requiredRole) ? requiredRole : [requiredRole];
  
  // Hiérarchie des rôles
  const roleHierarchy: Record<UserRole, number> = {
    owner: 3,
    admin: 2,
    user: 1,
  };
  
  const userRoleLevel = roleHierarchy[userRole];
  return roles.some(role => userRoleLevel >= roleHierarchy[role]);
}

export function canViewUserData(userId: string): boolean {
  const session = getSession();
  if (!session) return false;
  
  if (session.user.role === 'owner' || session.user.role === 'admin') {
    return true;
  }
  
  return session.user.id === userId || session.user.workerId === userId;
}

export function canEditUserData(userId: string): boolean {
  const session = getSession();
  if (!session) return false;
  
  if (session.user.role === 'owner' || session.user.role === 'admin') {
    return true;
  }
  
  return session.user.id === userId || session.user.workerId === userId;
}

