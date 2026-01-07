// Script pour nettoyer les sessions et données d'authentification
// À exécuter dans la console du navigateur

if (typeof window !== 'undefined') {
  // Supprimer les sessions
  localStorage.removeItem('auth_session');
  
  // Optionnel : supprimer aussi les utilisateurs et tenants
  // Décommentez les lignes suivantes si vous voulez tout nettoyer
  // localStorage.removeItem('auth_users');
  // localStorage.removeItem('auth_tenants');
  
  console.log('✅ Sessions supprimées avec succès');
  console.log('Rechargez la page pour voir les changements');
} else {
  console.log('❌ Ce script doit être exécuté dans le navigateur');
}

