# Baggy - Inventario de maletas

App para llevar el control de tus maletas en viajes de avión, bus, tren, barco o auto. Funciona como web instalable (PWA) y como app nativa para Android e iOS con Capacitor.

## Estructura

- `index.html`, `css/`, `js/`: la app web (fuente de verdad).
- `icon*.png`, `icon.svg`, `manifest.webmanifest`, `sw.js`: instalación como PWA.
- `tools/build-www.js`: copia los archivos web a `www/`.
- `tools/make_icons.py`: regenera todos los iconos (web, Android e iOS).
- `capacitor.config.json`: id de la app (`com.baggy.inventario`) y carpeta web (`www`).
- `android/`, `ios/`: proyectos nativos generados por Capacitor.

## Requisitos

- Node.js 22 o superior (Capacitor 7).
- Para Android: Android Studio (incluye el SDK y Java).
- Para iOS: un Mac con Xcode y CocoaPods (`sudo gem install cocoapods`).

## Comandos

```powershell
npm install
npm run cap:sync      # copia la web a www/ y sincroniza con Android e iOS
npm run android       # sincroniza y abre el proyecto en Android Studio
npm run ios           # sincroniza y abre el proyecto en Xcode (solo Mac)
```

Cada vez que cambies `index.html`, `css/` o `js/`, ejecuta `npm run cap:sync` antes de compilar.

## Publicar

- **Google Play:** en Android Studio, *Build > Generate Signed App Bundle (AAB)*. Guarda el keystore en un lugar seguro: sin él no podrás actualizar la app.
- **App Store:** en Xcode, configura el *Team* y el *Bundle Identifier* del proyecto `App`, luego *Product > Archive*.
- Ambas tiendas piden una política de privacidad. Baggy no envía datos a servidores: todo se guarda en el dispositivo.
