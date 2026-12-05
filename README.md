# Fokaly

App iOS (et web) de productivité : capture en vrac transformée par IA en tâches datées, classées Pro / Perso / Partagé, et un écran Résumé chiffré.

La spec complète et les règles de travail sont dans [`CLAUDE.md`](./CLAUDE.md).

**Pas développeur ?** Suis [`DEMARRER.md`](./DEMARRER.md) : lancer l'app sur n'importe quel PC Windows, pas à pas.

Phase en cours : **Phase 0 — Mise en place**.

## Stack

Expo SDK 58 · React Native 0.88 · TypeScript strict · Expo Router · Supabase (Postgres, Auth, RLS) · EAS Build.

## Démarrer en local (Windows, macOS ou Linux)

```bash
npm install
cp .env.example .env          # puis renseigner l'URL et la clé anon Supabase
npm run web                   # version navigateur sur http://localhost:8081
npm run typecheck
```

Sans `.env`, l'écran de connexion propose « Explorer sans compte (aperçu dev) » pour parcourir les écrans.

## iPhone (dev build)

Sign in with Apple ne fonctionne pas dans Expo Go : il faut un *development build*.

```bash
npm i -g eas-cli
eas login
eas init                                        # lie le projet à ton compte Expo
eas env:create --environment development --name EXPO_PUBLIC_SUPABASE_URL --value https://xxx.supabase.co --visibility plaintext
eas env:create --environment development --name EXPO_PUBLIC_SUPABASE_ANON_KEY --value xxx --visibility plaintext
eas device:create                               # enregistre ton iPhone (lien à ouvrir sur le téléphone)
eas build --profile development --platform ios  # ~15 min dans le cloud, pas de Mac requis
npx expo start --dev-client                     # puis ouvrir l'app installée sur l'iPhone
```

## Supabase

1. Créer un projet en région UE (Francfort ou Paris).
2. SQL Editor : exécuter les fichiers de `supabase/migrations` dans l’ordre (0001, 0002, 0003).
   (ou `npx supabase link --project-ref <ref>` puis `npx supabase db push`)
3. Authentication > Providers > Apple : activer, ajouter `fr.cococom.fokaly` dans *Client IDs*.
4. Authentication > URL Configuration : *Site URL* = `http://localhost:8081` ; *Redirect URLs* : `http://localhost:8081/**` et `fokaly://**`. La connexion email se fait par lien magique, à ouvrir sur l'appareil où il a été demandé.
   Le service d'email intégré de Supabase n'envoie qu'aux membres de l'organisation, avec un quota bas : brancher un SMTP (ex. Resend) avant la bêta externe.
5. Copier *Project URL* et la clé *anon / publishable* dans `.env`.

## Arborescence

```
app/                 routes Expo Router (écrans minces)
  (auth)/sign-in.tsx Apple (iOS) + lien magique par email (iOS et web)
  auth/callback.tsx  retour du lien magique (échange du code PKCE)
  (tabs)/            Cockpit, Capture, Résumé, Revue
  settings.tsx       compte, fuseau, déconnexion
src/
  components/ui/     Button, Card, Badge, Pill, TextField, Screen, EmptyState, Text
  features/          logique métier (auth, profile…)
  lib/               client Supabase, types de la base, dates
  theme/             couleurs clair / sombre, typo, espacements
supabase/migrations/ schéma SQL + RLS
```

## Aperçu

![iPhone, thème clair](docs/screenshots/iphone-clair.png)
![iPhone, thème sombre](docs/screenshots/iphone-sombre.png)
![Web, grand écran](docs/screenshots/web-desktop.png)
