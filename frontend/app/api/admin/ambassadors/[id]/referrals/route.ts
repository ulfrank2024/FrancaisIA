import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs/server';

const PROGRESS_URL  = process.env.PROGRESS_SERVICE_URL ?? 'https://progress-service-ulrich-lontsis-projects.vercel.app';
const INTERNAL_KEY  = (process.env.INTERNAL_SECRET ?? '').trim();
const ADMIN_USER_ID = process.env.ADMIN_USER_ID ?? '';

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { userId } = await auth();
  if (!userId || userId !== ADMIN_USER_ID) {
    return NextResponse.json({ error: 'Accès refusé' }, { status: 403 });
  }
  const { id } = await params;
  const r = await fetch(`${PROGRESS_URL}/ambassadors/${id}/referrals`, {
    headers: { 'x-internal-key': INTERNAL_KEY },
  });
  const d = await r.json();
  return NextResponse.json(d, { status: r.status });
}
