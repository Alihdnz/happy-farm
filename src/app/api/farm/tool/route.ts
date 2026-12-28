import { NextResponse } from 'next/server';
import { z } from 'zod';
import { calculatePlot } from '@/game/engine';
import { farmSnapshot, logAction } from '@/lib/farm';
import { errorResponse, requireUser } from '@/lib/http';
import { prisma } from '@/lib/prisma';

export const runtime = 'nodejs';
const schema = z.object({ plotId: z.string().min(1), tool: z.enum(['water', 'hoe', 'pest']) });
export async function POST(request: Request) {
  try {
    const user = await requireUser(); const body = schema.parse(await request.json());
    await prisma.$transaction(async (tx) => {
      const plot = await tx.farmPlot.findFirst({ where: { id: body.plotId, userId: user.id } });
      if (!plot) throw new Error('INVALID:Parcela não encontrada.');
      const now = new Date();
      if (body.tool === 'water') {
        if (!plot.crop) throw new Error('INVALID:Plante algo antes de regar.');
        await tx.farmPlot.update({ where: { id: plot.id }, data: { wateredAt: now } });
      } else if (body.tool === 'hoe') {
        const state = calculatePlot(plot, now.getTime());
        if (plot.crop && state.stage !== 'wilted') throw new Error('INVALID:A enxada só limpa uma parcela vazia ou uma planta murcha.');
        await tx.farmPlot.update({ where: { id: plot.id }, data: { crop: null, plantedAt: null, wateredAt: null, pestClearedAt: null, soilReady: true, hoeClearedAt: now } });
      } else {
        const state = calculatePlot(plot, now.getTime());
        if (!state.pest) throw new Error('INVALID:Essa parcela não está com pragas.');
        const item = await tx.inventoryItem.updateMany({ where: { userId: user.id, itemKey: 'pesticide', quantity: { gte: 1 } }, data: { quantity: { decrement: 1 } } });
        if (!item.count) throw new Error('INVALID:Você precisa de pesticida natural.');
        await tx.farmPlot.update({ where: { id: plot.id }, data: { pestClearedAt: now } });
      }
    });
    await logAction(user.id, body.tool, { plotId: body.plotId });
    return NextResponse.json(await farmSnapshot(user.id));
  } catch (error) { return errorResponse(error); }
}
