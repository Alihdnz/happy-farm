import { crops, type CropKey } from './catalog';

export type PlotForEngine = {
  plotNumber: number;
  crop: string | null;
  plantedAt: Date | null;
  wateredAt: Date | null;
  pestClearedAt: Date | null;
  soilReady?: boolean;
};

export type PlotState = {
  stage: 'empty' | 'growing' | 'ready' | 'wilted';
  progress: number;
  thirsty: boolean;
  pest: boolean;
  needsHoe: boolean;
  remainingMs: number;
};

function stableOffset(value: number) {
  let x = Math.imul(value + 0x9e3779b9, 0x85ebca6b);
  x ^= x >>> 13;
  return (x >>> 0) % 90_000;
}

/** Pure time-based farm simulation. The same plot and timestamp always produce the same state. */
export function calculatePlot(plot: PlotForEngine, now = Date.now()): PlotState {
  if (!plot.crop || !plot.plantedAt) {
    return { stage: 'empty', progress: 0, thirsty: false, pest: false, needsHoe: plot.soilReady === false, remainingMs: 0 };
  }
  const crop = crops[plot.crop as CropKey];
  if (!crop) return { stage: 'empty', progress: 0, thirsty: false, pest: false, needsHoe: true, remainingMs: 0 };
  const plantedAt = plot.plantedAt.getTime();
  const elapsed = Math.max(0, now - plantedAt);
  const thirsty = !plot.wateredAt || now - plot.wateredAt.getTime() > crop.waterHours * 60 * 60_000;
  const drySince = plot.wateredAt ? plot.wateredAt.getTime() + crop.waterHours * 60 * 60_000 : plantedAt + crop.waterHours * 60 * 60_000;
  const wilted = thirsty && now - drySince > 18 * 60 * 60_000;
  const progress = Math.min(1, elapsed / crop.growMs);
  const pestAt = plantedAt + Math.min(crop.growMs * 0.45, 20 * 60_000) + stableOffset(plot.plotNumber + Math.floor(plantedAt / 1000));
  const pest = now >= pestAt && (!plot.pestClearedAt || plot.pestClearedAt.getTime() < pestAt);
  const stage = wilted ? 'wilted' : progress >= 1 ? 'ready' : 'growing';
  return { stage, progress, thirsty, pest, needsHoe: false, remainingMs: Math.max(0, crop.growMs - elapsed) };
}

export function calculateProduction(lastProducedAt: Date, productionMs: number, count: number, now = Date.now()) {
  const cycles = Math.min(10, Math.floor(Math.max(0, now - lastProducedAt.getTime()) / productionMs));
  return Math.max(0, cycles * Math.max(0, count));
}
