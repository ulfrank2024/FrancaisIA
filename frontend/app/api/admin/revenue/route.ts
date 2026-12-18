import { NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs/server';
import Stripe from 'stripe';

export const dynamic = 'force-dynamic';

const ADMIN_USER_ID = (process.env.ADMIN_USER_ID ?? '').trim();

const cad = (amounts: { amount: number; currency: string }[]) =>
  amounts.filter(a => a.currency === 'cad').reduce((s, a) => s + a.amount, 0) / 100;

// GET /api/admin/revenue — l'argent réel côté Stripe :
// encaissé (brut), frais Stripe, solde encore chez Stripe, déjà viré sur le compte bancaire.
export async function GET() {
  const { userId } = await auth();
  if (!userId || userId !== ADMIN_USER_ID) {
    return NextResponse.json({ error: 'Accès refusé' }, { status: 403 });
  }

  try {
    // .trim() : la variable Vercel contient un retour à la ligne final
    const stripe = new Stripe((process.env.STRIPE_SECRET_KEY ?? '').trim(), { apiVersion: '2026-05-27.dahlia' });

    const now        = new Date();
    const monthStart = Math.floor(new Date(now.getFullYear(), now.getMonth(), 1).getTime() / 1000);

    // Encaissements (remboursements déduits)
    let gross = 0, month = 0, payments = 0;
    for await (const charge of stripe.charges.list({ limit: 100 })) {
      if (!charge.paid || charge.status !== 'succeeded') continue;
      const net = charge.amount - charge.amount_refunded;
      if (net <= 0) continue;
      gross += net;
      payments += 1;
      if (charge.created >= monthStart) month += net;
    }

    // Frais Stripe (sur toutes les transactions du solde)
    let fees = 0;
    for await (const tx of stripe.balanceTransactions.list({ limit: 100 })) fees += tx.fee;

    // Ce qui est encore chez Stripe
    const balance = await stripe.balance.retrieve();

    // Ce qui a déjà été viré vers le compte bancaire
    let paidOut = 0, lastPayout: number | null = null;
    for await (const p of stripe.payouts.list({ limit: 100 })) {
      if (p.status !== 'paid') continue;
      paidOut += p.amount;
      if (!lastPayout || p.arrival_date > lastPayout) lastPayout = p.arrival_date;
    }

    return NextResponse.json({
      gross:      gross / 100,
      month:      month / 100,
      payments,
      fees:       fees / 100,
      net:        (gross - fees) / 100,
      available:  cad(balance.available),
      pending:    cad(balance.pending),
      paidOut:    paidOut / 100,
      lastPayout: lastPayout ? new Date(lastPayout * 1000).toISOString() : null,
    });
  } catch (err) {
    console.error('[admin/revenue]', err);
    return NextResponse.json({ error: 'Impossible de lire les données Stripe' }, { status: 502 });
  }
}
