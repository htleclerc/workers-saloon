# Script de démarrage pour Workers Saloon
# Usage: .\start.ps1

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "  Workers Saloon - Démarrage" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# Vérifier Docker
Write-Host "Vérification de Docker..." -ForegroundColor Yellow
try {
    $dockerVersion = docker --version
    Write-Host "✓ Docker installé: $dockerVersion" -ForegroundColor Green
} catch {
    Write-Host "✗ Docker n'est pas installé ou n'est pas dans le PATH" -ForegroundColor Red
    exit 1
}

# Vérifier Docker Compose
Write-Host "Vérification de Docker Compose..." -ForegroundColor Yellow
try {
    $composeVersion = docker-compose --version
    Write-Host "✓ Docker Compose installé: $composeVersion" -ForegroundColor Green
} catch {
    Write-Host "✗ Docker Compose n'est pas installé ou n'est pas dans le PATH" -ForegroundColor Red
    exit 1
}

Write-Host ""
Write-Host "Démarrage des services..." -ForegroundColor Yellow
Write-Host ""

# Démarrer les services
docker-compose up -d

if ($LASTEXITCODE -eq 0) {
    Write-Host ""
    Write-Host "========================================" -ForegroundColor Green
    Write-Host "  Services démarrés avec succès!" -ForegroundColor Green
    Write-Host "========================================" -ForegroundColor Green
    Write-Host ""
    Write-Host "Services disponibles:" -ForegroundColor Cyan
    Write-Host "  - Frontend:        http://localhost:3000" -ForegroundColor White
    Write-Host "  - API Spring Boot: http://localhost:8080" -ForegroundColor White
    Write-Host "  - Keycloak:        http://localhost:8090" -ForegroundColor White
    Write-Host "  - Nginx:           http://localhost:80" -ForegroundColor White
    Write-Host ""
    Write-Host "Pour voir les logs: docker-compose logs -f" -ForegroundColor Yellow
    Write-Host "Pour arrêter:       docker-compose down" -ForegroundColor Yellow
    Write-Host ""
    Write-Host "Les services peuvent prendre 1-2 minutes pour démarrer complètement." -ForegroundColor Yellow
} else {
    Write-Host ""
    Write-Host "✗ Erreur lors du démarrage des services" -ForegroundColor Red
    Write-Host "Vérifiez les logs avec: docker-compose logs" -ForegroundColor Yellow
    exit 1
}

