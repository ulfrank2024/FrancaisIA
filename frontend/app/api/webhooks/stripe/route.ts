import { NextRequest, NextResponse } from 'next/server';
import Stripe from 'stripe';
import { clerkClient } from '@clerk/nextjs/server';
import { sendBrevo } from '../../../../lib/email';

const PLAN_LABELS: Record<string, string> = { bronze: 'Découverte (7 jours)', silver: 'Mensuel', gold: 'Pack 3 mois' };
const PLAN_EMOJI: Record<string, string>  = { bronze: '🥉', silver: '🥈', gold: '🥇' };

const PLAN_DURATION: Record<string, number> = {
  bronze: 7,    // Découverte : 7 jours, paiement unique
  silver: 30,   // Mensuel
  gold:   90,   // Pack 3 mois
};

const PRICE_TO_PLAN: Record<string, string> = {};

// Plan d'un prix Stripe : variables d'environnement, sinon metadata.plan du prix
// (couvre les anciens prix encore utilisés par des abonnements en cours).
async function planForPrice(stripe: Stripe, priceId: string): Promise<string | null> {
  if (!priceId) return null;
  if (PRICE_TO_PLAN[priceId]) return PRICE_TO_PLAN[priceId];
  try {
    const price = await stripe.prices.retrieve(priceId);
    const plan = price.metadata?.plan;
    if (plan && PLAN_DURATION[plan]) { PRICE_TO_PLAN[priceId] = plan; return plan; }
  } catch (err) { console.error('[Stripe] Prix introuvable', priceId, err); }
  return null;
}

// Fin de période réelle d'un abonnement Stripe (null si indisponible)
async function subscriptionPeriodEnd(stripe: Stripe, subId: string | null | undefined): Promise<Date | null> {
  if (!subId) return null;
  try {
    const sub = await stripe.subscriptions.retrieve(subId);
    const raw = ((sub.items?.data?.[0] as unknown as Record<string, unknown>)?.current_period_end
      ?? (sub as unknown as Record<string, unknown>).current_period_end) as number | undefined;
    return raw ? new Date(raw * 1000) : null;
  } catch { return null; }
}

export const dynamic = 'force-dynamic';

const PROGRESS_URL  = process.env.PROGRESS_SERVICE_URL ?? 'https://progress-service-ulrich-lontsis-projects.vercel.app';
const INTERNAL_KEY  = (process.env.INTERNAL_SECRET ?? '').trim();

async function syncProgressDB(opts: {
  userId: string; email: string; plan: string;
  status?: 'active' | 'cancelled' | 'expired'; expiresAt?: string;
  stripeCustomerId?: string; stripeSessionId?: string;
}) {
  await fetch(`${PROGRESS_URL}/internal/subscription`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-internal-key': INTERNAL_KEY },
    body: JSON.stringify(opts),
  }).catch(err => console.error('[Stripe] Erreur sync DB:', err));
}

// Données d'abonnement dans publicMetadata : lisible par le client, modifiable
// uniquement côté serveur (unsafeMetadata, lui, est modifiable par l'utilisateur).
async function patchClerk(clerkUserId: string, patch: Record<string, unknown>) {
  const client = await clerkClient();
  await client.users.updateUserMetadata(clerkUserId, { publicMetadata: patch });
}

type ClerkUser = Awaited<ReturnType<Awaited<ReturnType<typeof clerkClient>>['users']['getUser']>>;

async function findUserByEmail(email: string | null | undefined): Promise<ClerkUser | null> {
  if (!email) return null;
  const client = await clerkClient();
  const { data } = await client.users.getUserList({ emailAddress: [email.toLowerCase()], limit: 1 });
  return data[0] ?? null;
}

// Retrouve le compte d'un client Stripe : d'abord par stripeCustomerId (publicMetadata,
// toutes les pages), sinon par l'e-mail du client Stripe.
async function findUserByCustomer(stripe: Stripe, customerId: string): Promise<ClerkUser | null> {
  const client = await clerkClient();
  for (let offset = 0; ; offset += 100) {
    const { data } = await client.users.getUserList({ limit: 100, offset });
    const hit = data.find(u => (u.publicMetadata as Record<string, unknown>)?.stripeCustomerId === customerId);
    if (hit) return hit;
    if (data.length < 100) break;
  }
  const customer = await stripe.customers.retrieve(customerId);
  if (customer.deleted) return null;
  const user = await findUserByEmail(customer.email);
  if (user) await patchClerk(user.id, { stripeCustomerId: customerId });
  return user;
}

async function alertUnmatchedPayment(opts: { email?: string | null; plan: string; sessionId: string; amount?: number | null }) {
  console.error(`[Stripe] Paiement sans compte associé : ${opts.email ?? '—'} (${opts.plan}, ${opts.sessionId})`);
  await sendBrevo({
    to:      process.env.ADMIN_EMAIL ?? '',
    subject: `⚠️ Paiement reçu SANS compte associé — ${opts.email ?? 'e-mail inconnu'}`,
    html: `
      <h2 style="color:#dc2626;margin:0 0 12px">⚠️ Paiement à activer à la main</h2>
      <p style="color:#374151;line-height:1.6;margin:0 0 16px">
        Un paiement a été reçu mais aucun compte RéussirTCF ne correspond à l'e-mail du client.
        Le plan n'a donc pas été activé. Dès que la personne crée son compte, attribue-lui le plan
        depuis l'admin (Abonnements → Ajouter / modifier).
      </p>
      <table style="width:100%;border-collapse:collapse">
        <tr><td style="padding:8px 12px;border:1px solid #e5e7eb;font-weight:700">E-mail</td><td style="padding:8px 12px;border:1px solid #e5e7eb">${opts.email ?? '—'}</td></tr>
        <tr><td style="padding:8px 12px;border:1px solid #e5e7eb;font-weight:700">Plan</td><td style="padding:8px 12px;border:1px solid #e5e7eb">${PLAN_LABELS[opts.plan] ?? opts.plan}</td></tr>
        <tr><td style="padding:8px 12px;border:1px solid #e5e7eb;font-weight:700">Montant</td><td style="padding:8px 12px;border:1px solid #e5e7eb">${opts.amount != null ? (opts.amount / 100).toFixed(2) + ' $' : '—'}</td></tr>
        <tr><td style="padding:8px 12px;border:1px solid #e5e7eb;font-weight:700">Session Stripe</td><td style="padding:8px 12px;border:1px solid #e5e7eb;font-family:monospace;font-size:12px">${opts.sessionId}</td></tr>
      </table>
    `,
  }).catch(err => console.error('[Brevo] Alerte paiement sans compte:', err));
}

export async function POST(req: NextRequest) {
  const stripe = new Stripe((process.env.STRIPE_SECRET_KEY ?? '').trim(), { apiVersion: '2026-05-27.dahlia' });
  const webhookSecret = (process.env.STRIPE_WEBHOOK_SECRET ?? '').trim();

  PRICE_TO_PLAN[(process.env.STRIPE_PRICE_BRONZE ?? '').trim()] = 'bronze';
  PRICE_TO_PLAN[(process.env.STRIPE_PRICE_SILVER ?? '').trim()] = 'silver';
  PRICE_TO_PLAN[(process.env.STRIPE_PRICE_GOLD   ?? '').trim()] = 'gold';
  delete PRICE_TO_PLAN[''];

  const body = await req.text();
  const sig  = req.headers.get('stripe-signature');
  if (!sig) return NextResponse.json({ error: 'Signature manquante' }, { status: 400 });

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(body, sig, webhookSecret);
  } catch (err) {
    console.error('Webhook signature invalide:', err);
    return NextResponse.json({ error: 'Signature invalide' }, { status: 400 });
  }

  try {
    // ── Paiement initial (one-time ou première période d'abonnement) ──
    if (event.type === 'checkout.session.completed') {
      const session = event.data.object as Stripe.Checkout.Session;

      const lineItems = await stripe.checkout.sessions.listLineItems(session.id, { limit: 5 });
      const priceId   = lineItems.data[0]?.price?.id ?? '';
      const plan      = await planForPrice(stripe, priceId);
      if (!plan) { console.warn(`Price ID inconnu: ${priceId}`); return NextResponse.json({ received: true }); }

      // Lien de paiement ouvert sans être connecté : pas de client_reference_id.
      // On retrouve alors le compte par l'e-mail saisi dans Stripe.
      const clerkUserId = session.client_reference_id
        ?? (await findUserByEmail(session.customer_details?.email))?.id
        ?? null;
      if (!clerkUserId) {
        await alertUnmatchedPayment({ email: session.customer_details?.email, plan, sessionId: session.id, amount: session.amount_total });
        return NextResponse.json({ received: true });
      }

      const now = new Date();
      const subId = typeof session.subscription === 'string' ? session.subscription : session.subscription?.id;
      const expiresAt = (await subscriptionPeriodEnd(stripe, subId))
        ?? new Date(now.getTime() + (PLAN_DURATION[plan] ?? 30) * 86400_000);

      await patchClerk(clerkUserId, {
        plan,
        subscriptionStart:  now.toISOString(),
        subscriptionEnd:    expiresAt.toISOString(),
        subscriptionStatus: 'active',
        stripeCustomerId:   typeof session.customer === 'string' ? session.customer : undefined,
        stripeSessionId:    session.id,
      });
      console.log(`✅ Plan "${plan}" activé pour ${clerkUserId} — expire le ${expiresAt.toLocaleDateString('fr-CA')}`);

      syncProgressDB({
        userId:           clerkUserId,
        email:            session.customer_details?.email ?? '',
        plan,
        status:           'active',
        expiresAt:        expiresAt.toISOString(),
        stripeCustomerId: typeof session.customer === 'string' ? session.customer : undefined,
        stripeSessionId:  session.id,
      });

      // Commission ambassadeur si ce user a été parrainé
      if (session.customer_details?.email) {
        await fetch(`${PROGRESS_URL}/ambassadors/commission`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-internal-key': INTERNAL_KEY },
          body: JSON.stringify({
            referredEmail:   session.customer_details.email,
            plan,
            stripeSessionId: session.id,
            referredUserId:  clerkUserId,
            referredName:    session.customer_details.name ?? undefined,
            amountPaid:      typeof session.amount_total === 'number' ? session.amount_total / 100 : undefined,
          }),
        }).catch(err => console.error('[Ambassador] Erreur commission:', err));
      }

      const userEmail = session.customer_details?.email;
      const userName  = session.customer_details?.name ?? 'cher(e) apprenant(e)';
      const adminEmail = process.env.ADMIN_EMAIL ?? '';

      // Email de confirmation d'abonnement → utilisateur
      if (userEmail) {
        sendBrevo({
          to:      userEmail,
          subject: `${PLAN_EMOJI[plan] ?? '✅'} Ton abonnement ${PLAN_LABELS[plan] ?? plan} est activé !`,
          html: `
            <h2 style="color:#111827;margin:0 0 8px">${PLAN_EMOJI[plan] ?? '✅'} Abonnement ${PLAN_LABELS[plan] ?? plan} activé !</h2>
            <p style="color:#6b7280;margin:0 0 24px">Bonjour ${userName}, ton paiement a bien été reçu.</p>
            <table style="width:100%;border-collapse:collapse;margin-bottom:24px">
              <tr style="background:#f9fafb">
                <td style="padding:12px 16px;border:1px solid #e5e7eb;font-weight:700;width:40%">Plan</td>
                <td style="padding:12px 16px;border:1px solid #e5e7eb;font-weight:700;color:#dc2626">${PLAN_EMOJI[plan]} ${PLAN_LABELS[plan] ?? plan}</td>
              </tr>
              <tr>
                <td style="padding:12px 16px;border:1px solid #e5e7eb;font-weight:700">Activé le</td>
                <td style="padding:12px 16px;border:1px solid #e5e7eb">${now.toLocaleDateString('fr-CA')}</td>
              </tr>
              <tr style="background:#f9fafb">
                <td style="padding:12px 16px;border:1px solid #e5e7eb;font-weight:700">Expire le</td>
                <td style="padding:12px 16px;border:1px solid #e5e7eb">${expiresAt.toLocaleDateString('fr-CA')}</td>
              </tr>
            </table>
            <a href="https://reussir-tcf.ca/dashboard"
               style="display:inline-block;background:#dc2626;color:#ffffff;padding:14px 28px;border-radius:10px;text-decoration:none;font-weight:900;font-size:15px">
              Accéder à mon espace →
            </a>
            <p style="color:#9ca3af;font-size:12px;margin-top:24px">
              Problème avec ton paiement ? Écris-nous à <a href="mailto:support@reussir-tcf.ca" style="color:#dc2626">support@reussir-tcf.ca</a>
            </p>
          `,
        }).catch(err => console.error('[Brevo] Confirmation abonnement:', err));
      }

      // Notification admin → nouveau paiement
      sendBrevo({
        to:      adminEmail,
        subject: `💳 Nouveau paiement — ${PLAN_LABELS[plan] ?? plan} (${userEmail ?? clerkUserId})`,
        html: `
          <h2 style="color:#111827;margin:0 0 20px">💳 Nouveau paiement reçu</h2>
          <table style="width:100%;border-collapse:collapse;margin-bottom:20px">
            <tr style="background:#f9fafb">
              <td style="padding:10px 14px;border:1px solid #e5e7eb;font-weight:700;width:35%">Plan</td>
              <td style="padding:10px 14px;border:1px solid #e5e7eb;font-weight:700;color:#dc2626">${PLAN_EMOJI[plan]} ${PLAN_LABELS[plan] ?? plan}</td>
            </tr>
            <tr>
              <td style="padding:10px 14px;border:1px solid #e5e7eb;font-weight:700">Client</td>
              <td style="padding:10px 14px;border:1px solid #e5e7eb">${userName}</td>
            </tr>
            <tr style="background:#f9fafb">
              <td style="padding:10px 14px;border:1px solid #e5e7eb;font-weight:700">Email</td>
              <td style="padding:10px 14px;border:1px solid #e5e7eb">${userEmail ?? '—'}</td>
            </tr>
            <tr>
              <td style="padding:10px 14px;border:1px solid #e5e7eb;font-weight:700">Expire le</td>
              <td style="padding:10px 14px;border:1px solid #e5e7eb">${expiresAt.toLocaleDateString('fr-CA')}</td>
            </tr>
          </table>
          <a href="https://reussir-tcf.ca/admin/subscriptions"
             style="display:inline-block;background:#111827;color:#ffffff;padding:12px 24px;border-radius:8px;text-decoration:none;font-weight:700;font-size:13px">
            Voir dans l'admin →
          </a>
        `,
      }).catch(err => console.error('[Brevo] Notif admin paiement:', err));
    }

    // ── Renouvellement automatique (abonnements Silver/Gold récurrents) ──
    if (event.type === 'invoice.payment_succeeded') {
      const invoice = event.data.object as Stripe.Invoice;
      // Seulement pour les renouvellements (billing_reason = subscription_cycle)
      if ((invoice as { billing_reason?: string }).billing_reason !== 'subscription_cycle') return NextResponse.json({ received: true });

      const customerId = typeof invoice.customer === 'string' ? invoice.customer : null;
      if (!customerId) return NextResponse.json({ received: true });

      // Retrouve le Clerk user via stripeCustomerId
      // Depuis l'API 2025-03 (basil), le prix d'une ligne de facture est dans pricing.price_details
      const lineItem = invoice.lines?.data?.[0] as {
        price?: { id?: string };
        pricing?: { price_details?: { price?: string | { id?: string } } };
      } | undefined;
      const detailsPrice = lineItem?.pricing?.price_details?.price;
      const priceId = lineItem?.price?.id
        ?? (typeof detailsPrice === 'string' ? detailsPrice : detailsPrice?.id)
        ?? '';
      const plan    = await planForPrice(stripe, priceId);
      if (!plan) return NextResponse.json({ received: true });

      const user = await findUserByCustomer(stripe, customerId);
      if (!user) { console.warn(`User Clerk introuvable pour customer ${customerId}`); return NextResponse.json({ received: true }); }

      const now = new Date();
      const lineEnd = (lineItem as { period?: { end?: number } } | undefined)?.period?.end;
      const expiresAt = lineEnd ? new Date(lineEnd * 1000)
        : new Date(now.getTime() + (PLAN_DURATION[plan] ?? 30) * 86400_000);

      await patchClerk(user.id, {
        plan,
        subscriptionStart:  now.toISOString(),
        subscriptionEnd:    expiresAt.toISOString(),
        subscriptionStatus: 'active',
      });
      console.log(`🔄 Plan "${plan}" renouvelé pour ${user.id} — expire le ${expiresAt.toLocaleDateString('fr-CA')}`);
      syncProgressDB({ userId: user.id, email: user.emailAddresses[0]?.emailAddress ?? '', plan, status: 'active', expiresAt: expiresAt.toISOString(), stripeCustomerId: customerId });

      // Commission ambassadeur sur chaque renouvellement (clé d'idempotence = id de la facture)
      const primaryEmail = (user.emailAddresses.find(e => e.id === user.primaryEmailAddressId) ?? user.emailAddresses[0])?.emailAddress;
      if (primaryEmail && invoice.id) {
        await fetch(`${PROGRESS_URL}/ambassadors/commission`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-internal-key': INTERNAL_KEY },
          body: JSON.stringify({
            referredEmail:   primaryEmail,
            referredUserId:  user.id,
            plan,
            stripeSessionId: invoice.id,
            amountPaid:      typeof invoice.amount_paid === 'number' ? invoice.amount_paid / 100 : undefined,
            renewal:         true,
          }),
        }).catch(err => console.error('[Ambassador] Erreur commission renouvellement:', err));
      }

      // Email de renouvellement → utilisateur
      const renewalEmail = user.emailAddresses[0]?.emailAddress;
      const renewalName  = user.fullName ?? user.firstName ?? 'cher(e) apprenant(e)';
      if (renewalEmail) {
        sendBrevo({
          to:      renewalEmail,
          subject: `🔄 Ton abonnement ${PLAN_LABELS[plan] ?? plan} a été renouvelé`,
          html: `
            <h2 style="color:#111827;margin:0 0 8px">🔄 Renouvellement confirmé</h2>
            <p style="color:#6b7280;margin:0 0 24px">Bonjour ${renewalName}, ton abonnement <strong>${PLAN_LABELS[plan] ?? plan}</strong> a été renouvelé automatiquement.</p>
            <table style="width:100%;border-collapse:collapse;margin-bottom:24px">
              <tr style="background:#f9fafb">
                <td style="padding:12px 16px;border:1px solid #e5e7eb;font-weight:700;width:40%">Plan</td>
                <td style="padding:12px 16px;border:1px solid #e5e7eb;font-weight:700;color:#dc2626">${PLAN_EMOJI[plan]} ${PLAN_LABELS[plan] ?? plan}</td>
              </tr>
              <tr>
                <td style="padding:12px 16px;border:1px solid #e5e7eb;font-weight:700">Renouvelé le</td>
                <td style="padding:12px 16px;border:1px solid #e5e7eb">${now.toLocaleDateString('fr-CA')}</td>
              </tr>
              <tr style="background:#f9fafb">
                <td style="padding:12px 16px;border:1px solid #e5e7eb;font-weight:700">Valide jusqu'au</td>
                <td style="padding:12px 16px;border:1px solid #e5e7eb">${expiresAt.toLocaleDateString('fr-CA')}</td>
              </tr>
            </table>
            <a href="https://reussir-tcf.ca/dashboard"
               style="display:inline-block;background:#dc2626;color:#ffffff;padding:14px 28px;border-radius:10px;text-decoration:none;font-weight:900;font-size:15px">
              Continuer ma préparation →
            </a>
            <p style="color:#9ca3af;font-size:12px;margin-top:24px">
              Pour annuler ton abonnement, contacte-nous à <a href="mailto:support@reussir-tcf.ca" style="color:#dc2626">support@reussir-tcf.ca</a>
            </p>
          `,
        }).catch(err => console.error('[Brevo] Email renouvellement:', err));
      }
    }

    // ── Paiement échoué ──
    if (event.type === 'invoice.payment_failed') {
      const invoice = event.data.object as Stripe.Invoice;
      const customerId = typeof invoice.customer === 'string' ? invoice.customer : null;
      if (!customerId) return NextResponse.json({ received: true });

      const user = await findUserByCustomer(stripe, customerId);
      if (!user) return NextResponse.json({ received: true });

      await patchClerk(user.id, { subscriptionStatus: 'payment_failed' });
      console.warn(`⚠️ Paiement échoué pour ${user.id} (customer ${customerId})`);

      // Email paiement échoué → utilisateur
      const failedEmail = user.emailAddresses[0]?.emailAddress;
      const failedName  = user.fullName ?? user.firstName ?? 'cher(e) apprenant(e)';
      if (failedEmail) {
        sendBrevo({
          to:      failedEmail,
          subject: '⚠️ Problème avec ton paiement RéussirTCF',
          html: `
            <h2 style="color:#dc2626;margin:0 0 8px">⚠️ Paiement non abouti</h2>
            <p style="color:#6b7280;margin:0 0 20px;line-height:1.6">
              Bonjour ${failedName}, nous n'avons pas pu débiter ton moyen de paiement pour renouveler ton abonnement RéussirTCF.
            </p>
            <div style="background:#fef2f2;border-left:4px solid #dc2626;padding:16px 20px;border-radius:0 8px 8px 0;margin-bottom:24px">
              <p style="margin:0;color:#7f1d1d;font-weight:700">Que se passe-t-il ?</p>
              <p style="margin:8px 0 0;color:#991b1b;font-size:14px;line-height:1.5">
                Ton accès aux épreuves reste actif pendant 7 jours. Après ce délai, ton compte repassera au plan gratuit si le paiement n'est pas régularisé.
              </p>
            </div>
            <a href="https://reussir-tcf.ca/pricing"
               style="display:inline-block;background:#dc2626;color:#ffffff;padding:14px 28px;border-radius:10px;text-decoration:none;font-weight:900;font-size:15px">
              Mettre à jour mon moyen de paiement →
            </a>
            <p style="color:#9ca3af;font-size:12px;margin-top:24px">
              Besoin d'aide ? <a href="mailto:support@reussir-tcf.ca" style="color:#dc2626">support@reussir-tcf.ca</a>
            </p>
          `,
        }).catch(err => console.error('[Brevo] Email paiement échoué:', err));
      }

      // Notification admin → paiement échoué
      const adminEmailFailed = process.env.ADMIN_EMAIL ?? '';
      sendBrevo({
        to:      adminEmailFailed,
        subject: `⚠️ Paiement échoué — ${failedEmail ?? user.id}`,
        html: `
          <h2 style="color:#dc2626;margin:0 0 20px">⚠️ Paiement échoué</h2>
          <table style="width:100%;border-collapse:collapse">
            <tr style="background:#f9fafb">
              <td style="padding:10px 14px;border:1px solid #e5e7eb;font-weight:700;width:35%">Utilisateur</td>
              <td style="padding:10px 14px;border:1px solid #e5e7eb">${failedName}</td>
            </tr>
            <tr>
              <td style="padding:10px 14px;border:1px solid #e5e7eb;font-weight:700">Email</td>
              <td style="padding:10px 14px;border:1px solid #e5e7eb">${failedEmail ?? '—'}</td>
            </tr>
            <tr style="background:#f9fafb">
              <td style="padding:10px 14px;border:1px solid #e5e7eb;font-weight:700">Stripe Customer</td>
              <td style="padding:10px 14px;border:1px solid #e5e7eb;font-family:monospace;font-size:12px">${customerId}</td>
            </tr>
          </table>
        `,
      }).catch(err => console.error('[Brevo] Notif admin paiement échoué:', err));
    }

    // ── Changement de plan (upgrade / downgrade depuis Stripe Dashboard) ──
    if (event.type === 'customer.subscription.updated') {
      const sub = event.data.object as Stripe.Subscription;
      const customerId = typeof sub.customer === 'string' ? sub.customer : null;
      if (!customerId) return NextResponse.json({ received: true });

      const priceId = sub.items?.data?.[0]?.price?.id ?? '';
      const plan    = await planForPrice(stripe, priceId);
      if (!plan) return NextResponse.json({ received: true });

      const user = await findUserByCustomer(stripe, customerId);
      if (!user) return NextResponse.json({ received: true });

      const now = new Date();
      // current_period_end peut être dans sub ou dans les billing_cycle_anchor selon la version API
      const rawEnd = ((sub.items?.data?.[0] as unknown as Record<string, unknown>)?.current_period_end
        ?? (sub as unknown as Record<string, unknown>).current_period_end) as number | undefined;
      const periodEnd = rawEnd
        ? new Date(rawEnd * 1000)
        : new Date(now.getTime() + (PLAN_DURATION[plan] ?? 30) * 86400_000);

      await patchClerk(user.id, {
        plan,
        subscriptionEnd:    periodEnd.toISOString(),
        subscriptionStatus: sub.status,
      });
      console.log(`🔁 Plan mis à jour → "${plan}" pour ${user.id}`);
      if (sub.status === 'active') {
        syncProgressDB({ userId: user.id, email: user.emailAddresses[0]?.emailAddress ?? '', plan, status: 'active', expiresAt: periodEnd.toISOString(), stripeCustomerId: customerId });
      }
    }

    // ── Annulation ou expiration d'abonnement ──
    if (event.type === 'customer.subscription.deleted') {
      const sub = event.data.object as Stripe.Subscription;
      const customerId = typeof sub.customer === 'string' ? sub.customer : null;
      if (!customerId) return NextResponse.json({ received: true });

      const user = await findUserByCustomer(stripe, customerId);
      if (!user) return NextResponse.json({ received: true });

      await patchClerk(user.id, {
        plan:               'free',
        subscriptionStatus: 'cancelled',
        subscriptionEnd:    new Date().toISOString(),
      });
      console.log(`🚫 Abonnement annulé — ${user.id} repassé en plan free`);
      syncProgressDB({ userId: user.id, email: user.emailAddresses[0]?.emailAddress ?? '', plan: 'free', status: 'cancelled', expiresAt: new Date().toISOString(), stripeCustomerId: customerId });

      // Email d'annulation → utilisateur
      const cancelEmail = user.emailAddresses[0]?.emailAddress;
      const cancelName  = user.fullName ?? user.firstName ?? 'cher(e) apprenant(e)';
      if (cancelEmail) {
        sendBrevo({
          to:      cancelEmail,
          subject: '🚫 Ton abonnement RéussirTCF a été annulé',
          html: `
            <h2 style="color:#111827;margin:0 0 8px">Abonnement annulé</h2>
            <p style="color:#6b7280;margin:0 0 20px;line-height:1.6">
              Bonjour ${cancelName}, ton abonnement RéussirTCF a bien été annulé. Tu repasses au plan gratuit.
            </p>
            <div style="background:#f9fafb;border-left:4px solid #6b7280;padding:16px 20px;border-radius:0 8px 8px 0;margin-bottom:24px">
              <p style="margin:0;color:#374151;font-size:14px;line-height:1.5">
                Avec le plan gratuit, tu gardes accès à un nombre limité d'épreuves de Compréhension Orale. Pour continuer ta préparation complète, tu peux te réabonner à tout moment.
              </p>
            </div>
            <a href="https://reussir-tcf.ca/pricing"
               style="display:inline-block;background:#dc2626;color:#ffffff;padding:14px 28px;border-radius:10px;text-decoration:none;font-weight:900;font-size:15px">
              Voir les offres →
            </a>
            <p style="color:#9ca3af;font-size:12px;margin-top:24px">
              Une question ? <a href="mailto:support@reussir-tcf.ca" style="color:#dc2626">support@reussir-tcf.ca</a>
            </p>
          `,
        }).catch(err => console.error('[Brevo] Email annulation:', err));
      }
    }
  } catch (err) {
    console.error(`[stripe-webhook] ${event.type}:`, err);
    return NextResponse.json({ error: 'Erreur interne' }, { status: 500 });
  }

  return NextResponse.json({ received: true });
}
