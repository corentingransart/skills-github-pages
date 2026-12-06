# Démarrer Fokaly sur un PC Windows

Ce guide te permet de lancer Fokaly dans ton navigateur sur n'importe quel PC Windows, même neuf.
Compte environ 15 minutes la première fois, puis 1 minute les fois suivantes.

**Pour installer Fokaly sur ton iPhone** : fais d'abord les étapes 0 à 4 ci-dessous, puis suis `docs/TESTER-SUR-IPHONE.md`.

**Règle d'or :** copie-colle les commandes **une par une**, appuie sur Entrée, et attends que la ligne suivante te rende la main avant de passer à la suite.

---

## 0. Ouvrir la bonne fenêtre de commandes

Utilise **l'Invite de commandes** (cmd), pas PowerShell : certaines commandes de ce guide ne donnent pas le même résultat dans PowerShell.

1. Appuie sur la touche **Windows**.
2. Tape `cmd`.
3. Clique sur **Invite de commandes**.

Une fenêtre noire s'ouvre avec une ligne du genre `C:\Users\TonNom>`. C'est là que tu colles les commandes (clic droit = coller).

---

## 1. Installer les outils (une seule fois par PC)

Colle ces deux commandes, une par une. Accepte si Windows demande une autorisation.

```
winget install --id OpenJS.NodeJS.LTS -e
```
✅ Attendu : `Installé correctement` (ou `Successfully installed`).

```
winget install --id Git.Git -e
```
✅ Attendu : `Installé correctement`.

**Ferme la fenêtre cmd et rouvre-la** (étape 0), sinon Windows ne trouve pas les nouveaux outils.

Vérifie :
```
node -v
```
✅ Attendu : un numéro comme `v22.x.x` ou `v24.x.x`.

```
git --version
```
✅ Attendu : `git version 2.x.x`.

> Si `winget` n'est pas reconnu : installe Node depuis https://nodejs.org (bouton **LTS**) et Git depuis https://git-scm.com/download/win, en laissant toutes les options par défaut.

---

## 2. Télécharger le projet (une seule fois par PC)

```
cd %USERPROFILE%
```
✅ Attendu : la ligne devient `C:\Users\TonNom>`.

```
git clone https://github.com/corentingransart/skills-github-pages.git fokaly
```
✅ Attendu : `Cloning into 'fokaly'...` puis `done`. Si une fenêtre GitHub s'ouvre, connecte-toi avec ton compte GitHub.

```
cd fokaly
```
✅ Attendu : la ligne devient `C:\Users\TonNom\fokaly>`. **Toutes les commandes suivantes se lancent depuis ce dossier.**

### Choisir la bonne version

Tant que la PR 3 n'est pas fusionnée, l'app est sur une branche à part :
```
git checkout claude/project-thread-7cav0q
```
✅ Attendu : `Switched to a new branch 'claude/project-thread-7cav0q'` (ou `Basculement sur...`).

Une fois la PR 3 fusionnée, utilise `main` à la place :
```
git checkout main
```

---

## 3. Créer le fichier `.env` (une seule fois par PC)

Le fichier `.env` dit à l'app à quelle base de données se connecter. Il n'est pas enregistré sur GitHub, il faut donc le recréer sur chaque PC.
Les deux valeurs ci-dessous sont publiques : rien de secret ici.

Colle ces deux commandes **telles quelles** (pas d'espace avant le `>`) :

```
echo EXPO_PUBLIC_SUPABASE_URL=https://mttlihuovqsubovlpibh.supabase.co>.env
```

```
echo EXPO_PUBLIC_SUPABASE_ANON_KEY=sb_publishable_tU1SV--Uf5zvyeS15nqT6w_icZAGulh>>.env
```

Vérifie :
```
type .env
```
✅ Attendu : exactement ces deux lignes.
```
EXPO_PUBLIC_SUPABASE_URL=https://mttlihuovqsubovlpibh.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=sb_publishable_tU1SV--Uf5zvyeS15nqT6w_icZAGulh
```

---

## 4. Installer les dépendances

```
npm install
```
✅ Attendu, après 1 à 3 minutes : `added XXX packages`. Des lignes `warn` ou `vulnerabilities` peuvent s'afficher : c'est normal, ignore-les.

---

## 5. Lancer l'app

```
npm run web
```
✅ Attendu : après quelques secondes, `Web is waiting on http://localhost:8081`, puis ton navigateur s'ouvre sur Fokaly.
Si le navigateur ne s'ouvre pas, ouvre-le toi-même sur **http://localhost:8081**.

**Laisse cette fenêtre cmd ouverte** tant que tu utilises l'app : si tu la fermes, l'app s'arrête.
Pour arrêter l'app : clique dans la fenêtre et appuie sur **Ctrl + C**.

---

## 6. Te connecter

1. Sur l'écran Fokaly, tape ton adresse email et clique **Recevoir un lien de connexion**.
2. Ouvre l'email « Your sign-in link » (regarde dans les spams s'il n'est pas là).
3. Clique **Sign in**, **sur ce même PC et dans ce même navigateur**.
4. Tu arrives sur le Cockpit. Clique sur l'engrenage en haut à droite : la ligne **Profil en base** doit afficher **CRÉÉ**.

---

## 7. Activer l'IA de la capture (une seule fois)

L'onglet **Capture** transforme une note en tâches grâce à Claude Haiku (Anthropic). Il faut une clé, rangée dans Supabase : elle ne va jamais dans l'app ni dans ce dépôt, et tu n'as pas à la coller dans une conversation.

1. Ouvre https://platform.claude.com/settings/keys et connecte-toi au compte où tu as tes crédits.
2. Clique **Create Key**, nomme-la `fokaly`, puis **Copy**. ✅ Attendu : un texte qui commence par `sk-ant-`.
3. (Conseillé) Dans **Settings > Limits**, mets une limite mensuelle de dépense, par exemple 10 $.
4. Ouvre https://supabase.com/dashboard/project/mttlihuovqsubovlpibh/functions/secrets
5. Dans **Add new secret** : *Name* = `ANTHROPIC_API_KEY`, *Value* = la clé copiée. Clique **Save**.
   ✅ Attendu : `ANTHROPIC_API_KEY` apparaît dans la liste des secrets.
6. Dans l'app, onglet **Capture**, écris « appeler le comptable jeudi matin et acheter du pain ce soir », puis **Transformer en tâches**.
   ✅ Attendu : en quelques secondes, 2 tâches datées à valider. Si tu vois « L’IA n’est pas disponible pour l’instant », la clé n'est pas enregistrée : refais l'étape 5.

Coût indicatif : moins d'un dixième de centime par note.

---

## Mettre à jour (PC déjà installé)

Quand il y a du nouveau sur GitHub, ouvre cmd (étape 0) puis :

```
cd %USERPROFILE%\fokaly
```
```
git pull
```
✅ Attendu : `Already up to date.` ou une liste de fichiers modifiés.
```
npm install
```
```
npm run web
```

---

## Si ça bloque

| Ce que tu vois | Ce que ça veut dire | Ce qu'il faut faire |
|---|---|---|
| `npm error enoent Could not read package.json` | Tu n'es pas dans le dossier du projet. | `cd %USERPROFILE%\fokaly` puis relance la commande. |
| `'node'`, `'npm'` ou `'git' n'est pas reconnu...` | La fenêtre cmd a été ouverte avant l'installation. | Ferme cmd, rouvre-la, réessaie. Sinon refais l'étape 1. |
| Pendant `git checkout` ou `git pull` : `Your local changes to the following files would be overwritten` ou `untracked working tree files would be overwritten` (souvent `package-lock.json`) | Un fichier a été modifié sur ce PC, souvent par `npm install`. Tu n'as rien cassé. | `git checkout -- .` puis `git clean -fd -e .env`, puis relance la commande qui a bloqué. Ces deux commandes effacent les modifications locales, sauf le `.env`. |
| Le navigateur affiche « Ce site est inaccessible » / `localhost a refusé la connexion` | L'app n'est pas lancée. | Refais l'étape 5 (`npm run web`) et garde la fenêtre ouverte. |
| Bandeau « Supabase n'est pas configuré » sur l'écran de connexion | Le `.env` manque ou est mal écrit. | Vérifie avec `type .env` (étape 3), corrige-le, puis arrête l'app (Ctrl + C) et relance `npx expo start --web --clear`. |
| `Port 8081 is being used` | L'app tourne déjà dans une autre fenêtre. | Ferme l'autre fenêtre cmd, ou réponds `Y` pour utiliser un autre port. |
| Pas d'email reçu | Pour l'instant, Supabase n'envoie qu'à ton adresse, quelques fois par heure. | Regarde les spams, attends quelques minutes, puis clique **Renvoyer le lien**. |
| « Connexion impossible » après avoir cliqué sur le lien | Le lien a été ouvert dans un autre navigateur ou un autre appareil, ou il a expiré. | Redemande un lien et ouvre-le dans le navigateur où tourne Fokaly. |
