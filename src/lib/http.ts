import { NextResponse } from 'next/server';
import { ZodError } from 'zod';

export function errorResponse(error: unknown) {
  if (error instanceof ZodError) return NextResponse.json({ error: error.issues[0]?.message ?? 'Dados inválidos.' }, { status: 400 });
  console.error(error);
  const message = error instanceof Error ? error.message : 'Não foi possível concluir a ação.';
  const status = message === 'AUTH_REQUIRED' ? 401 : message.startsWith('INVALID:') ? 400 : 409;
  return NextResponse.json({ error: message.replace(/^INVALID:/, '') }, { status });
}
export async function requireUser() {
  const { currentUser } = await import('./auth');
  const user = await currentUser();
  if (!user) throw new Error('AUTH_REQUIRED');
  return user;
}
