'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Mail, Lock, LogIn, AlertCircle, User, ArrowLeft, Eye, EyeOff } from 'lucide-react';
import { getUserByEmail, verifyPassword, createSession, getUsers } from '@/lib/auth';

export default function WorkerLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const user = getUserByEmail(email);
      if (!user) {
        setError('Email ou mot de passe incorrect');
        setLoading(false);
        return;
      }

      if (!user.password) {
        setError('Cet email utilise une connexion OAuth. Utilisez Google ou Facebook pour vous connecter.');
        setLoading(false);
        return;
      }

      const isValid = await verifyPassword(password, user.password);
      if (!isValid) {
        setError('Email ou mot de passe incorrect');
        setLoading(false);
        return;
      }

      // Migration: si l'utilisateur a l'ancien format tenantId, le convertir en tenantIds
      if (!user.tenantIds && (user as any).tenantId) {
        user.tenantIds = [(user as any).tenantId];
        delete (user as any).tenantId;
        // Sauvegarder la mise à jour
        const allUsers = getUsers();
        const userIndex = allUsers.findIndex((u: any) => u.id === user.id);
        if (userIndex >= 0) {
          allUsers[userIndex] = user;
          localStorage.setItem('auth_users', JSON.stringify(allUsers));
        }
      }

      // Vérifier que l'utilisateur a au moins un saloon
      if (!user.tenantIds || user.tenantIds.length === 0) {
        setError('Aucun saloon associé à ce compte. Veuillez contacter l\'administrateur.');
        setLoading(false);
        return;
      }

      // Vérifier que l'utilisateur est bien un worker (workerId doit exister et ne pas être vide)
      if (!user.workerId || user.workerId.trim() === '') {
        setError('Ce compte n\'est pas associé à un worker. Veuillez utiliser la connexion standard.');
        setLoading(false);
        return;
      }

      // Vérifier que le worker existe toujours et est actif
      // IMPORTANT: getWorkers() filtre par tenantId, mais on n'a pas encore de session
      // On doit récupérer tous les workers directement depuis localStorage
      let allWorkers: any[] = [];
      if (typeof window !== 'undefined') {
        // Récupérer tous les workers de tous les saloons
        const keys = Object.keys(localStorage);
        const workerKeys = keys.filter(key => key.startsWith('saloon_workers_'));
        workerKeys.forEach(key => {
          const data = localStorage.getItem(key);
          if (data) {
            try {
              const workers = JSON.parse(data);
              if (Array.isArray(workers)) {
                allWorkers = allWorkers.concat(workers);
              }
            } catch (e) {
              console.error('Erreur lors du parsing des workers:', e);
            }
          }
        });
      }
      console.log('Tous les workers (tous saloons):', allWorkers);
      console.log('Recherche du worker avec ID:', user.workerId);
      
      const worker = allWorkers.find((w: any) => w.id === user.workerId);
      console.log('Worker trouvé:', worker);
      
      if (!worker) {
        console.error('Worker introuvable. ID recherché:', user.workerId, 'Workers disponibles:', allWorkers.map(w => ({ id: w.id, nom: w.nom })));
        setError('Le worker associé à ce compte n\'existe plus. Veuillez contacter l\'administrateur.');
        setLoading(false);
        return;
      }

      if (!worker.actif) {
        console.error('Worker inactif:', worker);
        setError('Le worker associé à ce compte est inactif. Veuillez contacter l\'administrateur.');
        setLoading(false);
        return;
      }

      // Vérifier que le worker a un tenantId
      if (!worker.tenantId) {
        console.error('Worker sans tenantId:', worker);
        setError('Le worker associé à ce compte n\'est pas associé à un saloon. Veuillez contacter l\'administrateur.');
        setLoading(false);
        return;
      }

      // Déterminer le saloon à utiliser (priorité au saloon du worker si l'utilisateur y a accès)
      let tenantIdToUse = user.tenantIds[0];
      console.log('TenantIds de l\'utilisateur:', user.tenantIds);
      console.log('TenantId du worker:', worker.tenantId);
      
      if (worker.tenantId && user.tenantIds.includes(worker.tenantId)) {
        tenantIdToUse = worker.tenantId;
        console.log('Utilisation du tenantId du worker:', tenantIdToUse);
      } else {
        console.log('Le worker appartient à un autre saloon. Utilisation du premier saloon de l\'utilisateur:', tenantIdToUse);
        // Vérifier que l'utilisateur a au moins accès à un saloon
        if (!tenantIdToUse) {
          setError('Aucun saloon accessible. Veuillez contacter l\'administrateur.');
          setLoading(false);
          return;
        }
      }

      // Créer la session
      const session = createSession(user, tenantIdToUse);
      
      // Vérifier que le workerId est bien inclus dans la session
      if (!session.user.workerId || session.user.workerId.trim() === '') {
        console.error('Session créée sans workerId pour:', user.email, 'User workerId:', user.workerId);
        setError('Erreur lors de la création de la session. Le workerId n\'a pas été transmis correctement.');
        setLoading(false);
        return;
      }

      console.log('Connexion worker réussie:', { 
        workerId: session.user.workerId, 
        email: session.user.email,
        tenantId: session.user.currentTenantId 
      });
      
      router.push('/worker/profile');
    } catch (err: any) {
      console.error('Erreur de connexion worker:', err);
      setError(err.message || 'Une erreur est survenue lors de la connexion');
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full space-y-8">
        <div>
          <div className="flex items-center justify-center mb-4">
            <div className="bg-primary-100 dark:bg-primary-900/30 p-3 rounded-full">
              <User className="h-8 w-8 text-primary-600 dark:text-primary-400" />
            </div>
          </div>
          <h2 className="mt-6 text-center text-3xl font-extrabold text-gray-900 dark:text-gray-100">
            Connexion Worker
          </h2>
          <p className="mt-2 text-center text-sm text-gray-600 dark:text-gray-400">
            Accédez à votre espace personnel
          </p>
        </div>
        
        <form className="mt-8 space-y-6" onSubmit={handleSubmit}>
          {error && (
            <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-md p-4 flex items-start">
              <AlertCircle className="h-5 w-5 text-red-600 dark:text-red-400 mt-0.5 mr-3 flex-shrink-0" />
              <p className="text-sm text-red-700 dark:text-red-300">{error}</p>
            </div>
          )}
          
          <div className="space-y-4">
            <div>
              <label htmlFor="email" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                Email
              </label>
              <div className="mt-1 relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Mail className="h-5 w-5 text-gray-400" />
                </div>
                <input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="appearance-none relative block w-full pl-10 pr-3 py-2 border border-gray-300 dark:border-gray-600 placeholder-gray-500 dark:placeholder-gray-400 text-gray-900 dark:text-gray-100 rounded-md focus:outline-none focus:ring-primary-500 focus:border-primary-500 focus:z-10 sm:text-sm bg-white dark:bg-gray-800"
                  placeholder="votre@email.com"
                />
              </div>
            </div>

            <div>
              <label htmlFor="password" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                Mot de passe
              </label>
              <div className="mt-1 relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Lock className="h-5 w-5 text-gray-400" />
                </div>
                <input
                  id="password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="appearance-none relative block w-full pl-10 pr-10 py-2 border border-gray-300 dark:border-gray-600 placeholder-gray-500 dark:placeholder-gray-400 text-gray-900 dark:text-gray-100 rounded-md focus:outline-none focus:ring-primary-500 focus:border-primary-500 focus:z-10 sm:text-sm bg-white dark:bg-gray-800"
                  placeholder="••••••••"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
                >
                  {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                </button>
              </div>
            </div>
          </div>

          <div className="space-y-3">
            <button
              type="submit"
              disabled={loading}
              className="group relative w-full flex justify-center py-2 px-4 border border-transparent text-sm font-medium rounded-md text-white bg-primary-600 hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
            >
              {loading ? (
                'Connexion...'
              ) : (
                <>
                  <LogIn className="h-5 w-5 mr-2" />
                  Se connecter
                </>
              )}
            </button>
            
            <div className="text-center">
              <Link 
                href="/login" 
                className="inline-flex items-center text-sm text-gray-600 dark:text-gray-400 hover:text-primary-600 dark:hover:text-primary-400 transition-colors"
              >
                <ArrowLeft className="h-4 w-4 mr-1" />
                Retour à la connexion standard
              </Link>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}

