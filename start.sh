#!/bin/bash

# Script de démarrage pour Workers Saloon
# Usage: ./start.sh

echo "========================================"
echo "  Workers Saloon - Démarrage"
echo "========================================"
echo ""

# Vérifier Docker
echo "Vérification de Docker..."
if command -v docker &> /dev/null; then
    echo "✓ Docker installé: $(docker --version)"
else
    echo "✗ Docker n'est pas installé ou n'est pas dans le PATH"
    exit 1
fi

# Vérifier Docker Compose
echo "Vérification de Docker Compose..."
if command -v docker-compose &> /dev/null; then
    echo "✓ Docker Compose installé: $(docker-compose --version)"
else
    echo "✗ Docker Compose n'est pas installé ou n'est pas dans le PATH"
    exit 1
fi

echo ""
echo "Démarrage des services..."
echo ""

# Démarrer les services
docker-compose up -d

if [ $? -eq 0 ]; then
    echo ""
    echo "========================================"
    echo "  Services démarrés avec succès!"
    echo "========================================"
    echo ""
    echo "Services disponibles:"
    echo "  - Frontend:        http://localhost:3000"
    echo "  - API Spring Boot: http://localhost:8080"
    echo "  - Keycloak:        http://localhost:8090"
    echo "  - Nginx:           http://localhost:80"
    echo ""
    echo "Pour voir les logs: docker-compose logs -f"
    echo "Pour arrêter:       docker-compose down"
    echo ""
    echo "Les services peuvent prendre 1-2 minutes pour démarrer complètement."
else
    echo ""
    echo "✗ Erreur lors du démarrage des services"
    echo "Vérifiez les logs avec: docker-compose logs"
    exit 1
fi

