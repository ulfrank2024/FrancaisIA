import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs/server';
import { z } from 'zod';

const PROGRESS_URL = process.env.PROGRESS_SERVICE_URL ?? 'https://progress-service-ulrich-lontsis-projects.vercel.app';
const INTERNAL_KEY = (process.env.INTERNAL_SECRET ?? '').trim();
const ADMIN_USER_ID = process.env.ADMIN_USER_ID ?? '';

async function assertAdmin() {
  const { userId } = await auth();
  if (!userId || userId !== ADMIN_USER_ID) throw new Error('forbidden');
}

function proxyHeaders() {
  return { 'Content-Type': 'application/json', 'x-internal-key': INTERNAL_KEY };
}

// GET — liste tous les ambassadeurs
export async function GET() {
  try { await assertAdmin(); } catch { return NextResponse.json({ error: 'Accès refusé' }, { status: 403 }); }

  const r = await fetch(`${PROGRESS_URL}/ambassadors`, { headers: proxyHeaders() });
  const d = await r.json();
  return NextResponse.json(d, { status: r.status });
}

// POST — créer un ambassadeur
export async function POST(req: NextRequest) {
  try { await assertAdmin(); } catch { return NextResponse.json({ error: 'Accès refusé' }, { status: 403 }); }

  const schema = z.object({
    userId:        z.string(),
    email:         z.string().email(),
    fullName:      z.string().min(2),
    commissionPct: z.number().min(1).max(100).default(30),
    paymentInfo:   z.string().optional(),
    code:          z.string().optional(),
  });

  const body   = await req.json();
  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.errors[0].message }, { status: 400 });

  const r = await fetch(`${PROGRESS_URL}/ambassadors`, {
    method: 'POST', headers: proxyHeaders(), body: JSON.stringify(parsed.data),
  });
  const d = await r.json();
  return NextResponse.json(d, { status: r.status });
}

// PATCH — modifier un ambassadeur
export async function PATCH(req: NextRequest) {
  try { await assertAdmin(); } catch { return NextResponse.json({ error: 'Accès refusé' }, { status: 403 }); }

  const schema = z.object({
    id:            z.string(),
    commissionPct: z.number().min(1).max(100).optional(),
    status:        z.enum(['active', 'paused', 'inactive']).optional(),
    paymentInfo:   z.string().optional(),
  });

  const body   = await req.json();
  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.errors[0].message }, { status: 400 });

  const { id, ...patch } = parsed.data;
  const r = await fetch(`${PROGRESS_URL}/ambassadors/${id}`, {
    method: 'PATCH', headers: proxyHeaders(), body: JSON.stringify(patch),
  });
  const d = await r.json();
  return NextResponse.json(d, { status: r.status });
}
