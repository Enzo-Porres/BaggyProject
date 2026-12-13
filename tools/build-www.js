// Copia los archivos web de la app a la carpeta www/, que Capacitor empaqueta en Android e iOS.
// Uso: node tools/build-www.js
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const out = path.join(root, 'www');

const files = [
  'index.html',
  'manifest.webmanifest',
  'sw.js',
  'icon.svg',
  'icon-192.png',
  'icon-512.png',
  'apple-touch-icon.png',
];
const folders = ['css', 'js'];

fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });

for (const f of files) {
  fs.copyFileSync(path.join(root, f), path.join(out, f));
}
for (const d of folders) {
  fs.cpSync(path.join(root, d), path.join(out, d), { recursive: true });
}

console.log(`www/ listo con ${files.length} archivos y carpetas: ${folders.join(', ')}`);
