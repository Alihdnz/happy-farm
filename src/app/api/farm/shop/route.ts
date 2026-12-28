import { NextResponse } from 'next/server';
import { z } from 'zod';
import { shopItems, type ShopItemKey } from '@/game/catalog';
import { farmSnapshot, logAction } from '@/lib/farm';
import { errorResponse, requireUser } from '@/lib/http';
import { prisma } from '@/lib/prisma';

export const runtime = 'nodejs';
const schema = z.object({ itemKey: z.string(), quantity: z.number().int().min(1).max(50).default(1) });
export async function POST(request: Request) {
  try {
    const user = await requireUser(); const body = schema.parse(await request.json());
    const item = shopItems[body.itemKey as ShopItemKey];
    if (!item) throw new Error('INVALID:Produto não encontrado.');
    if (item.category === 'animal' && body.quantity !== 1) throw new Error('INVALID:Compre um animal por vez.');
    const total = item.price * body.quantity;
    await prisma.$transaction(async (tx) => {
      const payment = await tx.user.updateMany({ where: { id: user.id, coins: { gte: total } }, data: { coins: { decrement: total } } });
      if (!payment.count) throw new Error('INVALID:Moedas insuficientes.');
      if (item.category === 'animal' && 'animal' in item) {
        await tx.animalPen.upsert({ where: { userId_animal: { userId: user.id, animal: item.animal } }, update: { count: { increment: 1 } }, create: { userId: user.id, animal: item.animal, count: 1 } });
      } else {
        await tx.inventoryItem.upsert({ where: { userId_itemKey: { userId: user.id, itemKey: body.itemKey } }, update: { quantity: { increment: body.quantity } }, create: { userId: user.id, itemKey: body.itemKey, quantity: body.quantity } });
      }
    });
    await logAction(user.id, 'shop', { itemKey: body.itemKey, quantity: body.quantity, total });
    return NextResponse.json(await farmSnapshot(user.id));
  } catch (error) { return errorResponse(error); }
}
