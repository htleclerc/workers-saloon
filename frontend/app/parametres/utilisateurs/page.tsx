'use client';

import { useEffect, useState } from 'react';
import Layout from '@/components/Layout';
import { getUsers, deleteUser, removeTenantFromUser } from '@/lib/auth';
import { getSession } from '@/lib/auth';
import { getBraiders } from '@/lib/storage';
import { User, Braider, UserRole } from '@/types';
import { Trash2, Mail, UserPlus, X, Save, Search } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { createUser } from '@/lib/auth';

export default function UsersManagementPage() {
  const router = useRouter();
  const [session, setSession] = useState<ReturnType<typeof getSession> | null>(null);
  const [users, setUsers] = useState<User[]>([]);
  const [braiders, setBraiders] = useState<Braider[]>([]);
  const [showAddForm, setShowAddForm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [braiderSearch, setBraiderSearch] = useState('');
  const [formData, setFormData] = useState({
    email: '',
    name: '',
    password: '',
    role: 'user' as UserRole,
    braiderId: '',
  });

  const loadBraiders = (tenantId: string) => {
    if (!tenantId) return;
    const allBraiders = getBraiders();
    // Filtrer uniquement les braiders actifs du même salon
    const filteredBraiders = allBraiders.filter(b => b.tenantId === tenantId && b.actif);
    setBraiders(filteredBraiders);
  };

  const loadUsers = () => {
    const currentSession = getSession();
    if (!currentSession) return;
    
    // Filtrer les utilisateurs du même tenant
    const allUsers = getUsers();
    const tenantUsers = allUsers.filter(u => u.tenantIds && u.tenantIds.includes(currentSession.user.currentTenantId));
    setUsers(tenantUsers);
  };

  useEffect(() => {
    const currentSession = getSession();
    if (!currentSession) {
      router.push('/login');
      return;
    }

    // Seul le propriétaire peut accéder
    if (currentSession.user.role !== 'owner') {
      router.push('/');
      return;
    }

    setSession(currentSession);
    loadUsers();
    // Charger uniquement les braiders du même salon
    loadBraiders(currentSession.user.currentTenantId);
  }, [router]);

  // Recharger les données quand le salon change
  useEffect(() => {
    if (session) {
      loadUsers();
      loadBraiders(session.user.currentTenantId);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session?.user.currentTenantId]);

  // Auto-remplir l'email et le nom quand un braider est sélectionné
  useEffect(() => {
    if (formData.braiderId) {
      const selectedBraider = braiders.find(b => b.id === formData.braiderId);
      if (selectedBraider) {
        const updates: Partial<typeof formData> = {};
        
        // Auto-remplir l'email si disponible et non déjà rempli
        if (selectedBraider.email && !formData.email) {
          updates.email = selectedBraider.email;
        }
        
        // Auto-remplir le nom si disponible et non déjà rempli
        if (selectedBraider.nomComplet && !formData.name) {
          updates.name = selectedBraider.nomComplet;
        }
        
        if (Object.keys(updates).length > 0) {
          setFormData(prev => ({
            ...prev,
            ...updates
          }));
        }
      }
    }
  }, [formData.braiderId, braiders]);


  const handleAddUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      if (!session) return;

      // Vérifier que le braider sélectionné appartient au même salon
      if (formData.braiderId && formData.braiderId.trim() !== '') {
        const selectedBraider = braiders.find(b => b.id === formData.braiderId);
        if (!selectedBraider) {
          setError('Braider introuvable');
          setLoading(false);
          return;
        }
        if (selectedBraider.tenantId !== session.user.currentTenantId) {
          setError('Ce braider appartient à un autre salon. Vous ne pouvez associer que des braiders de votre salon.');
          setLoading(false);
          return;
        }
      }

      await createUser(
        formData.email,
        formData.password,
        formData.name,
        session.user.currentTenantId,
        formData.role,
        formData.braiderId && formData.braiderId.trim() !== '' ? formData.braiderId : undefined
      );

      setFormData({
        email: '',
        name: '',
        password: '',
        role: 'user',
        braiderId: '',
      });
      setShowAddForm(false);
      setBraiderSearch('');
      loadUsers();
    } catch (err: any) {
      setError(err.message || 'Une erreur est survenue');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteUser = (userId: string) => {
    if (!session) return;

    const userToDelete = users.find(u => u.id === userId);
    if (!userToDelete) return;

    // Ne pas permettre de supprimer le propriétaire actuel
    if (userId === session.user.id) {
      alert('Vous ne pouvez pas supprimer votre propre compte');
      return;
    }

    // Si l'utilisateur a plusieurs salons, proposer de retirer uniquement ce salon
    if (userToDelete.tenantIds && userToDelete.tenantIds.length > 1) {
      if (confirm(`Cet utilisateur a accès à ${userToDelete.tenantIds.length} salons.\n\nVoulez-vous retirer uniquement l'accès à ce salon ?\n\nOK = Retirer l'accès à ce salon uniquement\nAnnuler = Supprimer complètement l'utilisateur`)) {
        // Retirer uniquement ce salon
        if (removeTenantFromUser(userId, session.user.currentTenantId)) {
          loadUsers();
          alert('Accès au salon retiré avec succès');
        } else {
          alert('Erreur lors de la suppression de l\'accès au salon');
        }
        return;
      }
    }

    // Supprimer complètement l'utilisateur
    if (confirm('Êtes-vous sûr de vouloir supprimer complètement cet utilisateur ? Cette action est irréversible.')) {
      deleteUser(userId);
      loadUsers();
    }
  };

  const getRoleLabel = (role: UserRole) => {
    switch (role) {
      case 'owner':
        return 'Propriétaire';
      case 'admin':
        return 'Administrateur';
      case 'user':
        return 'Utilisateur';
    }
  };

  const getRoleBadgeColor = (role: UserRole) => {
    switch (role) {
      case 'owner':
        return 'bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-400';
      case 'admin':
        return 'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400';
      default:
        return 'bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300';
    }
  };

  if (!session) {
    return (
      <Layout>
        <div className="px-4 sm:px-6 lg:px-8">
          <p className="text-gray-500 dark:text-gray-400">Chargement...</p>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100">Gestion des utilisateurs</h1>
          <button
            onClick={() => setShowAddForm(true)}
            className="inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-primary-600 hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500 transition-all hover:scale-105"
          >
            <UserPlus className="w-5 h-5 mr-2" />
            Ajouter un utilisateur
          </button>
        </div>

        {/* Formulaire d'ajout */}
        {showAddForm && (
          <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-6 mb-6">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100">Ajouter un utilisateur</h2>
              <button
                onClick={() => {
                  setShowAddForm(false);
                  setFormData({
                    email: '',
                    name: '',
                    password: '',
                    role: 'user',
                    braiderId: '',
                  });
                  setError('');
                }}
                className="text-gray-400 dark:text-gray-500 hover:text-gray-600 dark:hover:text-gray-300"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {error && (
              <div className="mb-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-md p-3">
                <p className="text-sm text-red-700 dark:text-red-300">{error}</p>
              </div>
            )}
            <form onSubmit={handleAddUser} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Email *
                  </label>
                  <input
                    type="email"
                    required
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100"
                    placeholder="email@example.com"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Nom *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100"
                    placeholder="Nom complet"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Mot de passe *
                  </label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={formData.password}
                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100"
                    placeholder="Minimum 6 caractères"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Rôle *
                  </label>
                  <select
                    required
                    value={formData.role}
                    onChange={(e) => setFormData({ ...formData, role: e.target.value as UserRole })}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100"
                  >
                    <option value="user">Utilisateur</option>
                    <option value="admin">Administrateur</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Braider associé (optionnel)
                  </label>
                  {braiders.length > 10 ? (
                    <div className="space-y-2">
                      <div className="relative">
                        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                        <input
                          type="text"
                          placeholder="Rechercher un braider..."
                          value={braiderSearch}
                          onChange={(e) => setBraiderSearch(e.target.value)}
                          className="w-full pl-10 pr-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100"
                        />
                        {braiderSearch && (
                          <button
                            type="button"
                            onClick={() => setBraiderSearch('')}
                            className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                      <select
                        value={formData.braiderId}
                        onChange={(e) => setFormData({ ...formData, braiderId: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100"
                        size={Math.min(8, braiders.filter(b => 
                          b.nomComplet.toLowerCase().includes(braiderSearch.toLowerCase())
                        ).length + 1)}
                      >
                        <option value="">Aucun braider</option>
                        {braiders
                          .filter(braider => 
                            braider.nomComplet.toLowerCase().includes(braiderSearch.toLowerCase())
                          )
                          .map((braider) => (
                            <option key={braider.id} value={braider.id}>
                              {braider.nomComplet} ({(braider.sharingKey * 100).toFixed(0)}%)
                            </option>
                          ))}
                      </select>
                    </div>
                  ) : (
                    <select
                      value={formData.braiderId}
                      onChange={(e) => setFormData({ ...formData, braiderId: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100"
                    >
                      <option value="">Aucun braider</option>
                      {braiders.map((braider) => (
                        <option key={braider.id} value={braider.id}>
                          {braider.nomComplet} ({(braider.sharingKey * 100).toFixed(0)}%)
                        </option>
                      ))}
                    </select>
                  )}
                </div>
              </div>
              <div className="flex justify-end space-x-3">
                <button
                  type="button"
                  onClick={() => {
                    setShowAddForm(false);
                    setFormData({
                      email: '',
                      name: '',
                      password: '',
                      role: 'user',
                      braiderId: '',
                    });
                    setBraiderSearch('');
                    setError('');
                  }}
                  className="px-4 py-2 text-gray-700 dark:text-gray-300 bg-gray-100 dark:bg-gray-700 rounded-md hover:bg-gray-200 dark:hover:bg-gray-600"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-4 py-2 text-white bg-primary-600 dark:bg-primary-500 rounded-md hover:bg-primary-700 dark:hover:bg-primary-600 disabled:opacity-50 disabled:cursor-not-allowed flex items-center"
                >
                  <Save className="w-4 h-4 mr-2" />
                  {loading ? 'Création...' : 'Créer l\'utilisateur'}
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Liste des utilisateurs */}
        {users.length === 0 ? (
          <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-8 text-center">
            <p className="text-gray-500 dark:text-gray-400">Aucun utilisateur enregistré</p>
          </div>
        ) : (
          <div className="bg-white dark:bg-gray-800 shadow overflow-hidden sm:rounded-md">
            <ul className="divide-y divide-gray-200 dark:divide-gray-700">
              {users.map((user) => {
                const braider = user.braiderId ? braiders.find(b => b.id === user.braiderId) : null;
                return (
                  <li key={user.id} className="px-6 py-4 hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors">
                    <div className="flex items-center justify-between">
                      <div className="flex-1">
                        <div className="flex items-center space-x-3">
                          <p className="text-lg font-medium text-gray-900 dark:text-gray-100">
                            {user.name}
                          </p>
                          <span className={`px-2 py-1 rounded-full text-xs font-medium ${getRoleBadgeColor(user.role)}`}>
                            {getRoleLabel(user.role)}
                          </span>
                          {braider && (
                            <span className="px-2 py-1 rounded-full text-xs font-medium bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300">
                              Braider: {braider.nomComplet}
                            </span>
                          )}
                        </div>
                        <div className="mt-2 flex flex-wrap items-center text-sm text-gray-500 dark:text-gray-400 gap-4">
                          <span className="flex items-center">
                            <Mail className="w-4 h-4 mr-1" />
                            {user.email}
                          </span>
                          <span>📅 Créé le {new Date(user.createdAt).toLocaleDateString('fr-FR')}</span>
                          {user.tenantIds && user.tenantIds.length > 1 && (
                            <span className="text-xs px-2 py-1 bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-300 rounded">
                              {user.tenantIds.length} salons
                            </span>
                          )}
                          {braider && (
                            <span className="text-xs">
                              🏢 Braider: {braider.tenantId === session.user.currentTenantId ? 'Ce salon' : 'Autre salon'}
                            </span>
                          )}
                        </div>
                      </div>
                      <div className="flex space-x-2">
                        {user.id !== session.user.id && (
                          <button
                            onClick={() => handleDeleteUser(user.id)}
                            className="p-2 text-red-600 dark:text-red-400 hover:text-red-800 dark:hover:text-red-300 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-md transition-all"
                            title="Supprimer"
                          >
                            <Trash2 className="w-5 h-5" />
                          </button>
                        )}
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </div>
    </Layout>
  );
}

