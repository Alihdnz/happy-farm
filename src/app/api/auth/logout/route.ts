import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { deleteSession, SESSION_COOKIE } from '@/lib/auth';
import { errorResponse } from '@/lib/http';

export const runtime = 'nodejs';
export async function POST() {
  try { const token = (await cookies()).get(SESSION_COOKIE)?.value; await deleteSession(token); return NextResponse.json({ ok: true }); }
  catch (error) { return errorResponse(error); }
}
