# Génération des icônes PWA

Pour générer les icônes PNG nécessaires à la PWA, vous avez plusieurs options :

## Option 1 : Utiliser le générateur HTML (Recommandé)

1. Ouvrez le fichier `scripts/generate-icons.html` dans votre navigateur
2. Cliquez sur les boutons pour générer et télécharger les icônes
3. Placez les fichiers `icon-192x192.png` et `icon-512x512.png` dans le dossier `public/`

## Option 2 : Utiliser un service en ligne

1. Allez sur https://realfavicongenerator.net/ ou https://www.pwabuilder.com/imageGenerator
2. Téléchargez une image de votre logo (minimum 512x512px)
3. Générez les icônes aux tailles requises
4. Placez les fichiers dans le dossier `public/`

## Option 3 : Utiliser Node.js avec Sharp

```bash
npm install sharp --save-dev
node scripts/generate-icons.js
```

## Tailles requises

- `icon-192x192.png` - Pour Android et certaines plateformes
- `icon-512x512.png` - Pour les écrans haute résolution et le splash screen

Les icônes doivent être au format PNG avec transparence supportée.

