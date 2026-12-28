import { NextResponse } from 'next/server';
import { MAX_PLOTS, plotExpansionCost } from '@/game/catalog';
import { ensureFarm, farmSnapshot, logAction } from '@/lib/farm';
import { errorResponse, requireUser } from '@/lib/http';
import { prisma } from '@/lib/prisma';

export const runtime = 'nodejs';

export async function POST() {
  try {
    const user = await requireUser();
    await ensureFarm(user.id);

    const expanded = await prisma.$transaction(async (tx) => {
      const plots = await tx.farmPlot.findMany({
        where: { userId: user.id },
        select: { plotNumber: true },
        orderBy: { plotNumber: 'asc' },
      });
      const current = plots.length;
      if (current >= MAX_PLOTS) {
        throw new Error('INVALID:Sua fazenda já atingiu o tamanho máximo!');
      }
      const existingSet = new Set(plots.map((p) => p.plotNumber));
      let nextNumber = 1;
      while (existingSet.has(nextNumber) && nextNumber <= MAX_PLOTS) nextNumber++;
      if (nextNumber > MAX_PLOTS) {
        throw new Error('INVALID:Não há mais espaços disponíveis.');
      }

      const cost = plotExpansionCost(current);
      const payment = await tx.user.updateMany({
        where: { id: user.id, coins: { gte: cost } },
        data: { coins: { decrement: cost } },
      });
      if (!payment.count) {
        throw new Error(`INVALID:Você precisa de ${cost} moedas de ouro para ampliar a fazenda.`);
      }

      await tx.farmPlot.create({
        data: { userId: user.id, plotNumber: nextNumber, soilReady: true },
      });
      await tx.user.update({
        where: { id: user.id },
        data: { xp: { increment: 12 } },
      });
      return { plotNumber: nextNumber, cost };
    });

    await logAction(user.id, 'expand_farm', expanded);
    return NextResponse.json({
      ...(await farmSnapshot(user.id)),
      message: `Novo espaço #${expanded.plotNumber} desbloqueado por ${expanded.cost} moedas!`,
    });
  } catch (error) {
    return errorResponse(error);
  }
}
