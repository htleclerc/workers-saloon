'use client';

import { useEffect, useState } from 'react';
import { getSession, getTenant } from '@/lib/auth';

export default function ColorTheme() {
  const [styleId] = useState('dynamic-primary-colors');

  useEffect(() => {
    const applyColors = () => {
      const session = getSession();
      if (!session) return;

      const tenant = getTenant(session.user.currentTenantId);
      const primaryColor = tenant?.settings?.primaryColor || '#c026d3';
      const secondaryColor = tenant?.settings?.secondaryColor || '#e879f9';

      // Fonction pour générer les nuances
      const generateShades = (baseColor: string) => {
        const hex = baseColor.replace('#', '');
        const r = parseInt(hex.substring(0, 2), 16);
        const g = parseInt(hex.substring(2, 4), 16);
        const b = parseInt(hex.substring(4, 6), 16);

        const lighten = (amount: number) => {
          return `rgb(${Math.min(255, r + amount)}, ${Math.min(255, g + amount)}, ${Math.min(255, b + amount)})`;
        };

        const darken = (amount: number) => {
          return `rgb(${Math.max(0, r - amount)}, ${Math.max(0, g - amount)}, ${Math.max(0, b - amount)})`;
        };

        return {
          '50': lighten(200),
          '100': lighten(150),
          '200': lighten(100),
          '300': lighten(50),
          '400': lighten(25),
          '500': baseColor,
          '600': darken(25),
          '700': darken(50),
          '800': darken(100),
          '900': darken(150),
        };
      };

      const root = document.documentElement;
      const primaryShades = generateShades(primaryColor);

      // Appliquer toutes les nuances via CSS variables
      root.style.setProperty('--color-primary', primaryColor);
      root.style.setProperty('--color-primary-50', primaryShades['50']);
      root.style.setProperty('--color-primary-100', primaryShades['100']);
      root.style.setProperty('--color-primary-200', primaryShades['200']);
      root.style.setProperty('--color-primary-300', primaryShades['300']);
      root.style.setProperty('--color-primary-400', primaryShades['400']);
      root.style.setProperty('--color-primary-500', primaryShades['500']);
      root.style.setProperty('--color-primary-600', primaryShades['600']);
      root.style.setProperty('--color-primary-700', primaryShades['700']);
      root.style.setProperty('--color-primary-800', primaryShades['800']);
      root.style.setProperty('--color-primary-900', primaryShades['900']);
      root.style.setProperty('--color-secondary', secondaryColor);

      // Créer ou mettre à jour le style tag pour surcharger les classes Tailwind
      let styleTag = document.getElementById(styleId) as HTMLStyleElement;
      if (!styleTag) {
        styleTag = document.createElement('style');
        styleTag.id = styleId;
        document.head.appendChild(styleTag);
      }

      // Injecter les styles CSS qui surchargent les classes Tailwind primary
      styleTag.textContent = `
        .bg-primary-50 { background-color: ${primaryShades['50']} !important; }
        .bg-primary-100 { background-color: ${primaryShades['100']} !important; }
        .bg-primary-200 { background-color: ${primaryShades['200']} !important; }
        .bg-primary-300 { background-color: ${primaryShades['300']} !important; }
        .bg-primary-400 { background-color: ${primaryShades['400']} !important; }
        .bg-primary-500 { background-color: ${primaryShades['500']} !important; }
        .bg-primary-600 { background-color: ${primaryShades['600']} !important; }
        .bg-primary-700 { background-color: ${primaryShades['700']} !important; }
        .bg-primary-800 { background-color: ${primaryShades['800']} !important; }
        .bg-primary-900 { background-color: ${primaryShades['900']} !important; }
        
        .text-primary-50 { color: ${primaryShades['50']} !important; }
        .text-primary-100 { color: ${primaryShades['100']} !important; }
        .text-primary-200 { color: ${primaryShades['200']} !important; }
        .text-primary-300 { color: ${primaryShades['300']} !important; }
        .text-primary-400 { color: ${primaryShades['400']} !important; }
        .text-primary-500 { color: ${primaryShades['500']} !important; }
        .text-primary-600 { color: ${primaryShades['600']} !important; }
        .text-primary-700 { color: ${primaryShades['700']} !important; }
        .text-primary-800 { color: ${primaryShades['800']} !important; }
        .text-primary-900 { color: ${primaryShades['900']} !important; }
        
        .border-primary-50 { border-color: ${primaryShades['50']} !important; }
        .border-primary-100 { border-color: ${primaryShades['100']} !important; }
        .border-primary-200 { border-color: ${primaryShades['200']} !important; }
        .border-primary-300 { border-color: ${primaryShades['300']} !important; }
        .border-primary-400 { border-color: ${primaryShades['400']} !important; }
        .border-primary-500 { border-color: ${primaryShades['500']} !important; }
        .border-primary-600 { border-color: ${primaryShades['600']} !important; }
        .border-primary-700 { border-color: ${primaryShades['700']} !important; }
        .border-primary-800 { border-color: ${primaryShades['800']} !important; }
        .border-primary-900 { border-color: ${primaryShades['900']} !important; }
        
        .ring-primary-500 { --tw-ring-color: ${primaryShades['500']} !important; }
        .ring-primary-400 { --tw-ring-color: ${primaryShades['400']} !important; }
        
        .hover\\:bg-primary-700:hover { background-color: ${primaryShades['700']} !important; }
        .hover\\:bg-primary-600:hover { background-color: ${primaryShades['600']} !important; }
        .dark .bg-primary-500 { background-color: ${primaryShades['500']} !important; }
        .dark .bg-primary-600 { background-color: ${primaryShades['600']} !important; }
        .dark .text-primary-400 { color: ${primaryShades['400']} !important; }
        .dark .text-primary-600 { color: ${primaryShades['600']} !important; }
        .dark .border-primary-400 { border-color: ${primaryShades['400']} !important; }
        .dark .bg-primary-900\\/20 { background-color: ${primaryShades['900']}33 !important; }
      `;
    };

    applyColors();

    // Écouter les changements
    const handleThemeUpdate = () => {
      applyColors();
    };

    window.addEventListener('themeUpdated', handleThemeUpdate);
    return () => window.removeEventListener('themeUpdated', handleThemeUpdate);
  }, [styleId]);

  return null;
}

