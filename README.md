# QR Atelier

Une application web de génération de QR codes, pensée pour être simple, privée et agréable à utiliser. Le projet est une PWA installable et peut être hébergé gratuitement sur GitHub Pages.

## Fonctionnalités

- QR codes pour **lien**, **texte**, **Wi‑Fi** et **contact (vCard)** ;
- aperçu en direct, couleurs, palette, modules classiques ou arrondis ;
- marge de sécurité et niveau de correction d’erreur réglables ;
- avertissement lorsque le contraste est insuffisant ;
- export **PNG** en 512, 1024 ou 2048 px et export **SVG** vectoriel ;
- copie de l’image dans le presse-papiers lorsque le navigateur l’autorise ;
- collection locale de 12 créations, avec restauration et suppression ;
- interface responsive, navigation clavier et respect de `prefers-reduced-motion` ;
- fonctionnement hors ligne après la première visite grâce au service worker.

Aucune donnée de création n’est envoyée à un serveur. L’historique est enregistré uniquement dans le `localStorage` du navigateur, après un clic explicite sur **Enregistrer**. Comme pour tout stockage local, évitez d’y conserver des mots de passe sensibles sur un appareil partagé.

## Développement local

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

## Déploiement sur GitHub Pages

Le workflow `.github/workflows/deploy.yml` installe les dépendances, lance les tests, compile le site et publie `dist/` avec GitHub Actions.

1. Pousser le projet sur la branche `main`.
2. Dans **Settings → Pages**, choisir **GitHub Actions** comme source.
3. Relancer le workflow **Deploy QR Atelier to GitHub Pages** si nécessaire.

L’URL sera de la forme `https://<utilisateur>.github.io/<depot>/`. Les chemins de l’application sont relatifs (`base: './'` dans Vite), donc le sous-dossier du dépôt est pris en charge.

Pour un déploiement manuel depuis une autre branche, utiliser **Actions → Deploy QR Atelier to GitHub Pages → Run workflow** en sélectionnant cette branche.

## Structure

```text
index.html                 Interface et icônes SVG
public/                    Manifeste, icônes et service worker
src/main.js                Interactions et stockage local
src/qr-renderer.js         Matrice QR, rendu Canvas et SVG
src/qr-utils.js            Payloads, validation et contraste
src/style.css              Design responsive
tests/                     Tests des formats et utilitaires
.github/workflows/         Déploiement GitHub Pages
```

## Confidentialité et bon usage

Le générateur ne fait aucun appel réseau pour créer un QR code. Pour garantir un bon scan, privilégiez un code foncé sur fond clair, conservez la marge et testez le fichier exporté avec un vrai appareil avant impression.
