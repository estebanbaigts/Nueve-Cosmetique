# NUVÉ — Phase 1 : audit, architecture et plan de développement

Date : 11 décembre 2026
Statut : proposition en attente de validation. Aucun code applicatif n'a été écrit.

---

## 1. État des lieux

### Dépôt local

| Élément                            | Constat                                                                                 |
| ---------------------------------- | --------------------------------------------------------------------------------------- |
| Branche courante                   | `claude/trusting-ritchie-c2yaf7` (branche de session imposée par l'environnement cloud) |
| Commits                            | Aucun                                                                                   |
| Fichiers                           | Aucun (hors `.git`)                                                                     |
| `package.json`, lockfile, scripts  | Absents                                                                                 |
| Config TypeScript / ESLint / tests | Absente                                                                                 |
| Assets (images, modèles, polices)  | Aucun                                                                                   |
| CI, licence, `.gitignore`, README  | Absents                                                                                 |

### Dépôt distant

| Élément              | Constat                                                                         |
| -------------------- | ------------------------------------------------------------------------------- |
| Dépôt                | `estebanbaigts/Nueve-cosm-tique-`                                               |
| Visibilité           | Public                                                                          |
| Contenu              | Vide : aucune branche, aucun ref                                                |
| Branche par défaut   | `main` annoncée par GitHub, mais elle n'existe pas encore                       |
| Droits de la session | admin / push (via l'application GitHub autorisée sur le compte du propriétaire) |

### SNEAKER NEXT

`estebanbaigts/Sneaker-next` existe et il est public, mais il ne contient aucun ref. Il n'y a donc rien à comparer : la différenciation visuelle repose sur le brief seul. Ce dépôt n'a été que lu (clone anonyme). Aucune écriture n'y a été faite et la copie locale a été supprimée.

### Environnement d'exécution

| Élément             | Constat                                                                  | Conséquence                                       |
| ------------------- | ------------------------------------------------------------------------ | ------------------------------------------------- |
| Node / npm          | 22.23.5 / 10.9.9                                                         | npm + `package-lock.json`                         |
| Navigateur          | Chromium + Playwright 1.63.0 préinstallés                                | Tests E2E et captures possibles                   |
| WebGL               | WebGL2 disponible en headless, mais via SwiftShader (rendu logiciel CPU) | Les captures sont fiables, pas les mesures de FPS |
| Registre npm        | Accessible                                                               | —                                                 |
| images.unsplash.com | Accessible                                                               | Photos de matières possibles (licence Unsplash)   |
| Pexels              | Bloqué (403)                                                             | Écarté                                            |
| Poly Haven (CC0)    | Accessible                                                               | HDRI studio de secours possible                   |
| API Sketchfab       | Accessible                                                               | Évaluée, puis écartée (voir R6)                   |
| Google Fonts        | Non utilisé                                                              | Polices auto-hébergées via `@fontsource`          |

### Versions vérifiées sur le registre npm (11/12/2026)

| Paquet                      | Dernière version | Version retenue                 | Raison                                                                                                                                                                                                          |
| --------------------------- | ---------------- | ------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| react / react-dom           | 19.3.1           | 19.3.x                          | `@react-three/fiber` 9.8 exige `react <19.4`                                                                                                                                                                    |
| typescript                  | 7.0.2            | **5.9.3**                       | `typescript-eslint` 8.75 exige `typescript <6.1.0` ; la 7.x (portage natif) n'est pas encore supportée par l'outillage de lint                                                                                  |
| vite / @vitejs/plugin-react | 8.4.2 / 6.3.1    | idem                            | Compatibles entre eux                                                                                                                                                                                           |
| three                       | 0.187.0          | idem                            | —                                                                                                                                                                                                               |
| @react-three/fiber / drei   | 9.8.2 / 10.7.9   | idem                            | Compatibles (R3F 9 / React 19)                                                                                                                                                                                  |
| gsap                        | 3.15.1           | idem                            | Licence « Standard no-charge » : usage commercial gratuit, plugins inclus. Licence propriétaire gratuite, pas open source au sens OSI : à mentionner dans le README                                             |
| zustand                     | 5.1.0            | idem                            | —                                                                                                                                                                                                               |
| react-router                | 8.5.4            | idem                            | Exige React ≥ 19.2.7                                                                                                                                                                                            |
| vitest                      | 5.1.2            | idem                            | —                                                                                                                                                                                                               |
| eslint                      | 10.17.0          | **10.17.0** (révisé en phase 2) | ESLint 9 est en fin de support. `eslint-plugin-jsx-a11y` n'a rien publié depuis octobre 2024 et ne supporte pas ESLint 10 : il est retiré, l'accessibilité est vérifiée à l'exécution par axe-core (Playwright) |
| @playwright/test            | 1.66.0           | **1.63.0**                      | Doit correspondre au Chromium préinstallé                                                                                                                                                                       |

---

## 2. Contraintes et risques

| #   | Risque                                                                                                                                                                                                                                                                                              | Impact                                                                       | Mesure proposée                                                                                                                                                                                                                                                                                                                                                                                                           |
| --- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| —   | _R1 à R4 sont résolus par les décisions du propriétaire (voir §7). Ils restent listés ici pour la traçabilité._                                                                                                                                                                                     |                                                                              |                                                                                                                                                                                                                                                                                                                                                                                                                           |
| R1  | **Identité Git incorrecte.** `git config user.name` / `user.email` valent `Claude <noreply@anthropic.com>`. Cette valeur est définie globalement par l'environnement cloud (`/root/.gitconfig`), pas par le propriétaire.                                                                           | **Bloquant** selon le §16 du brief                                           | Aucun commit tant que le propriétaire n'a pas indiqué l'identité à utiliser. Elle sera configurée au niveau du dépôt seulement (`git config --local`). Le dépôt étant public, l'email apparaîtra dans l'historique : l'adresse noreply GitHub du propriétaire est recommandée (`<id>+estebanbaigts@users.noreply.github.com`).                                                                                            |
| R2  | **Signature des commits.** L'environnement signe chaque commit avec sa propre clé SSH (`commit.gpgsign=true`). Cette clé n'est pas rattachée au compte du propriétaire.                                                                                                                             | GitHub affichera probablement des commits signés mais « Unverified »         | Au choix du propriétaire : garder la signature de l'environnement, ou la désactiver pour ce dépôt (`commit.gpgsign=false` en local).                                                                                                                                                                                                                                                                                      |
| R3  | **Trailers d'attribution.** L'environnement demande d'ajouter `Co-Authored-By: Claude …` et un lien de session à chaque message de commit. Le §16 demande d'éviter le branding Claude inutile.                                                                                                      | Conflit de règles                                                            | Décision du propriétaire (voir §7).                                                                                                                                                                                                                                                                                                                                                                                       |
| R4  | **Branche par défaut.** La session doit développer sur `claude/trusting-ritchie-c2yaf7`. Dans un dépôt vide, la première branche poussée devient la branche par défaut sur GitHub.                                                                                                                  | Dépôt peu présentable si la branche de session devient la branche principale | Créer `main` d'abord (par le propriétaire, ou par moi avec son accord explicite), puis intégrer le travail par pull request.                                                                                                                                                                                                                                                                                              |
| R5  | **Photographie produit.** La marque étant fictive, aucune photo réelle n'existe. Les photos de stock montrent d'autres marques ou une gamme incohérente. Les images générées par IA posent des questions de licence et de crédibilité.                                                              | Risque de visuels trompeurs ou disparates                                    | **Packshots studio rendus hors ligne à partir des modèles 3D NUVÉ** (même lumière, même cadrage, étiquettes NUVÉ), exportés en AVIF/WebP. Pour l'éditorial : photos de matières (eau, pierre, lin, texture de crème) sous licence CC0 ou Unsplash, toutes créditées. **Porte de validation en phase 3** : si les rendus n'atteignent pas le niveau d'une photo de studio, on change de stratégie avant d'aller plus loin. |
| R6  | **Modèles 3D externes.** Les flacons téléchargeables trouvés sur Sketchfab (requête « serum dropper bottle ») sont sous licence CC-BY ou « Free Standard ». Ils font entre 80 000 et 820 000 faces, soit 10 à 100 fois trop pour le web, et leurs formes comme leurs étiquettes sont hétérogènes.   | Poids, cohérence et licences                                                 | **Flacons procéduraux** (profils de révolution `LatheGeometry`) : moins de 15 000 triangles chacun, gamme cohérente, aucune contrainte de licence, étiquettes générées en texture.                                                                                                                                                                                                                                        |
| R7  | **Coût du verre.** La transmission (réfraction) ajoute une passe de rendu, ce qui est coûteux sur mobile.                                                                                                                                                                                           | Saccades, chauffe, batterie                                                  | Un seul Canvas actif à la fois. DPR plafonné. Rendu à la demande quand la scène est immobile, pause hors écran. Paliers de qualité. Rendu statique sur les appareils modestes, avec `prefers-reduced-motion` ou avec `Save-Data`.                                                                                                                                                                                         |
| R8  | **Validation des performances.** Le rendu est logiciel dans cet environnement.                                                                                                                                                                                                                      | Les FPS mesurés ici ne sont pas représentatifs                               | Budgets objectifs : poids des chunks, triangles, draw calls, mémoire de textures. Lighthouse en labo et captures. Les tests sur appareils réels restent à faire par le propriétaire, et seront documentés comme non effectués.                                                                                                                                                                                            |
| R9  | **Allégations.** Il ne faut aucune certification, efficacité clinique, mention « naturel » ou conseil médical.                                                                                                                                                                                      | Contenu trompeur                                                             | Ingrédients étiquetés « formule fictive », avis étiquetés « données de démonstration », paiement annoncé comme simulé. **Test automatisé** : les données produits sont analysées pour y repérer une liste de termes interdits (« testé dermatologiquement », « clinique », « certifié », « bio », « guérit », « 100 % naturel »…).                                                                                        |
| R10 | **Contraste.** Une palette crème / sable / nude a de fortes chances de produire des textes sous le ratio 4,5:1.                                                                                                                                                                                     | Accessibilité                                                                | Tokens de couleur vérifiés par un test de contraste automatisé, et axe-core dans les tests E2E.                                                                                                                                                                                                                                                                                                                           |
| R11 | **Vente réelle hors périmètre.** Dans l'UE, vendre des cosmétiques suppose notamment une liste INCI réelle, une personne responsable et une notification CPNP (règlement CE 1223/2009), des CGV, des mentions légales, la conformité RGPD et cookies, le droit de rétractation et un vrai paiement. | La boutique n'est pas commercialisable en l'état                             | Ces points seront documentés dans `KNOWN_LIMITATIONS.md` et `PROJECT_REVIEW.md`.                                                                                                                                                                                                                                                                                                                                          |
| R12 | **Hébergement d'une SPA.** Le routage se fait côté client.                                                                                                                                                                                                                                          | Erreurs 404 au rechargement d'une page                                       | Choix de l'hébergeur en phase 6 (Netlify, Vercel ou Cloudflare Pages : simple ; GitHub Pages : nécessite un contournement).                                                                                                                                                                                                                                                                                               |

---

## 3. Architecture proposée

### Stack

| Domaine         | Choix                                                                                                                                                              | Justification                                                                                                                                                                                                                        |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Build           | Vite 8 + `@vitejs/plugin-react`                                                                                                                                    | Rapide, découpage du code natif                                                                                                                                                                                                      |
| UI              | React 19.3 + TypeScript 5.9 en mode strict (`noUncheckedIndexedAccess`)                                                                                            | Demandé ; aucun `any` non justifié                                                                                                                                                                                                   |
| Routage         | `react-router` 8, routes chargées à la demande                                                                                                                     | Onze pages plus des slugs produits et catégories ; un chunk par route                                                                                                                                                                |
| 3D              | `three` + `@react-three/fiber` + imports ciblés de `@react-three/drei` (`Lightformer`, `Environment`, `ContactShadows`, éventuellement `MeshTransmissionMaterial`) | Chargés uniquement sur l'accueil et la fiche produit, dans un chunk différé                                                                                                                                                          |
| Animation       | GSAP + ScrollTrigger pour l'intro du hero et une seule transition au scroll ; transitions CSS pour les micro-interactions                                          | Une animation signature, pas dix                                                                                                                                                                                                     |
| État            | **Zustand, pour le panier uniquement** (avec `persist`)                                                                                                            | Le panier est partagé par le header, le tiroir, la fiche, la routine et le checkout. Les sélecteurs fins évitent de re-rendre la scène 3D, et la persistance versionnée est intégrée. Tout le reste passe par l'état local et l'URL. |
| Styles          | CSS Modules + propriétés personnalisées (tokens)                                                                                                                   | Identité propre, sans Tailwind ni kit UI, sans dépendance                                                                                                                                                                            |
| Polices         | `@fontsource` (licence OFL), auto-hébergées, sous-ensemble latin                                                                                                   | Aucun CDN tiers (RGPD), chargement maîtrisé. Les candidats seront choisis en phase 2.                                                                                                                                                |
| Tests unitaires | Vitest + Testing Library + jsdom                                                                                                                                   | Logique (panier, catalogue, routine, prix) et composants                                                                                                                                                                             |
| Tests E2E       | Playwright 1.63 + `@axe-core/playwright`                                                                                                                           | Parcours complets, mobile, sans WebGL, mouvement réduit, console, accessibilité                                                                                                                                                      |
| Qualité         | ESLint 10 + typescript-eslint + react-hooks ; Prettier ; `tsc -b` ; axe-core en E2E pour l'accessibilité                                                           | —                                                                                                                                                                                                                                    |
| Assets          | `sharp` (dev) et un script Playwright de rendu des packshots                                                                                                       | Variantes AVIF/WebP responsives générées depuis des masters                                                                                                                                                                          |

**Dépendances d'exécution prévues :** `react`, `react-dom`, `react-router`, `three`, `@react-three/fiber`, `@react-three/drei`, `gsap`, `zustand` et deux paquets de polices. Rien d'autre.

### Structure du projet

```
src/
  app/                  Racine, routeur, layouts
  pages/                Composants de route (Home, Shop, Category, Product, Routine, Cart,
                        Checkout, Philosophy, Approach, Faq, Shipping, Contact, NotFound)
  components/
    ui/                 Primitives : Button, Price, Accordion, Drawer, Dialog, Field, Select…
    layout/             Header, Footer, MobileNav, PageIntro
    commerce/           ProductCard, ProductGrid, CatalogControls, AddToCart, QuantityStepper,
                        CartDrawer, CartLine, CartSummary, KitContents, RoutineBuilder…
    editorial/          Blocs éditoriaux réutilisables
  three/
    scenes/             HeroScene, ProductViewer, PackshotStudio (outil de rendu)
    models/             Flacon compte-gouttes, flacon pompe, pot, tube (procéduraux)
    materials/          Verre, liquide, étiquettes (textures canvas)
    lighting/           Studio (Lightformers)
    quality.ts          Paliers de qualité, détection WebGL
  animations/           Timelines GSAP, garde-fous prefers-reduced-motion
  domain/               Logique pure et testée : cart, catalog (filtres, recherche, tri),
                        routine (recommandation), pricing (livraison, coffrets)
  data/                 products, categories, kits, routines, faq, shipping, reviews.demo
  store/                cartStore (Zustand + persist)
  services/commerce/    Interfaces CatalogSource / CheckoutProvider + implémentations locale et démo
  hooks/                useReducedMotion, useWebGLSupport, useMediaQuery, useInView…
  utils/                formatPrice, etc.
  styles/               tokens.css, reset.css, typography.css, global.css
public/images/          Images générées (AVIF/WebP, plusieurs largeurs)
scripts/                render-packshots, optimize-images
tests/e2e/              Parcours Playwright
docs/                   Documentation technique
```

Les tests unitaires sont placés à côté du code qu'ils testent (`*.test.ts`) ; les tests E2E sont dans `tests/e2e/`.

### Modèle de données (esquisse)

```ts
type Cents = number; // prix en centimes d'euro, jamais de flottants

interface Product {
  id: string;
  slug: string;
  name: string; // « NUVÉ Hydra Serum »
  categoryId: CategoryId;
  tagline: string;
  description: string;
  variants: { id: string; volumeMl: number; price: Cents }[];
  texture: string;
  usage: { moment: ('matin' | 'soir')[]; howTo: string[] };
  skinTypes?: string[]; // uniquement si la donnée descriptive existe
  precautions: string[];
  ingredients: { fictional: true; highlights: { name: string; role: string }[]; fullList: string };
  routine: { step: RoutineStep; goals: Goal[]; role: string };
  media: { shape: BottleShape; packshots: ImageSet[]; gallery: ImageSet[] };
}
```

Les coffrets référencent des couples `{ productId, variantId }`. Leur prix est stocké à part, et la valeur des produits vendus séparément est calculée, jamais saisie à la main.

### Flux de données

- **Catalogue.** `data/*.ts` alimente `services/commerce/localCatalog` (qui implémente `CatalogSource`), puis les hooks, puis les pages. Filtres, recherche et tri sont des fonctions pures (`domain/catalog`). Leur état vit dans l'URL : les résultats sont partageables et le bouton retour fonctionne.
- **Panier.** Actions (`add`, `addMany`, `remove`, `setQuantity`, `clear`), puis store Zustand, puis `localStorage` (`nuve.cart`, versionné). Seuls `{ productId, variantId, quantity }` sont persistés. Prix, sous-total, livraison et total sont **toujours recalculés depuis le catalogue** (`domain/cart`). À la réhydratation, les lignes inconnues sont retirées et les quantités bornées. La règle de livraison (fictive) est déclarée dans `data/shipping.ts`.
- **Checkout.** Le checkout passe par l'interface `CheckoutProvider`, implémentée par `demoCheckout` : simulé, aucun champ bancaire, aucune donnée transmise ni stockée. Une intégration future (Shopify Storefront API avec panier et `checkoutUrl`, ou Stripe Checkout côté serveur) remplacera cette implémentation sans toucher à l'interface utilisateur.
- **Routine.** `domain/routine.recommend(goal, catalog)` renvoie des étapes ordonnées, chacune avec un produit proposé et ses alternatives. Le calcul repose uniquement sur les tags descriptifs des produits. Aucune question de santé, aucun diagnostic. L'utilisateur peut modifier la sélection, voir le total et tout ajouter au panier.

### Scènes 3D

- **`HeroScene`.** Un flacon compte-gouttes en verre sur un socle minéral. Lumière de studio à base de `Lightformer` : de grandes boîtes à lumière verticales qui dessinent les longs reflets typiques des campagnes cosmétiques. Ombre de contact diffuse, liquide intérieur teinté et réfractif, deux ou trois gouttes. Séquence d'environ 2,5 s : apparition par la lumière, puis rotation lente. Au scroll, un court travelling vers la matière (gros plan), puis la scène se libère et les produits arrivent. Le scroll épinglé dure au plus environ une hauteur d'écran, et le CTA « Découvrir les soins » est visible dès le chargement.
- **`ProductViewer`** (fiche produit). Chargé à la demande via « Voir en 3D ». Rotation par glisser (souris ou tactile, avec amortissement et angles bornés), deux ou trois points de vue prédéfinis (pipette, étiquette, matière).
- **`PackshotStudio`** (outil hors bundle public). Mêmes modèles et même lumière, pour produire les photos produits en haute résolution.
- **Formes de la gamme.** Flacon compte-gouttes, flacon pompe, pot et tube : quatre profils de révolution qui partagent leurs matériaux.
- **Chargement progressif.** L'accueil affiche d'abord une image statique identique à la première image de la scène (AVIF prioritaire, qui sert d'élément LCP). Le Canvas se charge ensuite et la remplace par un fondu. Aucune information n'est donc cachée derrière la 3D. Cette même image sert de rendu sans WebGL, en mouvement réduit et sur les appareils modestes.
- **Ressources.** Un seul contexte WebGL vivant à la fois. Les géométries, matériaux et textures sont libérés en quittant la route. Une error boundary entoure le Canvas et bascule sur l'image statique en cas d'erreur.

### Budgets cibles (à vérifier, ce ne sont pas des promesses)

| Indicateur                               | Cible                                                 |
| ---------------------------------------- | ----------------------------------------------------- |
| JS initial hors 3D                       | ≤ 120 kB gzip                                         |
| Chunk 3D (chargé après le premier rendu) | ≤ 250 kB gzip                                         |
| Scène hero                               | ≤ 30 000 triangles, ≤ 20 draw calls, textures ≤ 2048² |
| LCP (Lighthouse mobile, 4G simulée)      | < 2,5 s                                               |
| CLS                                      | < 0,05                                                |
| Débordement horizontal                   | Aucun, de 320 à 1920 px                               |

---

## 4. Gamme : brouillon pour la phase 4

Noms, prix et formats sont fictifs et provisoires. La convention de nommage « NUVÉ + descripteur anglais » est gardée pour l'unité de la gamme.

| Catégorie    | Produit                                                                  | Format(s)     | Prix fictif                         | Forme 3D       |
| ------------ | ------------------------------------------------------------------------ | ------------- | ----------------------------------- | -------------- |
| Nettoyants   | NUVÉ Gentle Cleanser (gel-crème)                                         | 150 ml        | 29 €                                | Flacon pompe   |
| Nettoyants   | NUVÉ Cleansing Oil                                                       | 100 ml        | 34 €                                | Flacon pompe   |
| Sérums       | NUVÉ Hydra Serum                                                         | 30 ml / 50 ml | 54 € / 78 €                         | Compte-gouttes |
| Sérums       | NUVÉ Glow Concentrate                                                    | 30 ml         | 62 €                                | Compte-gouttes |
| Hydratants   | NUVÉ Daily Moisturizer                                                   | 50 ml         | 42 €                                | Pot            |
| Hydratants   | NUVÉ Recovery Cream                                                      | 50 ml         | 52 €                                | Pot            |
| Soins ciblés | NUVÉ Eye Balm                                                            | 15 ml         | 36 €                                | Tube           |
| Soins ciblés | NUVÉ Lip Ritual                                                          | 15 ml         | 18 €                                | Tube           |
| Coffrets     | Routine Découverte (formats mini)                                        | 3 minis       | 49 €                                | Composition    |
| Coffrets     | Routine Quotidienne (Cleanser 150, Hydra Serum 30, Daily Moisturizer 50) | 3 produits    | 109 € (au lieu de 125 € séparément) | Composition    |
| Coffrets     | Routine Hydratation (Cleanser 150, Hydra Serum 30, Recovery Cream 50)    | 3 produits    | 118 € (au lieu de 135 € séparément) | Composition    |

Aucun faux prix barré, aucun compte à rebours, aucune pop-up de vente forcée.

---

## 5. Pages et routes

Mise à jour du 11/12/2026 : le site est bilingue (français et anglais). Chaque route existe sous les préfixes `/fr` et `/en`, avec des segments communs aux deux langues. La racine `/` redirige vers la langue préférée (choix mémorisé, sinon langue du navigateur, sinon français).

| Route (après `/fr` ou `/en`)          | Page                                                                                 |
| ------------------------------------- | ------------------------------------------------------------------------------------ |
| (racine de la langue)                 | Accueil                                                                              |
| `/shop`                               | Catalogue (filtres, recherche, tri)                                                  |
| `/shop/:category`                     | Catégorie, coffrets inclus                                                           |
| `/products/:slug`                     | Fiche produit                                                                        |
| `/routine`                            | Routine skincare                                                                     |
| `/philosophy`                         | Notre philosophie                                                                    |
| `/approach`                           | Notre approche des soins (fusionnée avec la précédente si le contenu est trop mince) |
| `/cart`                               | Panier (également accessible en tiroir latéral depuis toutes les pages)              |
| `/checkout`, `/checkout/confirmation` | Checkout simulé                                                                      |
| `/faq`                                | FAQ                                                                                  |
| `/shipping-returns`                   | Livraison et retours                                                                 |
| `/contact`                            | Contact (formulaire validé côté client, envoi simulé et annoncé comme tel)           |
| `*`                                   | 404                                                                                  |

---

## 6. Plan de développement

Règles appliquées à chaque étape : lint, vérification TypeScript, tests et build passent avant chaque commit. Commits et push uniquement sur la branche `main` de `estebanbaigts/Nueve-cosm-tique-`, sous l'identité du propriétaire, jamais de force-push. `DEVELOPMENT_LOG.md` et `BUGS_AND_FIXES.md` sont tenus au fil de l'eau, pas reconstitués après coup.

### Phase 2 — Direction artistique

- Initialiser le projet : Vite, TypeScript, ESLint, Prettier, Vitest, Playwright, scripts npm et `.gitignore`.
- Définir les tokens : couleurs (avec test de contraste), typographies, échelle typographique, espacements, rayons, ombres, courbes et durées d'animation.
- Construire les composants de base et la mise en page (header, footer, grille).
- Maquetter dans l'application, en desktop et en mobile : accueil, boutique, fiche produit.
- Fixer les règles pour la photo, les packshots et les animations.
- **Validation :** tu valides les captures avant la phase 3.
- Commits : `chore: initialize nuve architecture`, `feat: add nuve design system`.

### Phase 3 — Prototype visuel 3D

- Construire le flacon compte-gouttes procédural, le matériau verre, le liquide, les gouttes et la lumière de studio.
- Construire la séquence d'intro et la transition au scroll.
- Mettre en place l'image statique (LCP et rendu sans WebGL) et la composition mobile dédiée.
- Faire un premier rendu de packshot via `PackshotStudio`.
- **Critères de la porte de validation :** verre crédible (réfraction, reflets nets, bords lumineux), absence d'aliasing, composition, aucun texte masqué, mouvement réduit respecté, mobile. Si le résultat est médiocre : itérer, ou revenir à un hero statique de qualité.
- Commit : `feat: implement 3d serum experience`.

### Phase 4 — E-commerce

1. Données, domaine et tests unitaires (dont le test des allégations interdites).
2. Catalogue : grille, filtres, recherche et tri, avec état dans l'URL. Commit `feat: add skincare product catalog`.
3. Fiches produits : galerie de packshots, viewer 3D, informations, avis de démonstration, FAQ. Commit `feat: implement product detail pages`.
4. Panier : store, tiroir, page, persistance, confirmation d'ajout. Commit `feat: implement persistent shopping cart`.
5. Routine. Commit `feat: add skincare routine builder`.
6. Coffrets et recommandations discrètes. Commit `feat: add skincare kits`.
7. Checkout simulé. Commit `feat: add demo checkout flow`.
8. Pages éditoriales et de service. Commit `feat: add editorial and service pages`.

### Phase 5 — Optimisation

- Tests E2E de tous les parcours : desktop 1440 px, mobile 390 px et 320 px, Chromium sans WebGL, mouvement réduit, axe, absence d'erreurs console.
- Analyse des bundles, Lighthouse, optimisation des images.
- Commits : `perf: …` et `fix: …`.

### Phase 6 — Livraison

- README en anglais et contenu de `docs/` (ARCHITECTURE, DEVELOPMENT_LOG, BUGS_AND_FIXES, KNOWN_LIMITATIONS, ROADMAP, PROJECT_REVIEW).
- Captures, build final, vérification du dépôt, rapport final.
- Commit : `docs: document architecture and limitations`.

---

## 7. Décisions

### Tranchées par le propriétaire (11/12/2026), résolvent R1 à R4

1. **Identité Git** : celle du compte GitHub du propriétaire (`estebanbaigts`), avec son adresse noreply GitHub. Configurée au niveau du dépôt seulement.
2. **Signature** : désactivée pour ce dépôt (`commit.gpgsign=false` en local). Aucun commit n'est signé avec la clé de l'environnement.
3. **Trailers** : aucun. Ni `Co-Authored-By`, ni lien de session, ni mention de Claude dans les commits.
4. **Branche** : tout le travail est commité et poussé sur `main`, et seulement sur `main`.

### Choix par défaut, appliqués sauf objection

5. Visuels : packshots rendus depuis les modèles 3D, plus des photos de matières sous licence CC0 ou Unsplash, toutes créditées.
6. Langue : **remplacé par une décision du propriétaire (11/12/2026)**. Le site est bilingue, en français et en anglais : dictionnaires d'interface typés par langue, contenus produits en `{ fr, en }`, prix formatés par `Intl` selon la langue. Les noms de produits et la signature restent en anglais dans les deux langues.
7. Documentation : `docs/` en anglais, comme le README (dépôt public). Ce document d'audit, qui t'est adressé, est en français.
8. SNEAKER NEXT est vide : si tu as des captures, je m'en démarquerai explicitement. Sinon, j'éviterai l'esthétique sombre, contrastée et dynamique typique du sneaker.
