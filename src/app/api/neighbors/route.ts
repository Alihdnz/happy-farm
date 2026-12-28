import { NextResponse } from 'next/server';
import { errorResponse, requireUser } from '@/lib/http';
import { prisma } from '@/lib/prisma';

export const runtime = 'nodejs';
export async function GET() {
  try { const user = await requireUser(); const neighbors = await prisma.neighborFarm.findMany({ where: { userId: user.id }, orderBy: { createdAt: 'asc' }, select: { id: true, name: true, level: true, lastHelpAt: true, lastStealAt: true } }); return NextResponse.json({ neighbors }); }
  catch (error) { return errorResponse(error); }
}
