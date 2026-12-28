import { NextResponse } from 'next/server';
import { z } from 'zod';
import { animals, crops, type CropKey } from '@/game/catalog';
import { calculatePlot, calculateProduction } from '@/game/engine';
import { farmSnapshot, logAction } from '@/lib/farm';
import { errorResponse, requireUser } from '@/lib/http';
import { prisma } from '@/lib/prisma';

export const runtime = 'nodejs';
const schema = z.object({ plotId: z.string().optional(), penId: z.string().optional() }).refine((v) => Boolean(v.plotId) !== Boolean(v.penId), 'Escolha uma parcela ou um cercado.');
export async function POST(request: Request) {
  try {
    const user = await requireUser(); const body = schema.parse(await request.json());
    if (body.plotId) {
      await prisma.$transaction(async (tx) => {
        const plot = await tx.farmPlot.findFirst({ where: { id: body.plotId, userId: user.id } });
        if (!plot?.crop) throw new Error('INVALID:Essa parcela está vazia.');
        const state = calculatePlot(plot);
        if (state.stage !== 'ready' || state.pest) throw new Error(state.pest ? 'INVALID:Remova as pragas antes de colher.' : 'INVALID:Ainda não está pronta para colher.');
        const crop = crops[plot.crop as CropKey];
        if (!crop) throw new Error('INVALID:Cultura inválida.');
        const cleared = await tx.farmPlot.updateMany({ where: { id: plot.id, userId: user.id, crop: plot.crop, plantedAt: plot.plantedAt }, data: { crop: null, plantedAt: null, wateredAt: null, pestClearedAt: null, soilReady: false } });
        if (!cleared.count) throw new Error('INVALID:Essa parcela mudou. Atualize a fazenda e tente novamente.');
        await tx.inventoryItem.upsert({ where: { userId_itemKey: { userId: user.id, itemKey: crop.key } }, update: { quantity: { increment: crop.yield } }, create: { userId: user.id, itemKey: crop.key, quantity: crop.yield } });
        await tx.user.update({ where: { id: user.id }, data: { xp: { increment: crop.harvestXp } } });
      });
      await logAction(user.id, 'harvest', { plotId: body.plotId });
    } else {
      await prisma.$transaction(async (tx) => {
        const pen = await tx.animalPen.findFirst({ where: { id: body.penId, userId: user.id } });
        if (!pen || !pen.count) throw new Error('INVALID:O cercado está vazio.');
        const spec = animals[pen.animal as keyof typeof animals];
        if (!spec) throw new Error('INVALID:Animal inválido.');
        const amount = calculateProduction(pen.lastProducedAt, spec.productionMs, pen.count);
        if (!amount) throw new Error('INVALID:A produção ainda está acontecendo.');
        const cycles = Math.floor(amount / pen.count);
        const collected = await tx.animalPen.updateMany({ where: { id: pen.id, userId: user.id, lastProducedAt: pen.lastProducedAt }, data: { lastProducedAt: new Date(pen.lastProducedAt.getTime() + cycles * spec.productionMs) } });
        if (!collected.count) throw new Error('INVALID:A produção mudou. Atualize o cercado e tente novamente.');
        await tx.inventoryItem.upsert({ where: { userId_itemKey: { userId: user.id, itemKey: spec.product } }, update: { quantity: { increment: amount } }, create: { userId: user.id, itemKey: spec.product, quantity: amount } });
        await tx.user.update({ where: { id: user.id }, data: { xp: { increment: spec.xp } } });
      });
      await logAction(user.id, 'animal_production', { penId: body.penId });
    }
    return NextResponse.json(await farmSnapshot(user.id));
  } catch (error) { return errorResponse(error); }
}
