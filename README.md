# RADIO IQRA BF - site web

Site public de RADIO IQRA BF / RADIO IQRA TV, construit avec Astro.

- En ligne : https://www.radioiqrabf.com/ (déploiement : Vercel + Neon, voir plus bas)
- Chaîne YouTube : https://www.youtube.com/@RADIOIQRA-TV
- Langue : français uniquement
- Pas de page de donation

## Contenu

- Accueil, direct audio, replays de la chaîne YouTube, programmes, actualités, à propos,
  contact, sources, confidentialité, téléchargement APK / PWA.
- Prière et Qibla : horaires calculés localement (`adhan`), villes GeoNames, date hégirienne,
  boussole du navigateur en option.
- Lecteur audio global persistant (direct + émissions à la demande), flux podcast RSS
  (`/podcast.xml`) et annonces RSS (`/annonces.xml`).
- Recherche globale (`/recherche/`) et pagination des replays.
- Le catalogue des vidéos est généré dans `src/data/videos.json` à partir des données publiques de
  la chaîne (aucune donnée inventée) ; les dates de publication sont complétées par
  `scripts/fetch-video-dates.mjs`.
- Les vidéos sont intégrées via YouTube (`youtube-nocookie.com`) et jamais réhébergées.
- Le flux radio utilise `https://a10.asurahosting.com:8170/radio.mp3` et les métadonnées publiques
  d'AzuraCast.
- Langue de l'interface : français uniquement (la version multilingue reste à faire).

## Commandes

```bash
npm install
npm run dev          # serveur local (http://localhost:4321)
npm run check        # vérification TypeScript/Astro
npm test             # tests Vitest (auth, contenu)
npm run build        # build Astro (site statique + serveur admin)
npm run sync:youtube # met à jour src/data/videos.json
```

## Déploiement (Vercel + Neon)

Ce dépôt (`radio-iqra-bf-site-neo`) est la version **sans disque** du site : le contenu
éditable vit dans **Neon** (Postgres) et le site est servi par **Vercel**, tous les deux
sur leur offre gratuite. L'ancien dépôt `radio-iqra-bf-site` (Render/Fly.io) reste le
service payant d'origine.

1. Créer un projet Neon (region proche de Vercel) et récupérer la **chaîne de connexion**
   (pooled) : elle deviendra `DATABASE_URL`.
2. Sur [vercel.com/new](https://vercel.com/new) → importer le dépôt GitHub
   `sadekhinformatique/radio-iqra-bf-site-neo` (framework détecté : Astro, build `npm run build`).
3. Ajouter les variables d'environnement du projet Vercel (Production + Preview) :
   `DATABASE_URL`, `ADMIN_PASSWORD`, `SESSION_SECRET`.
4. Déployer. Le premier appel à l'administration crée automatiquement les tables
   `kv`, `media` et `audit` (voir `src/lib/db/schema.ts`).
5. Vérifier : `/robots.txt`, `/admin/login/`, puis un envoi d'image dans les annonces.
6. (Optionnel) domaine `www.radioiqrabf.com` : *Project → Settings → Domains*, puis un
   CNAME chez le registrar vers `cname.vercel-dns.com`.

Commandes CLI utiles (CLI Vercel déjà connectée) :

```bash
vercel link --yes --project radio-iqra-bf-site-neo
printf '%s' "$DATABASE_URL" | vercel env add DATABASE_URL production
vercel --yes --prod
```

### Variables d'environnement (Vercel)

- `DATABASE_URL` : chaîne de connexion Neon (pooler). **Obligatoire** : sans elle, le site
  bascule sur des fichiers locaux qui n'existent pas sur Vercel et l'administration renvoie
  des erreurs de stockage.
- `ADMIN_PASSWORD` : mot de passe de l'administration (12 caractères minimum).
- `SESSION_SECRET` : secret de signature des sessions (32 caractères minimum). À conserver
  après le premier déploiement, sinon toutes les sessions sont invalides.
- `DATA_DIR` : plus nécessaire en production (le contenu est dans Neon). En développement
  local sans `DATABASE_URL`, il pointe vers un dossier local ignoré par Git.

### Formats d'images et pièces jointes (annonces)

- **Images acceptées** (**4 Mo max.**) : JPG, PNG, WebP, GIF, AVIF, BMP, TIFF.
  L'image est redimensionnée à 1600 px **dans le navigateur** puis convertie en WebP avec une
  vignette 480 px, ce qui tient dans la limite de 4,5 Mo des fonctions Vercel. Les octets sont
  stockés dans la table `media` de Neon.
- **HEIC / HEIF non pris en charge** : les binaires précompilés `sharp`/`libvips` n'incluent pas
  le décodeur HEVC. Exportez ces photos en JPG, PNG ou WebP avant l'envoi.
- **Pièces jointes** (**4 Mo max.**, 3 fichiers par annonce) : PDF, DOC/DOCX, XLS/XLSX, PPT/PPTX,
  ODT/ODS, TXT, MP3/M4A, ZIP.

## APK Android

L'APK (102 Mo) dépasse la limite GitHub de 100 Mo par fichier Git : il est publié comme
**asset de GitHub Release** dans ce dépôt. Le site expose un lien stable
`/telechargements/radio-iqra-bf.apk` qui redirige (302) vers l'asset.

À chaque nouvelle release, mettre à jour `src/data/apk.ts` (version, taille, SHA-256, URL),
puis redéployer. L'APK actuel est signé par EAS : `com.radioiqrabf.app`, version 0.1.0.

## Administration

Panneau : `https://www.radioiqrabf.com/admin/` (connexion par mot de passe unique).

- Gestion des coordonnées et des liens de communauté (WhatsApp, Telegram, Facebook).
- Gestion des annonces publiées (page Actualités et accueil) et des descriptions de programmes.
- Le verset du jour et le hadith du jour sont choisis automatiquement (aucune saisie manuelle) ;
  les textes viennent de `src/data` et du Coran intégré.
- Double authentification TOTP, journal d'audit et export JSON des contenus.
- Session signée (HMAC), cookie `HttpOnly`/`Secure`/`SameSite=Strict`, jeton CSRF,
  limitation des tentatives de connexion, en-têtes de sécurité (CSP, HSTS, frame-ancestors).
- Le contenu est stocké dans **Neon** (tables `kv`, `media`, `audit`), jamais dans le dépôt.

Variables d'environnement de production (jamais commitées) :

- `DATABASE_URL` : chaîne de connexion Neon (à saisir dans Vercel)
- `ADMIN_PASSWORD` : mot de passe administrateur (12 caractères minimum, à saisir dans Vercel)
- `SESSION_SECRET` : secret aléatoire (32 caractères minimum, à saisir dans Vercel)

En développement, définir ces variables d'environnement ; sans `DATABASE_URL` le contenu
éditable est écrit dans `DATA_DIR` (dossier local ignoré par Git). Sans ces secrets,
l'administration refuse la connexion (aucune valeur par défaut).

Pour synchroniser depuis un fichier yt-dlp existant :

```bash
node scripts/sync-youtube.mjs "https://www.youtube.com/@RADIOIQRA-TV" --from <fichier.json>
```

## Coordonnées

L'adresse e-mail et le téléphone officiels n'ont pas été fournis : la page Contact affiche un
état honnête et sera complétée dès réception.

## Droits

Les vidéos, titres et visuels YouTube appartiennent à RADIO IQRA TV et à leurs ayants droit.
Le logo officiel est fourni par la radio. Les polices Crimson Pro et PT Sans sont sous licence
SIL OFL.
