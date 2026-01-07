'use client';

import { useEffect } from 'react';
import { initializeData } from '@/lib/storage';
import { getSession } from '@/lib/auth';

export default function ClientInitializer() {
  useEffect(() => {
    const session = getSession();
    if (session) {
      initializeData(session.user.currentTenantId);
    }
  }, []);

  return null;
}

