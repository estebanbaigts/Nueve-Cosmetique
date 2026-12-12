import type { Locale } from '../i18n/locales';

/**
 * DEMO DATA. NUVÉ is a fictional brand: names, prices, volumes and formulas
 * are invented for this demonstration storefront. No claim in this file
 * describes a real cosmetic product.
 */
export type Localized = Record<Locale, string>;
export type ProductId = 'serum' | 'cleanser' | 'glow' | 'moisturizer' | 'recovery';
export type Step = 'cleanse' | 'treat' | 'moisturize';
export type Moment = 'morning' | 'evening';
/** Material family used by the shader (texture scene and ritual strata). */
export type Matter = 0 | 1 | 2 | 3;

export interface Product {
  id: ProductId;
  /** Index of the 3D package in the shader (also its shape). */
  slot: number;
  slug: string;
  name: string;
  price: number; // cents
  volumeMl: number;
  step: Step;
  moments: Moment[];
  /** Order of application in a ritual (lower first). */
  order: number;
  tint: string;
  matter: Matter;
  kind: Localized;
  line: Localized;
  description: Localized;
  texture: Localized;
  usage: Localized;
  packaging: Localized;
  ingredients: Localized;
}

export const PRODUCTS: readonly Product[] = [
  {
    id: 'cleanser',
    slot: 1,
    slug: 'gentle-cleanser',
    name: 'Gentle Cleanser',
    price: 2900,
    volumeMl: 150,
    step: 'cleanse',
    moments: ['morning', 'evening'],
    order: 0,
    tint: '#DDE6EE',
    matter: 1,
    kind: { fr: 'Gel nettoyant', en: 'Cleansing gel' },
    line: { fr: 'Un gel qui devient mousse légère.', en: 'A gel that turns into a light foam.' },
    description: {
      fr: 'Un gel transparent qui se transforme au contact de l’eau en une mousse fine et se rince sans laisser de film. La première étape, matin et soir.',
      en: 'A clear gel that turns into a fine foam with water and rinses away without a film. The first step, morning and evening.',
    },
    texture: { fr: 'Gel fluide, mousse aérienne', en: 'Fluid gel, airy foam' },
    usage: {
      fr: 'Faire mousser une pression entre les mains humides, masser le visage, rincer à l’eau tiède.',
      en: 'Work one pump into a lather between damp hands, massage over the face, rinse with lukewarm water.',
    },
    packaging: {
      fr: 'Flacon en verre dépoli, pompe striée argentée.',
      en: 'Frosted glass bottle, ribbed silver pump.',
    },
    ingredients: {
      fr: 'Formule fictive (démonstration) : eau, agents lavants doux, glycérine, extrait de concombre, parfum léger.',
      en: 'Fictional formula (demo): water, mild cleansing agents, glycerin, cucumber extract, light fragrance.',
    },
  },
  {
    id: 'serum',
    slot: 0,
    slug: 'hydra-serum',
    name: 'Hydra Serum',
    price: 5400,
    volumeMl: 30,
    step: 'treat',
    moments: ['morning', 'evening'],
    order: 1,
    tint: '#B9DCE0',
    matter: 0,
    kind: { fr: 'Sérum aqueux', en: 'Water serum' },
    line: {
      fr: 'Une texture d’eau qui glisse puis disparaît.',
      en: 'A water texture that glides, then disappears.',
    },
    description: {
      fr: 'Un sérum aqueux, presque invisible, qui s’étale comme une goutte d’eau et laisse un fini frais, sans film.',
      en: 'A water serum, almost invisible, that spreads like a drop of water and leaves a fresh finish, without a film.',
    },
    texture: { fr: 'Eau-gel, fini frais', en: 'Water-gel, fresh finish' },
    usage: {
      fr: 'Deux à trois gouttes sur peau propre, matin et soir, avant la crème.',
      en: 'Two to three drops on clean skin, morning and evening, before cream.',
    },
    packaging: {
      fr: 'Verre épais, pipette en verre, bague argentée, poire nude.',
      en: 'Thick glass, glass pipette, silver collar, nude bulb.',
    },
    ingredients: {
      fr: 'Formule fictive (démonstration) : eau, glycérine, acide hyaluronique, extrait d’algue, conservateur.',
      en: 'Fictional formula (demo): water, glycerin, hyaluronic acid, algae extract, preservative.',
    },
  },
  {
    id: 'glow',
    slot: 2,
    slug: 'glow-concentrate',
    name: 'Glow Concentrate',
    price: 6200,
    volumeMl: 30,
    step: 'treat',
    moments: ['evening'],
    order: 2,
    tint: '#E2B36A',
    matter: 2,
    kind: { fr: 'Huile-sérum', en: 'Oil serum' },
    line: { fr: 'Une huile soyeuse aux reflets dorés.', en: 'A silken oil with golden glints.' },
    description: {
      fr: 'Une huile-sérum dorée qui fond sur la peau et lui laisse un toucher soyeux et un reflet lumineux. Le soin du soir.',
      en: 'A golden oil serum that melts into the skin, leaving a silken touch and a luminous sheen. The evening treatment.',
    },
    texture: { fr: 'Huile sèche, toucher soyeux', en: 'Dry oil, silken touch' },
    usage: {
      fr: 'Le soir, réchauffer trois gouttes entre les doigts et presser sur le visage.',
      en: 'In the evening, warm three drops between the fingers and press onto the face.',
    },
    packaging: {
      fr: 'Verre ambré côtelé, bague dorée, poire prune laquée.',
      en: 'Ribbed amber glass, gold collar, lacquered plum bulb.',
    },
    ingredients: {
      fr: 'Formule fictive (démonstration) : huile de jojoba, squalane végétal, huile de pépins de raisin, tocophérol.',
      en: 'Fictional formula (demo): jojoba oil, plant squalane, grapeseed oil, tocopherol.',
    },
  },
  {
    id: 'moisturizer',
    slot: 3,
    slug: 'daily-moisturizer',
    name: 'Daily Moisturizer',
    price: 4200,
    volumeMl: 50,
    step: 'moisturize',
    moments: ['morning'],
    order: 3,
    tint: '#EFE2CC',
    matter: 1,
    kind: { fr: 'Lait-crème', en: 'Milk cream' },
    line: { fr: 'Un lait onctueux qui pénètre vite.', en: 'A smooth milk that sinks in quickly.' },
    description: {
      fr: 'Une crème au fini lacté, légère et onctueuse, qui laisse la peau douce sans brillance. Le geste du matin.',
      en: 'A cream with a milky finish, light and smooth, that leaves the skin soft without shine. The morning step.',
    },
    texture: { fr: 'Lait-crème, fini velouté', en: 'Milk-cream, velvet finish' },
    usage: {
      fr: 'Le matin, une noisette sur le visage et le cou, après le sérum.',
      en: 'In the morning, a small amount on the face and neck, after the serum.',
    },
    packaging: {
      fr: 'Pot en verre opale, couvercle nacré, filet argenté.',
      en: 'Opal glass jar, pearl lid, silver band.',
    },
    ingredients: {
      fr: 'Formule fictive (démonstration) : eau, beurre de karité, glycérine, céramides, extrait d’avoine.',
      en: 'Fictional formula (demo): water, shea butter, glycerin, ceramides, oat extract.',
    },
  },
  {
    id: 'recovery',
    slot: 4,
    slug: 'recovery-cream',
    name: 'Recovery Cream',
    price: 5200,
    volumeMl: 50,
    step: 'moisturize',
    moments: ['evening'],
    order: 4,
    tint: '#EFC2BC',
    matter: 3,
    kind: { fr: 'Baume-crème', en: 'Balm cream' },
    line: { fr: 'Un baume dense qui fond en voile.', en: 'A dense balm that melts into a veil.' },
    description: {
      fr: 'Un baume-crème riche et enveloppant qui fond au contact de la peau. La dernière couche du soir.',
      en: 'A rich, enveloping balm cream that melts on contact with the skin. The last layer of the evening.',
    },
    texture: { fr: 'Baume fondant, fini satiné', en: 'Melting balm, satin finish' },
    usage: {
      fr: 'Le soir, réchauffer une noisette entre les paumes et l’appliquer en pressions.',
      en: 'In the evening, warm a small amount between the palms and press it on.',
    },
    packaging: {
      fr: 'Tube souple satiné, sertissage strié, bouchon argenté.',
      en: 'Soft satin tube, ribbed crimp, silver cap.',
    },
    ingredients: {
      fr: 'Formule fictive (démonstration) : eau, huile d’amande douce, beurre de cacao, panthénol, cire végétale.',
      en: 'Fictional formula (demo): water, sweet almond oil, cocoa butter, panthenol, plant wax.',
    },
  },
];

export const PRODUCT_BY_ID = new Map(PRODUCTS.map((p) => [p.id, p]));
export const PRODUCT_BY_SLUG = new Map(PRODUCTS.map((p) => [p.slug, p]));
/** Products ordered by shader slot (0..4). */
export const BY_SLOT: readonly Product[] = [...PRODUCTS].sort((a, b) => a.slot - b.slot);

export function findProduct(id: string): Product | undefined {
  return PRODUCT_BY_ID.get(id as ProductId);
}

/** For ids that are known to exist (typed ProductId). */
export function getProduct(id: ProductId): Product {
  const p = PRODUCT_BY_ID.get(id);
  if (!p) throw new Error(`Unknown product ${id}`);
  return p;
}

export function isProductId(id: string): id is ProductId {
  return PRODUCT_BY_ID.has(id as ProductId);
}
