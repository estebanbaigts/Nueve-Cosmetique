# NUVÉ — Audit (brief « Liquid Beauty Experience ») et proposition de direction artistique

Date : 11 décembre 2026
Statut : **proposition en attente de validation**. Aucun code d'expérience n'a été écrit pour ce nouveau brief.

---

## 1. Audit du dépôt

### Ce qui existe

| Élément             | État                                                                                                                                                                                  |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Historique          | 2 commits (`docs: add phase 1 audit…`, `chore: initialize nuve architecture`), auteur `estebanbaigts <…+estebanbaigts@users.noreply.github.com>`                                      |
| Branches            | `main` et `claude/quirky-fermi-3epdoe` pointent sur le même commit (`3169ba7`)                                                                                                        |
| Socle               | Vite 8, React 19.3, TypeScript 5.9 strict, React Router 8, ESLint 10, Prettier, Vitest 5, Playwright 1.63 + axe-core                                                                  |
| Fonctionnel         | Bilingue FR/EN (`/fr`, `/en`, redirection racine, dictionnaires typés, prix via `Intl`). Page d'accueil = placeholder (titre + lien de langue)                                        |
| Vérifié aujourd'hui | `npm ci` OK ; `npm run check` OK : lint propre, typecheck propre, **11 tests unitaires passés**, build OK (JS initial **101,45 kB gzip**). Tests E2E non relancés dans cette session. |
| Assets              | Aucun (hors favicon). Polices installées : Instrument Sans, Newsreader (OFL)                                                                                                          |
| 3D / motion         | Aucune dépendance installée (three, R3F, GSAP absents)                                                                                                                                |

### Ce que le nouveau brief remet en cause

Le plan de la phase 1 précédente (`docs/PHASE_1_AUDIT.md`) visait un site premium **retenu** : « une animation signature, pas dix », studio photo sobre, serif éditoriale Newsreader. C'est précisément ce que le nouveau brief refuse. Je propose de **garder le socle technique** (il est propre et testé) et de **remplacer la direction artistique, le plan des scènes et une partie de la stack** :

| Sujet               | Plan précédent                      | Proposition                                                                      |
| ------------------- | ----------------------------------- | -------------------------------------------------------------------------------- |
| Intention           | Sobriété, une animation signature   | Monde liquide vivant, motion omniprésent mais codifié                            |
| Typographie display | Newsreader (serif éditoriale)       | Fraunces Variable animée sur ses axes `SOFT` / `WONK` / `opsz` + wordmark custom |
| 3D                  | Flacon dans un studio, Lightformers | Fluide shader plein écran + flacon en verre réfractif plongé dans la matière     |
| Transitions         | CSS                                 | Transitions de page par masque liquide WebGL                                     |
| Gamme               | 8 produits + 3 coffrets             | Les 5 produits du brief, routines calculées à partir d'eux                       |
| Scroll              | Épinglage ≤ 1 écran                 | Storytelling en 6 scènes, catalogue toujours accessible en 1 clic                |

Le bilingue FR/EN, les prix en centimes, le panier Zustand persistant, l'interface `CheckoutProvider` (Shopify/Stripe plus tard), le test anti-allégations et les budgets de performance sont conservés.

### Bloquants avant tout commit (§13 du brief)

1. **Identité Git.** Dans ce conteneur, `user.name` / `user.email` valent `Claude <noreply@anthropic.com>` (défini dans `/root/.gitconfig` par l'environnement, pas par toi). Les deux commits existants sont signés de ton identité noreply GitHub. Il faut que tu confirmes que je peux reconfigurer **localement** (`git config --local`) cette même identité, et `commit.gpgsign=false` comme décidé précédemment.
2. **Branche.** La décision précédente était « tout sur `main` ». L'environnement de cette session m'impose `claude/quirky-fermi-3epdoe`. Proposition : travailler sur cette branche, puis fusion vers `main` par toi (ou par moi sur ton accord explicite).
3. **Trailers.** L'environnement demande d'ajouter `Co-Authored-By: Claude…` et un lien de session aux commits ; ta décision précédente était « aucun trailer ». Je suis ta décision si tu la confirmes.

Tant que ces trois points ne sont pas confirmés, **je ne commite rien**. Ce document n'est pas commité.

---

## 2. Concept : « Tension de surface »

> _Beauty in a fluid state._

Un concept unique pilote toutes les décisions : **la tension de surface**, la force qui donne sa forme à une goutte, qui fait bomber un sérum au bord d'une pipette, qui fait fusionner deux bulles qui se touchent.

Traduit en règles d'interface :

- **Rien n'a d'angle vif.** Les bords sont des ménisques : boutons, cartes, masques et curseur ont des contours de goutte, jamais de simples `border-radius` uniformes.
- **Ce qui se rapproche fusionne.** Curseur et bouton, produit et produit, lettre et lettre : quand deux formes se frôlent, elles s'attirent et se lient par un pont de matière (metaballs / SDF lissées).
- **Ce qui se libère tombe en goutte.** Ajouter au panier détache une goutte qui rejoint l'icône du panier. Valider une étape de routine dépose une goutte dans la composition.
- **La matière a une viscosité.** Chaque produit a sa propre viscosité (eau, gel, lait, baume, huile ambrée) qui règle la vitesse des déformations, des transitions et des survols liés à ce produit. Le mouvement devient une donnée produit, pas une décoration.

C'est ce qui garantit la cohérence demandée : une seule physique, déclinée partout.

---

## 3. Identité visuelle

### Palette

Pas un beige plat : la profondeur vient de la **nacre** (irisation par interférence en couche mince, rose → menthe → lilas) qui traverse les fonds clairs.

| Rôle             | Nom                | Valeur    | Usage                                                        |
| ---------------- | ------------------ | --------- | ------------------------------------------------------------ |
| Fond principal   | Lait               | `#F7F3EE` | Fond de page, base du fluide                                 |
| Fond secondaire  | Ivoire             | `#EFE7DB` | Sections, cartes                                             |
| Froid            | Nacre              | `#E7E3EF` | Contre-point froid, ombres colorées                          |
| Chaud            | Crème chaude       | `#E9D7C3` | Matière, dégradés                                            |
| Peau             | Nude               | `#C7A08B` | Accents, filets, états actifs (non textuel)                  |
| Métal            | Argent translucide | `#C9CFD8` | Reflets, bouchons, éléments UI fins                          |
| Rougeur          | Blush              | `#EFC8C2` | Halo, Recovery Cream, survols                                |
| Texte            | Encre de prune     | `#2A2226` | Texte courant et prix (≈ 14:1 sur Lait, à vérifier par test) |
| Texte secondaire | Prune douce        | `#5E4F55` | Métadonnées (≥ 4,5:1 exigé, test automatisé)                 |

**Teinte de chaque produit** (couleur du liquide dans le shader et dans le flacon) :

| Produit           | Matière / viscosité       | Teinte du fluide     |
| ----------------- | ------------------------- | -------------------- |
| Gentle Cleanser   | Gel-mousse, fluide et vif | Blanc laiteux bleuté |
| Hydra Serum       | Eau, très fluide          | Cristal aqua-argent  |
| Daily Moisturizer | Lait, onctueux            | Crème ivoire         |
| Recovery Cream    | Baume, dense et lent      | Blush poudré         |
| Glow Concentrate  | Huile, filante            | Ambre doré irisé     |

### Typographie — système en trois couches

1. **Wordmark NUVÉ (custom).** Dessiné en SVG, puis rendu en WebGL sous forme de champ de distance signé (SDF). Les quatre lettres sont des volumes liquides qui peuvent fusionner, s'étirer et se reformer. **L'accent aigu du É est une goutte** : c'est le symbole de la marque (favicon, curseur, pastille du panier, séparateur). Version SVG statique identique pour le header, le fallback et l'impression.
2. **Display : Fraunces Variable** (OFL 1.1, vérifié sur npm, fichier « full » de 121 kB en latin). Elle porte les axes `opsz` 9–144, `wght` 100–900, **`SOFT` 0–100** (arrondit les empattements jusqu'à un aspect fondu) et **`WONK` 0–1** (inclinaisons organiques). Ces axes sont animés : un titre passe de net (SOFT 0) à fondu (SOFT 100) quand la matière le traverse, s'élargit sous le curseur, se resserre en sortant de l'écran. La lisibilité reste celle d'une vraie police : aucune lettre n'est déformée au-delà de ce que la police dessine elle-même.
   _Réserve honnête :_ Fraunces est assez répandue. Sa singularité ici viendra du traitement (SOFT poussé, opsz 144 en très grand, interlignage serré, animation des axes) et du wordmark custom. Si le résultat paraît générique à la porte de validation, l'alternative est de dessiner un jeu de titres custom en SDF.
3. **Texte et commerce : Instrument Sans Variable** (OFL, déjà installée ; axes `wght` et `wdth` 75–100). Descriptions, prix, boutons, formulaires. L'axe de largeur sert de micro-interaction (un bouton « s'étire » au survol), jamais sur un prix.

**Newsreader est retirée** (dépendance inutile dans la nouvelle direction).

Règles typographiques : les grands mots du storytelling sont en Fraunces très grande taille (jusqu'à 22 vw), en minuscules avec majuscules de marque ; les prix, contenances et boutons sont toujours en Instrument Sans, chiffres tabulaires, jamais animés pendant la lecture.

### Langage de formes

- Goutte, ménisque, bulle, nappe, filet (le fil d'huile qui s'étire entre deux gouttes).
- Pas de grille visible : composition en nappes superposées qui dérivent lentement (parallaxe de profondeur).
- Cartes produit : capsules dont le contour est une SDF animée ; elles se gonflent vers le curseur.

### Matières et lumière

- **Fluide principal** : nappe laiteuse en shader plein écran (bruit fractal + domain warping) avec une couche d'irisation nacrée en Fresnel ; c'est le « ciel » de tout le site.
- **Verre** : flacons en verre épais, transmission et réfraction (`MeshTransmissionMaterial`), aberration chromatique légère, bords lumineux.
- **Liquide intérieur** : volume teinté dont la surface bouge (ménisque qui oscille quand le flacon tourne).
- **Lumière** : une source haute, chaude et diffuse (lumière du matin à travers un voilage) plus des caustiques projetées sur la nappe sous le flacon. Ombres colorées (jamais grises).

### Moodboard (références à constituer en phase 2)

Je ne colle pas d'images non licenciées dans le dépôt. Le moodboard de la phase 2 sera une page interne avec des **rendus produits par le projet lui-même** et des photos CC0 / Unsplash créditées, autour de ces matières : lait versé dans l'eau en macro, gouttes sur verre dépoli, nacre d'huître, film de savon irisé, gel aloe en contre-jour, voilage de lin au soleil, céramique émaillée crème.

---

## 4. Langage de mouvement

| Famille             | Ce que je propose                                                                                                                                                          | Technique                                                         |
| ------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------- |
| Liquid distortion   | Le fond est une simulation 2D légère (advection d'un champ de vitesse) que le curseur perturbe ; les images éditoriales sont déplacées par ce même champ                   | Fragment shaders, ping-pong FBO basse résolution                  |
| Typography motion   | Axes variables animés (SOFT, wdth, wght), lettres révélées par un masque liquide, mot qui « fond » en un autre (crossfade SDF), lettres légèrement attirées par le curseur | CSS `font-variation-settings` + GSAP ; SDF WebGL pour le wordmark |
| Fluid transitions   | Changement de page : une goutte part du lien cliqué, grossit, inonde l'écran à la teinte du produit de destination, puis se retire sur la nouvelle page                    | Masque SDF plein écran, synchronisé au routeur                    |
| Scroll storytelling | Une seule scène WebGL persistante dont la caméra et les matières sont pilotées par le scroll (timeline GSAP ScrollTrigger scrubbée)                                        | GSAP ScrollTrigger + Lenis                                        |
| Micro-interactions  | Curseur-goutte qui fusionne avec les éléments survolés, boutons à ménisque, ajout au panier = goutte qui vole jusqu'au panier, quantité = la goutte grossit                | SVG `feGaussianBlur` + `feColorMatrix` (gooey) ou SDF canvas      |

**Courbes et tempos** : trois tempos seulement, liés à la viscosité (eau 0,6 s, lait 1,1 s, baume 1,8 s) et une courbe « visqueuse » maison (départ lent, accélération, léger rebond de tension de surface).

**Garde-fous** : aucune animation ne bloque un clic ; intro passable (bouton « Passer » + toute interaction la termine) ; `prefers-reduced-motion` → fluide figé, transitions en fondu court, pas de curseur custom ; le texte n'est jamais en WebGL seul (toujours présent dans le DOM).

---

## 5. Scénario de navigation (accueil)

Une seule scène WebGL persistante derrière le DOM ; le scroll la fait évoluer. Barre de navigation et accès panier/boutique visibles en permanence.

| Scène                  | Ce qu'on voit                                                                                                                                                                                              | Commerce visible                             | Technique principale                                 |
| ---------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------- | ---------------------------------------------------- |
| **Intro (≈ 3 s)**      | Une goutte de lait tombe sur une surface d'eau, s'étend en nappe, la nappe se rassemble en NUVÉ (SDF), l'accent du É se détache en goutte et devient le flacon Hydra Serum qui émerge de la matière        | « Passer » ; puis « Découvrir la boutique »  | SDF + simulation 2D + révélation du mesh             |
| **01 The Fluid World** | Le wordmark respire, le flacon flotte, la nappe nacrée réagit au curseur, accroche « Beauty in a fluid state. » en Fraunces qui passe de fondu à net                                                       | CTA boutique + routine                       | Fluide plein écran, verre réfractif                  |
| **02 The Texture**     | La caméra plonge dans le flacon : macro d'une goutte, bulles instanciées qui montent, le sérum se mélange à l'eau. Les mots « fluide », « fondant », « lacté » se transforment l'un en l'autre             | Lien « Voir le sérum »                       | Shader de volume 2,5D, particules instanciées        |
| **03 The Product**     | On ressort : Hydra Serum tourne lentement, la lumière le traverse, trois points d'intérêt (pipette, verre, texture). Nom, prix, contenance, bouton d'ajout                                                 | **Nom, prix, « Ajouter au panier »**         | Rotation scrubbée, caustiques                        |
| **04 The Collection**  | Les 5 flacons (pompe, compte-gouttes, pot, tube…) flottent en arc dans la nappe, chacun dans sa teinte de fluide. Glisser/flèches/clavier pour naviguer ; le fond prend la teinte du produit actif         | **Fiche, prix et ajout pour chaque produit** | Flacons procéduraux instanciés, transition de teinte |
| **05 The Ritual**      | Les produits descendent un à un dans une colonne d'eau, chaque produit déposant une couche de couleur : 1 Cleanser → 2 Serum → 3 Glow → 4 Moisturizer / Recovery. On lit l'ordre et le moment (matin/soir) | **« Ajouter la routine » avec total**        | Couches de fluide empilées, timeline scrubbée        |
| **06 The Final Touch** | Toutes les couches se mélangent en une goutte unique qui redevient le É de NUVÉ ; grand appel « Entrer dans la boutique »                                                                                  | Accès boutique, routine, panier              | Retour au wordmark SDF                               |

**Accès catalogue garanti** : lien « Boutique » dans la barre dès la première image, et un lien d'évitement « Aller aux produits » en tête du DOM.

### Pages commerce (même langage, plus calme)

- **Boutique** : produits posés sur la nappe ; la grille est une composition en capsules qui se réorganisent par fusion/séparation quand on filtre (catégorie, moment, texture, prix) ou recherche. Prix et bouton toujours lisibles en DOM.
- **Fiche produit** : en-tête plein écran dans la teinte du fluide du produit, visualiseur 3D (glisser pour tourner), packshots rendus depuis les modèles, puis texture, contenance, ingrédients **« formule fictive — données de démonstration »**, conseils, disponibilité, livraison et retours. Barre d'achat collante.
- **Panier** : tiroir latéral en nappe ; chaque ligne est une goutte ; total, quantités, suppression, état vide illustré, persistance. Checkout simulé, sans aucun champ bancaire.
- **Routine builder** : quatre « sources » (Hydratation, Éclat, Confort, Quotidienne) représentées comme quatre gouttes ; en choisir une la fait tomber dans un récipient où les produits viennent se déposer en couches. Chaque couche peut être retirée ou remplacée (glisser ou bouton) ; le total s'affiche en direct ; « Ajouter la routine ». Aucune question sur la peau, aucun diagnostic.

---

## 6. Architecture technique (évolutions)

Dépendances ajoutées, chacune justifiée :

| Paquet                                    | Licence                                    | Rôle                                                                    |
| ----------------------------------------- | ------------------------------------------ | ----------------------------------------------------------------------- |
| `three` 0.187                             | MIT                                        | Rendu                                                                   |
| `@react-three/fiber` 9.8                  | MIT                                        | Intégration React (compatible React < 19.4 : OK avec 19.3)              |
| `@react-three/drei` 10.7 (imports ciblés) | MIT                                        | `MeshTransmissionMaterial`, `useFBO`, `Environment`                     |
| `gsap` 3.15 + ScrollTrigger               | Standard no-charge (gratuit, propriétaire) | Timelines et scroll storytelling                                        |
| `lenis` 1.3                               | MIT                                        | Défilement fluide, désactivé en reduced motion                          |
| `zustand` 5.1                             | MIT                                        | Panier persistant et état de la scène partagée (qualité, produit actif) |
| `@fontsource-variable/fraunces` 5.3       | OFL 1.1                                    | Display (fichier « full » avec SOFT/WONK)                               |

Post-processing (`postprocessing`) **non retenu au départ** : le grain, l'aberration et le bloom seront intégrés directement dans les shaders pour éviter une passe plein écran supplémentaire. Ajouté seulement si un besoin mesuré apparaît.

Nouvelle arborescence (ajouts) :

```
src/
  experience/            Canvas persistant, orchestration scroll ↔ scènes, transitions de page
    scenes/              intro, fluidWorld, texture, product, collection, ritual, finale
    fluid/               simulation 2D (advection, splats curseur), passes FBO
    bottles/             profils procéduraux (dropper, pump, jar, tube), verre, liquide
    wordmark/            SDF NUVÉ, géométrie, animation
    quality/             paliers (high / medium / low / static), détection WebGL, DPR
  shaders/               .glsl documentés (noise, sdf, fresnel, iridescence, fluid…)
  motion/                courbes, tempos par viscosité, hooks GSAP, reduced motion
  components/ui|commerce|layout/
  domain/ data/ store/ services/commerce/ hooks/ i18n/
```

**Qualité adaptative** : 4 paliers choisis au démarrage (WebGL2, mémoire, cœurs, taille d'écran, `prefers-reduced-motion`, `Save-Data`) puis ajustés à la volée si le temps de frame dérive. Palier `static` = images pré-rendues + SVG animé en CSS ; le site reste entièrement utilisable sans WebGL.

**Mobile** : composition verticale dédiée (wordmark en colonne, flacon au premier tiers, collection en carrousel tactile), simulation fluide en 1/8 de résolution, un seul flacon en transmission à la fois, pas de curseur custom, gestes tactiles sur la scène.

---

## 7. Risques techniques

| #   | Risque                                                                                                             | Mesure                                                                                                                                                        |
| --- | ------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| T1  | **Performances GPU** : fluide plein écran + verre en transmission + particules = charge élevée, surtout sur mobile | Budgets par palier, simulation en basse résolution, rendu en pause hors écran ou onglet inactif, un seul Canvas persistant, mesure du temps de frame          |
| T2  | **Mesures non représentatives** : ce conteneur rend WebGL en logiciel (SwiftShader)                                | Je ne publierai aucun chiffre de FPS. Mesures objectives seulement (poids, triangles, draw calls, Lighthouse labo). Tests sur appareils réels à faire par toi |
| T3  | **Lisibilité et accessibilité** sous un fond animé                                                                 | Texte toujours en DOM, voile de contraste sous les zones de texte, tests de contraste + axe-core, navigation clavier complète, focus visibles                 |
| T4  | **Scroll-jacking** : Lenis + scènes épinglées peuvent gêner (clavier, lecteurs d'écran, ancres)                    | Scroll natif préservé (Lenis en lissage seul), pas de capture de molette, ancres et `Tab` testés en E2E, Lenis coupé en reduced motion                        |
| T5  | **Transitions de page WebGL** et routeur (états intermédiaires, bouton retour, focus)                              | La transition est décorative : la navigation a lieu immédiatement, le focus est déplacé sur le `h1`, la transition est annulée si l'utilisateur renavigue     |
| T6  | **Wordmark SDF** : génération des champs de distance et qualité des bords                                          | Prototype prioritaire en phase 3 ; repli sur un SVG animé (morphing de chemins) si la qualité n'est pas là                                                    |
| T7  | **Crédibilité des flacons procéduraux** (rendu « jouet »)                                                          | Porte de validation en phase 3 sur captures ; profils dessinés à partir de proportions réelles, verre épais, étiquettes texturées                             |
| T8  | **Poids du bundle 3D** (three + drei + gsap ≈ 250–300 kB gzip estimés, à mesurer)                                  | Chargé après le premier rendu, imports ciblés, découpage par route ; la boutique n'attend jamais la 3D                                                        |
| T9  | **Typographie animée** : animer `font-variation-settings` force du relayout                                        | Animer uniquement sur les titres isolés (contenus en `contain: layout`), jamais sur les blocs de texte ni les prix                                            |
| T10 | **Allégations cosmétiques**                                                                                        | Test automatisé de termes interdits sur toutes les données produits, ingrédients marqués fictifs                                                              |

---

## 8. Plan et portes de validation

| Phase | Contenu                                                                                                                                                                    | Porte                                                                             |
| ----- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| 2     | Tokens (palette + test de contraste), Fraunces, wordmark SVG, page interne « specimen / moodboard » (typo animée, palette, matières, tempos) en captures desktop et mobile | **Tu valides la direction sur captures**                                          |
| 3     | Prototype motion : (1) wordmark liquide SDF, (2) fluide organique plein écran réactif au curseur, (3) révélation du flacon Hydra Serum en verre                            | **Tu valides sur captures et vidéo** ; si c'est banal, on recommence la direction |
| 4     | Les 6 scènes, transitions de page, curseur, micro-interactions                                                                                                             | Captures + E2E reduced motion / sans WebGL                                        |
| 5     | Catalogue, fiches, panier, routine builder, checkout simulé                                                                                                                | Parcours d'achat E2E complets                                                     |
| 6     | Paliers de qualité, mobile, accessibilité, bundle, Lighthouse                                                                                                              | Rapport de mesures réelles                                                        |
| 7     | README et `docs/*` (ARCHITECTURE, ART_DIRECTION, DEVELOPMENT_LOG, BUGS_AND_FIXES, KNOWN_LIMITATIONS, PROJECT_REVIEW, ROADMAP)                                              | Livraison                                                                         |

---

## 9. Décisions demandées

1. **Git** : confirmer la reconfiguration locale de ton identité noreply GitHub, `commit.gpgsign=false`, et l'absence de trailers.
2. **Branche** : travailler sur `claude/quirky-fermi-3epdoe` puis fusionner vers `main`, ou continuer directement sur `main` ?
3. **Direction** : valider le concept « tension de surface », la palette nacrée et le trio wordmark SDF / Fraunces / Instrument Sans.
4. **Gamme** : passer aux 5 produits du brief (au lieu des 8 + 3 coffrets du plan précédent), routines calculées à partir d'eux.
