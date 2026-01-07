'use client';

import { useState, useEffect } from 'react';
import { Depense, CategorieDepense } from '@/types';
import { generateId } from '@/lib/utils';
import { saveDepense } from '@/lib/storage';
import { X } from 'lucide-react';

interface DepenseFormProps {
  depense?: Depense;
  onClose: () => void;
  onSave: () => void;
}

const categories: { value: CategorieDepense; label: string }[] = [
  { value: 'office_rental', label: 'Office rental (Loyer du bureau)' },
  { value: 'rental_expenses', label: 'Rental relative Expenses (Frais liés au loyer)' },
  { value: 'electricity', label: 'Electricity (Électricité)' },
  { value: 'social_media', label: 'IG & Facebook & Google (Marketing social media)' },
  { value: 'google_ads', label: 'Google (Publicité Google)' },
  { value: 'cleaning', label: 'Office cleaning (Nettoyage)' },
  { value: 'internet', label: 'Internet' },
  { value: 'tv', label: 'TV' },
  { value: 'other', label: 'Other expenses (Autres dépenses)' },
  { value: 'beauty_supply', label: 'Beauty supply (Fournitures de beauté)' },
];

export default function DepenseForm({ depense, onClose, onSave }: DepenseFormProps) {
  const [formData, setFormData] = useState<Omit<Depense, 'id' | 'salon'>>({
    date: new Date().toISOString().split('T')[0],
    categorie: 'other',
    montant: 0,
    description: '',
  });

  useEffect(() => {
    if (depense) {
      setFormData({
        date: depense.date.split('T')[0],
        categorie: depense.categorie,
        montant: depense.montant,
        description: depense.description || '',
      });
    }
  }, [depense]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const depenseToSave: Depense = {
      id: depense?.id || generateId(),
      ...formData,
      date: new Date(formData.date).toISOString(),
      salon: undefined, // Le salon est géré automatiquement par le système multi-tenant
    };
    saveDepense(depenseToSave);
    onSave();
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 dark:bg-opacity-70 flex items-center justify-center z-50 p-4 overflow-y-auto">
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-md w-full mx-auto my-auto max-h-[90vh] overflow-y-auto">
        <div className="flex justify-between items-center p-6 border-b border-gray-200 dark:border-gray-700 sticky top-0 bg-white dark:bg-gray-800">
          <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100">
            {depense ? 'Modifier la dépense' : 'Nouvelle dépense'}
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
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500 dark:focus:ring-primary-400 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Catégorie *
            </label>
            <select
              required
              value={formData.categorie}
              onChange={(e) => setFormData({ ...formData, categorie: e.target.value as CategorieDepense })}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500 dark:focus:ring-primary-400 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100"
            >
              {categories.map((cat) => (
                <option key={cat.value} value={cat.value}>
                  {cat.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Montant (€) *
            </label>
            <input
              type="number"
              required
              min="0"
              step="0.01"
              value={formData.montant}
              onChange={(e) => setFormData({ ...formData, montant: parseFloat(e.target.value) || 0 })}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500 dark:focus:ring-primary-400 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Description
            </label>
            <textarea
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              rows={3}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500 dark:focus:ring-primary-400 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100"
            />
          </div>
          <div className="flex justify-end space-x-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-gray-700 dark:text-gray-300 bg-gray-100 dark:bg-gray-700 rounded-md hover:bg-gray-200 dark:hover:bg-gray-600"
            >
              Annuler
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-white bg-primary-600 dark:bg-primary-500 rounded-md hover:bg-primary-700 dark:hover:bg-primary-600"
            >
              Enregistrer
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

