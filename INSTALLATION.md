# Guide d'Installation - Workers Saloon

Ce guide vous aidera à installer et lancer le projet Workers Saloon en local.

## 📋 Prérequis

Avant de commencer, assurez-vous d'avoir installé :

- **Docker** (version 20.10 ou supérieure)
  - Télécharger depuis : https://www.docker.com/products/docker-desktop
  - Vérifier l'installation : `docker --version`

- **Docker Compose** (version 2.0 ou supérieure)
  - Généralement inclus avec Docker Desktop
  - Vérifier l'installation : `docker-compose --version`

- **Git** (pour cloner le projet si nécessaire)
  - Télécharger depuis : https://git-scm.com/downloads

## 🚀 Installation rapide

### Étape 1 : Cloner le projet (si nécessaire)

```bash
git clone <repository-url>
cd workers-saloon
```

### Étape 2 : Mettre à jour les dépendances

Avant de démarrer, assurez-vous que les dépendances sont à jour :

```powershell
# Frontend (Next.js)
cd frontend
npm install
cd ..

# Backend Go (les dépendances seront mises à jour automatiquement dans Docker)
# Pas besoin d'installer Go localement
```

### Étape 3 : Démarrer tous les services

Utilisez le script PowerShell fourni :

```powershell
.\start.ps1
```

Ou manuellement avec Docker Compose :

```powershell
docker-compose up -d
```

Cette commande va :
- Télécharger les images Docker nécessaires
- Construire les images personnalisées (backend-java, backend-go, frontend)
- Démarrer tous les services :
  - PostgreSQL (base de données principale)
  - Keycloak DB (base de données pour Keycloak)
  - Keycloak (authentification)
  - KeyDB (cache Redis)
  - Backend Java (Spring Boot API)
  - Backend Go (services gRPC)
  - Frontend (Next.js)
  - Nginx (reverse proxy)

### Étape 4 : Vérifier le statut des services

```powershell
docker-compose ps
```

Tous les services devraient afficher le statut "Up" ou "Up (healthy)".

### Étape 5 : Attendre le démarrage complet

Les services peuvent prendre 1-2 minutes pour démarrer complètement, surtout :
- **Keycloak** : 30-60 secondes
- **Backend Java** : dépend de la compilation Maven
- **Frontend** : dépend de la compilation Next.js

Vous pouvez suivre les logs en temps réel :

```powershell
# Tous les services
docker-compose logs -f

# Un service spécifique
docker-compose logs -f backend-java
docker-compose logs -f frontend
docker-compose logs -f keycloak
```

## 🌐 Accéder aux services

Une fois tous les services démarrés, vous pouvez accéder à :

| Service | URL | Description |
|---------|-----|-------------|
| **Frontend** | http://localhost:3000 | Interface utilisateur Next.js |
| **API Spring Boot** | http://localhost:8080 | API REST principale |
| **Keycloak Admin** | http://localhost:8090 | Console d'administration Keycloak |
| **Nginx** | http://localhost:80 | Reverse proxy |

### Identifiants Keycloak (par défaut)

- **Username** : `admin`
- **Password** : `admin`

## ⚙️ Configuration (optionnel)

### Variables d'environnement

Le projet fonctionne avec des valeurs par défaut, mais vous pouvez créer un fichier `.env` à la racine pour personnaliser :

```env
# Base de données PostgreSQL
DB_NAME=workers_saloon
DB_USER=workers
DB_PASSWORD=password
DB_PORT=5432

# Keycloak
KEYCLOAK_ADMIN_USER=admin
KEYCLOAK_ADMIN_PASSWORD=admin
KEYCLOAK_PORT=8090

# Ports des services
JAVA_PORT=8080
GO_PORT=8081
FRONTEND_PORT=3000
NGINX_HTTP_PORT=80
KEYDB_PORT=6379
```

## 🛠️ Commandes utiles

### Voir les logs

```powershell
# Tous les services
docker-compose logs -f

# Un service spécifique
docker-compose logs -f <nom-service>
```

### Arrêter les services

```powershell
# Arrêter tous les services
docker-compose down

# Arrêter et supprimer les volumes (⚠️ supprime les données)
docker-compose down -v
```

### Redémarrer un service

```powershell
docker-compose restart <nom-service>
```

### Reconstruire les images

```powershell
docker-compose up -d --build
```

### Voir l'utilisation des ressources

```powershell
docker stats
```

## 🔧 Dépannage

### Les services ne démarrent pas

1. **Vérifier que les ports ne sont pas déjà utilisés** :
   ```powershell
   netstat -ano | findstr :3000
   netstat -ano | findstr :8080
   netstat -ano | findstr :8090
   ```

2. **Vérifier les logs pour identifier l'erreur** :
   ```powershell
   docker-compose logs
   ```

3. **Vérifier l'espace disque disponible** :
   ```powershell
   docker system df
   ```

### Keycloak ne démarre pas

Keycloak peut prendre 30-60 secondes pour démarrer. Vérifiez les logs :

```powershell
docker-compose logs -f keycloak
```

Attendez le message "Keycloak is ready" dans les logs.

### Le frontend ne se connecte pas à l'API

Vérifiez que :
- Le backend Java est démarré et accessible sur http://localhost:8080
- Les variables d'environnement `NEXT_PUBLIC_API_URL` sont correctes
- Le CORS est configuré correctement dans le backend

### Problèmes de base de données

Si vous avez des problèmes avec la base de données :

```powershell
# Supprimer les volumes et redémarrer
docker-compose down -v
docker-compose up -d
```

⚠️ **Attention** : Cela supprimera toutes les données de la base de données.

### Erreurs de build

Si vous rencontrez des erreurs lors du build :

1. **Frontend** : Vérifiez que `package-lock.json` est à jour :
   ```powershell
   cd frontend
   npm install
   ```

2. **Backend Java** : Vérifiez que Maven peut télécharger les dépendances

3. **Backend Go** : Les dépendances seront mises à jour automatiquement dans le Dockerfile

## 📚 Développement local (sans Docker)

Si vous préférez développer sans Docker, vous pouvez démarrer chaque service individuellement :

### Backend Java

```bash
cd backend-java
mvn clean install
mvn spring-boot:run
```

Le backend sera accessible sur http://localhost:8080

**Variables d'environnement nécessaires :**
- `SPRING_DATASOURCE_URL=jdbc:postgresql://localhost:5432/workers_saloon`
- `SPRING_DATASOURCE_USERNAME=workers`
- `SPRING_DATASOURCE_PASSWORD=password`
- `KEYCLOAK_ISSUER_URI=http://localhost:8090/realms/workers-saloon`

### Backend Go

```bash
cd backend-go
go mod download
go run cmd/calculator/main.go
go run cmd/notification/main.go
```

### Frontend Next.js

```bash
cd frontend
npm install
npm run dev
```

Le frontend sera accessible sur http://localhost:3000

**Variables d'environnement nécessaires :**
- `NEXT_PUBLIC_KEYCLOAK_URL=http://localhost:8090`
- `NEXT_PUBLIC_KEYCLOAK_REALM=workers-saloon`
- `NEXT_PUBLIC_KEYCLOAK_CLIENT_ID=workers-frontend`
- `NEXT_PUBLIC_API_URL=http://localhost:8080/api`

## 🎯 Première connexion

1. Accédez à http://localhost:3000
2. Créez un compte ou connectez-vous
3. Le système utilisera Keycloak pour l'authentification

## 📖 Documentation supplémentaire

- `README.md` : Documentation générale du projet
- `docs/DEPLOYMENT.md` : Guide de déploiement en production
- `docs/instructions.md` : Instructions détaillées

## 💡 Astuces

- Utilisez `docker-compose ps` pour vérifier rapidement l'état de tous les services
- Les logs sont très utiles pour diagnostiquer les problèmes
- Keycloak peut prendre du temps au premier démarrage (import du realm)
- Les données sont persistées dans des volumes Docker, elles survivent aux redémarrages

## 🆘 Support

Si vous rencontrez des problèmes :

1. Vérifiez les logs : `docker-compose logs`
2. Consultez la section Dépannage ci-dessus
3. Vérifiez que tous les prérequis sont installés
4. Assurez-vous d'avoir suffisamment d'espace disque et de mémoire

