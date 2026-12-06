# Tester Fokaly sur ton iPhone (depuis un PC Windows)

On fabrique une vraie app iPhone dans le cloud d'Expo (« build EAS »), Apple la reçoit, et tu l'installes avec **TestFlight**, l'app d'Apple pour les versions de test.
Ensuite, Fokaly vit sur ton iPhone comme n'importe quelle app : pas besoin que le PC reste allumé.

**Pourquoi pas Expo Go ?** La connexion Apple, le lien de connexion par email et les notifications ne marchent pas dans Expo Go. TestFlight teste l'app telle qu'elle sera sur l'App Store.

**Durée** : environ 1 h la première fois, dont 30 à 60 min d'attente (tu peux faire autre chose).
**Coût** : rien de plus que ton compte Apple Developer. Expo offre un quota gratuit de builds iPhone chaque mois (une quinzaine, à vérifier sur expo.dev/pricing).

---

## Avant de commencer

Il te faut :
1. Le projet installé sur ton PC : étapes 0 à 4 de `DEMARRER.md`.
2. Ton **Apple ID du compte Apple Developer**, son mot de passe, et ton iPhone à côté (Apple envoie un code de vérification).
3. Ton iPhone à jour (iOS 16.4 ou plus récent).

**Pas besoin de fusionner les PR** : le build part des fichiers de ton PC. On prend la version de la PR 5, qui contient tout.

---

## Étape 1 — Créer un compte Expo (une seule fois)

Va sur **https://expo.dev/signup** et crée un compte gratuit (email + mot de passe). Note ton nom d'utilisateur.

---

## Étape 2 — Prendre la dernière version de Fokaly

Ouvre cmd (étape 0 de `DEMARRER.md`), puis une commande à la fois :

```
cd %USERPROFILE%\fokaly
```
✅ Attendu : la ligne devient `C:\Users\TonNom\fokaly>`.

```
git fetch
```
✅ Attendu : quelques lignes, ou rien du tout. Les deux sont normaux.

```
git checkout claude/project-thread-2sfmag
```
✅ Attendu : `Switched to branch 'claude/project-thread-2sfmag'` (ou `Already on ...`).

```
git pull
```
✅ Attendu : `Already up to date.` ou une liste de fichiers.

```
npm install
```
✅ Attendu, après 1 à 3 minutes : `added XXX packages` ou `up to date`. Les lignes `warn` sont normales.

---

## Étape 3 — Installer l'outil de build d'Expo (une seule fois)

```
npm install -g eas-cli
```
✅ Attendu : `added XXX packages`.

```
eas --version
```
✅ Attendu : `eas-cli/` suivi d'un numéro (16 ou plus).
Si tu vois `'eas' n'est pas reconnu`, ferme cmd, rouvre-la, refais `cd %USERPROFILE%\fokaly` puis réessaie.
Si ça ne marche toujours pas, remplace `eas` par `npx eas-cli@latest` dans toutes les commandes (par exemple `npx eas-cli@latest login`).

---

## Étape 4 — Te connecter à Expo (une seule fois)

```
eas login
```
Tape ton email (ou nom d'utilisateur) Expo, Entrée, puis ton mot de passe (il ne s'affiche pas pendant la frappe, c'est normal), Entrée.
✅ Attendu : `Logged in as tonnom`.

---

## Étape 5 — Relier Fokaly à ton compte Expo (une seule fois)

✅ **Déjà fait le 6 décembre** (projet `@corentin.gransart/fokaly`, enregistré dans le code) : passe à l'étape 6. Sur un autre compte Expo seulement :

⚠️ Lance-la **dans le dossier de Fokaly** (`C:\Users\TonNom\fokaly`), jamais dans un projet créé depuis le site expo.dev.

```
eas init
```
Question : `Would you like to create a project for @tonnom/fokaly?` → tape **Y** puis Entrée.
✅ Attendu : `Project successfully linked` et un identifiant du type `ID: 1a2b3c4d-...`.

👉 **Envoie-moi cet ID dans le fil** (il n'est pas secret) : je l'enregistre dans le projet pour que tu n'aies plus jamais à refaire cette étape.

---

## Étape 6 — Fabriquer l'app et l'envoyer à Apple

```
eas build --platform ios --profile production --auto-submit
```

EAS pose des questions. Réponds comme ceci :

| Question (en anglais) | Ta réponse |
|---|---|
| `Do you want to log in to your Apple account?` | **Y** |
| `Apple ID:` | ton Apple ID du compte développeur |
| `Password` | ton mot de passe Apple (invisible pendant la frappe) |
| Code à 6 chiffres | le code affiché sur ton iPhone |
| `Select a Team` (si on te le demande) | ta team (souvent ton nom, « Individual ») |
| `Generate a new Apple Distribution Certificate?` | **Y** |
| `Generate a new Apple Provisioning Profile?` | **Y** |
| `Would you like to set up Push Notifications for your project?` | **n** (les rappels de Fokaly sont programmés sur le téléphone, pas besoin) |
| `Generate a new App Store Connect API Key?` | **Y** |
| Toute autre question avec une valeur proposée entre parenthèses | **Entrée** (on garde la valeur proposée) |

✅ Attendu : `Build queued`, un lien `https://expo.dev/accounts/.../builds/...`, puis `Scheduled iOS submission`.

À partir de là, **tu peux fermer cmd** : tout se passe sur les serveurs d'Expo puis d'Apple.
- Le build prend **15 à 60 min** (file d'attente gratuite). Tu suis l'avancement sur le lien.
- Ensuite, Expo l'envoie à Apple, qui le prépare pendant **10 à 30 min**.
- ✅ Attendu à la fin : un email d'Apple « **The following build has completed processing** ».

Si le build échoue (croix rouge sur la page), **envoie-moi le lien de la page du build** : je lis l'erreur et je corrige.

---

## Étape 7 — Ajouter ton iPhone comme testeur (une seule fois)

Sur ton iPhone : installe l'app **TestFlight** depuis l'App Store.

Sur ton PC :
1. Va sur **https://appstoreconnect.apple.com**, connecte-toi avec ton Apple ID.
2. **Apps** → **Fokaly** → onglet **TestFlight**.
3. Dans la colonne de gauche, à côté de **Internal Testing**, clique sur **+**. Nom du groupe : `Moi`. Valide.
4. Dans ce groupe, **Testers** → **+** → coche ton nom → **Add**.
5. Si le build n'est pas déjà dans le groupe : **Builds** → **+** → choisis le build → **Add**.

✅ Attendu : un email « You're invited to test Fokaly » arrive sur ton adresse Apple.

---

## Étape 8 — Installer et tester

1. Sur l'iPhone, ouvre l'email d'invitation → **View in TestFlight** → **Accepter** → **Installer**.
2. Ouvre **Fokaly**.
3. Connecte-toi :
   - **Continuer avec Apple** (le plus simple) ;
   - ou ton email → **Recevoir un lien de connexion** → ouvre l'email **sur l'iPhone** → touche le lien → si Safari demande « Ouvrir dans Fokaly ? », touche **Ouvrir**.
4. Roue en haut à droite → **Notifications** → active les deux → accepte la demande d'iPhone.

À tester en priorité (note ce qui coince, même petit) :
- [ ] **Capturer** : dicte une note avec le micro du clavier, puis « Transformer en tâches ».
- [ ] Les tâches proposées sont-elles justes (date, espace Pro/Perso/Partagé) ?
- [ ] Cocher une tâche sur Aujourd'hui : vibration, message, « Annuler ».
- [ ] Changer d'espace (Tout / Pro / Perso / Partagé) : les couleurs suivent.
- [ ] Résumé : les cartes s'ouvrent, les chiffres ont du sens.
- [ ] Le lendemain à 8:30 : le rappel du matin arrive-t-il ?

---

## Mettre à jour l'app plus tard

Deux cas, je te dirai lequel à chaque fois :

**Petite correction (le plus courant, 2 min, pas de TestFlight)** : refais l'**étape 2**, puis
```
npx eas-cli@latest update --channel production --message "correctifs"
```
✅ Attendu : `Published!`. Sur l'iPhone, ferme Fokaly (glisse-la vers le haut), rouvre-la, ferme-la encore et rouvre-la : la correction est là.

**Grosse mise à jour (nouveau module iPhone)** : refais l'**étape 2** puis l'**étape 6**. Les réponses Apple sont mémorisées, il y aura beaucoup moins de questions.
TestFlight te prévient quand la nouvelle version est prête : touche **Mettre à jour**.

---

## Bonus : capturer en un geste

App **Raccourcis** → **+** → **Ajouter une action** → cherche **Ouvrir les URL** → tape `fokaly://capture` → renomme le raccourci « Capturer ».
Puis, au choix :
- **Réglages → Bouton Action → Raccourci → Capturer** (iPhone 15 Pro et plus récents) ;
- **Réglages → Accessibilité → Toucher → Toucher le dos → Toucher deux fois → Capturer**.

---

## Si ça bloque

| Ce que tu vois | Ce que ça veut dire | Ce qu'il faut faire |
|---|---|---|
| `'eas' n'est pas reconnu...` | cmd a été ouverte avant l'installation. | Ferme cmd, rouvre-la, `cd %USERPROFILE%\fokaly`, réessaie. |
| `You have no team associated with your Apple account` ou `not enrolled` | Ton abonnement Apple Developer n'est pas actif sur cet Apple ID. | Vérifie sur developer.apple.com/account que l'abonnement est actif, avec le bon Apple ID. |
| `The app name you entered is already being used` | Le nom « Fokaly » est déjà pris sur l'App Store. | Réponds `Fokaly Focus` (ou un autre nom), et dis-le-moi. Le nom affiché sous l'icône reste « Fokaly ». |
| Le build échoue (croix rouge) | Une erreur de fabrication. | Envoie-moi le lien de la page du build. |
| Pas d'email « completed processing » après 1 h | Apple est lent, ou l'envoi a échoué. | Sur expo.dev, ouvre le build → onglet **Submissions** : si c'est rouge, envoie-moi le lien. |
| « Continuer avec Apple » affiche une erreur | Supabase ne connaît pas encore l'identifiant de l'app. | Connecte-toi par email en attendant, et dis-le-moi : c'est un réglage à ajouter dans Supabase. |
| Le lien de l'email ouvre Safari mais pas Fokaly | Le lien a été ouvert sur le PC, ou il a expiré. | Redemande un lien et ouvre l'email **sur l'iPhone**. |
| Pendant `git checkout` ou `git pull` : `Your local changes ... would be overwritten` (souvent `app.json` ou `package-lock.json`) | Un fichier a été modifié sur ce PC, souvent par `npm install` ou `eas init`. L'ID Expo est déjà enregistré dans le projet, tu ne perds rien. | `git checkout -- .` puis relance la commande. |
