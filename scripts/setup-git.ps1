# Script de configuration Git et preparation pour GitHub
# Workers Saloon - Migration vers GitHub

Write-Host "=== Configuration Git pour Workers Saloon ===" -ForegroundColor Cyan
Write-Host ""

# Verifier si Git est installe
$gitCheck = git --version 2>&1
if ($LASTEXITCODE -eq 0) {
    Write-Host "[OK] Git installe : $gitCheck" -ForegroundColor Green
} else {
    Write-Host "[ERREUR] Git n'est pas installe. Veuillez l'installer depuis https://git-scm.com" -ForegroundColor Red
    exit 1
}

# Configuration de l'identite Git
Write-Host ""
Write-Host "Configuration de l'identite Git..." -ForegroundColor Yellow

$currentName = git config user.name 2>&1
$currentEmail = git config user.email 2>&1

if ($currentName -and $currentEmail -and $currentName -ne "" -and $currentEmail -ne "") {
    Write-Host "[OK] Identite Git deja configuree :" -ForegroundColor Green
    Write-Host "  Nom : $currentName" -ForegroundColor Gray
    Write-Host "  Email : $currentEmail" -ForegroundColor Gray
    $useCurrent = Read-Host "Utiliser cette identite ? (O/N)"
    if ($useCurrent -ne "O" -and $useCurrent -ne "o" -and $useCurrent -ne "") {
        $name = Read-Host "Entrez votre nom"
        $email = Read-Host "Entrez votre email"
        git config user.name $name
        git config user.email $email
        Write-Host "[OK] Identite Git configuree" -ForegroundColor Green
    }
} else {
    Write-Host "Configuration de l'identite Git requise" -ForegroundColor Yellow
    $name = Read-Host "Entrez votre nom"
    $email = Read-Host "Entrez votre email"
    git config user.name $name
    git config user.email $email
    Write-Host "[OK] Identite Git configuree" -ForegroundColor Green
}

# Verifier l'etat du depot
Write-Host ""
Write-Host "Verification de l'etat du depot..." -ForegroundColor Yellow
$status = git status --short 2>&1

if ($status -and $status.Count -gt 0) {
    Write-Host "[OK] Fichiers prets a etre commites" -ForegroundColor Green
    
    # Creer les branches si elles n'existent pas
    Write-Host ""
    Write-Host "Creation de la structure de branches..." -ForegroundColor Yellow
    
    $branches = git branch --list 2>&1
    if ($branches -notmatch "develop") {
        git branch develop 2>&1 | Out-Null
        Write-Host "[OK] Branche 'develop' creee" -ForegroundColor Green
    }
    
    if ($branches -notmatch "staging") {
        git branch staging 2>&1 | Out-Null
        Write-Host "[OK] Branche 'staging' creee" -ForegroundColor Green
    }
    
    # Faire le premier commit
    Write-Host ""
    Write-Host "Creation du premier commit..." -ForegroundColor Yellow
    git commit -m "feat: initial commit - Workers Saloon application" 2>&1 | Out-Null
    
    if ($LASTEXITCODE -eq 0) {
        Write-Host "[OK] Premier commit cree avec succes" -ForegroundColor Green
        
        # Creer le tag
        Write-Host ""
        Write-Host "Creation du tag v1.0.0..." -ForegroundColor Yellow
        git tag -a v1.0.0 -m "Version 1.0.0 - Initial release" 2>&1 | Out-Null
        Write-Host "[OK] Tag v1.0.0 cree" -ForegroundColor Green
        
        Write-Host ""
        Write-Host "=== Configuration terminee avec succes ! ===" -ForegroundColor Green
        Write-Host ""
        Write-Host "Prochaines etapes :" -ForegroundColor Cyan
        Write-Host "1. Creez un depot sur GitHub (voir docs/GIT_MIGRATION.md)" -ForegroundColor White
        Write-Host "2. Ajoutez le remote : git remote add origin https://github.com/VOTRE_USERNAME/workers-saloon.git" -ForegroundColor White
        Write-Host "3. Poussez le code : git push -u origin main" -ForegroundColor White
        Write-Host "4. Poussez les autres branches : git push -u origin develop staging" -ForegroundColor White
        Write-Host "5. Poussez les tags : git push origin --tags" -ForegroundColor White
    } else {
        Write-Host "[ERREUR] Erreur lors de la creation du commit" -ForegroundColor Red
        exit 1
    }
} else {
    Write-Host "[OK] Aucun fichier a commiter (deja commite ou depot vide)" -ForegroundColor Green
    
    # Verifier s'il y a des commits
    $commits = git log --oneline 2>&1
    if ($commits -match "fatal") {
        Write-Host "[ATTENTION] Aucun commit trouve. Verifiez que les fichiers sont bien ajoutes." -ForegroundColor Yellow
    } else {
        Write-Host "[OK] Commits existants trouves" -ForegroundColor Green
    }
}

Write-Host ""
Write-Host "Branches disponibles :" -ForegroundColor Cyan
git branch -a

Write-Host ""
Write-Host "Tags disponibles :" -ForegroundColor Cyan
git tag -l
