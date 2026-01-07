'use client';

import Link from 'next/link';
import { ShieldX, Home } from 'lucide-react';

export default function UnauthorizedPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900 px-4">
      <div className="max-w-md w-full text-center">
        <ShieldX className="h-24 w-24 text-red-500 mx-auto mb-4" />
        <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100 mb-2">
          Accès non autorisé
        </h1>
        <p className="text-gray-600 dark:text-gray-400 mb-8">
          Vous n&apos;avez pas les permissions nécessaires pour accéder à cette page.
        </p>
        <Link
          href="/"
          className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-primary-600 hover:bg-primary-700"
        >
          <Home className="w-4 h-4 mr-2" />
          Retour à l&apos;accueil
        </Link>
      </div>
    </div>
  );
}

