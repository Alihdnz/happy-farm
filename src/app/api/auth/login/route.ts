import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createSession, verifyPassword } from '@/lib/auth';
import { errorResponse } from '@/lib/http';
import { prisma } from '@/lib/prisma';

export const runtime = 'nodejs';
const schema = z.object({ email: z.string().trim().email().transform((v) => v.toLowerCase()), password: z.string().min(1).max(128) });
export async function POST(request: Request) {
  try {
    const body = schema.parse(await request.json());
    const user = await prisma.user.findUnique({ where: { email: body.email } });
    if (!user || !verifyPassword(body.password, user.passwordHash)) return NextResponse.json({ error: 'E-mail ou senha incorretos.' }, { status: 401 });
    await createSession(user.id);
    return NextResponse.json({ user: { id: user.id, name: user.name, coins: user.coins } });
  } catch (error) { return errorResponse(error); }
}
