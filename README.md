# Workers Saloon - Architecture Multi-Backends

Application de gestion de saloon de coiffure avec architecture multi-backends (Spring Boot + Go), authentification Keycloak, cache KeyDB, CDN Nginx, et système SaaS.

## Architecture

- **Frontend**: Next.js 14+ (App Router)
- **Backend Java**: Spring Boot 3.2+ (API REST principale)
- **Backend Go**: Services spécialisés (calculs, notifications, IA)
- **Authentification**: Keycloak (IAM centralisé)
- **Base de données**: PostgreSQL
- **Cache**: KeyDB (compatible Redis)
- **Reverse Proxy/CDN**: Nginx

## Structure du projet

```
workers-saloon/
├── frontend/              # Next.js Frontend
├── backend-java/          # Spring Boot API
├── backend-go/            # Services Go
├── keycloak/              # Configuration Keycloak
├── nginx/                 # Configuration Nginx
├── shared/                # Code partagé (protos, schemas)
└── docker-compose.yml     # Orchestration complète
```

## Démarrage rapide

1. **Cloner le projet**
```bash
git clone <repository-url>
cd workers-saloon
```

2. **Configurer les variables d'environnement**
```bash
cp .env.example .env
# Éditer .env avec vos valeurs
```

3. **Démarrer avec Docker Compose**
```bash
docker-compose up -d
```

4. **Accéder aux services**
- Frontend: http://localhost:3000
- API Spring Boot: http://localhost:8080
- Keycloak: http://localhost:8090
- Nginx: http://localhost:80

## Plans SaaS

- **Gratuit**: 3 workers, 50 clients
- **Pro**: 20 workers, 1000 clients, Marketing IA, Prospecting
- **Enterprise**: Toutes les fonctionnalités, pas de limite

## Développement

### Backend Java
```bash
cd backend-java
mvn spring-boot:run
```

### Backend Go
```bash
cd backend-go
go run cmd/calculator/main.go
go run cmd/notification/main.go
```

### Frontend
```bash
cd frontend
npm install
npm run dev
```

## Documentation

- `INSTALLATION.md` : Guide d'installation et de démarrage complet
- `docs/DEPLOYMENT.md` : Guide de déploiement en production
- `docs/instructions.md` : Instructions détaillées
