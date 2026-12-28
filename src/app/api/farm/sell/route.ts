import { NextResponse } from 'next/server';
import { z } from 'zod';
import { animals, crops, type CropKey } from '@/game/catalog';
import { errorResponse, requireUser } from '@/lib/http';
import { prisma } from '@/lib/prisma';
import { farmSnapshot, logAction } from '@/lib/farm';

export const runtime = 'nodejs';
const schema = z.object({ itemKey: z.string().optional(), quantity: z.number().int().positive().max(10000).optional() }).optional();
const productPrices: Record<string, number> = Object.fromEntries(Object.values(animals).map((animal) => [animal.product, animal.sellPrice]));
function priceFor(key: string) { return crops[key as CropKey]?.sellPrice ?? productPrices[key] ?? 0; }
export async function POST(request: Request) {
  try {
    const user = await requireUser(); const body = schema.parse(await request.json().catch(() => ({})));
    const result = await prisma.$transaction(async (tx) => {
      const items = await tx.inventoryItem.findMany({ where: { userId: user.id, ...(body?.itemKey ? { itemKey: body.itemKey } : {}), quantity: { gt: 0 } } });
      let coins = 0; const sold: Array<{ itemKey: string; quantity: number }> = [];
      for (const item of items) {
        const unitPrice = priceFor(item.itemKey);
        if (!unitPrice) continue;
        const quantity = Math.min(item.quantity, body?.quantity ?? item.quantity);
        if (quantity < 1) continue;
        const updated = await tx.inventoryItem.updateMany({ where: { id: item.id, quantity: { gte: quantity } }, data: { quantity: { decrement: quantity } } });
        if (!updated.count) throw new Error('INVALID:Estoque mudou. Tente novamente.');
        coins += quantity * unitPrice; sold.push({ itemKey: item.itemKey, quantity });
        if (body?.quantity !== undefined) break;
      }
      if (!coins) throw new Error('INVALID:Não há produtos para vender.');
      await tx.user.update({ where: { id: user.id }, data: { coins: { increment: coins }, xp: { increment: Math.max(1, Math.floor(coins / 20)) } } });
      return { coins, sold };
    });
    await logAction(user.id, 'sell', result);
    return NextResponse.json({ ...(await farmSnapshot(user.id)), sale: result });
  } catch (error) { return errorResponse(error); }
}
