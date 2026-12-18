import { NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs/server';
import Stripe from 'stripe';

export const dynamic = 'force-dynamic';

const ADMIN_USER_ID = process.env.ADMIN_USER_ID ?? '';

// GET /api/admin/revenue — argent réellement encaissé dans Stripe (remboursements déduits)
export async function GET() {
  const { userId } = await auth();
  if (!userId || userId !== ADMIN_USER_ID) {
    return NextResponse.json({ error: 'Accès refusé' }, { status: 403 });
  }

  const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, { apiVersion: '2026-05-27.dahlia' });

  const now        = new Date();
  const monthStart = Math.floor(new Date(now.getFullYear(), now.getMonth(), 1).getTime() / 1000);

  let total = 0, month = 0, count = 0;
  let currency = 'cad';
  for await (const charge of stripe.charges.list({ limit: 100 })) {
    if (!charge.paid || charge.status !== 'succeeded') continue;
    const net = charge.amount - charge.amount_refunded;
    if (net <= 0) continue;
    total += net;
    count += 1;
    currency = charge.currency;
    if (charge.created >= monthStart) month += net;
  }

  return NextResponse.json({
    total:    total / 100,
    month:    month / 100,
    payments: count,
    currency,
  });
}
