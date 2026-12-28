import { animals, crops, levelForXp, MAX_PLOTS, plotExpansionCost, STARTING_PLOTS, type CropKey } from '@/game/catalog';
import { calculatePlot, calculateProduction } from '@/game/engine';
import type { Prisma } from '@prisma/client';
import { prisma } from './prisma';

export async function ensureFarm(userId: string) {
  const count = await prisma.farmPlot.count({ where: { userId } });
  if (count === 0) {
    await prisma.farmPlot.createMany({
      data: Array.from({ length: STARTING_PLOTS }, (_, index) => ({
        userId,
        plotNumber: index + 1,
        soilReady: true,
      })),
      skipDuplicates: true,
    });
  }
}

export async function farmSnapshot(userId: string) {
  await ensureFarm(userId);
  const date = new Date();
  const dayStart = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  const [user, plots, pens, inventory] = await Promise.all([
    prisma.user.findUniqueOrThrow({ where: { id: userId } }),
    prisma.farmPlot.findMany({ where: { userId }, orderBy: { plotNumber: 'asc' } }),
    prisma.animalPen.findMany({ where: { userId }, orderBy: { animal: 'asc' } }),
    prisma.inventoryItem.findMany({ where: { userId }, orderBy: { itemKey: 'asc' } }),
  ]);
  const harvestsToday = await prisma.farmActionLog.count({
    where: { userId, action: 'harvest', createdAt: { gte: dayStart } },
  });
  const now = Date.now();
  const current = plots.length;
  return {
    user: {
      id: user.id,
      name: user.name,
      coins: user.coins,
      xp: user.xp,
      level: levelForXp(user.xp),
      popularity: user.popularity,
      dailyClaimAt: user.dailyClaimAt,
    },
    missionProgress: {
      harvests: harvestsToday,
      claimed: Boolean(user.missionClaimAt && user.missionClaimAt >= dayStart),
    },
    expansion: {
      current,
      max: MAX_PLOTS,
      nextCost: current < MAX_PLOTS ? plotExpansionCost(current) : null,
    },
    plots: plots.map((plot) => ({ ...plot, state: calculatePlot(plot, now) })),
    pens: pens.map((pen) => {
      const spec = animals[pen.animal as keyof typeof animals];
      return {
        ...pen,
        productReady: spec ? calculateProduction(pen.lastProducedAt, spec.productionMs, pen.count, now) : 0,
      };
    }),
    inventory,
  };
}

export async function logAction(userId: string, action: string, details: Prisma.InputJsonObject) {
  await prisma.farmActionLog.create({ data: { userId, action, details } });
}

export function cropSpec(key: string) {
  return crops[key as CropKey];
}
