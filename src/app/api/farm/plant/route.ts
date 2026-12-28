import { NextResponse } from 'next/server';
import { z } from 'zod';
import { cropSpec, farmSnapshot, logAction } from '@/lib/farm';
import { errorResponse, requireUser } from '@/lib/http';
import { prisma } from '@/lib/prisma';
import { seedKey } from '@/game/catalog';

export const runtime = 'nodejs';
const schema = z.object({ plotId: z.string().min(1), crop: z.string() });
export async function POST(request: Request) {
  try {
    const user = await requireUser(); const body = schema.parse(await request.json()); const crop = cropSpec(body.crop);
    if (!crop) throw new Error('INVALID:Cultura desconhecida.');
    const result = await prisma.$transaction(async (tx) => {
      const plot = await tx.farmPlot.findFirst({ where: { id: body.plotId, userId: user.id } });
      if (!plot) throw new Error('INVALID:Parcela não encontrada.');
      if (plot.crop || !plot.soilReady) throw new Error('INVALID:Limpe a parcela com a enxada antes de plantar.');
      const seed = await tx.inventoryItem.updateMany({ where: { userId: user.id, itemKey: seedKey(crop.key), quantity: { gte: 1 } }, data: { quantity: { decrement: 1 } } });
      if (!seed.count) throw new Error('INVALID:Você não tem essa semente.');
      const now = new Date();
      const planted = await tx.farmPlot.updateMany({ where: { id: plot.id, userId: user.id, crop: null, soilReady: true }, data: { crop: crop.key, plantedAt: now, wateredAt: now, pestClearedAt: null, soilReady: true } });
      if (!planted.count) throw new Error('INVALID:Essa parcela mudou. Atualize a fazenda e tente novamente.');
      return plot.id;
    });
    await logAction(user.id, 'plant', { plotId: result, crop: body.crop });
    return NextResponse.json(await farmSnapshot(user.id));
  } catch (error) { return errorResponse(error); }
}
