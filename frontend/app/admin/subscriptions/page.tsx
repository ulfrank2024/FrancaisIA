'use client';
import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useRouter } from 'next/navigation';
import AdminNav from '../../../components/AdminNav';
import Spinner from '../../../components/Spinner';
import { adminApi, Subscription } from '../../../lib/admin-api';
import { useAuth } from '../../../lib/auth-context';


const PLAN_META: Record<string, { label: string; color: string; badge: string; mthPrice: number }> = {
  free:   { label: 'Gratuit', color: 'from-slate-500 to-slate-600',     badge: 'bg-slate-800 text-slate-400 border-slate-700',           mthPrice: 0 },
  bronze: { label: 'Découverte',  color: 'from-orange-400 to-amber-500',   badge: 'bg-orange-900/60 text-orange-400 border-orange-800',     mthPrice: 14.99 },
  silver: { label: 'Mensuel',  color: 'from-indigo-500 to-violet-500',  badge: 'bg-indigo-900/60 text-indigo-400 border-indigo-800',     mthPrice: 29.99 },
  gold:   { label: 'Pack 3 mois',    color: 'from-yellow-400 to-amber-400',   badge: 'bg-yellow-900/60 text-yellow-400 border-yellow-800',     mthPrice: 49.99 / 2 },
  pro:    { label: 'Pro (legacy)',   color: 'from-indigo-500 to-violet-500', badge: 'bg-indigo-900/60 text-indigo-400 border-indigo-800', mthPrice: 9.99 },
  annual: { label: 'Annuel (legacy)', color: 'from-emerald-500 to-teal-500', badge: 'bg-emerald-900/60 text-emerald-400 border-emerald-800', mthPrice: 79.99 / 12 },
};

const STATUS_META: Record<string, { label: string; color: string }> = {
  active:          { label: 'Actif',           color: 'text-emerald-400 bg-emerald-950/40 border-emerald-900' },
  cancelled:       { label: 'Annulé',          color: 'text-slate-400 bg-slate-800 border-slate-700' },
  expired:         { label: 'Expiré',          color: 'text-red-400 bg-red-950/40 border-red-900' },
  payment_failed:  { label: 'Paiement échoué', color: 'text-orange-400 bg-orange-950/40 border-orange-900' },
};

function daysUntil(dateStr: string): number {
  return Math.ceil((new Date(dateStr).getTime() - Date.now()) / 86_400_000);
}

export default function AdminSubscriptionsPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const [subs, setSubs]         = useState<Subscription[]>([]);
  const [loading, setLoading]   = useState(true);
  const [showAdd, setShowAdd]   = useState(false);
  const [filterPlan, setFilterPlan]     = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [form, setForm]         = useState({ userId: '', email: '', plan: 'pro', expiresAt: '' });
  const [saving, setSaving]     = useState(false);
  const [revokingId, setRevokingId] = useState<string | null>(null);
  const [totalAccounts, setTotalAccounts] = useState<number | null>(null);
  const [revenue, setRevenue] = useState<{
    gross: number; month: number; payments: number; fees: number; net: number;
    available: number; pending: number; paidOut: number; lastPayout: string | null;
  } | null>(null);
  const [revenueError, setRevenueError] = useState(false);
  const [newsletter, setNewsletter] = useState<{ total: number; subscribers: { email: string; subscribedAt: string; blacklisted: boolean }[] } | null>(null);
  const [newsletterError, setNewsletterError] = useState(false);

  useEffect(() => {
    if (!authLoading && user && user.role !== undefined && user.role !== 'admin') router.push('/dashboard');
  }, [user, authLoading, router]);

  const load = () => {
    if (!user) return;
    adminApi.subscriptions().then(r => setSubs(r.subscriptions)).catch(() => {}).finally(() => setLoading(false));
    adminApi.users().then(r => setTotalAccounts(r.users.length)).catch(() => {});
    fetch('/api/admin/revenue').then(r => r.ok ? r.json() : Promise.reject()).then(setRevenue).catch(() => setRevenueError(true));
    fetch('/api/admin/newsletter').then(r => r.ok ? r.json() : Promise.reject()).then(setNewsletter).catch(() => setNewsletterError(true));
  };

  useEffect(() => { if (user && user.role === 'admin') load(); }, [user]);

  async function handleSave() {
    if (!form.userId || !form.email) return;
    setSaving(true);
    try {
      await adminApi.upsertSubscription(form);
      setShowAdd(false);
      setForm({ userId: '', email: '', plan: 'pro', expiresAt: '' });
      load();
    } catch {} finally { setSaving(false); }
  }

  async function handleRevoke(s: Subscription) {
    if (!confirm(`Révoquer l'abonnement de ${s.email} ?`)) return;
    setRevokingId(s.id);
    try {
      await adminApi.revokeSubscription(s.userId);
      setSubs(prev => prev.filter(x => x.id !== s.id));
    } catch {} finally { setRevokingId(null); }
  }

  if (authLoading || loading) return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center"><Spinner size={40} /></div>
  );

  // Métriques financières
  // Actif = statut actif ET date de fin non dépassée
  const active      = subs.filter(s => s.status === 'active' && s.plan !== 'free' && (!s.expiresAt || new Date(s.expiresAt) > new Date()));
  const bronzePaid  = active.filter(s => s.plan === 'bronze');
  const silverPaid  = active.filter(s => s.plan === 'silver');
  const goldPaid    = active.filter(s => s.plan === 'gold');
  const proPaid     = active.filter(s => s.plan === 'pro');
  const annualPaid  = active.filter(s => s.plan === 'annual');
  // MRR = abonnements récurrents uniquement (Découverte est un paiement unique de 7 jours)
  // Équivalent mensuel au tarif actuel (Mensuel 19,99 $, Pack 3 mois 44,99 $ / 3)
  const mrr = silverPaid.length * 19.99 + goldPaid.length * (44.99 / 3)
            + proPaid.length * 9.99 + annualPaid.length * (79.99 / 12);
  const expiringIn7 = active.filter(s => s.expiresAt && daysUntil(s.expiresAt) <= 7 && daysUntil(s.expiresAt) >= 0);
  const failed     = subs.filter(s => (s.status as string) === 'payment_failed');

  // Filtre
  const filtered = subs.filter(s => {
    const matchPlan   = !filterPlan   || s.plan === filterPlan;
    const matchStatus = !filterStatus || s.status === filterStatus;
    return matchPlan && matchStatus;
  });

  return (
    <div className="min-h-screen bg-slate-950 text-white flex flex-col md:flex-row">
      <AdminNav />
      <div className="flex-1 min-w-0 px-4 sm:px-8 py-8 space-y-6">

        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-black">Abonnements 💳</h1>
            <p className="text-slate-400 text-sm mt-0.5">{subs.length} abonnements · {active.length} actifs</p>
          </div>
          <button onClick={() => setShowAdd(v => !v)}
            className="bg-indigo-600 hover:bg-indigo-500 text-white font-bold px-4 py-2 rounded-xl text-sm transition-colors">
            + Ajouter / modifier
          </button>
        </div>

        {/* Alertes */}
        {(expiringIn7.length > 0 || failed.length > 0) && (
          <div className="space-y-2">
            {expiringIn7.length > 0 && (
              <div className="flex items-center gap-3 bg-amber-950/40 border border-amber-800 rounded-xl px-4 py-3">
                <span className="text-xl flex-shrink-0">⚠️</span>
                <div className="text-sm">
                  <span className="font-black text-amber-300">{expiringIn7.length} abonnement{expiringIn7.length > 1 ? 's' : ''}</span>
                  <span className="text-amber-500"> expire{expiringIn7.length > 1 ? 'nt' : ''} dans moins de 7 jours :</span>
                  <span className="text-amber-600 text-xs ml-1">{expiringIn7.map(s => s.email).join(', ')}</span>
                </div>
              </div>
            )}
            {failed.length > 0 && (
              <div className="flex items-center gap-3 bg-red-950/40 border border-red-800 rounded-xl px-4 py-3">
                <span className="text-xl flex-shrink-0">❌</span>
                <div className="text-sm">
                  <span className="font-black text-red-300">{failed.length} paiement{failed.length > 1 ? 's' : ''} échoué{failed.length > 1 ? 's' : ''}</span>
                  <span className="text-red-500"> — à relancer manuellement.</span>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Argent réel (Stripe) */}
        {(() => {
          const money = (n: number) => n.toLocaleString('fr-CA', { style: 'currency', currency: 'CAD' });
          const v = (n: number | undefined) => revenue && n !== undefined ? money(n) : revenueError ? 'Erreur' : '…';
          const cards = [
            { label: 'Encaissé depuis le début', value: v(revenue?.gross), icon: '💵', color: 'from-emerald-400 to-teal-500',
              sub: revenue ? `${revenue.payments} paiement${revenue.payments !== 1 ? 's' : ''} · ${money(revenue.month)} ce mois-ci` : 'Paiements reçus, remboursements déduits' },
            { label: 'Frais Stripe', value: v(revenue?.fees), icon: '🧾', color: 'from-rose-400 to-red-500',
              sub: revenue ? `Il te reste ${money(revenue.net)} après frais` : 'Prélevés par Stripe' },
            { label: 'Encore chez Stripe', value: revenue ? money(revenue.available + revenue.pending) : v(undefined), icon: '⏳', color: 'from-amber-400 to-orange-500',
              sub: revenue ? `${money(revenue.available)} disponible · ${money(revenue.pending)} en attente` : 'Pas encore viré' },
            { label: 'Déjà viré sur ton compte bancaire', value: v(revenue?.paidOut), icon: '🏦', color: 'from-indigo-400 to-violet-500',
              sub: revenue?.lastPayout ? `Dernier virement le ${new Date(revenue.lastPayout).toLocaleDateString('fr-CA')}` : 'Aucun virement pour l\'instant' },
          ];
          return (
            <div className="space-y-2">
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {cards.map((c, i) => (
                  <motion.div key={c.label} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.07 }}
                    className="bg-slate-900 border border-slate-800 rounded-2xl p-4">
                    <div className="text-xs text-slate-500 mb-1">{c.icon} {c.label}</div>
                    <div className={`text-xl font-black bg-gradient-to-r ${c.color} bg-clip-text text-transparent`}>{c.value}</div>
                    <div className="text-xs text-slate-600 mt-0.5">{c.sub}</div>
                  </motion.div>
                ))}
              </div>
              <p className="text-xs text-slate-600">
                Ce que tu as dépensé une fois l&apos;argent arrivé sur ton compte bancaire n&apos;est pas visible ici : Stripe ne voit que jusqu&apos;au virement.
              </p>
            </div>
          );
        })()}

        {/* Abonnés actifs */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {[
            { label: 'Prélèvements automatiques prévus', value: `${mrr.toLocaleString('fr-CA', { style: 'currency', currency: 'CAD' })} / mois`, icon: '🔁', color: 'from-indigo-400 to-violet-500',
              sub: 'Moyenne mensuelle des abonnements Mensuel et Pack 3 mois en cours (estimation au tarif actuel). Pas encore encaissé.' },
            { label: 'Découverte actifs',  value: bronzePaid.length,  icon: '🥉', color: 'from-orange-400 to-amber-500', sub: 'Paiement unique · 7 jours' },
            { label: 'Mensuel + Pack 3 mois actifs',  value: silverPaid.length + goldPaid.length, icon: '🥇', color: 'from-yellow-400 to-amber-500', sub: 'Abonnements renouvelés automatiquement' },
          ].map((s, i) => (
            <motion.div key={s.label} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.07 }}
              className="bg-slate-900 border border-slate-800 rounded-2xl p-4">
              <div className="text-xs text-slate-500 mb-1">{s.icon} {s.label}</div>
              <div className={`text-xl font-black bg-gradient-to-r ${s.color} bg-clip-text text-transparent`}>{s.value}</div>
              <div className="text-xs text-slate-600 mt-0.5">{s.sub}</div>
            </motion.div>
          ))}
        </div>

        {/* Répartition par plan */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
          <h2 className="text-sm font-black text-slate-300 mb-4">Répartition des plans</h2>
          <div className="space-y-3">
            {(['bronze', 'silver', 'gold', 'free'] as const).map(plan => {
              // Gratuits = comptes inscrits sans abonnement payant actif
              const accounts = Math.max(totalAccounts ?? active.length, active.length);
              const count = plan === 'free' ? accounts - active.length : active.filter(s => s.plan === plan).length;
              const total = accounts || 1;
              const pct   = Math.round((count / total) * 100);
              const meta  = PLAN_META[plan];
              return (
                <div key={plan}>
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <span className="text-slate-300 font-bold">{meta.label}</span>
                    <span className="text-slate-400">{count} {plan === 'free' ? 'compte' : 'abonné'}{count !== 1 ? 's' : ''} · <span className="font-black text-white">{pct}%</span></span>
                  </div>
                  <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden">
                    <motion.div initial={{ width: 0 }} animate={{ width: `${pct}%` }} transition={{ duration: 0.7 }}
                      className={`h-full rounded-full bg-gradient-to-r ${meta.color}`} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Form ajout */}
        <AnimatePresence>
          {showAdd && (
            <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}
              className="bg-slate-900 border border-indigo-500/30 rounded-2xl p-6 space-y-4">
              <h2 className="font-black text-indigo-400">Ajouter / modifier un abonnement</h2>
              <div className="grid sm:grid-cols-2 gap-4">
                {[
                  { field: 'userId', label: 'Clerk User ID *', placeholder: 'user_...' },
                  { field: 'email',  label: 'Email *',         placeholder: 'user@exemple.com' },
                ].map(f => (
                  <div key={f.field}>
                    <label className="block text-xs font-bold text-slate-400 mb-1">{f.label}</label>
                    <input value={form[f.field as 'userId' | 'email']}
                      onChange={e => setForm(p => ({ ...p, [f.field]: e.target.value }))}
                      placeholder={f.placeholder}
                      className="w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-2.5 text-sm outline-none focus:border-indigo-500" />
                  </div>
                ))}
                <div>
                  <label className="block text-xs font-bold text-slate-400 mb-1">Plan</label>
                  <select value={form.plan} onChange={e => setForm(p => ({ ...p, plan: e.target.value }))}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-2.5 text-sm outline-none focus:border-indigo-500">
                    <option value="free">Gratuit</option>
                    <option value="bronze">🥉 Découverte — 9,99 $ (7 jours)</option>
                    <option value="silver">🥈 Mensuel — 19,99 $/mois</option>
                    <option value="gold">🥇 Pack 3 mois — 44,99 $/3 mois</option>
                    <option value="pro">Pro (legacy)</option>
                    <option value="annual">Annuel (legacy)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-400 mb-1">Expire le (optionnel)</label>
                  <input type="date" value={form.expiresAt} onChange={e => setForm(p => ({ ...p, expiresAt: e.target.value }))}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-2.5 text-sm outline-none focus:border-indigo-500" />
                </div>
              </div>
              <div className="flex gap-3">
                <button onClick={() => setShowAdd(false)} className="text-sm text-slate-500 border border-slate-700 px-4 py-2 rounded-xl hover:text-slate-300 transition-colors">Annuler</button>
                <button onClick={handleSave} disabled={!form.userId || !form.email || saving}
                  className="bg-indigo-600 hover:bg-indigo-500 text-white font-bold px-5 py-2 rounded-xl text-sm disabled:opacity-50 flex items-center gap-2">
                  {saving ? <Spinner size={14} color="#fff" /> : '💾'} Enregistrer
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Filtres liste */}
        <div className="flex gap-2 flex-wrap">
          <div className="flex gap-1 bg-slate-900 border border-slate-800 rounded-xl p-1">
            {([['', 'Tous'], ['bronze', 'Découverte'], ['silver', 'Mensuel'], ['gold', 'Pack 3 mois'], ['free', 'Gratuit']] as const).map(([val, label]) => (
              <button key={val} onClick={() => setFilterPlan(val)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${filterPlan === val ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'}`}>
                {label}
              </button>
            ))}
          </div>
          <div className="flex gap-1 bg-slate-900 border border-slate-800 rounded-xl p-1">
            {([['', 'Tous statuts'], ['active', 'Actif'], ['cancelled', 'Annulé'], ['expired', 'Expiré'], ['payment_failed', 'Échec']] as const).map(([val, label]) => (
              <button key={val} onClick={() => setFilterStatus(val)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${filterStatus === val ? 'bg-violet-600 text-white' : 'text-slate-400 hover:text-white'}`}>
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* Liste abonnements */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden divide-y divide-slate-800/60">
          {filtered.length === 0 ? (
            <div className="p-12 text-center">
              <div className="text-4xl mb-3">💳</div>
              <p className="text-slate-600">Aucun abonnement trouvé</p>
            </div>
          ) : filtered.map((s, i) => {
            const planMeta   = PLAN_META[s.plan] ?? PLAN_META.free;
            const statusMeta = STATUS_META[s.status] ?? STATUS_META.active;
            const days       = s.expiresAt ? daysUntil(s.expiresAt) : null;
            const expiringSoon = days !== null && days <= 7 && days >= 0;
            const expired     = days !== null && days < 0;

            return (
              <motion.div key={s.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: Math.min(i * 0.025, 0.3) }}
                className="flex items-center justify-between gap-4 px-5 py-4 hover:bg-slate-800/20 transition-colors">

                {/* Identité */}
                <div className="flex items-center gap-3 min-w-0">
                  <img src={`https://api.dicebear.com/9.x/personas/svg?seed=${s.email}`} className="w-9 h-9 rounded-xl border border-slate-700 flex-shrink-0" alt="" />
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-white truncate">{s.email}</div>
                    <div className="text-xs text-slate-600 font-mono truncate">{s.userId}</div>
                  </div>
                </div>

                {/* Badges + expiry */}
                <div className="hidden sm:flex items-center gap-2 flex-shrink-0">
                  <span className={`text-xs font-bold px-2.5 py-1 rounded-full border ${planMeta.badge}`}>
                    {planMeta.label}
                  </span>
                  <span className={`text-xs font-bold px-2.5 py-1 rounded-full border ${statusMeta.color}`}>
                    {statusMeta.label}
                  </span>
                  {s.expiresAt && (
                    <span className={`text-xs px-2 py-0.5 rounded-full border font-medium ${
                      expired        ? 'text-red-400 border-red-900 bg-red-950/30' :
                      expiringSoon   ? 'text-amber-400 border-amber-900 bg-amber-950/30' :
                      'text-slate-600 border-slate-800'
                    }`}>
                      {expired
                        ? `Expiré il y a ${Math.abs(days!)}j`
                        : expiringSoon
                          ? `Expire dans ${days}j ⚠️`
                          : `exp. ${new Date(s.expiresAt).toLocaleDateString('fr-CA', { day: 'numeric', month: 'short' })}`
                      }
                    </span>
                  )}
                </div>

                {/* Action */}
                {s.status === 'active' && (
                  <button onClick={() => handleRevoke(s)} disabled={revokingId === s.id}
                    className="flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-xl border border-red-900 text-red-500 hover:bg-red-950/40 transition-colors disabled:opacity-50 flex-shrink-0">
                    {revokingId === s.id ? <Spinner size={12} /> : '✕'} Révoquer
                  </button>
                )}
              </motion.div>
            );
          })}
        </div>

        {/* Infolettre */}
        <div className="mt-6 bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden">
          <div className="flex items-center justify-between gap-3 px-4 py-3 border-b border-slate-800">
            <div className="flex items-center gap-2">
              <span className="text-lg">📧</span>
              <h2 className="text-sm font-black text-white">Infolettre</h2>
              {newsletter && (
                <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-red-900/50 text-red-300 border border-red-800">
                  {newsletter.total} inscrit{newsletter.total !== 1 ? 's' : ''}
                </span>
              )}
            </div>
            <span className="text-xs text-slate-500">Liste Brevo « Newsletter RéussirTCF »</span>
          </div>
          {newsletterError ? (
            <p className="p-6 text-center text-sm text-red-400">Impossible de charger les inscrits (Brevo).</p>
          ) : !newsletter ? (
            <div className="p-6 flex justify-center"><Spinner size={18} /></div>
          ) : newsletter.subscribers.length === 0 ? (
            <p className="p-6 text-center text-sm text-slate-500">Aucun inscrit pour l&apos;instant.</p>
          ) : (
            <div className="divide-y divide-slate-800/60 max-h-[420px] overflow-y-auto">
              {newsletter.subscribers.map(n => {
                const d = new Date(n.subscribedAt);
                return (
                  <div key={n.email} className="flex items-center justify-between gap-3 px-4 py-2.5">
                    <div className="min-w-0 flex items-center gap-2">
                      <span className="text-sm text-slate-200 truncate">{n.email}</span>
                      {n.blacklisted && <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-800 text-slate-400">désinscrit</span>}
                    </div>
                    <span className="text-xs text-slate-500 whitespace-nowrap">
                      {d.toLocaleDateString('fr-CA', { day: 'numeric', month: 'short', year: 'numeric' })} · {d.toLocaleTimeString('fr-CA', { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
