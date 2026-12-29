---
name: Tribbae
description: Les idées de la tribu au même endroit, au coin du feu.
colors:
  sable: "#fbf3e7"
  sable-2: "#f1e3d1"
  soleil: "#fde6bd"
  card: "#ffffff"
  ecorce: "#3a211b"
  ecorce-2: "#4e3530"
  sec: "#6b5047"
  muted: "#776055"
  line: "#eadbc8"
  line-2: "#e6d3c0"
  dash: "#d9c2ae"
  control: "#8f7766"
  terracotta: "#c8492c"
  terracotta-dark: "#9e3520"
  link: "#b43f22"
  braise: "#f28c38"
  braise-soft: "#f7b57f"
  tipi: "#d45a43"
  prune: "#5e4558"
  prune-soft: "#e3d3df"
  prune-dark: "#4d3848"
  flamme: "#ffc857"
  encre: "#3a211b"
  on-dark: "#fbf3e7"
  miel-bg: "#fbeacb"
  miel-ink: "#85560c"
  done: "#3e6630"
  done-bg: "#e3edd9"
  vis-public-bg: "#ddefe6"
  vis-public-ink: "#23664a"
  cadeau-bg: "#fce3d0"
  cadeau-ink: "#a04812"
  activite-bg: "#dcedf3"
  activite-ink: "#235c77"
  sortie-bg: "#f8dcd3"
  sortie-ink: "#9a3420"
  recette-bg: "#e2edd9"
  recette-ink: "#3e6630"
  livre-bg: "#ece1ea"
  livre-ink: "#5e4558"
  deco-bg: "#f7dde6"
  deco-ink: "#9c3a5c"
  veillee-page: "#1c1411"
  veillee-card: "#282019"
  veillee-raised: "#33281f"
  veillee-line: "#44342b"
  veillee-text: "#f6ebdd"
  veillee-link: "#f0855e"
  veillee-control: "#9a8473"
typography:
  display:
    fontFamily: "Bricolage Grotesque Variable, Bricolage Grotesque, ui-sans-serif, system-ui, sans-serif"
    fontSize: "40px"
    fontWeight: 800
    lineHeight: 1.15
    letterSpacing: "-0.8px"
  headline:
    fontFamily: "Bricolage Grotesque Variable, Bricolage Grotesque, ui-sans-serif, system-ui, sans-serif"
    fontSize: "32px"
    fontWeight: 800
    lineHeight: 1.15
    letterSpacing: "-0.8px"
  title:
    fontFamily: "Bricolage Grotesque Variable, Bricolage Grotesque, ui-sans-serif, system-ui, sans-serif"
    fontSize: "20px"
    fontWeight: 700
    lineHeight: 1.3
  body:
    fontFamily: "DM Sans Variable, DM Sans, ui-sans-serif, system-ui, sans-serif"
    fontSize: "15px"
    fontWeight: 400
    lineHeight: 1.45
  label:
    fontFamily: "DM Sans Variable, DM Sans, ui-sans-serif, system-ui, sans-serif"
    fontSize: "13px"
    fontWeight: 700
    lineHeight: 1.3
  hand:
    fontFamily: "Patrick Hand, Comic Sans MS, cursive"
    fontSize: "18px"
    fontWeight: 400
    lineHeight: 1.2
rounded:
  small: "12px"
  medium: "18px"
  card: "20px"
  large: "22px"
  nav: "26px"
  xl: "28px"
  sheet: "30px"
  full: "9999px"
spacing:
  xs: "8px"
  sm: "12px"
  md: "16px"
  page: "20px"
  page-wide: "24px"
  section: "40px"
components:
  button-primary:
    backgroundColor: "{colors.terracotta}"
    textColor: "{colors.card}"
    typography: "{typography.label}"
    rounded: "{rounded.medium}"
    padding: "0 20px"
    height: "52px"
  button-primary-hover:
    backgroundColor: "{colors.terracotta-dark}"
  button-ai:
    backgroundColor: "{colors.prune}"
    textColor: "{colors.sable}"
    rounded: "{rounded.medium}"
    padding: "0 20px"
    height: "52px"
  button-secondary:
    backgroundColor: "transparent"
    textColor: "{colors.ecorce}"
    rounded: "{rounded.medium}"
    padding: "0 20px"
    height: "52px"
  button-ghost:
    backgroundColor: "{colors.card}"
    textColor: "{colors.ecorce}"
    rounded: "{rounded.medium}"
    padding: "0 20px"
    height: "52px"
  button-dark:
    backgroundColor: "{colors.ecorce}"
    textColor: "{colors.sable}"
    rounded: "{rounded.medium}"
    height: "52px"
  button-danger:
    backgroundColor: "{colors.card}"
    textColor: "{colors.sortie-ink}"
    rounded: "{rounded.medium}"
    height: "52px"
  button-small:
    rounded: "{rounded.small}"
    padding: "0 14px"
    height: "40px"
  field:
    backgroundColor: "{colors.card}"
    textColor: "{colors.ecorce}"
    rounded: "{rounded.medium}"
    padding: "0 16px"
    height: "52px"
  switch-off:
    backgroundColor: "{colors.control}"
    rounded: "{rounded.full}"
    width: "46px"
    height: "28px"
  chip:
    backgroundColor: "{colors.card}"
    textColor: "{colors.ecorce}"
    rounded: "{rounded.full}"
    padding: "0 16px"
    height: "38px"
  chip-active:
    backgroundColor: "{colors.ecorce}"
    textColor: "{colors.sable}"
  idea-card:
    backgroundColor: "{colors.card}"
    textColor: "{colors.ecorce}"
    rounded: "{rounded.card}"
  menu-item:
    backgroundColor: "{colors.card}"
    rounded: "{rounded.medium}"
    padding: "0 16px"
    height: "56px"
  bottom-nav:
    backgroundColor: "{colors.ecorce}"
    textColor: "{colors.sable}"
    rounded: "{rounded.nav}"
    height: "68px"
  nav-plus:
    backgroundColor: "{colors.terracotta}"
    textColor: "{colors.card}"
    size: "56px"
  sheet:
    backgroundColor: "{colors.sable}"
    rounded: "{rounded.sheet}"
  sheet-ai:
    backgroundColor: "{colors.prune}"
    textColor: "{colors.sable}"
    rounded: "{rounded.sheet}"
---

# Design System: Tribbae

## 1. Overview

**Creative North Star: "Le feu de camp"**

Tribbae se regarde comme on s'assoit autour d'un feu : une lumière chaude, des matières naturelles (sable, braise, écorce, tipi), et la tribu au centre. Tout part du logo, un tipi terracotta. Le jour, la page est un sable clair sur lequel posent des cartes blanches et des encres d'écorce ; le soir, « La veillée » éteint le soleil et garde la braise : un brun profond éclairé par le feu, sans ombres, où la profondeur vient de surfaces de plus en plus claires.

Le système est **doux et franc**. Doux : de grands rayons (18 à 30 px), des ombres à peine visibles teintées d'écorce, une typographie ronde. Franc : un seul bouton terracotta plein par écran, des cibles de 44 à 56 px, des mots courts. La chaleur vient de la palette et de quelques moments soignés (la tribu qui s'installe autour du feu, une idée qui s'épingle, « C'est rangé ! »), jamais d'une décoration qui couvre tout. Les idées et leurs photos sont les héroïnes ; l'interface les porte.

Ce système refuse explicitement les murs infinis à la Pinterest, la froideur grise des apps de notes génériques (Notion, Google Keep), les couleurs primaires criardes des apps pour enfants, et les codes du SaaS de startup (dégradés violets, grilles de cartes identiques, gros chiffres héroïques, glassmorphism).

Mise en page : mobile d'abord. Pages en colonne de 1200 px maximum, marges de 20 px (24 px dès 768 px), rythme vertical de 20 px entre blocs. La navigation est une barre flottante en bas sur mobile et un en-tête en haut dès 768 px. Les grilles déclarent toujours `grid-cols-1` au départ pour tenir dans 320 px.

**Key Characteristics:**
- Fond sable chaud, jamais de blanc ni de gris neutre en fond de page.
- Terracotta réservée à l'action ; prune réservée à l'IA ; vert sapin réservé à « Communauté ».
- Six catégories, chacune un couple fond pastel + encre foncée, doublé d'une icône.
- Grands rayons, ombres d'écorce très légères le jour, aucune ombre le soir.
- Titres Bricolage Grotesque très gras et serrés ; texte DM Sans.
- Parité stricte web / Android (`ui/Theme.kt`) et jour / veillée.

## 2. Colors: La palette du feu de camp

Une palette chaude de terre et de braise, à stratégie **Restrained** dans l'app (neutres sable + une action terracotta) et **Full palette** pour les catégories, qui portent chacune un rôle.

### Primary
- **Terracotta du tipi** (`terracotta`): la couleur d'action. Bouton principal, bouton « + » de la barre, focus visible. Survol et pression en **Terracotta brûlée** (`terracotta-dark`).
- **Terracotta de lien** (`link`): tout texte et toute icône d'accent terracotta (liens, « Voir tout », actions textuelles), via `text-link` / `LinkColor`. Assez sombre pour tenir 4,5:1 sur toutes les surfaces claires, sable enfoncé compris ; le soir, il devient **Braise vive** (`veillee-link`). Les boutons pleins gardent la terracotta.

### Secondary
- **Prune du soir** (`prune`): la couleur de l'assistant IA et de la tribu partagée. Bouton IA, feuille IA, badge de visibilité « Tribu », texte « pourquoi » des suggestions. Fond doux en **Prune pâle** (`prune-soft`), survol en **Prune profonde** (`prune-dark`). Le soir, le texte prune devient lavande (#d6b4cf).

### Tertiary
- **Braise** (`braise`, `braise-soft`): le feu lui-même. Premier avatar, flammes, sol des petites scènes. Jamais pour un bouton ni un texte.
- **Flamme** (`flamme`): le jaune du feu. Pastilles « Fait ? », étincelles de l'IA, rubans de cadeau, confettis, initiales d'invitation. Identique jour et soir ; le texte posé dessus est en `encre`.
- **Soleil** (`soleil`): disques de soleil décoratifs et sélection de texte. Le soir, il devient un halo orangé radial.
- **Miel** (`miel-bg`, `miel-ink`): rappels, placard, rayon épicerie.
- **Vert sapin** (`vis-public-bg`, `vis-public-ink`): réservé au statut « Communauté » (public).
- **Vert « C'est fait »** (`done`, `done-bg`): seulement pour une idée faite (coche blanche sur `done`).

### Catégories
Chaque catégorie a un fond pastel, une encre foncée et une icône ; l'encre sur le fond dépasse 4,5:1. Cadeau (orange : `cadeau-bg` / `cadeau-ink`), Activité (bleu lac : `activite-*`), Sortie (brique : `sortie-*`), Recette (vert potager : `recette-*`), Livre (prune : `livre-*`), Déco (rose framboise : `deco-*`). Les dossiers puisent dans 9 couleurs (orange, rouge, jaune, vert, sarcelle, bleu, violet, rose, sable), chacune en trois tons `--fc-<couleur>-bg/-mid/-solid`. Ces valeurs sont dupliquées dans `lib/categories.ts`, `index.css` et `ui/Theme.kt` : toute modification touche les trois.

### Neutral
- **Sable** (`sable`): fond de page et de feuille.
- **Sable enfoncé** (`sable-2`): surfaces creusées, rails de contrôles segmentés, tags, boutons ronds secondaires.
- **Carte** (`card`): surface des cartes, champs, éléments de menu. C'est le seul blanc du système ; le soir il devient `veillee-card`.
- **Écorce** (`ecorce`): texte principal, barre de navigation, puces actives, bouton sombre.
- **Écorce douce** (`ecorce-2`): texte long (paragraphes d'à-propos, descriptions).
- **Brindille** (`sec`): texte secondaire, libellés de champs.
- **Cendre** (`muted`): placeholders, indices et icônes de champ ; au moins 4,5:1 sur sable, sable enfoncé et carte.
- **Lignes** (`line`, `line-2`, `dash`): bordures des cartes et boutons ghost (`line-2`), séparateurs (`line`), pointillés des états vides (`dash`). Décoratives : jamais seules pour signaler un contrôle.
- **Contour de contrôle** (`control`, le soir `veillee-control`): contour des champs (saisie, date, dossier) et piste des interrupteurs éteints. Au moins 3:1 sur carte, sable et sable enfoncé, de jour comme le soir (WCAG 1.4.11).

### Encres fixes
- **Encre** (`encre`) et **Clair fixe** (`on-dark`): les valeurs de l'écorce et du sable du jour, mais figées. À utiliser quand une couleur ne doit pas s'inverser le soir : texte sur flamme ou sur braise, panneau sombre « Vous y êtes allés ? », traits des illustrations. Partout ailleurs, `ecorce` et `sable`. Sur Android : `OnDark`.

### La veillée (mode sombre)
Page `veillee-page` → carte `veillee-card` → feuille et barre `veillee-raised`, bordures `veillee-line` (#4a3a30 sur les surfaces élevées), texte `veillee-text`. Catégories et dossiers passent en fond sombre teinté avec encre claire (≥ 6,8:1). Photos à 90 % de luminosité.

### Named Rules
**The One Fire Rule.** Un seul bouton terracotta plein par écran ou par feuille. Les autres actions sont ghost, secondaires ou des liens.

**The Reserved Inks Rule.** Prune = IA et Tribu. Vert sapin = Communauté. Vert « fait » = fait. Ces encres ne servent jamais à décorer autre chose.

**The Visible Control Rule.** Un champ ou un interrupteur se repère à son contour `control` (≥ 3:1), jamais à `line-2` ou `dash`, trop pâles pour être vus en plein soleil.

**The Readable Ember Rule.** La terracotta pleine (`terracotta`) est une couleur de fond. Un texte terracotta utilise toujours `link` (`text-link`, `LinkColor`), jamais `text-terracotta` : sur sable, la terracotta pleine ne tient que 4,3:1.

**The Token-Only Rule.** Toute couleur passe par un token (`bg-card`, `var(--color-…)`), jamais `bg-white`, `#fff` ou un littéral : sinon la veillée casse.

## 3. Typography

**Display Font:** Bricolage Grotesque Variable (avec ui-sans-serif, system-ui)
**Body Font:** DM Sans Variable (avec ui-sans-serif, system-ui)
**Hand Font:** Patrick Hand (avec Comic Sans MS, cursive), accueil visiteur uniquement

**Character:** Bricolage Grotesque, très gras et serré, donne aux titres une voix de pancarte peinte à la main, chaleureuse sans être enfantine. DM Sans, ronde et lisible à 13 px, s'efface pour laisser parler le contenu.

### Hierarchy
- **Display** (800, 40px, 1.15, -0.8px): titre d'écran principal dès 768 px (`PageHeader`).
- **Headline** (800, 32px, 1.15, -0.8px): titre d'écran principal sur mobile ; titres de feuille à 24px / -0.4px ; titres de page secondaire à 28px / -0.6px.
- **Title** (700, 20px, 1.3): titres de section (`SectionTitle`) ; 18px pour les titres d'état vide et de bloc.
- **Body** (400, 15px, 1.45): texte courant ; 17px pour les intros ; 14px pour les sous-titres en `sec`. Paragraphes longs limités à 65–75ch (`max-w-3xl` ou `max-w-sm` dans les états vides).
- **Label** (700, 13px): libellés de champs en `sec`, petits boutons. Boutons pleins en 700 / 15px.
- **Hand** (400, 18px): mots écrits sur les post-its et polaroïds de l'accueil visiteur. Nulle part ailleurs.

### Named Rules
**The Sign-Painter Rule.** Bricolage Grotesque reste aux titres (h1, h2, h3, titres de feuille, initiales d'avatar). Jamais dans un bouton, un champ, une donnée ou un libellé.

**The Hand-Written-Once Rule.** Patrick Hand n'existe que sur l'accueil visiteur. Dans l'app, l'écriture manuscrite est interdite.

## 4. Elevation

Hybride. **Le jour**, des ombres très diffuses teintées d'écorce (jamais de noir) soulèvent à peine les cartes du sable ; les feuilles et la barre de navigation portent des ombres plus marquées. **Le soir**, toutes les ombres valent `none` : la profondeur vient uniquement des surfaces de plus en plus claires (page → carte → surface élevée) et d'une bordure fine de 1px (#4a3a30).

### Shadow Vocabulary
- **Carte** (`box-shadow: 0 2px 10px rgba(58, 33, 27, 0.06)`): cartes d'idées et de dossiers posées sur le sable.
- **Douce** (`box-shadow: 0 2px 8px rgba(58, 33, 27, 0.08)`): boutons ronds flottants (retour, partage).
- **Barre** (`box-shadow: 0 10px 30px rgba(58, 33, 27, 0.28)`): barre de navigation flottante.
- **Feuille** (`box-shadow: 0 -10px 40px rgba(42, 22, 18, 0.18)`): feuille qui monte du bas.

### Named Rules
**The Campfire Light Rule.** Une ombre est toujours teintée d'écorce (rgba(58, 33, 27, …)) et ne dépasse 0,1 d'opacité que pour la barre et les feuilles. Si une ombre se voit comme une ombre, elle est trop forte.

**The Veillée Rule.** En mode sombre, aucune ombre : on monte d'un ton de surface ou on ajoute une bordure de 1px.

## 5. Components

Doux et franc : gros, arrondis, pleins, rassurants sous le pouce.

### Buttons
- **Shape:** coins bien arrondis (18px) en taille normale, 12px en petite taille.
- **Primary:** terracotta plein, texte clair, 700 / 15px, 52px de haut, 20px de marge latérale, icône 20px à gauche. Survol en terracotta brûlée.
- **IA:** prune plein, texte sable. Toute action qui appelle l'assistant.
- **Secondary:** contour écorce de 2px sur fond transparent.
- **Ghost:** fond carte, bordure `line-2` de 1,5px, survol sable enfoncé.
- **Dark:** écorce pleine, texte sable (actions affirmées hors terracotta).
- **Danger:** fond carte, texte et bordure brique (`sortie-ink`, `sortie-bg`).
- **Small:** 40px de haut, 14px de marge, 13px.
- **Hover du bouton sombre:** écorce à 85 % d'opacité, jamais noir : le soir l'écorce devient claire et son texte sombre, un fond noir le rendrait invisible.
- **États:** désactivé à 55 % d'opacité ; chargement = spinner à la place de l'icône ; focus = contour terracotta de 2,5px décalé de 2px.
- **Icon buttons:** ronds, 44px minimum, libellé accessible obligatoire.

### Chips
- **Style:** pilule de 38px, 14px semi-gras. Au repos : fond carte, bordure `line-2` de 1,5px.
- **State:** active en écorce pleine avec texte sable, `aria-pressed`. Les puces de catégorie prennent le fond et l'encre de leur catégorie.

### Cards / Containers
- **Corner Style:** 20px pour les cartes d'idées et de dossiers, 22px pour les blocs de contenu, 18px pour les lignes de liste.
- **Background:** carte sur sable ; les cartes de dossier prennent le fond de leur couleur.
- **Shadow Strategy:** ombre « Carte » le jour, rien le soir.
- **Border:** aucune au repos le jour ; dossiers distingués par un onglet (coin supérieur gauche droit).
- **Hover:** légère montée (`translateY(-2px)`), jamais d'ombre plus forte.
- **Internal Padding:** 16 à 20px horizontal, 16px vertical. Les cartes d'Explorer s'empilent en mosaïque à colonnes.

### Inputs / Fields
- **Style:** 52px, fond carte, contour `control` de 1,5px (≥ 3:1), coins 18px, icône `muted` de 19px à gauche, libellé visible au-dessus (13px, 700, `sec`).
- **Focus:** la bordure passe en terracotta ; pas de halo.
- **Error:** message `role="alert"` sur fond brique pâle, texte brique, coins 12px.
- **Dates:** toujours la roulette (`WheelPicker`), jamais le champ date natif.

### Switches
- **Style:** piste de 46 × 28px, pastille sable de 22px. Allumé : piste écorce. Éteint : piste `control` (≥ 3:1 avec la surface et avec la pastille). `role="switch"` et `aria-checked`.

### Navigation
- **Mobile:** barre flottante écorce de 68px, coins 26px, à 16px des bords, au-dessus de la zone sûre ; cinq entrées (Accueil, Explorer, « + », Mes idées, Ma tribu). Le « + » est un losange terracotta de 56px (carré tourné de 45°, coins 20px) qui dépasse de 30px, entouré d'une bordure sable de 4px. Le soir, la barre devient une surface élevée bordée et l'onglet actif une pilule claire.
- **Desktop (≥ 768px):** en-tête en haut, la barre du bas disparaît.

### Sheets
Le motif principal d'édition : une feuille monte du bas (coins supérieurs 30px, poignée de 44 × 5px), centrée en carte de 30px dès 640px. Voile écorce à 45 %. Titre Bricolage 24px. Variante prune pour l'IA. Montée en 280ms (`cubic-bezier(0.2, 0.8, 0.2, 1)`). Une feuille n'est montée que quand elle est ouverte.

### Empty states
Bordure pointillée `dash` de 2px, coins 22px, pastille d'icône terracotta sur sable enfoncé (56px, coins 18px), titre Bricolage 18px, une phrase qui dit quoi faire, une action.

### Signature : la tribu autour du feu
Sur « Ma tribu », les membres s'installent en cercle autour d'un feu dessiné (5 places puis « +N ») avec un soleil qui se lève et une flamme qui respire. C'est le seul endroit où le mouvement se met en scène ; tout est coupé par `prefers-reduced-motion`.

### Motion
Transitions d'état de 200 à 280ms, sortie en `cubic-bezier(0.2, 0.8, 0.2, 1)`. L'ouverture d'une idée fait morpher sa carte vers la page (View Transitions) ; changer d'onglet fait glisser de 26px. Les durées sont partagées avec `ui/Transitions.kt`. Aux courses, un article coché montre sa coche 420ms puis se replie en 240ms, et les compteurs défilent (NumberFlow sur le web, `RollingNumber` sur Android).

## 6. Do's and Don'ts

### Do:
- **Do** poser le contenu sur le sable (#fbf3e7) et les cartes en `bg-card`, jamais l'inverse.
- **Do** garder un seul bouton terracotta plein par écran (The One Fire Rule).
- **Do** donner à chaque catégorie son fond pastel, son encre et son icône ; la couleur ne porte jamais seule l'information.
- **Do** viser des cibles de 44px minimum, 52px pour les actions principales, posées à portée du pouce.
- **Do** passer par les tokens pour chaque couleur afin que « La veillée » fonctionne sans retouche.
- **Do** vérifier chaque écran en jour et en veillée, sur web et sur Android, avec les mêmes valeurs (`ui/Theme.kt`).
- **Do** respecter `prefers-reduced-motion` : couper la tribu qui se lève, les épingles et les morphings, garder l'état final.

### Don't:
- **Don't** construire un mur infini à la Pinterest : pas de flux sans fin optimisé pour l'engagement ; Explorer se charge par lots et s'arrête.
- **Don't** glisser vers la froideur des apps de notes génériques (Notion, Google Keep) : pas de gris neutre, pas de liste sans couleur de catégorie.
- **Don't** imiter une app pour enfants criarde : pas de couleurs primaires saturées, pas de mascotte, pas d'écriture manuscrite hors de l'accueil visiteur.
- **Don't** emprunter au SaaS de startup : pas de dégradés violets, pas de grilles de cartes identiques, pas de gros chiffres héroïques, pas de glassmorphism.
- **Don't** utiliser `bg-white`, `text-white`, `Color.White`, #fff ou #000 : passer par `card`, `on-solid` et les getters de `Theme.kt`.
- **Don't** mettre d'ombre en mode sombre, ni une ombre noire le jour.
- **Don't** poser une bordure latérale colorée de plus de 1px comme accent sur une carte ou une alerte.
- **Don't** utiliser la prune, le vert sapin ou le vert « fait » pour autre chose que l'IA/Tribu, Communauté et « C'est fait ».
- **Don't** mettre Bricolage Grotesque dans un bouton, un champ ou un libellé.
- **Don't** ouvrir une fenêtre modale centrée quand une feuille du bas ou une action en place suffit.
