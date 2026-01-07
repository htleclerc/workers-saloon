'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { getSession } from '@/lib/auth';
import { UserRole } from '@/types';
import { canAccess } from '@/lib/permissions';

interface AuthGuardProps {
  children: React.ReactNode;
  requiredRole?: UserRole | UserRole[];
  redirectTo?: string;
}

export default function AuthGuard({ 
  children, 
  requiredRole,
  redirectTo = '/login' 
}: AuthGuardProps) {
  const router = useRouter();
  const [isAuthorized, setIsAuthorized] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const session = getSession();
    
    if (!session) {
      router.push(redirectTo);
      return;
    }

    if (requiredRole && !canAccess(requiredRole)) {
      router.push('/unauthorized');
      return;
    }

    setIsAuthorized(true);
    setIsLoading(false);
    // router est stable dans Next.js 13+, mais on garde les autres dépendances
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [requiredRole, redirectTo]);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 mx-auto"></div>
          <p className="mt-4 text-gray-600 dark:text-gray-400">Chargement...</p>
        </div>
      </div>
    );
  }

  if (!isAuthorized) {
    return null;
  }

  return <>{children}</>;
}

