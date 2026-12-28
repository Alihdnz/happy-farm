import { NextResponse } from 'next/server';
import { errorResponse, requireUser } from '@/lib/http';
import { prisma } from '@/lib/prisma';
import { farmSnapshot, logAction } from '@/lib/farm';

export const runtime = 'nodejs';
export async function POST() {
  try {
    const user = await requireUser(); const now = new Date(); const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
    const mission = await prisma.$transaction(async (tx) => {
      const prior = await tx.user.findUniqueOrThrow({ where: { id: user.id }, select: { missionClaimAt: true } });
      if (prior.missionClaimAt && prior.missionClaimAt >= start) throw new Error('INVALID:A missão de hoje já foi concluída.');
      const harvests = await tx.farmActionLog.count({ where: { userId: user.id, action: 'harvest', createdAt: { gte: start } } });
      if (harvests < 3) throw new Error('INVALID:Colha 3 parcelas hoje para concluir a missão.');
      const claim = await tx.user.updateMany({ where: { id: user.id, OR: [{ missionClaimAt: null }, { missionClaimAt: { lt: start } }] }, data: { missionClaimAt: now, coins: { increment: 75 }, xp: { increment: 20 } } });
      if (!claim.count) throw new Error('INVALID:A missão de hoje já foi concluída.');
      return { coins: 75, xp: 20 };
    });
    await logAction(user.id, 'mission_claim', mission);
    return NextResponse.json(await farmSnapshot(user.id));
  } catch (error) { return errorResponse(error); }
}
