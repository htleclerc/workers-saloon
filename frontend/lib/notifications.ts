import { Notification } from '@/types';
import { getSession } from './auth';

const STORAGE_KEY = 'notifications';

// Helper pour obtenir la clé de stockage avec tenantId
const getTenantStorageKey = (tenantId: string): string => {
  return `${STORAGE_KEY}_${tenantId}`;
};

// Helper pour obtenir le tenantId actuel
const getCurrentTenantId = (): string | null => {
  const session = getSession();
  return session?.user.currentTenantId || null;
};

/**
 * Récupère toutes les notifications pour le saloon actuel
 */
export function getNotifications(tenantId?: string): Notification[] {
  if (typeof window === 'undefined') return [];
  const currentTenantId = tenantId || getCurrentTenantId();
  if (!currentTenantId) return [];
  
  const data = localStorage.getItem(getTenantStorageKey(currentTenantId));
  return data ? JSON.parse(data) : [];
}

/**
 * Crée une nouvelle notification
 */
export function createNotification(notification: Omit<Notification, 'id' | 'date' | 'read' | 'tenantId'>): Notification {
  const currentTenantId = getCurrentTenantId();
  if (!currentTenantId) {
    throw new Error('Aucun saloon actif');
  }
  
  const newNotification: Notification = {
    id: `notif_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
    ...notification,
    date: new Date().toISOString(),
    read: false,
    tenantId: currentTenantId,
  };
  
  const notifications = getNotifications(currentTenantId);
  notifications.unshift(newNotification); // Ajouter au début
  localStorage.setItem(getTenantStorageKey(currentTenantId), JSON.stringify(notifications));
  
  // Déclencher un événement pour mettre à jour l'UI
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('notificationCreated'));
  }
  
  return newNotification;
}

/**
 * Marque une notification comme lue
 */
export function markNotificationAsRead(notificationId: string, tenantId?: string): void {
  const currentTenantId = tenantId || getCurrentTenantId();
  if (!currentTenantId) return;
  
  const notifications = getNotifications(currentTenantId);
  const notification = notifications.find(n => n.id === notificationId);
  if (notification) {
    notification.read = true;
    localStorage.setItem(getTenantStorageKey(currentTenantId), JSON.stringify(notifications));
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('notificationUpdated'));
    }
  }
}

/**
 * Marque toutes les notifications comme lues
 */
export function markAllNotificationsAsRead(tenantId?: string): void {
  const currentTenantId = tenantId || getCurrentTenantId();
  if (!currentTenantId) return;
  
  const notifications = getNotifications(currentTenantId);
  notifications.forEach(n => n.read = true);
  localStorage.setItem(getTenantStorageKey(currentTenantId), JSON.stringify(notifications));
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('notificationUpdated'));
  }
}

/**
 * Supprime une notification
 */
export function deleteNotification(notificationId: string, tenantId?: string): void {
  const currentTenantId = tenantId || getCurrentTenantId();
  if (!currentTenantId) return;
  
  const notifications = getNotifications(currentTenantId).filter(n => n.id !== notificationId);
  localStorage.setItem(getTenantStorageKey(currentTenantId), JSON.stringify(notifications));
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('notificationUpdated'));
  }
}

/**
 * Supprime toutes les notifications lues
 */
export function deleteReadNotifications(tenantId?: string): void {
  const currentTenantId = tenantId || getCurrentTenantId();
  if (!currentTenantId) return;
  
  const notifications = getNotifications(currentTenantId).filter(n => !n.read);
  localStorage.setItem(getTenantStorageKey(currentTenantId), JSON.stringify(notifications));
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('notificationUpdated'));
  }
}

/**
 * Compte les notifications non lues
 */
export function getUnreadCount(tenantId?: string): number {
  const notifications = getNotifications(tenantId);
  return notifications.filter(n => !n.read).length;
}

