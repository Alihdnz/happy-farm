import { NextResponse } from 'next/server';
import { z } from 'zod';
import { errorResponse, requireUser } from '@/lib/http';
import { prisma } from '@/lib/prisma';
import { farmSnapshot, logAction } from '@/lib/farm';

export const runtime = 'nodejs';
const schema = z.object({ action: z.enum(['help', 'steal']) });
export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireUser(); const { id } = await context.params; const body = schema.parse(await request.json()); const now = new Date();
    const reward = await prisma.$transaction(async (tx) => {
      const neighbor = await tx.neighborFarm.findFirst({ where: { id, userId: user.id } });
      if (!neighbor) throw new Error('INVALID:Vizinhança não encontrada.');
      const previous = body.action === 'help' ? neighbor.lastHelpAt : neighbor.lastStealAt;
      if (previous && now.getTime() - previous.getTime() < 24 * 60 * 60_000) throw new Error('INVALID:Você já fez essa visita hoje.');
      if (body.action === 'help') {
        const visit = await tx.neighborFarm.updateMany({ where: { id, userId: user.id, lastHelpAt: previous }, data: { lastHelpAt: now } });
        if (!visit.count) throw new Error('INVALID:Você já fez essa visita hoje.');
        await tx.user.update({ where: { id: user.id }, data: { popularity: { increment: 1 }, xp: { increment: 5 } } });
        return { message: `Você ajudou ${neighbor.name}. A vizinhança ficou mais feliz!`, itemKey: null as string | null };
      }
      const visit = await tx.neighborFarm.updateMany({ where: { id, userId: user.id, lastStealAt: previous }, data: { lastStealAt: now } });
      if (!visit.count) throw new Error('INVALID:Você já fez essa visita hoje.');
      const itemKey = neighbor.level % 2 ? 'egg' : 'turnip';
      await tx.inventoryItem.upsert({ where: { userId_itemKey: { userId: user.id, itemKey } }, update: { quantity: { increment: 1 } }, create: { userId: user.id, itemKey, quantity: 1 } });
      return { message: `Você encontrou ${itemKey === 'egg' ? 'um ovo' : 'um nabo'} na visita a ${neighbor.name}.`, itemKey };
    });
    await logAction(user.id, `neighbor_${body.action}`, { neighborId: id, itemKey: reward.itemKey });
    return NextResponse.json({ ...(await farmSnapshot(user.id)), message: reward.message });
  } catch (error) { return errorResponse(error); }
}
