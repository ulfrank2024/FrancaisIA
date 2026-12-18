import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs/server';
import { z } from 'zod';

const PROGRESS_URL  = process.env.PROGRESS_SERVICE_URL ?? 'https://progress-service-ulrich-lontsis-projects.vercel.app';
const INTERNAL_KEY  = (process.env.INTERNAL_SECRET ?? '').trim();
const ADMIN_USER_ID = process.env.ADMIN_USER_ID ?? '';

export async function POST(req: NextRequest) {
  const { userId } = await auth();
  if (!userId || userId !== ADMIN_USER_ID) return NextResponse.json({ error: 'Accès refusé' }, { status: 403 });

  const schema = z.object({ ambassadorId: z.string(), note: z.string().optional() });
  const body   = await req.json();
  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.errors[0].message }, { status: 400 });

  const { ambassadorId, note } = parsed.data;
  const r = await fetch(`${PROGRESS_URL}/ambassadors/commissions/pay-all/${ambassadorId}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-internal-key': INTERNAL_KEY },
    body: JSON.stringify({ note }),
  });
  const d = await r.json();
  return NextResponse.json(d, { status: r.status });
}
