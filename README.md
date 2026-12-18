# QR Atelier

### Vos idées, en un scan.

**QR Atelier transforme un lien, un message, un réseau Wi‑Fi ou une fiche contact en QR code personnalisable.** L’application est disponible sur le web et sur Android, sans compte à créer.

**[Ouvrir le site](https://jokioholmes.github.io/Generateur-de-code-QR/)** · **[Télécharger l’APK Android](https://github.com/Jokioholmes/Generateur-de-code-QR/releases/download/android-debug/qr-atelier-debug.apk)** · **[Voir le code](https://github.com/Jokioholmes/Generateur-de-code-QR)**

<p align="center">
  <img src="docs/images/qr-atelier-hero.png" alt="Page d’accueil de QR Atelier sur ordinateur" width="1100">
</p>

<p align="center"><em>La même interface est disponible sur ordinateur, mobile et dans l’application Android.</em></p>

## Deux façons de l’utiliser

| Sur le web | Sur Android |
| --- | --- |
| Ouvrez le site dans votre navigateur, créez votre QR code et téléchargez-le immédiatement. | Installez l’APK pour retrouver QR Atelier comme une application, avec son icône et ses exports via le menu de partage Android. |
| Vous pouvez aussi l’ajouter à votre écran d’accueil comme PWA. | L’interface et le générateur sont embarqués dans l’application. |

## Ce que vous pouvez créer

| Format | Exemple d’utilisation |
| --- | --- |
| **Lien** | Partager un site, un portfolio, une vidéo ou une page de réservation. |
| **Texte** | Transmettre une adresse, un message ou une information courte sans retaper au clavier. |
| **Wi‑Fi** | Permettre à vos invités de rejoindre votre réseau en scannant un code. |
| **Contact** | Partager une fiche vCard avec nom, organisation, téléphone et e‑mail. |

## Simple à créer, facile à personnaliser

<p align="center">
  <img src="docs/images/qr-atelier-generateur.png" alt="Générateur QR Atelier avec aperçu en direct et options d’export" width="1100">
</p>

- **Aperçu en direct** : chaque modification est visible immédiatement.
- **Couleurs et palettes** : adaptez le code à votre identité visuelle.
- **Modules classiques ou arrondis** : les motifs fonctionnels restent préservés pour faciliter la lecture.
- **Réglages de scan** : marge de sécurité et niveau de correction d’erreur ajustables.
- **Alerte de contraste** : un avertissement apparaît si les couleurs risquent de gêner le scan.

<p align="center">
  <img src="docs/images/qr-atelier-personnalisation.png" alt="Exemple de QR code texte violet avec modules arrondis" width="1100">
</p>

## Exportez et partagez

Choisissez le format qui correspond à votre usage :

- **PNG** en 512, 1024 ou 2048 × 2048 pixels pour le web et les documents ;
- **SVG** vectoriel pour une affiche ou une impression nette à toutes les tailles ;
- **Copie dans le presse-papiers** lorsque le navigateur l’autorise ;
- **Partage Android** pour enregistrer le fichier dans Fichiers, l’envoyer par message ou l’ouvrir dans une autre application ;
- **Collection locale** pour retrouver jusqu’à 12 créations sur le même appareil.

<p align="center">
  <img src="docs/images/qr-atelier-mobile-apercu.png" alt="Aperçu et boutons d’export de QR Atelier sur mobile" width="360">
</p>

## Vos données restent vos données

La génération du QR code se fait **dans votre navigateur ou dans la WebView Android**. Le contenu n’est pas envoyé à un serveur applicatif et l’application ne demande pas de compte.

L’historique est enregistré uniquement sur l’appareil, et seulement lorsque vous cliquez sur **Enregistrer**. Sur un appareil partagé, évitez de conserver des mots de passe Wi‑Fi ou des informations sensibles dans cette collection.

## Installer l’application Android

1. **[Téléchargez directement l’APK Android](https://github.com/Jokioholmes/Generateur-de-code-QR/releases/download/android-debug/qr-atelier-debug.apk)**. Le fichier `.apk` est disponible publiquement, sans compte GitHub ni build à ouvrir.
2. Ouvrez le fichier sur votre téléphone Android 7 ou supérieur et autorisez l’installation depuis cette source dans les réglages Android.

> **Version de test :** cet APK debug est signé pour être testé, pas pour être publié sur le Play Store. Le téléchargement passe par une **Release publique**, et non par un artefact Actions temporaire. L’installation, le partage système et le rendu des icônes restent à valider sur un appareil physique. Pour une publication officielle, une version signée et un fichier AAB seront nécessaires.
>
> **Conflit de signature :** les runners GitHub utilisent une clé debug temporaire. Si Android refuse le nouveau build, désinstallez l’ancienne version debug puis réessayez.

## En trois étapes

1. **Choisissez** le type de contenu.
2. **Personnalisez** le QR code et vérifiez l’aperçu.
3. **Scannez le fichier exporté** avec un vrai téléphone avant de le partager ou de l’imprimer.

## Questions fréquentes

<details>
  <summary><strong>Dois-je créer un compte ?</strong></summary>
  Non. Le générateur est utilisable directement, sans inscription.
</details>

<details>
  <summary><strong>Le site fonctionne-t-il hors ligne ?</strong></summary>
  Oui, après une première visite. Sur un navigateur compatible, vous pouvez aussi l’installer comme PWA depuis son menu.
</details>

<details>
  <summary><strong>Le lien de téléchargement Android expire-t-il ?</strong></summary>
  Il ne dépend pas de la rétention temporaire des artefacts Actions. Le lien de Release reste valide tant que la Release est conservée ; le fichier APK peut être remplacé lors d’un nouveau build debug, mais son adresse reste la même.
</details>

<details>
  <summary><strong>Puis-je imprimer mes QR codes ?</strong></summary>
  Oui. Privilégiez le SVG ou le PNG 2048 × 2048, gardez une marge blanche autour du code et faites un test d’impression.
</details>

---

<details>
  <summary><strong>Pour les développeurs — stack, commandes et déploiement</strong></summary>

### Stack

- **Web :** HTML, CSS, JavaScript, Vite et `qrcode`.
- **PWA :** manifeste, icônes et service worker avec précache des assets Vite.
- **Android :** Capacitor 8, plugins Filesystem et Share, Gradle et SDK Android 36.
- **Validation :** tests Node.js, contrôles HTML/CSS et Chromium, build Android avec vérifications `apksigner`/`aapt`.

### Développement web

Prérequis : Node.js 22+ et npm.

```bash
npm ci
npm run dev
npm test
npm run build
```

### Développement Android local

Prérequis supplémentaires : JDK 21 et SDK Android 36.

```bash
npm run android:build
npm run android:open
```

L’APK local est créé dans `android/app/build/outputs/apk/debug/app-debug.apk`.

### Déploiement

- `.github/workflows/deploy.yml` publie le site sur **GitHub Pages** depuis `main`.
- `.github/workflows/android.yml` compile et vérifie l’**APK debug**, puis met à jour la Release publique `android-debug` avec `qr-atelier-debug.apk`. L’artefact Actions ne sert qu’au transfert entre les jobs et expire après 1 jour ; le lien de Release est celui à partager.
- `capacitor.config.json` contient l’identifiant Android provisoire `fr.qratelier.app`.
- Les captures de ce README sont dans `docs/images/` ; leur source visuelle est dans `assets/logo.svg`.

Pour une release Android, configurez une clé de signature localement ou via des secrets CI, incrémentez `versionCode`/`versionName` et générez un AAB signé. Ne committez jamais le keystore ni ses mots de passe.

</details>
