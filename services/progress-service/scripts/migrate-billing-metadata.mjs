/**
 * Migration : données d'abonnement Clerk unsafeMetadata → publicMetadata
 *
 * unsafeMetadata est modifiable par l'utilisateur depuis son navigateur : un plan
 * qui s'y trouve n'est donc PAS une preuve de paiement. La source de vérité est la
 * table Subscription (écrite uniquement par le webhook Stripe et par l'admin).
 *
 * Usage (depuis services/progress-service, avec CLERK_SECRET_KEY et DATABASE_URL) :
 *   node scripts/migrate-billing-metadata.mjs             → simulation, rien n'est écrit
 *   node scripts/migrate-billing-metadata.mjs --apply     → écrit publicMetadata
 *   node scripts/migrate-billing-metadata.mjs --apply --cleanup
 *                                                         → écrit publicMetadata ET retire
 *                                                           les clés d'abonnement d'unsafeMetadata
 *
 * Ordre recommandé : --apply AVANT le déploiement (l'ancien code ignore publicMetadata),
 * puis déploiement, puis --apply --cleanup pour rattraper les achats intermédiaires.
 */
import { createClerkClient } from '@clerk/backend';
import { PrismaClient } from '@prisma/client';

const APPLY   = process.argv.includes('--apply');
const CLEANUP = process.argv.includes('--cleanup');
if (CLEANUP && !APPLY) { console.error('--cleanup exige --apply'); process.exit(1); }
if (!process.env.CLERK_SECRET_KEY || !process.env.DATABASE_URL) {
  console.error('CLERK_SECRET_KEY et DATABASE_URL sont requis.'); process.exit(1);
}

const BILLING_KEYS = ['plan', 'subscriptionStart', 'subscriptionEnd', 'subscriptionStatus', 'stripeCustomerId', 'stripeSessionId'];
const LEGACY_KEYS  = [...BILLING_KEYS, 'role'];
const PLAN_DAYS    = { bronze: 30, silver: 30, gold: 60 };

const clerk  = createClerkClient({ secretKey: process.env.CLERK_SECRET_KEY });
const prisma = new PrismaClient();

async function allUsers() {
  const out = [];
  for (let offset = 0; ; offset += 100) {
    const { data } = await clerk.users.getUserList({ limit: 100, offset });
    out.push(...data);
    if (data.length < 100) return out;
  }
}

const now   = new Date();
const users = await allUsers();
const subs  = new Map((await prisma.subscription.findMany()).map(s => [s.userId, s]));

const report = { total: users.length, migrated: 0, unchanged: 0, downgraded: [], toCheck: [] };

for (const u of users) {
  const unsafe = u.unsafeMetadata ?? {};
  const pub    = u.publicMetadata ?? {};
  const email  = u.emailAddresses[0]?.emailAddress ?? u.id;
  const hasLegacy = LEGACY_KEYS.some(k => k in unsafe);

  // Déjà écrit par le nouveau code (webhook / admin) : on garde publicMetadata tel quel.
  let patch = null;
  if (!pub.plan) {
    const sub = subs.get(u.id);
    const subActive = sub && sub.plan !== 'free' && sub.status === 'active'
      && (!sub.expiresAt || sub.expiresAt > now);
    const dbPlan  = subActive ? sub.plan : 'free';
    // Une annulation n'est pas toujours reportée en base (seul Clerk est mis à jour) :
    // si unsafeMetadata dit free/annulé, on le croit — personne ne falsifie pour perdre son plan.
    const claimed = unsafe.subscriptionStatus === 'cancelled' ? 'free' : (unsafe.plan ?? 'free');
    const trustedPlan = claimed === 'free' ? 'free' : dbPlan;

    patch = { plan: trustedPlan };
    if (sub && unsafe.stripeCustomerId) patch.stripeCustomerId = unsafe.stripeCustomerId;

    if (trustedPlan !== 'free' && claimed === trustedPlan) {
      for (const k of ['subscriptionStart', 'subscriptionEnd', 'subscriptionStatus', 'stripeSessionId']) {
        if (unsafe[k] !== undefined) patch[k] = unsafe[k];
      }
      // Date de fin anormalement lointaine par rapport au dernier achat enregistré
      const maxEnd = new Date(sub.startedAt.getTime() + ((PLAN_DAYS[trustedPlan] ?? 30) + 3) * 86400_000);
      if (unsafe.subscriptionEnd && new Date(unsafe.subscriptionEnd) > maxEnd) {
        report.toCheck.push(`${email} : fin ${unsafe.subscriptionEnd} > achat ${sub.startedAt.toISOString()} + durée (renouvellement Stripe ou date modifiée ?)`);
      }
    } else if (trustedPlan !== 'free') {
      patch.subscriptionStatus = 'active';
      if (sub.expiresAt) patch.subscriptionEnd = sub.expiresAt.toISOString();
    }

    if (claimed !== 'free' && claimed !== trustedPlan) {
      report.downgraded.push(`${email} : unsafeMetadata disait "${claimed}", base dit "${trustedPlan}"`);
    }
  }

  if (!patch && !(CLEANUP && hasLegacy)) { report.unchanged++; continue; }
  report.migrated++;

  if (APPLY) {
    if (patch) await clerk.users.updateUserMetadata(u.id, { publicMetadata: patch });
    if (CLEANUP && hasLegacy) {
      const rest = Object.fromEntries(Object.entries(unsafe).filter(([k]) => !LEGACY_KEYS.includes(k)));
      await clerk.users.updateUser(u.id, { unsafeMetadata: rest });
    }
  }
}

console.log(`\nMode : ${APPLY ? (CLEANUP ? 'APPLY + CLEANUP' : 'APPLY') : 'SIMULATION (rien écrit)'}`);
console.log(`Utilisateurs : ${report.total} · à migrer : ${report.migrated} · inchangés : ${report.unchanged}`);
console.log(`\nPlans non confirmés par la base → free (${report.downgraded.length}) :`);
report.downgraded.forEach(l => console.log('  - ' + l));
console.log(`\nÀ vérifier à la main (${report.toCheck.length}) :`);
report.toCheck.forEach(l => console.log('  - ' + l));

await prisma.$disconnect();
