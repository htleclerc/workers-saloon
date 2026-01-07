# Guide de déploiement - Braiders Salon

Ce guide explique comment déployer l'application Braiders Salon en production avec Vercel et configurer le pipeline CI/CD.

## Vue d'ensemble

L'application utilise :
- **Vercel** pour l'hébergement et le déploiement automatique
- **GitHub Actions** pour les tests automatisés avant déploiement
- **Environnements multiples** : staging et production

## Architecture de déploiement

```
┌─────────────┐
│   GitHub    │
│  (Code)     │
└──────┬──────┘
       │
       ├─────────────────┐
       │                 │
       ▼                 ▼
┌─────────────┐   ┌──────────────┐
│ GitHub      │   │   Vercel    │
│ Actions     │   │ (Déploiement)│
│ (Tests CI)  │   │              │
└─────────────┘   └──────────────┘
```

## Prérequis

1. Un compte GitHub avec le dépôt du projet
2. Un compte Vercel (gratuit) : [https://vercel.com](https://vercel.com)
3. Node.js 20.x installé localement (pour les tests)

## Configuration Vercel

### Étape 1 : Connecter le dépôt GitHub

1. Connectez-vous à [Vercel](https://vercel.com)
2. Cliquez sur **"Add New Project"**
3. Importez votre dépôt GitHub
4. Autorisez Vercel à accéder à votre dépôt si nécessaire

### Étape 2 : Configuration du projet

Vercel détectera automatiquement Next.js. Les paramètres suivants sont déjà configurés dans `vercel.json` :

- **Framework Preset** : Next.js
- **Build Command** : `npm run build`
- **Output Directory** : `.next` (automatique pour Next.js)
- **Install Command** : `npm install`

### Étape 3 : Configuration des environnements

Vercel configure automatiquement les environnements :

- **Production** : Branche `main`
  - Déploiement automatique à chaque push
  - URL de production : `https://votre-projet.vercel.app`

- **Preview** : Toutes les autres branches (y compris `develop` et `staging`)
  - Déploiement automatique pour chaque push
  - URL unique par branche : `https://votre-projet-git-branche.vercel.app`
  - Déploiement automatique pour chaque Pull Request

### Étape 4 : Variables d'environnement

Pour l'instant, aucune variable d'environnement n'est nécessaire car l'application utilise localStorage.

Si vous devez ajouter des variables d'environnement plus tard :

1. Allez dans **Project Settings** → **Environment Variables**
2. Ajoutez vos variables pour chaque environnement (Production, Preview, Development)

## Pipeline CI/CD

### GitHub Actions

Le workflow CI est configuré dans `.github/workflows/ci.yml` et s'exécute automatiquement sur :

- Chaque push sur les branches `main`, `develop`, `staging`
- Chaque Pull Request vers ces branches

#### Étapes du pipeline

1. **Checkout** : Récupération du code
2. **Setup Node.js** : Installation de Node.js 20.x
3. **Install dependencies** : `npm ci` (installation propre)
4. **Run ESLint** : Vérification du code avec ESLint
5. **Type Check** : Vérification TypeScript (`tsc --noEmit`)
6. **Build** : Compilation de l'application (`npm run build`)

Si une étape échoue, le pipeline s'arrête et vous recevez une notification.

### Vérification locale des tests

Avant de pousser votre code, vous pouvez exécuter les tests localement :

```bash
# Tests complets (lint + type-check + build)
npm run test:ci

# Ou étape par étape
npm run lint          # Vérification ESLint
npm run type-check    # Vérification TypeScript
npm run build         # Build de production
```

## Workflow de développement recommandé

### Pour le développement quotidien

1. Créez une branche depuis `develop` :
   ```bash
   git checkout -b feature/ma-fonctionnalite develop
   ```

2. Développez et testez localement :
   ```bash
   npm run dev
   ```

3. Vérifiez que tout fonctionne :
   ```bash
   npm run test:ci
   ```

4. Commitez et poussez :
   ```bash
   git add .
   git commit -m "feat: ajout de ma fonctionnalité"
   git push origin feature/ma-fonctionnalite
   ```

5. Créez une Pull Request vers `develop`
   - GitHub Actions exécutera automatiquement les tests
   - Vercel créera automatiquement un déploiement preview

### Pour le staging

1. Une fois votre PR mergée dans `develop` :
   - Vercel déploie automatiquement sur une URL preview
   - Testez l'application sur cette URL

2. Si tout est OK, créez une PR de `develop` vers `main`

### Pour la production

1. Mergez `develop` dans `main` :
   ```bash
   git checkout main
   git merge develop
   git push origin main
   ```

2. Vercel déploie automatiquement en production
3. L'application est disponible sur l'URL de production

## Branches et environnements

| Branche | Environnement | URL | Déploiement |
|---------|---------------|-----|-------------|
| `main` | Production | `https://votre-projet.vercel.app` | Automatique à chaque push |
| `develop` / `staging` | Preview | `https://votre-projet-git-develop.vercel.app` | Automatique à chaque push |
| Autres branches | Preview | `https://votre-projet-git-branche.vercel.app` | Automatique à chaque push |
| Pull Requests | Preview | `https://votre-projet-pr-123.vercel.app` | Automatique pour chaque PR |

## Monitoring et logs

### Vercel

- **Dashboard** : [https://vercel.com/dashboard](https://vercel.com/dashboard)
- Consultez les logs de déploiement dans le dashboard Vercel
- Les erreurs de build sont visibles directement dans l'interface

### GitHub Actions

- Consultez les résultats des tests dans l'onglet **Actions** de votre dépôt GitHub
- Les notifications sont envoyées par email en cas d'échec

## Dépannage

### Le build échoue sur Vercel

1. Vérifiez les logs dans le dashboard Vercel
2. Testez localement avec `npm run build`
3. Vérifiez que toutes les dépendances sont dans `package.json`

### Les tests GitHub Actions échouent

1. Consultez les logs dans l'onglet **Actions** de GitHub
2. Exécutez les tests localement : `npm run test:ci`
3. Vérifiez que votre code respecte les règles ESLint

### Le déploiement ne se déclenche pas

1. Vérifiez que Vercel est bien connecté à votre dépôt GitHub
2. Vérifiez que vous avez poussé sur la bonne branche
3. Vérifiez les paramètres du projet dans Vercel

## Scripts disponibles

| Script | Description |
|--------|-------------|
| `npm run dev` | Serveur de développement local |
| `npm run build` | Build de production |
| `npm run start` | Serveur de production local |
| `npm run lint` | Vérification ESLint |
| `npm run type-check` | Vérification TypeScript |
| `npm run test` | Tests rapides (lint + type-check) |
| `npm run test:ci` | Tests complets pour CI (lint + type-check + build) |

## Sécurité

Les headers de sécurité suivants sont configurés dans `vercel.json` :

- `X-Content-Type-Options: nosniff`
- `X-Frame-Options: DENY`
- `X-XSS-Protection: 1; mode=block`
- `Referrer-Policy: strict-origin-when-cross-origin`

## Support

Pour toute question ou problème :
1. Consultez la [documentation Vercel](https://vercel.com/docs)
2. Consultez la [documentation GitHub Actions](https://docs.github.com/en/actions)
3. Vérifiez les logs dans les dashboards respectifs

## Notes importantes

- L'application utilise localStorage, donc chaque utilisateur a ses propres données
- Pas de backend nécessaire pour le déploiement
- Next.js 14 est optimisé pour Vercel (déploiement natif)
- Les déploiements preview sont automatiques et gratuits
- La production est gratuite sur le plan Hobby de Vercel

