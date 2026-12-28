import { NextResponse } from 'next/server';
import { farmSnapshot } from '@/lib/farm';
import { errorResponse, requireUser } from '@/lib/http';

export const runtime = 'nodejs';
export async function GET() {
  try { const user = await requireUser(); return NextResponse.json(await farmSnapshot(user.id)); }
  catch (error) { return errorResponse(error); }
}
