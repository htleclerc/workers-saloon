# Guide de Migration vers GitHub

Ce guide vous accompagne pour migrer le projet Workers Saloon vers GitHub.

## Étape 1 : Configuration de Git (si pas déjà fait)

### Configurer votre identité Git

```bash
# Configuration globale (pour tous vos projets)
git config --global user.name "Votre Nom"
git config --global user.email "votre.email@example.com"

# OU configuration locale (uniquement pour ce projet)
git config user.name "Votre Nom"
git config user.email "votre.email@example.com"
```

## Étape 2 : Effectuer le premier commit

Le dépôt Git est déjà initialisé. Il vous suffit de :

```bash
# Vérifier que tous les fichiers sont prêts
git status

# Faire le premier commit
git commit -m "feat: initial commit - Workers Saloon application"

# Créer les branches develop et staging
git branch develop
git branch staging

# Créer le tag de version initiale
git tag -a v1.0.0 -m "Version 1.0.0 - Initial release"
```

## Étape 3 : Créer le dépôt sur GitHub

1. **Connectez-vous à GitHub** : [https://github.com](https://github.com)

2. **Créez un nouveau dépôt** :
   - Cliquez sur le bouton "+" en haut à droite
   - Sélectionnez "New repository"
   - Nom du dépôt : `workers-saloon` (ou le nom de votre choix)
   - Description : "Application de gestion de saloon de coiffure avec architecture multi-backends"
   - Visibilité : **Public** ou **Private** (selon vos préférences)
   - **NE PAS** cocher "Initialize this repository with a README" (le projet a déjà un README)
   - **NE PAS** ajouter de .gitignore ou de licence (déjà présents)
   - Cliquez sur "Create repository"

3. **Copiez l'URL du dépôt** :
   - HTTPS : `https://github.com/VOTRE_USERNAME/workers-saloon.git`
   - SSH : `git@github.com:VOTRE_USERNAME/workers-saloon.git`

## Étape 4 : Connecter le dépôt local à GitHub

```bash
# Ajouter le remote (remplacez VOTRE_USERNAME par votre nom d'utilisateur GitHub)
git remote add origin https://github.com/VOTRE_USERNAME/workers-saloon.git

# OU si vous utilisez SSH
git remote add origin git@github.com:VOTRE_USERNAME/workers-saloon.git

# Vérifier que le remote est bien configuré
git remote -v
```

## Étape 5 : Pousser le code vers GitHub

```bash
# Pousser la branche main
git push -u origin main

# Pousser les autres branches
git push -u origin develop
git push -u origin staging

# Pousser les tags
git push origin v1.0.0
# OU pour pousser tous les tags
git push origin --tags
```

## Étape 6 : Configurer les branches de protection (Recommandé)

Sur GitHub, allez dans **Settings** → **Branches** et configurez :

### Branche `main` (Production)
- ✅ Require a pull request before merging
- ✅ Require approvals (1 approbation minimum)
- ✅ Require status checks to pass before merging
- ✅ Require branches to be up to date before merging
- ✅ Include administrators

### Branche `develop` (Développement)
- ✅ Require a pull request before merging
- ✅ Require status checks to pass before merging

## Étape 7 : Vérification

```bash
# Vérifier que tout est bien synchronisé
git fetch origin
git branch -a

# Vous devriez voir :
# * main
#   develop
#   staging
#   remotes/origin/main
#   remotes/origin/develop
#   remotes/origin/staging
```

## Structure de branches Git Flow

```
main (production)
├── develop (développement)
├── staging (pré-production)
└── feature/* (fonctionnalités)
```

### Workflow recommandé

1. **Développement** : Créez des branches `feature/*` depuis `develop`
2. **Intégration** : Mergez `feature/*` dans `develop` via Pull Request
3. **Staging** : Mergez `develop` dans `staging` pour les tests
4. **Production** : Mergez `staging` dans `main` pour le déploiement

## Commandes utiles

```bash
# Voir l'état du dépôt
git status

# Voir les branches
git branch -a

# Voir les remotes
git remote -v

# Récupérer les dernières modifications
git fetch origin

# Mettre à jour la branche locale
git pull origin main

# Créer une nouvelle branche feature
git checkout -b feature/ma-fonctionnalite develop

# Pousser une nouvelle branche
git push -u origin feature/ma-fonctionnalite
```

## Dépannage

### Erreur : "remote origin already exists"
```bash
# Supprimer le remote existant
git remote remove origin

# Réajouter le remote
git remote add origin https://github.com/VOTRE_USERNAME/workers-saloon.git
```

### Erreur : "failed to push some refs"
```bash
# Récupérer les modifications distantes d'abord
git pull origin main --rebase

# Puis pousser
git push origin main
```

### Erreur d'authentification
- Pour HTTPS : Utilisez un Personal Access Token au lieu du mot de passe
  - GitHub → Settings → Developer settings → Personal access tokens → Generate new token
  - Scopes : `repo` (accès complet aux dépôts)
- Pour SSH : Configurez vos clés SSH
  - [Guide GitHub SSH](https://docs.github.com/en/authentication/connecting-to-github-with-ssh)

## Prochaines étapes

Une fois la migration terminée, vous pouvez :
1. Configurer les GitHub Actions pour le CI/CD
2. Ajouter des collaborateurs au projet
3. Configurer les webhooks pour l'intégration continue
4. Mettre en place le déploiement automatique

## Support

Pour toute question :
- [Documentation GitHub](https://docs.github.com)
- [Git Flow Workflow](https://www.atlassian.com/git/tutorials/comparing-workflows/gitflow-workflow)

