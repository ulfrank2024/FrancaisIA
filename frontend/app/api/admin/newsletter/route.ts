import { NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs/server';
import { listNewsletterSubscribers } from '../../../../lib/brevo-newsletter';

export const dynamic = 'force-dynamic';

const ADMIN_USER_ID = (process.env.ADMIN_USER_ID ?? '').trim();

// GET /api/admin/newsletter — abonnés à l'infolettre (liste Brevo), plus récents d'abord
export async function GET() {
  const { userId } = await auth();
  if (!userId || userId !== ADMIN_USER_ID) {
    return NextResponse.json({ error: 'Accès refusé' }, { status: 403 });
  }
  try {
    return NextResponse.json(await listNewsletterSubscribers());
  } catch (err) {
    console.error('[Admin newsletter]', err);
    return NextResponse.json({ error: 'Impossible de lire la liste Brevo' }, { status: 502 });
  }
}
