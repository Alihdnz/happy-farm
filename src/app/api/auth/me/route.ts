import { NextResponse } from 'next/server';
import { currentUser } from '@/lib/auth';
import { errorResponse } from '@/lib/http';

export const runtime = 'nodejs';
export async function GET() {
  try { const user = await currentUser(); return NextResponse.json({ user: user ? { id: user.id, name: user.name, coins: user.coins } : null }); }
  catch (error) { return errorResponse(error); }
}
