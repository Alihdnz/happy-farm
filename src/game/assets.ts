import type { AnimalKey, CropKey } from './catalog';

export const cropFolderMap: Record<
  CropKey,
  | 'nabo'
  | 'milho'
  | 'tomate'
  | 'morango'
  | 'melancia'
  | 'uva'
  | 'laranja'
  | 'abacaxi'
  | 'manga'
  | 'girassol'
  | 'rosa'
  | 'tulipa'
  | 'lavanda'
> = {
  turnip: 'nabo',
  corn: 'milho',
  tomato: 'tomate',
  strawberry: 'morango',
  watermelon: 'melancia',
  grape: 'uva',
  orange: 'laranja',
  pineapple: 'abacaxi',
  mango: 'manga',
  sunflower: 'girassol',
  rose: 'rosa',
  tulip: 'tulipa',
  lavender: 'lavanda',
};

export const animalFolderMap: Record<AnimalKey, 'galinha' | 'vaca'> = {
  chicken: 'galinha',
  cow: 'vaca',
};

export type GroundSpriteKey = 'empty' | 'dry' | 'watered' | 'cover_green' | 'weed' | 'pest' | 'withered';
export type CropStageSpriteKey = 'stage_1' | 'stage_2' | 'stage_3' | 'ready' | 'withered';
export type AnimalSpriteKey = 'idle' | 'ready' | 'prop_nest' | 'prop_bucket';
export type PropSpriteKey = 'house' | 'fence_h' | 'fence_v' | 'sign' | 'chest';
export type ToolSpriteKey = 'inspect' | 'shovel' | 'bag' | 'water' | 'weed_remover' | 'pesticide' | 'glove';
export type HudSpriteKey = 'coin' | 'xp' | 'popularity' | 'shop' | 'warehouse' | 'neighbors' | 'decor';

function cropPaths(folder: string) {
  return {
    stage_1: `/sprites/crops/${folder}/stage_1.png`,
    stage_2: `/sprites/crops/${folder}/stage_2.png`,
    stage_3: `/sprites/crops/${folder}/stage_3.png`,
    ready: `/sprites/crops/${folder}/ready.png`,
    withered: `/sprites/crops/${folder}/withered.png`,
  } as const;
}

export const assetManifest = {
  ground: {
    empty: '/sprites/ground/empty.png',
    dry: '/sprites/ground/dry.png',
    watered: '/sprites/ground/watered.png',
    cover_green: '/sprites/ground/cover_green.png',
    weed: '/sprites/ground/weed.png',
    pest: '/sprites/ground/pest.png',
    withered: '/sprites/ground/withered.png',
  },
  crops: {
    nabo: cropPaths('nabo'),
    milho: cropPaths('milho'),
    tomate: cropPaths('tomate'),
    morango: cropPaths('morango'),
    melancia: cropPaths('melancia'),
    uva: cropPaths('uva'),
    laranja: cropPaths('laranja'),
    abacaxi: cropPaths('abacaxi'),
    manga: cropPaths('manga'),
    girassol: cropPaths('girassol'),
    rosa: cropPaths('rosa'),
    tulipa: cropPaths('tulipa'),
    lavanda: cropPaths('lavanda'),
  },
  animals: {
    galinha: {
      idle: '/sprites/animals/galinha/idle.png',
      ready: '/sprites/animals/galinha/ready.png',
      prop_nest: '/sprites/animals/galinha/prop_nest.png',
      prop_bucket: '/sprites/animals/galinha/prop_bucket.png',
    },
    vaca: {
      idle: '/sprites/animals/vaca/idle.png',
      ready: '/sprites/animals/vaca/ready.png',
      prop_nest: '/sprites/animals/vaca/prop_nest.png',
      prop_bucket: '/sprites/animals/vaca/prop_bucket.png',
    },
  },
  props: {
    house: '/sprites/props/house.png',
    fence_h: '/sprites/props/fence_h.png',
    fence_v: '/sprites/props/fence_v.png',
    sign: '/sprites/props/sign.png',
    chest: '/sprites/props/chest.png',
  },
  tools: {
    inspect: '/sprites/tools/inspect.png',
    shovel: '/sprites/tools/shovel.png',
    bag: '/sprites/tools/bag.png',
    water: '/sprites/tools/water.png',
    weed_remover: '/sprites/tools/weed_remover.png',
    pesticide: '/sprites/tools/pesticide.png',
    glove: '/sprites/tools/glove.png',
  },
  hud: {
    coin: '/sprites/hud/coin.png',
    xp: '/sprites/hud/xp.png',
    popularity: '/sprites/hud/popularity.png',
    shop: '/sprites/hud/shop.png',
    warehouse: '/sprites/hud/warehouse.png',
    neighbors: '/sprites/hud/neighbors.png',
    decor: '/sprites/hud/decor.png',
  },
} as const;

export const spriteMap = {
  turnip: assetManifest.crops.nabo.ready,
  corn: assetManifest.crops.milho.ready,
  tomato: assetManifest.crops.tomate.ready,
  strawberry: assetManifest.crops.morango.ready,
  watermelon: assetManifest.crops.melancia.ready,
  grape: assetManifest.crops.uva.ready,
  orange: assetManifest.crops.laranja.ready,
  pineapple: assetManifest.crops.abacaxi.ready,
  mango: assetManifest.crops.manga.ready,
  sunflower: assetManifest.crops.girassol.ready,
  rose: assetManifest.crops.rosa.ready,
  tulip: assetManifest.crops.tulipa.ready,
  lavender: assetManifest.crops.lavanda.ready,
  chicken: assetManifest.animals.galinha.idle,
  cow: assetManifest.animals.vaca.idle,
  soil: assetManifest.ground.dry,
  field: assetManifest.ground.cover_green,
} as const;

export function cropSpritePath(crop: CropKey, stage: CropStageSpriteKey): string {
  return assetManifest.crops[cropFolderMap[crop]][stage];
}

export function cropStageKey(stage: 'empty' | 'growing' | 'ready' | 'wilted', progress: number): CropStageSpriteKey {
  if (stage === 'wilted') return 'withered';
  if (stage === 'ready') return 'ready';
  if (progress < 0.34) return 'stage_1';
  if (progress < 0.7) return 'stage_2';
  return 'stage_3';
}

export function animalSpritePath(animal: AnimalKey, key: AnimalSpriteKey): string {
  return assetManifest.animals[animalFolderMap[animal]][key];
}

export function spriteFallback(name: string): string {
  if (['turnip', 'strawberry', 'corn', 'tomato', 'sunflower', 'chicken', 'cow', 'soil', 'field'].includes(name)) {
    return `/sprites/fallback/${name}.svg`;
  }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><circle cx="32" cy="32" r="26" fill="#95e041" stroke="#3a2719" stroke-width="3"/><circle cx="32" cy="32" r="10" fill="#fff7b8"/></svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

export const allSpriteUrls: string[] = [
  ...Object.values(assetManifest.ground),
  ...Object.values(assetManifest.crops).flatMap((group) => Object.values(group)),
  ...Object.values(assetManifest.animals).flatMap((group) => Object.values(group)),
  ...Object.values(assetManifest.props),
  ...Object.values(assetManifest.tools),
  ...Object.values(assetManifest.hud),
];
