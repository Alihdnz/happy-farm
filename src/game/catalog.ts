export type CropKind = 'veggie' | 'fruit' | 'flower';

export type CropKey =
  | 'turnip'
  | 'corn'
  | 'tomato'
  | 'strawberry'
  | 'watermelon'
  | 'grape'
  | 'orange'
  | 'pineapple'
  | 'mango'
  | 'sunflower'
  | 'rose'
  | 'tulip'
  | 'lavender';

export type AnimalKey = 'chicken' | 'cow';

export const STARTING_PLOTS = 6;
export const PLOT_COLS = 6;
export const MAX_PLOTS = 48;

/** Fair escalating gold cost for unlocking the next plot square. */
export function plotExpansionCost(currentPlotCount: number): number {
  const extra = Math.max(0, currentPlotCount - STARTING_PLOTS);
  return 60 + extra * 35 + Math.floor(extra / 6) * 80;
}

export const crops = {
  // Hortaliças & Grãos
  turnip: {
    key: 'turnip',
    name: 'Nabo',
    kind: 'veggie' as CropKind,
    icon: 'turnip',
    seedCost: 6,
    growMs: 2 * 60_000,
    harvestXp: 5,
    yield: 3,
    sellPrice: 5,
    waterHours: 4,
  },
  corn: {
    key: 'corn',
    name: 'Milho',
    kind: 'veggie' as CropKind,
    icon: 'corn',
    seedCost: 10,
    growMs: 4 * 60_000,
    harvestXp: 8,
    yield: 4,
    sellPrice: 7,
    waterHours: 5,
  },
  tomato: {
    key: 'tomato',
    name: 'Tomate',
    kind: 'veggie' as CropKind,
    icon: 'tomato',
    seedCost: 22,
    growMs: 12 * 60_000,
    harvestXp: 16,
    yield: 5,
    sellPrice: 11,
    waterHours: 6,
  },

  // Frutas (1 existente + 5 novas)
  strawberry: {
    key: 'strawberry',
    name: 'Morango',
    kind: 'fruit' as CropKind,
    icon: 'strawberry',
    seedCost: 30,
    growMs: 18 * 60_000,
    harvestXp: 20,
    yield: 5,
    sellPrice: 14,
    waterHours: 6,
  },
  watermelon: {
    key: 'watermelon',
    name: 'Melancia',
    kind: 'fruit' as CropKind,
    icon: 'watermelon',
    seedCost: 45,
    growMs: 30 * 60_000,
    harvestXp: 28,
    yield: 5,
    sellPrice: 21,
    waterHours: 7,
  },
  grape: {
    key: 'grape',
    name: 'Uva',
    kind: 'fruit' as CropKind,
    icon: 'grape',
    seedCost: 60,
    growMs: 45 * 60_000,
    harvestXp: 36,
    yield: 6,
    sellPrice: 26,
    waterHours: 8,
  },
  orange: {
    key: 'orange',
    name: 'Laranja',
    kind: 'fruit' as CropKind,
    icon: 'orange',
    seedCost: 80,
    growMs: 60 * 60_000,
    harvestXp: 46,
    yield: 5,
    sellPrice: 38,
    waterHours: 9,
  },
  pineapple: {
    key: 'pineapple',
    name: 'Abacaxi',
    kind: 'fruit' as CropKind,
    icon: 'pineapple',
    seedCost: 110,
    growMs: 90 * 60_000,
    harvestXp: 62,
    yield: 5,
    sellPrice: 52,
    waterHours: 10,
  },
  mango: {
    key: 'mango',
    name: 'Manga',
    kind: 'fruit' as CropKind,
    icon: 'mango',
    seedCost: 150,
    growMs: 120 * 60_000,
    harvestXp: 82,
    yield: 5,
    sellPrice: 72,
    waterHours: 12,
  },

  // Flores (1 existente + 3 novas)
  sunflower: {
    key: 'sunflower',
    name: 'Girassol',
    kind: 'flower' as CropKind,
    icon: 'sunflower',
    seedCost: 38,
    growMs: 25 * 60_000,
    harvestXp: 24,
    yield: 5,
    sellPrice: 18,
    waterHours: 6,
  },
  rose: {
    key: 'rose',
    name: 'Rosa',
    kind: 'flower' as CropKind,
    icon: 'rose',
    seedCost: 72,
    growMs: 50 * 60_000,
    harvestXp: 42,
    yield: 5,
    sellPrice: 34,
    waterHours: 8,
  },
  tulip: {
    key: 'tulip',
    name: 'Tulipa',
    kind: 'flower' as CropKind,
    icon: 'tulip',
    seedCost: 105,
    growMs: 80 * 60_000,
    harvestXp: 58,
    yield: 5,
    sellPrice: 50,
    waterHours: 10,
  },
  lavender: {
    key: 'lavender',
    name: 'Lavanda',
    kind: 'flower' as CropKind,
    icon: 'lavender',
    seedCost: 180,
    growMs: 150 * 60_000,
    harvestXp: 100,
    yield: 5,
    sellPrice: 88,
    waterHours: 12,
  },
} as const;

export const animals = {
  chicken: {
    key: 'chicken',
    name: 'Galinha',
    icon: 'chicken',
    cost: 90,
    product: 'egg',
    productName: 'Ovo',
    productionMs: 12 * 60_000,
    sellPrice: 12,
    xp: 8,
  },
  cow: {
    key: 'cow',
    name: 'Vaca',
    icon: 'cow',
    cost: 220,
    product: 'milk',
    productName: 'Leite',
    productionMs: 25 * 60_000,
    sellPrice: 24,
    xp: 15,
  },
} as const;

export const shopItems = {
  seed_turnip: { name: 'Sementes de nabo', price: crops.turnip.seedCost, category: 'seed', crop: 'turnip' },
  seed_corn: { name: 'Sementes de milho', price: crops.corn.seedCost, category: 'seed', crop: 'corn' },
  seed_tomato: { name: 'Sementes de tomate', price: crops.tomato.seedCost, category: 'seed', crop: 'tomato' },

  seed_strawberry: { name: 'Sementes de morango', price: crops.strawberry.seedCost, category: 'seed', crop: 'strawberry' },
  seed_watermelon: { name: 'Sementes de melancia', price: crops.watermelon.seedCost, category: 'seed', crop: 'watermelon' },
  seed_grape: { name: 'Sementes de uva', price: crops.grape.seedCost, category: 'seed', crop: 'grape' },
  seed_orange: { name: 'Sementes de laranja', price: crops.orange.seedCost, category: 'seed', crop: 'orange' },
  seed_pineapple: { name: 'Sementes de abacaxi', price: crops.pineapple.seedCost, category: 'seed', crop: 'pineapple' },
  seed_mango: { name: 'Sementes de manga', price: crops.mango.seedCost, category: 'seed', crop: 'mango' },

  seed_sunflower: { name: 'Sementes de girassol', price: crops.sunflower.seedCost, category: 'seed', crop: 'sunflower' },
  seed_rose: { name: 'Sementes de rosa', price: crops.rose.seedCost, category: 'seed', crop: 'rose' },
  seed_tulip: { name: 'Sementes de tulipa', price: crops.tulip.seedCost, category: 'seed', crop: 'tulip' },
  seed_lavender: { name: 'Sementes de lavanda', price: crops.lavender.seedCost, category: 'seed', crop: 'lavender' },

  pesticide: { name: 'Pesticida natural', price: 16, category: 'tool' },
  chicken: { name: 'Galinha', price: animals.chicken.cost, category: 'animal', animal: 'chicken' },
  cow: { name: 'Vaca', price: animals.cow.cost, category: 'animal', animal: 'cow' },
} as const;

export type ShopItemKey = keyof typeof shopItems;
export const seedKey = (crop: CropKey) => `seed_${crop}`;

export function levelForXp(xp: number) {
  return Math.floor(Math.sqrt(Math.max(0, xp) / 50)) + 1;
}

export function formatGrowDuration(ms: number) {
  const totalMin = Math.round(ms / 60_000);
  if (totalMin < 60) return `${totalMin} min`;
  const h = Math.floor(totalMin / 60);
  const m = totalMin % 60;
  return m > 0 ? `${h}h ${m}m` : `${h}h`;
}
