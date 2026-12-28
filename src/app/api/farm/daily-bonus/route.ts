import { NextResponse } from 'next/server';
import { errorResponse, requireUser } from '@/lib/http';
import { prisma } from '@/lib/prisma';
import { farmSnapshot, logAction } from '@/lib/farm';

export const runtime = 'nodejs';
export async function POST() {
  try {
    const user = await requireUser(); const now = new Date(); const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
    await prisma.$transaction(async (tx) => {
      const claim = await tx.user.updateMany({ where: { id: user.id, OR: [{ dailyClaimAt: null }, { dailyClaimAt: { lt: start } }] }, data: { dailyClaimAt: now, coins: { increment: 100 }, xp: { increment: 10 } } });
      if (!claim.count) throw new Error('INVALID:O bônus de hoje já foi resgatado.');
    });
    await logAction(user.id, 'daily_bonus', { coins: 100 });
    return NextResponse.json(await farmSnapshot(user.id));
  } catch (error) { return errorResponse(error); }
}
