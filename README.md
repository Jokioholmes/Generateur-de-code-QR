# QR Atelier

Une application de génération de QR codes, pensée pour être simple, privée et agréable à utiliser. Le même code alimente **le site web/PWA** et **l’application Android Capacitor**, sans serveur applicatif.

**Site en ligne :** https://jokioholmes.github.io/Generateur-de-code-QR/

## Fonctionnalités

- QR codes pour **lien**, **texte**, **Wi‑Fi** et **contact (vCard)** ;
- aperçu en direct, couleurs, palette, modules classiques ou arrondis ;
- marge de sécurité et niveau de correction d’erreur réglables ;
- avertissement lorsque le contraste est insuffisant ;
- export **PNG** en 512, 1024 ou 2048 px et export **SVG** vectoriel ;
- téléchargement dans le navigateur, ou feuille de partage Android dans l’APK ;
- copie de l’image dans le presse-papiers lorsque le navigateur l’autorise ;
- collection locale de 12 créations, avec restauration et suppression ;
- interface responsive, navigation clavier et respect de `prefers-reduced-motion` ;
- site hors ligne après la première visite grâce au service worker ;
- application Android avec les ressources web embarquées, donc utilisable hors ligne.

Aucune donnée de création n’est envoyée à un serveur. L’historique est enregistré uniquement dans le stockage local du navigateur ou de la WebView, après un clic explicite sur **Enregistrer**. Comme pour tout stockage local, évitez d’y conserver des mots de passe sensibles sur un appareil partagé.

## Développement web local

Prérequis : Node.js 22+ et npm.

```bash
npm ci
npm run dev
```

Le serveur Vite est accessible sur le port 5173. Pour tester le build de production :

```bash
npm test
npm run build
npm run preview
```

## Déploiement du site sur GitHub Pages

Le workflow `.github/workflows/deploy.yml` installe les dépendances, lance les tests, compile le site et publie `dist/` avec GitHub Actions. Il est indépendant du workflow Android.

1. Pousser le projet sur la branche `main`.
2. Dans **Settings → Pages**, choisir **GitHub Actions** comme source.
3. Relancer le workflow **Deploy QR Atelier to GitHub Pages** si nécessaire.

L’URL est de la forme `https://<utilisateur>.github.io/<depot>/`. Les chemins de l’application sont relatifs (`base: './'` dans Vite), donc le sous-dossier du dépôt est pris en charge.

## Application Android en plus du site

Le dossier `android/` contient le projet Capacitor. Il emballe le même build `dist/` que le site ; il ne remplace pas la PWA et ne modifie pas son déploiement.

### Construire l’APK avec GitHub Actions

Aucun SDK Android local n’est nécessaire :

1. Pousser les fichiers du projet ou ouvrir **Actions → Build Android debug APK → Run workflow**.
2. Ouvrir l’exécution du workflow.
3. Télécharger l’artefact **`qr-atelier-debug-apk`** dans la section **Artifacts**.

Le workflow installe Node.js 22, Java 21 et le SDK Android 36, lance les tests web et Android, puis compile l’APK. L’artefact est conservé 30 jours.

### Construire localement

Prérequis supplémentaires : JDK 21, SDK Android 36 et les outils de ligne de commande Android.

```bash
npm ci
npm run android:build
```

L’APK sera créé dans `android/app/build/outputs/apk/debug/app-debug.apk`. Pour ouvrir le projet dans Android Studio :

```bash
npm run android:open
```

### Installer et publier

L’APK **debug** est signé pour les tests et peut être installé en autorisant les sources inconnues sur Android. Il n’est pas destiné au Play Store. Comme les runners GitHub utilisent une clé debug temporaire, Android peut demander de désinstaller une version debug précédente avant d’installer un nouveau build.

Pour une publication officielle, changer si nécessaire `appId` dans `capacitor.config.json`, incrémenter `versionCode`/`versionName` dans `android/app/build.gradle`, puis configurer une clé de signature **localement ou via des secrets CI**. Ne jamais committer le keystore ni ses mots de passe. Le Play Store attend normalement un **AAB signé** (`bundleRelease`), pas l’APK debug.

## Structure

```text
index.html                 Interface et icônes SVG
public/                    Manifeste, icônes PWA et service worker
src/main.js                Interactions, exports et stockage local
src/qr-renderer.js         Matrice QR, rendu Canvas et SVG
src/qr-utils.js            Payloads, validation et contraste
src/style.css              Design responsive
assets/logo.svg            Source de l’icône et du splash screen
capacitor.config.json      Configuration de l’application native
android/                   Projet Android Capacitor
tests/                     Tests des formats et utilitaires
.github/workflows/         Déploiement Pages et compilation APK
```

## Confidentialité et bon usage

Le générateur ne fait aucun appel réseau pour créer un QR code. Pour garantir un bon scan, privilégiez un code foncé sur fond clair, conservez la marge et testez le fichier exporté avec un vrai appareil avant impression.
