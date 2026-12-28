import { STARTING_PLOTS } from '@/game/catalog';
import { prisma } from './prisma';

/**
 * Brand-new players start from scratch:
 * - 0 coins, 0 XP, 0 popularity (set on user create)
 * - 6 unlocked farm plots
 * - 4 corn seeds to kick off the economy
 * - 0 animals (buy later with gold coins)
 */
export async function initializeFarm(userId: string) {
  await prisma.$transaction(async (tx) => {
    await tx.farmPlot.createMany({
      data: Array.from({ length: STARTING_PLOTS }, (_, index) => ({
        userId,
        plotNumber: index + 1,
        soilReady: true,
      })),
    });
    await tx.inventoryItem.create({
      data: { userId, itemKey: 'seed_corn', quantity: 4 },
    });
    await tx.neighborFarm.createMany({
      data: [
        { userId, name: 'Sítio Ipê', level: 3 },
        { userId, name: 'Fazenda do Vale', level: 5 },
      ],
    });
  });
}
