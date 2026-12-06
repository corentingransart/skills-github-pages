---
name: fokaly-ui
description: Règles de design et d'interface de Fokaly (Expo / React Native, iOS d'abord, web aussi). À charger avant de créer ou modifier un écran, un composant, la barre d'onglets, la Capture, le halo d'espace, une animation, un retour haptique ou un texte d'interface. Fusionne frontend-design et les skills Expo avec l'identité « Point focal » ; prime sur eux en cas de désaccord.
---

# Fokaly UI

Fokaly transforme des notes en vrac en tâches datées et montre « où tu en es, en chiffres ». L'interface sert une seule question à l'ouverture : **qu'est-ce que je fais maintenant ?** Tout le reste se subordonne à ça.

## 0. Ordre de priorité

1. Ce que l'utilisateur dit dans la conversation en cours.
2. Ce skill.
3. Les skills installés à côté, pour le détail technique : `expo-native-ui` (styles iOS), `expo-router` (onglets, sheets : `references/tabs.md`, `references/form-sheet.md`), `expo-animation` (mouvement, haptique, clavier : `RECIPES.md`), `expo-ui` (contrôles natifs), `expo-design-system` (audit, `references/native-slop.md`), `frontend-design` (direction et écriture).

Quand un skill officiel contredit ce fichier, ce fichier gagne. Les écarts assumés sont listés en section 11 : ne pas les « corriger ».

## 1. La stack réelle (vérifier avant de proposer)

- Expo SDK 58, React Native 0.88, TypeScript strict, Expo Router (routes dans `app/`, alias `@/*` → `src/*`).
- Barre d'onglets : `Tabs` de `expo-router/js-tabs`, personnalisée dans `app/(tabs)/_layout.tsx` (pas `NativeTabs`).
- Icônes : `@expo/vector-icons/Ionicons` partout. Animations : `Animated` de React Native + tokens `motion`. Haptique : `expo-haptics` via `src/lib/feedback.ts`.
- Le web est une cible réelle : barre latérale (`Sidebar`) au-dessus de 1024 px, survol et focus clavier (`src/components/ui/hover.ts`). Toute règle iOS a un équivalent web qui ne casse pas.
- **Pas encore installés** : `expo-blur`, `expo-glass-effect`, `react-native-keyboard-controller`, `react-native-reanimated`, `react-native-gesture-handler`, `expo-symbols`, `@expo/ui`. Les ajouter avec `npx expo install <paquet>`. Chacun contient du code natif : **nouveau build de développement EAS obligatoire**. L'utilisateur n'est pas développeur : annonce-le avant, en une phrase, et regroupe les ajouts pour ne faire qu'un build.

## 2. Identité « Point focal »

Tokens : `src/theme/colors.ts` et `src/theme/tokens.ts` (source : `/mnt/project-files/logo/final/tokens/theme.ts`). On lit les couleurs avec `useTheme()`, jamais de hex dans un écran.

- **Fond graphite** `#0E0F11` en sombre, `#F7F7F5` en clair. Surfaces proches du fond, séparées par des bordures fines (à la Linear), pas par des tuiles contrastées.
- **Ambre `#FFB224` = une seule chose par écran** : LA tâche du moment (le point focal, comme le point du logo). En clair : `#B06F00` en graphique, `#9A5F00` en texte. Jamais sur un bouton, un onglet, un titre ou un fond décoratif.
- **Bouton principal neutre** : fond `colors.text`, texte `colors.background` (texte inversé). C'est `Button variant="primary"`. Pas d'ambre.
- **Couleurs par espace**, utilisées partout où l'espace apparaît (pastille, chiffre clé, anneau, graphique, filtre, halo) : Pro bleu `pro`, Perso violet `perso`, Partagé turquoise `partage`, et leurs `*Soft` pour les fonds. **Tout = neutre** (gris `textMuted` / `neutralSoft`), pas ambre.
- **Vert et rouge = statuts seulement** (`success`, `danger`, `warning`). Aucun espace ne les utilise.
- **Dégradé uniquement dans les jauges** d'objectif (`gaugeFrom` → `gaugeTo`). Le dégradé violet → corail → orange a été rejeté par l'utilisateur : ne jamais le réintroduire, même en décor.
- **Inter 400 / 500 / 600** via `fonts.regular|medium|semibold` (iOS ne synthétise pas les graisses : une famille par graisse, jamais `fontWeight` seul). Échelle `type.*` ; aucune taille hors échelle.
- Références : Linear et Raycast (densité, hiérarchie par la luminance), Apple Fitness (une carte = une métrique, couleur sémantique). Pas de violet SaaS, pas de crème + serif, pas de néon sur noir.

## 3. Hiérarchie visuelle

- **Trois niveaux de luminance** suffisent : `text` (ce qu'on lit d'abord), `textMuted` (contexte), `textSubtle` (méta). La hiérarchie vient de la luminance et de la taille, pas de la couleur.
- **Un point focal par écran**, en haut, atteignable au pouce. À l'ouverture, une seule action par défaut ; les autres sont secondaires (`secondary`, `ghost`) ou dans un menu.
- **Une carte = une métrique** (`MetricCard`) : un chiffre (`type.stat` ou `type.number`, chiffres tabulaires), un libellé court, la couleur de l'espace. Pas de carte dans une carte. Les listes sont des lignes séparées par des filets, pas des cartes empilées.
- **Espacement porteur de sens** : écart entre lignes < écart entre groupes < écart entre sections (`space.sm` / `space.lg` / `space.xxl`). Jamais 16 partout.
- Titres en casse de phrase. Pas d'étiquette en MAJUSCULES au-dessus des titres ; `type.label` est réservé aux légendes de graphiques. Pas de « → » ajouté aux boutons, pas de numérotation 01/02/03 si ce n'est pas une séquence.
- **Fin de page** : la journée se termine sur « Journée bouclée », un vrai point d'arrêt. Pas de défilement infini, pas de contenu de remplissage après.

## 4. Halo d'espace

Composant : `ScopeGlow` (`src/features/data/ScopeGlow.tsx`), passé en `backdrop` à `Screen`.

- Dégradé vertical de la couleur de l'espace actif vers transparent, en haut de l'écran, derrière le contenu, `pointerEvents="none"`.
- **Subtil** : opacité de départ ≤ 0,22 en sombre, ≤ 0,14 en clair ; hauteur ≈ 240. Le texte posé dessus garde son contraste AA.
- Couleur : `scopeColor(colors, filter)` → bleu, violet, turquoise, et **neutre pour Tout** (le halo ne doit pas consommer l'ambre de l'écran).
- Changer d'espace = fondu croisé de l'ancien halo vers le nouveau en `motion.base` (180 ms), ease-out. Aucune autre animation du halo (pas de pulsation, pas de parallaxe). Réduire les animations : changement instantané.
- Un seul halo par écran. Pas de halo dans les sheets ni sur la barre d'onglets.

## 5. Barre d'onglets flottante translucide

Choix assumé : barre personnalisée en pilule, décollée du bas, avec le bouton « Capturer » au centre (`app/(tabs)/_layout.tsx`). Le contenu défile dessous.

- Forme : pilule (`radius.pill`), marge latérale 24, posée à `max(insets.bottom, 12)`, hauteur `TAB_BAR_HEIGHT` (64). Les écrans réservent la place en bas (`paddingBottom` ≥ hauteur + marge) : rien d'utile ne reste caché dessous.
- **Matière translucide**, dans cet ordre :
  1. iOS 26+ : `GlassView` de `expo-glass-effect`, si `isLiquidGlassAvailable() && isGlassEffectAPIAvailable()`.
  2. Sinon iOS : `BlurView` de `expo-blur`, `tint="systemChromeMaterial"` (s'adapte au mode sombre), `intensity` 80–100, `overflow: 'hidden'` sur le `BlurView` (jamais sur un `GlassView`).
  3. Web : `backdropFilter: 'blur(20px)'` + fond `surfaceRaised` à ~0,9.
  4. « Réduire la transparence » activé (`AccessibilityInfo.isReduceTransparencyEnabled()`) : fond opaque `surfaceRaised`.
- Bordure fine `colors.border`, ombre douce unique. Ne jamais animer l'opacité d'un `GlassView` ni l'intensité d'un `BlurView`.
- Onglet actif : icône pleine + couleur de l'espace actif (`scopeColor`), fond `scopeSoft`. Inactif : contour, `textMuted`.
- **Changer d'onglet ne glisse pas** (les onglets sont des pairs) : pas d'animation, ou fondu très court. Haptique `tapFeedback()` à l'appui.
- Le bouton « Capturer » est neutre (fond `colors.text`, texte inversé), avec libellé. Il **ouvre la sheet de Capture** (section 6), il ne change pas d'onglet.
- ≥ 1024 px : pas de barre du bas, la `Sidebar` la remplace.
- Migrer vers `NativeTabs` (barre native iOS 26) ferait perdre le bouton central : c'est une décision produit à demander à l'utilisateur, pas un nettoyage.

## 6. Capture en sheet modale glissable

La Capture est l'action principale : elle s'ouvre par-dessus l'écran en cours, on la ferme en la tirant vers le bas, on revient exactement où on était.

- Route au niveau racine (`app/capture.tsx`, déclarée dans `app/_layout.tsx`), plus un onglet. Options Stack :
  `presentation: 'formSheet'`, `sheetGrabberVisible: true`, `sheetAllowedDetents: [0.6, 1]` (moyen à l'ouverture pour écrire, plein pour l'aperçu des tâches et « Tes notes »), `sheetCornerRadius: 24`, `contentStyle: { backgroundColor: 'transparent' }` sur iOS 26 pour la matière native.
- Ouverture : `router.push('/capture')` depuis le bouton central, focus immédiat du champ (clavier ouvert), haptique `tapFeedback()`.
- Fermeture : glisser vers le bas ou bouton « Fermer » (`CloseButton`) en haut à droite. Pas de croix seule sans poignée.
- **Brouillon conservé** : fermer la sheet ne perd jamais le texte tapé ; il revient à la réouverture tant qu'il n'a pas été transformé.
- Pendant l'analyse IA : la sheet reste ouverte, bouton en état de chargement (« Analyse… »), on ne ferme pas avant le succès.
- Après succès : aperçu des tâches dans la sheet (détent plein), validation, puis fermeture + toast « N tâches ajoutées » avec « Annuler ».
- Web : la même route s'affiche en modale centrée (`maxWidth` ≈ 560), fermeture par Échap.

## 7. Barre d'action collée au clavier

Règle : l'action principale d'un formulaire n'est jamais sous le clavier, et un appui suffit.

- Implémentation cible : `KeyboardStickyView` de `react-native-keyboard-controller` (`KeyboardProvider` à la racine, dans `app/_layout.tsx`). Elle suit la vraie position du clavier, image par image. Jamais `Keyboard.addListener` + animation à durée fixe (c'est ce que fait encore `KeyboardDoneButton` : à remplacer quand le paquet est installé). Vérifier sur iPhone dans la sheet ; si la barre se décale, régler `offset`.
- Contenu dans la Capture, de gauche à droite : pastille d'espace (un toucher = espace suivant, couleur de l'espace, haptique de sélection) · espace vide · « OK » (ferme le clavier, icône chevron) · bouton principal « Transformer en tâches » (neutre, désactivé tant que le champ est vide).
- Hauteur 52, cibles ≥ 44 × 44 pt (`hitSlop` si le visuel est plus petit), même matière translucide que la barre d'onglets, filet supérieur `colors.border`.
- Clavier fermé : la barre reste en bas de la sheet, au-dessus de la zone sûre.
- `keyboardShouldPersistTaps="handled"` sur les `ScrollView` de formulaire, `keyboardDismissMode="interactive"` sur iOS.
- Web : pas de barre collée ; le bouton reste sous le champ, raccourci ⌘/Ctrl + Entrée affiché avec `Kbd`.
- La dictée passe par le micro du clavier iOS : ne pas ajouter de bouton micro maison.

## 8. Retours haptiques

Toujours via `src/lib/feedback.ts` (ajouter les fonctions manquantes là, avec le garde `Platform.OS !== 'web'`). Jamais `Haptics.*` directement dans un écran.

| Moment | Appel |
| --- | --- |
| Onglet, filtre d'espace, pastille d'espace, segment, bouton Capturer | `tapFeedback()` (sélection) |
| Tâche cochée, tâches ajoutées, « Journée bouclée » atteinte | `successFeedback()` |
| Analyse IA en échec, envoi refusé | erreur (`Haptics.notificationAsync(Error)`, à ajouter : `errorFeedback()`) |
| Suppression d'une tâche | impact moyen (à ajouter : `heavyFeedback()`) |
| Glisser une tâche qui se cale (si un jour on en fait) | impact léger |

Règles absolues : même image que le changement visuel (à l'appui, pas à la fin de l'animation) ; une seule par action ; jamais au défilement, à l'affichage d'un écran ou en boucle ; jamais seul retour (le visuel doit suffire, beaucoup de gens coupent l'haptique).

## 9. Mouvement

- Filtre de fréquence (`expo-animation`) : ce qui arrive 100 fois par jour (onglets, clavier, défilement) ne s'anime pas. Appui : `scale` 0,97–0,98 en ≤ 150 ms (`PressableScale`, `Button`) ; les lignes de liste pleine largeur changent de fond au lieu de rétrécir.
- Durées : `motion.fast` (120 ms) et `motion.base` (180 ms), ease-out. Sheets : celles du système. Jamais d'ease-in, jamais d'entrée depuis `scale(0)`.
- Pas d'entrée en cascade sur chaque liste. Le seul moment « plaisir » : « Journée bouclée » (et la première tâche créée).
- Chiffres qui changent : `AnimatedNumber`. Changement de contenu : `FadeSwap`.
- Réduire les animations (`prefersReducedMotion()`) : on garde les fondus et changements de couleur, on supprime déplacements, échelles et rebonds.
- Pour tout ce que le doigt déplace (glisser, sheet maison) : Reanimated + Gesture Handler, pas `Animated` (nouvelle dépendance native, cf. section 1).

## 10. États et textes

- Chaque écran qui charge a quatre états : chargement, erreur, vide, contenu. Jamais « aucune tâche » pendant le premier chargement.
- **Erreur humaine + action de secours** : dire ce qui s'est passé et quoi faire, sans s'excuser, avec un bouton qui débloque (ex. IA en panne → « Créer la tâche telle quelle »). Textes dans `src/features/feedback/`.
- **Aucun message trompeur** : pas de « enregistré » avant la confirmation du serveur, pas de chiffre inventé, pas de date inventée par l'IA (sans date → « À faire, sans date »).
- Un vide invite à agir (« Note ce qui te passe par la tête »), il ne décrit pas une humeur.
- Une action garde son nom de bout en bout : le bouton « Ajouter 3 tâches » produit le toast « 3 tâches ajoutées ».
- Tutoiement, phrases courtes, verbes simples, casse de phrase. Règles de ton complètes : `/mnt/project-files/design/accessibilite-et-textes.md` si présent.
- `selectable` sur les textes de données et les messages d'erreur ; `fontVariant: ['tabular-nums']` sur les compteurs.

## 11. Écarts assumés avec les skills officiels

| Skill officiel dit | Fokaly fait | Pourquoi |
| --- | --- | --- |
| Police système, « Inter Everywhere » est un défaut (`native-slop` #6) | Inter 400/500/600 | Identité validée ; les trois graisses sont chargées, l'échelle est testée |
| Barre d'onglets native, pas de pilule flottante (#5) | Pilule flottante translucide avec bouton Capturer central | Demande explicite ; l'action principale reste au pouce |
| Couleurs sémantiques `Color.ios.*` | Paires hex sombre/clair de `src/theme` | Graphite et ambre de marque n'existent pas dans le système ; mode sombre géré par `useTheme()` |
| SF Symbols via `expo-symbols` | Ionicons | Une seule famille d'icônes sur iOS et web |
| Titre dans l'en-tête de la Stack | Titre dans `Screen` pour les onglets | Halo et web ; les modales gardent l'en-tête natif |

Tout le reste des skills officiels s'applique (zones sûres, `boxShadow` plutôt que les anciennes ombres pour le nouveau code, `Pressable` jamais `TouchableOpacity`, pas de `Alert` pour une action annulable).

## 12. Avant de rendre un écran

1. Combien d'ambre à l'écran ? Exactement un élément (ou zéro).
2. Quelle est l'action par défaut ? Une seule, visible sans défiler, au pouce.
3. Le halo et les accents suivent-ils l'espace actif, Tout compris ?
4. Sombre et clair, texte agrandi (200 %), « Réduire les animations », « Réduire la transparence » : tout reste lisible et atteignable ?
5. Clavier ouvert : le champ actif et le bouton principal sont-ils visibles, en un appui ?
6. Les quatre états existent-ils, avec une action de secours sur l'erreur ?
7. Web ≥ 1024 px : barre latérale, survol, focus clavier visible.
8. Une nouvelle dépendance native ? Le dire à l'utilisateur : nouveau build nécessaire.
9. Capture d'écran (Playwright en mode aperçu web) et relecture critique : retirer un accessoire.
