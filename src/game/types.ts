import type { CropKey } from './catalog';
import type { PlotState } from './engine';

export type Plot = {
  id: string;
  plotNumber: number;
  crop: string | null;
  plantedAt: string | null;
  wateredAt: string | null;
  pestClearedAt: string | null;
  soilReady: boolean;
  state: PlotState;
};

export type Pen = {
  id: string;
  animal: string;
  count: number;
  lastProducedAt: string;
  productReady: number;
};

export type InventoryEntry = {
  itemKey: string;
  quantity: number;
};

export type FarmSnapshot = {
  user: {
    id: string;
    name: string;
    coins: number;
    xp: number;
    level: number;
    popularity: number;
    dailyClaimAt: string | null;
  };
  missionProgress: {
    harvests: number;
    claimed: boolean;
  };
  missionDay?: string;
  neighborVisits?: Record<string, { helpAt: string | null; stealAt: string | null }>;
  plots: Plot[];
  pens: Pen[];
  inventory: InventoryEntry[];
  expansion?: {
    current: number;
    max: number;
    nextCost: number | null;
  };
  sale?: { coins: number; sold: Array<{ itemKey: string; quantity: number }> };
  message?: string;
};

export type Neighbor = {
  id: string;
  name: string;
  level: number;
  lastHelpAt: string | null;
  lastStealAt: string | null;
};

export type ToolId =
  | 'inspect'
  | 'shovel'
  | 'bag'
  | 'water'
  | 'weed_remover'
  | 'pesticide'
  | 'glove';

export type ModalId = 'shop' | 'warehouse' | 'neighbors' | 'decor' | 'assistant' | 'notifications' | null;

export type DecorTheme = 'sunny' | 'golden' | 'spring';
export type FenceStyle = 'wood' | 'white' | 'stone';

export type DecorConfig = {
  theme: DecorTheme;
  fence: FenceStyle;
  showSign: boolean;
  showChest: boolean;
  showFlowers: boolean;
  showPond: boolean;
  showLanterns: boolean;
};

export const defaultDecor: DecorConfig = {
  theme: 'sunny',
  fence: 'wood',
  showSign: true,
  showChest: true,
  showFlowers: true,
  showPond: true,
  showLanterns: false,
};

export type LogEntry = {
  id: string;
  text: string;
  tone: 'info' | 'good' | 'warn';
  time: number;
};

export type AppNotification = {
  id: string;
  kind: 'harvest' | 'animal' | 'water' | 'pest' | 'expand' | 'info';
  title: string;
  body: string;
  plotId?: string;
  penId?: string;
  createdAt: number;
  read: boolean;
};

export const itemNames: Record<string, string> = {
  turnip: 'Nabo',
  corn: 'Milho',
  tomato: 'Tomate',
  strawberry: 'Morango',
  watermelon: 'Melancia',
  grape: 'Uva',
  orange: 'Laranja',
  pineapple: 'Abacaxi',
  mango: 'Manga',
  sunflower: 'Girassol',
  rose: 'Rosa',
  tulip: 'Tulipa',
  lavender: 'Lavanda',
  egg: 'Ovo',
  milk: 'Leite',
  pesticide: 'Pesticida natural',
  seed_turnip: 'Sementes de nabo',
  seed_corn: 'Sementes de milho',
  seed_tomato: 'Sementes de tomate',
  seed_strawberry: 'Sementes de morango',
  seed_watermelon: 'Sementes de melancia',
  seed_grape: 'Sementes de uva',
  seed_orange: 'Sementes de laranja',
  seed_pineapple: 'Sementes de abacaxi',
  seed_mango: 'Sementes de manga',
  seed_sunflower: 'Sementes de girassol',
  seed_rose: 'Sementes de rosa',
  seed_tulip: 'Sementes de tulipa',
  seed_lavender: 'Sementes de lavanda',
};

export const cropOrder: CropKey[] = [
  'turnip',
  'corn',
  'tomato',
  'strawberry',
  'watermelon',
  'grape',
  'orange',
  'pineapple',
  'mango',
  'sunflower',
  'rose',
  'tulip',
  'lavender',
];

export function inventoryAmount(farm: FarmSnapshot, itemKey: string) {
  return farm.inventory.find((item) => item.itemKey === itemKey)?.quantity ?? 0;
}

export function prettyTime(ms: number) {
  if (ms <= 0) return 'Pronta!';
  const seconds = Math.ceil(ms / 1000);
  if (seconds < 60) return `${seconds}s`;
  if (seconds < 3600) {
    const mins = Math.floor(seconds / 60);
    const rem = seconds % 60;
    return rem > 0 && mins < 5 ? `${mins}m ${rem}s` : `${Math.ceil(seconds / 60)} min`;
  }
  const h = Math.floor(seconds / 3600);
  const m = Math.ceil((seconds % 3600) / 60);
  return m > 0 ? `${h}h ${m}m` : `${h}h`;
}

export function claimedToday(date: string | null, now = Date.now()) {
  if (!date) return false;
  const d = new Date(date);
  const cur = new Date(now);
  return (
    d.getUTCFullYear() === cur.getUTCFullYear() &&
    d.getUTCMonth() === cur.getUTCMonth() &&
    d.getUTCDate() === cur.getUTCDate()
  );
}

export function withinDay(date: string | null, now = Date.now()) {
  return Boolean(date && now - new Date(date).getTime() < 24 * 60 * 60_000);
}

export function utcDayKey(date = new Date()) {
  return `${date.getUTCFullYear()}-${date.getUTCMonth()}-${date.getUTCDate()}`;
}

export interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}
