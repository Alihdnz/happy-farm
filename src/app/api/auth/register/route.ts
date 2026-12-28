import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createSession, hashPassword } from '@/lib/auth';
import { errorResponse } from '@/lib/http';
import { initializeFarm } from '@/lib/new-farm';
import { prisma } from '@/lib/prisma';

export const runtime = 'nodejs';
const schema = z.object({
  name: z.string().trim().min(2).max(32),
  email: z.string().trim().email().max(160).transform((v) => v.toLowerCase()),
  password: z.string().min(8).max(128),
});

export async function POST(request: Request) {
  try {
    const body = schema.parse(await request.json());
    const user = await prisma.user.create({
      data: {
        name: body.name,
        email: body.email,
        passwordHash: hashPassword(body.password),
        coins: 0,
        xp: 0,
        popularity: 0,
      },
    });
    await initializeFarm(user.id);
    await createSession(user.id);
    return NextResponse.json({ user: { id: user.id, name: user.name, coins: user.coins } }, { status: 201 });
  } catch (error) {
    return errorResponse(error);
  }
}
