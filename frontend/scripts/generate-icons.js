// Script pour générer les icônes PWA
// Nécessite: npm install sharp (optionnel) ou utilisez le fichier HTML dans scripts/generate-icons.html

const fs = require('fs');
const path = require('path');

// Pour l'instant, ce script crée des instructions
// Pour générer les vraies icônes PNG, vous pouvez:
// 1. Utiliser le fichier HTML: scripts/generate-icons.html (ouvrir dans le navigateur)
// 2. Utiliser un outil en ligne comme https://realfavicongenerator.net/
// 3. Installer sharp: npm install sharp --save-dev
//    puis utiliser le code ci-dessous

console.log('Pour générer les icônes PNG:');
console.log('1. Ouvrez scripts/generate-icons.html dans votre navigateur');
console.log('2. Cliquez sur les boutons pour télécharger les icônes');
console.log('3. Placez les fichiers icon-192x192.png et icon-512x512.png dans le dossier public/');
console.log('');
console.log('Ou utilisez un service en ligne comme https://realfavicongenerator.net/');

// Code optionnel avec sharp (décommentez si vous installez sharp)
/*
const sharp = require('sharp');

async function generateIcon(size) {
  const svg = `
    <svg width="${size}" height="${size}" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="grad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" style="stop-color:#d946ef;stop-opacity:1" />
          <stop offset="100%" style="stop-color:#a21caf;stop-opacity:1" />
        </linearGradient>
      </defs>
      <rect width="${size}" height="${size}" fill="url(#grad)" rx="${size * 0.1}"/>
      <text x="${size / 2}" y="${size * 0.625}" font-family="Arial, sans-serif" font-size="${size * 0.375}" font-weight="bold" fill="white" text-anchor="middle">BS</text>
    </svg>
  `;

  await sharp(Buffer.from(svg))
    .png()
    .toFile(path.join(__dirname, '../public', `icon-${size}x${size}.png`));
  
  console.log(`Icône ${size}x${size} générée`);
}

async function main() {
  await generateIcon(192);
  await generateIcon(512);
  console.log('Toutes les icônes ont été générées!');
}

main().catch(console.error);
*/

