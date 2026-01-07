'use client';

import { useState, useEffect } from 'react';
import { Worker } from '@/types';
import { generateId } from '@/lib/utils';
import { saveWorker } from '@/lib/storage';
import { getSession } from '@/lib/auth';
import { useTranslation } from '@/lib/i18n';
import { X } from 'lucide-react';

interface WorkerFormProps {
  worker?: Worker;
  onClose: () => void;
  onSave: () => void;
}

export default function WorkerForm({ worker, onClose, onSave }: WorkerFormProps) {
  const { t } = useTranslation();
  const [formData, setFormData] = useState<Omit<Worker, 'id' | 'tenantId'>>({
    nomComplet: '',
    telephone: '',
    email: '',
    sharingKey: 0.5,
    actif: true,
    notes: '',
  });

  useEffect(() => {
    if (worker) {
      setFormData({
        nomComplet: worker.nomComplet || '',
        telephone: worker.telephone || '',
        email: worker.email || '',
        sharingKey: worker.sharingKey || 0.5,
        actif: worker.actif,
        notes: worker.notes || '',
      });
    }
  }, [worker]);


  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const session = getSession();
    if (!session) {
      alert('Session expirée. Veuillez vous reconnecter.');
      return;
    }
    
    const workerToSave: Worker = {
      id: worker?.id || generateId(),
      ...formData,
      tenantId: session.user.currentTenantId, // Toujours utiliser le currentTenantId de la session
    };
    saveWorker(workerToSave);
    onSave();
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 dark:bg-opacity-70 flex items-center justify-center z-50 p-4 overflow-y-auto">
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-md w-full mx-auto my-auto max-h-[90vh] overflow-y-auto">
        <div className="flex justify-between items-center p-6 border-b border-gray-200 dark:border-gray-700 sticky top-0 bg-white dark:bg-gray-800">
          <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100">
            {worker ? t('common.edit') + ' ' + t('common.worker') : t('common.add') + ' ' + t('common.worker')}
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
              Nom complet *
            </label>
            <input
              type="text"
              required
              value={formData.nomComplet}
              onChange={(e) => setFormData({ ...formData, nomComplet: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500 dark:focus:ring-primary-400 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Téléphone
            </label>
            <input
              type="tel"
              value={formData.telephone}
              onChange={(e) => setFormData({ ...formData, telephone: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500 dark:focus:ring-primary-400 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Email
            </label>
            <input
              type="email"
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500 dark:focus:ring-primary-400 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Taux de partage (Sharing Key) *
            </label>
            <div className="flex items-center space-x-2">
              <input
                type="number"
                required
                min="0"
                max="1"
                step="0.01"
                value={formData.sharingKey}
                onChange={(e) => setFormData({ ...formData, sharingKey: parseFloat(e.target.value) || 0 })}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500 dark:focus:ring-primary-400 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100"
              />
              <span className="text-sm text-gray-500 dark:text-gray-400 whitespace-nowrap">
                ({Math.round(formData.sharingKey * 100)}%)
              </span>
            </div>
            <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
              Pourcentage de partage des revenus (ex: 0.7 = 70%)
            </p>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Notes
            </label>
            <textarea
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              rows={2}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500 dark:focus:ring-primary-400 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100"
            />
          </div>
          <div className="flex items-center">
            <input
              type="checkbox"
              checked={formData.actif}
              onChange={(e) => setFormData({ ...formData, actif: e.target.checked })}
              className="h-4 w-4 text-primary-600 dark:text-primary-400 focus:ring-primary-500 dark:focus:ring-primary-400 border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-800"
            />
            <label className="ml-2 block text-sm text-gray-700 dark:text-gray-300">
              {t('common.worker')} {t('common.active')}
            </label>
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

