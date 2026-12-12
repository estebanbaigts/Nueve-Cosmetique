# NUVÉ — Audit après l'introduction et storyboard de reconstruction

Date : 12 décembre 2026. Document de travail adressé au propriétaire (français). La documentation technique (`ARCHITECTURE.md`, etc.) est en anglais.

---

## 1. Audit

### Ce qui est réellement publié

| Élément                               | Constat                                                                                                                                                                                            |
| ------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| GitHub Pages                          | Le workflow `.github/workflows/pages.yml` publie **uniquement** `prototypes/direction-preview/` : un fichier HTML autonome (CSS, JS et shader GLSL inline). L'application React n'est pas publiée. |
| Application React / Vite / TypeScript | Socle propre (routes `/fr` `/en`, i18n typée, ESLint, Vitest, Playwright), mais la page d'accueil est un placeholder : un titre et un lien de langue.                                              |
| Ressources visuelles                  | Aucune photo, aucun modèle 3D, aucune image. Les produits n'existent que comme SVG plats dans le prototype.                                                                                        |
| Polices                               | Prototype : Fraunces + Instrument Sans via Google Fonts. Application : Instrument Sans + Newsreader auto-hébergées (Newsreader n'est plus utilisée par la direction).                              |
| Commerce                              | Panier en mémoire seulement (perdu au rechargement), pas de fiche produit, pas de boutique, pas de checkout.                                                                                       |

### Ce qui produit l'introduction (à protéger)

Tout tient dans **un seul fragment shader** plein écran et deux textures 2D :

1. `fluid()` : matière laiteuse par double déformation de domaine (fbm 4 octaves), poussée du curseur (`M`, `MV`), onde d'impact (`rip`), irisation en couche mince, teinte (`bgT`, `bgA`).
2. `word()` : le wordmark NUVÉ est dessiné dans un canvas 2D (canal R net, canal G flouté). Le mélange des deux canaux puis le seuillage le font « fondre » (`melt`). Le gradient du canal flouté donne le relief laqué, et un masque circulaire (`WR`) le fait émerger de l'onde d'impact.
3. Goutte 2D (`drop`) qui tombe et déclenche l'onde.
4. Flacon compte-gouttes en **SDF raymarché** (corps + col en union lisse, bague argent, poire nude). Le verre réfracte la scène 2D (donc le wordmark), avec un liquide teinté, un ménisque ondulant, des bulles, une bande d'étiquette dépolie, des reflets de softbox, un Fresnel et une apparition par dissolution de bruit (`intro`).
5. Timeline JS de 3,3 s : chute de la goutte (0 → 0,75 s), onde et émergence du mot, fonte puis écartement des lettres (0,8 → 2,6 s), chute de l'accent-goutte sur le E (2,2 → 2,9 s), dissolution du flacon (1,5 → 3,2 s), puis apparition du texte d'accueil.
6. Caméra fixe `ro = (0,0,4)`, focale 2,4 ; flacon à `B.xy × 1,6667`, échelle 0,6 (desktop) / 0,42 (mobile).

**Règle de reconstruction :** ce shader et cette timeline sont portés **tels quels** dans l'application. Les nouvelles fonctions (caméra mobile, sol liquide, autres flacons, matières) sont ajoutées autour, avec des valeurs par défaut qui redonnent exactement l'introduction. Vérification : capture de l'introduction avant/après.

### Bilan des sections

| Section actuelle                           | Décision                                                                                             |
| ------------------------------------------ | ---------------------------------------------------------------------------------------------------- |
| Introduction + accueil                     | **Conserver** à l'identique (porter dans React)                                                      |
| Plongée dans le flacon (« Matière »)       | **Conserver l'idée** (c'était la transition d'origine), **reconstruire** la suite en vraies matières |
| Fiche Hydra Serum (carte translucide)      | **Reconstruire** en scène de révélation 3D chorégraphiée                                             |
| Collection (carrousel de cartes SVG/blobs) | **Supprimer** le système SVG/blob ; **reconstruire** en exposition 3D sur un bassin de lait          |
| Rituel (colonne CSS)                       | **Reconstruire** en strates de matières liquides générées par le shader                              |
| Identité (palette, polices, tempos)        | **Supprimer** du parcours public ; contenu déplacé dans `docs/ART_DIRECTION.md`                      |
| Conclusion                                 | **Reconstruire** : convergence des matières, retour du wordmark                                      |
| Panier tiroir                              | **Conserver** le principe, **ajouter** persistance, quantités, livraison, checkout simulé            |
| Cartes translucides, halos, blobs partout  | **Supprimer** : l'interface devient typographique (filets, grands titres), la matière vient du WebGL |

---

## 2. Principes de la nouvelle direction

- **Un seul monde, un seul moteur.** Toutes les scènes sont rendues par le même shader que l'introduction. Pas de deuxième style 3D : les flacons, les matières, le bassin et les transitions partagent la lumière, le grain et la palette.
- **Les produits sont des objets, pas des illustrations.** Cinq flacons modélisés en SDF, chacun avec sa forme, ses matériaux et sa vraie étiquette (texture générée : NUVÉ, nom, contenance) :

  | Produit           | Objet                                   | Matériaux                                                |
  | ----------------- | --------------------------------------- | -------------------------------------------------------- |
  | Hydra Serum       | Compte-gouttes trapu (celui de l'intro) | Verre clair, sérum aqua, bague argent, poire nude        |
  | Gentle Cleanser   | Flacon-pompe haut                       | Verre dépoli laiteux, pompe argent striée, tête nacrée   |
  | Glow Concentrate  | Compte-gouttes élancé côtelé            | Verre ambré, bague or, poire prune laquée                |
  | Daily Moisturizer | Pot large                               | Verre opale blanc, couvercle nacré, filet argent         |
  | Recovery Cream    | Tube souple debout sur son bouchon      | Plastique satiné blush, sertissage strié, bouchon argent |

- **Les photographies produits sont des rendus du même moteur** (packshots : face, macro, contre-jour), générés par script et versionnés en WebP. Ils servent dans la boutique, la fiche, le panier et le mode sans WebGL. Aucune image de banque d'images, aucune fausse photo de produit réel.
- **Interface typographique.** Plus de cartes translucides : de grands titres Fraunces, des textes Instrument Sans, des filets fins. Les informations commerciales sont posées dans la composition, comme dans une page de magazine.
- **Contrastes.** Scènes très lumineuses (lait, bassin), scènes profondes (huile ambrée, contre-jour de la fiche produit), scène saturée (convergence finale).
- **Chaque transition est différente :** plongée, voile liquide, émergence, engloutissement, tourbillon.

---

## 3. Storyboard

### 00 — Ouverture (conservée)

Identique au prototype : goutte, onde, wordmark qui fond puis se fixe, flacon qui se matérialise, accroche « Beauty in a fluid state. », accès boutique, panier et rituel dans l'en-tête.

### 01 — The Fluid World (défilement ≈ 2,5 écrans)

- **Composition :** le wordmark plein écran, le flacon au centre.
- **Mouvement :** au défilement, le wordmark se liquéfie et part dans le courant (fonte + seuil + déformation par le flux). La caméra plonge dans le flacon, comme dans le prototype : le verre remplit l'écran, les bulles s'intensifient et l'on passe sous le ménisque.
- **Typographie :** dans le sérum, un titre monumental en italique, révélé ligne par ligne par un masque : « Entrer dans la matière ».
- **Transition :** l'intérieur du flacon devient la première matière (l'eau), sans coupure.
- **Commerce :** liens Boutique et Rituel dans l'en-tête ; lien « Passer à la collection ».

### 02 — The Texture Experience (≈ 4 écrans, une matière par écran)

Quatre matières shader plein écran, chacune liée à un produit :

| Matière | Rendu                                                                                                                 | Produit           | Mot     |
| ------- | --------------------------------------------------------------------------------------------------------------------- | ----------------- | ------- |
| Eau     | Caustiques, rais de lumière, bulles qui montent ; le curseur pousse l'eau                                             | Hydra Serum       | fluide  |
| Lait    | Panaches de lait qui se dispersent dans une eau bleu acier ; le curseur injecte du lait                               | Daily Moisturizer | lacté   |
| Huile   | Scène profonde ambre-bronze ; gouttes d'huile dorées en metaballs qui fusionnent avec la goutte du curseur, irisation | Glow Concentrate  | soyeux  |
| Baume   | Spirale de crème blush, relief éclairé ; le curseur y laisse une empreinte                                            | Recovery Cream    | fondant |

- **Changement de matière :** la nouvelle consistance monte du bas avec un ménisque lumineux (changement de consistance, pas un fondu).
- **Typographie :** le mot est rendu **dans** la matière (réfracté par sa surface) et fond d'un mot à l'autre. Une légende éditoriale (produit et phrase sensorielle) change de côté à chaque matière.

### 03 — The Product Reveal : Hydra Serum (≈ 3,5 écrans)

- **Transition d'entrée :** un voile de lait nacré monte et recouvre l'écran, puis se retire sur le studio.
- **Décor :** un bassin de lait-miroir à l'infini, les reflets des softbox, une ombre de contact douce.
- **Chorégraphie liée au défilement :**
  1. Le flacon émerge du bassin, avec un ménisque et des ondes autour du verre.
  2. Travelling vers la bague et la pipette, en macro.
  3. Orbite latérale en contre-jour sur l'étiquette, avec une lumière plus dramatique.
  4. Une goutte de sérum tombe dans le bassin et produit une onde.
  5. « Hydra Serum » vient se placer en monumental derrière le flacon, réfracté par le verre.
- **Commerce :** prix, contenance, ajout au panier et lien vers la fiche toujours visibles en bas de l'écran ; description et conseil d'usage apparaissent au fil des plans.

### 04 — The Collection (exposition)

- **Transition d'entrée :** les quatre autres flacons émergent du bassin.
- **Composition :** les cinq objets dans la profondeur ; le produit choisi s'avance au centre, les autres reculent sur les côtés.
- **Changement de produit :** une onde part du flacon choisi. La lumière, la teinte du lait et le cadrage changent (contre-jour ambré profond pour Glow, plongée sur le pot de crème, etc.), et le nom fond d'un mot à l'autre derrière les objets.
- **Navigation :** un menu typographique des cinq noms, les flèches du clavier et le balayage tactile.
- **Commerce :** fonction, contenance, prix, ajout au panier et lien vers la fiche.

### 05 — The Ritual

- **Transition d'entrée :** les flacons s'enfoncent dans le bassin, qui devient une coupe de strates liquides.
- **Interaction :** les quatre intentions sont de grands mots cliquables. À chaque choix, les produits se déposent en **strates de matières**, de la première appliquée (au fond) à la dernière (en surface). Chaque strate a la texture de son soin : eau claire, lait, huile dorée, crème.
- **Lecture :** une liste ordonnée (moment, produit, prix, miniature packshot) avec Retirer / Remettre. Le total se met à jour en direct ; « Ajouter le rituel ».

### 06 — The Final Touch

- **Transition :** les strates tournent et convergent en spirale vers le centre ; toutes les teintes se rejoignent dans une goutte de lait.
- **Composition :** le wordmark NUVÉ réapparaît, les cinq flacons émergent en arc sur le bassin.
- **Texte et accès :** la signature « Beauty in a fluid state. », puis l'accès à la boutique, au rituel et au panier.

### Pages commerce

- **Boutique :** une exposition éditoriale de packshots (tailles alternées), des filtres (étape, moment), une recherche et un tri, avec l'état conservé dans l'URL.
- **Fiche produit :**
  - le flacon en 3D sur le bassin, avec une orbite au glisser ;
  - une galerie de packshots (face, macro, contre-jour) ;
  - le prix, la contenance, la texture et le conseil d'usage ;
  - des ingrédients marqués « formule fictive » ;
  - la disponibilité « démonstration » ;
  - la livraison et les retours (simulés) ;
  - un sélecteur de quantité.
- **Panier :** un tiroir avec persistance `localStorage`, les quantités, la suppression, la livraison offerte au-delà d'un seuil fictif et le total.
- **Checkout simulé :** les coordonnées uniquement, aucun champ bancaire, puis une confirmation.

### Mobile

- **Compositions :** verticales et pensées pour l'écran (wordmark haut, objet centré, informations en bas).
- **Navigation :** menu des produits défilable horizontalement, balayage pour changer de produit.
- **Rendu :** shader allégé (moins d'octaves, moins de pas, pas de reflets des flacons dans le bassin) et résolution adaptative mesurée.

### Repli

- **Sans WebGL :** fond CSS, wordmark DOM et packshots à la place des scènes. Tout le parcours d'achat reste utilisable.
- **`prefers-reduced-motion` :** introduction sautée, matière figée, pas de voile de transition.
