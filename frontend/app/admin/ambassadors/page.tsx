'use client';
import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useRouter } from 'next/navigation';
import AdminNav from '../../../components/AdminNav';
import Spinner from '../../../components/Spinner';
import { adminApi, AmbassadorRow, AmbassadorInvitationRow, AmbassadorReferralRow } from '../../../lib/admin-api';
import { useAuth } from '../../../lib/auth-context';

function fmt(d: string) {
  return new Date(d).toLocaleDateString('fr-CA', { day: 'numeric', month: 'short', year: '2-digit' });
}

// ── Badge statut ──────────────────────────────────────────────────
function StatusBadge({ status }: { status: string }) {
  const map: Record<string, { label: string; cls: string }> = {
    active:   { label: 'Actif',    cls: 'bg-emerald-900/60 text-emerald-400 border-emerald-800' },
    paused:   { label: 'Pausé',   cls: 'bg-amber-900/60 text-amber-400 border-amber-800' },
    inactive: { label: 'Inactif', cls: 'bg-slate-800 text-slate-500 border-slate-700' },
  };
  const m = map[status] ?? map.inactive;
  return (
    <span className={`inline-flex items-center text-[11px] font-bold px-2 py-0.5 rounded-full border ${m.cls}`}>
      {status === 'active' ? '●' : status === 'paused' ? '⏸' : '○'}&nbsp;{m.label}
    </span>
  );
}

// ── Ligne d'info dans le panneau détail ──────────────────────────
function InfoRow({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between py-2 border-b border-slate-800/60 last:border-0">
      <span className="text-xs text-slate-500">{label}</span>
      <span className="text-xs font-semibold text-slate-300 text-right">{value}</span>
    </div>
  );
}

export default function AdminAmbassadorsPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();

  const [list, setList]               = useState<AmbassadorRow[]>([]);
  const [invitations, setInvitations] = useState<AmbassadorInvitationRow[]>([]);
  const [loading, setLoading]         = useState(true);
  const [expandedId, setExpandedId]   = useState<string | null>(null);
  const [editingId, setEditingId]     = useState<string | null>(null);
  const [showInvite, setShowInvite]   = useState(false);
  const [saving, setSaving]           = useState<string | null>(null); // stores operation id
  const [msg, setMsg]                 = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [referralsMap, setReferralsMap] = useState<Record<string, AmbassadorReferralRow[]>>({});
  const [loadingRefs, setLoadingRefs] = useState<string | null>(null);
  const [inviteLink, setInviteLink]   = useState('');
  const [copied, setCopied]           = useState(false);
  const [confirmPause, setConfirmPause] = useState<AmbassadorRow | null>(null);

  const [inviteForm, setInviteForm] = useState({ email: '', commissionPct: 30 });
  const [editForm, setEditForm]     = useState({ commissionPct: 30, status: 'active', paymentInfo: '' });

  useEffect(() => {
    if (!authLoading && user && user.role !== undefined && user.role !== 'admin') router.push('/dashboard');
  }, [user, authLoading, router]);

  const flash = (type: 'ok' | 'err', text: string) => {
    setMsg({ type, text });
    setTimeout(() => setMsg(null), 4000);
  };

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [d, inv] = await Promise.all([
        adminApi.ambassadors.list(),
        adminApi.ambassadors.invitations(),
      ]);
      setList(d.ambassadors ?? []);
      setInvitations(inv.invitations ?? []);
    } catch { /* silent */ }
    finally { setLoading(false); }
  }, []);

  useEffect(() => {
    if (!authLoading && user?.role === 'admin') load();
  }, [authLoading, user, load]);

  const loadReferrals = useCallback(async (id: string) => {
    if (referralsMap[id]) return; // déjà chargé
    setLoadingRefs(id);
    try {
      const d = await adminApi.ambassadors.referrals(id);
      setReferralsMap(m => ({ ...m, [id]: d.referrals ?? [] }));
    } catch { /* silent */ }
    finally { setLoadingRefs(null); }
  }, [referralsMap]);

  const openEdit = (a: AmbassadorRow) => {
    setEditingId(a.id);
    setEditForm({ commissionPct: a.commissionPct, status: a.status, paymentInfo: a.paymentInfo ?? '' });
  };

  const saveEdit = async (id: string) => {
    setSaving('edit-' + id);
    try {
      await adminApi.ambassadors.patch(id, editForm);
      flash('ok', 'Modifications sauvegardées.');
      setEditingId(null);
      load();
    } catch (e: unknown) { flash('err', (e as Error).message ?? 'Erreur'); }
    finally { setSaving(null); }
  };

  const quickStatus = async (a: AmbassadorRow, newStatus: string) => {
    setSaving('status-' + a.id);
    try {
      await adminApi.ambassadors.patch(a.id, { status: newStatus });
      const label = newStatus === 'active' ? 'réactivé' : newStatus === 'paused' ? 'mis en pause' : 'désactivé';
      flash('ok', `${a.fullName} ${label}. Ses filleuls existants restent actifs.`);
      setConfirmPause(null);
      load();
    } catch (e: unknown) { flash('err', (e as Error).message ?? 'Erreur'); }
    finally { setSaving(null); }
  };

  const payAll = async (a: AmbassadorRow) => {
    setSaving('pay-' + a.id);
    try {
      const d = await adminApi.ambassadors.payAll(a.id);
      flash('ok', `${d.count} commission(s) marquées payées pour ${a.fullName}.`);
      load();
    } catch (e: unknown) { flash('err', (e as Error).message ?? 'Erreur'); }
    finally { setSaving(null); }
  };

  const sendInvite = async () => {
    if (!inviteForm.email) { flash('err', 'Email obligatoire.'); return; }
    setSaving('invite');
    setInviteLink('');
    try {
      const d = await adminApi.ambassadors.invite(inviteForm);
      flash('ok', `Invitation envoyée à ${inviteForm.email} ✓`);
      setInviteLink(d.inviteLink ?? '');
      setInviteForm({ email: '', commissionPct: 30 });
      load();
    } catch (e: unknown) { flash('err', (e as Error).message ?? 'Erreur envoi'); }
    finally { setSaving(null); }
  };

  const cancelInvitation = async (id: string, email: string) => {
    try {
      await adminApi.ambassadors.cancelInvitation(id);
      flash('ok', `Invitation de ${email} annulée.`);
      load();
    } catch (e: unknown) { flash('err', (e as Error).message ?? 'Erreur'); }
  };

  const resendInvitation = async (email: string, commissionPct: number) => {
    setSaving('resend-' + email);
    try {
      await adminApi.ambassadors.invite({ email, commissionPct });
      flash('ok', `Invitation renvoyée à ${email} ✓`);
    } catch (e: unknown) { flash('err', (e as Error).message ?? 'Erreur'); }
    finally { setSaving(null); }
  };

  if (authLoading || loading) return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center">
      <Spinner size={40} />
    </div>
  );

  const activeCount  = list.filter(a => a.status === 'active').length;
  const pausedCount  = list.filter(a => a.status === 'paused').length;
  const totalRefs    = list.reduce((s, a) => s + a.totalReferrals, 0);
  const totalSubs    = list.reduce((s, a) => s + a.subscribers, 0);
  const totalPending = list.reduce((s, a) => s + a.pendingAmount, 0);

  return (
    <div className="min-h-screen bg-slate-950 text-white flex flex-col md:flex-row">
      <AdminNav />

      <div className="flex-1 min-w-0 px-4 sm:px-8 py-8 space-y-6">

        {/* ── Header ── */}
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-black">Ambassadeurs</h1>
            <p className="text-slate-500 text-sm mt-1">
              {activeCount} actif{activeCount !== 1 ? 's' : ''}
              {pausedCount > 0 && ` · ${pausedCount} en pause`}
              {invitations.length > 0 && ` · ${invitations.length} invitation${invitations.length !== 1 ? 's' : ''} en attente`}
            </p>
          </div>
          <button
            onClick={() => { setShowInvite(true); setInviteLink(''); }}
            className="flex items-center gap-2 bg-red-600 hover:bg-red-700 text-white text-sm font-bold px-4 py-2.5 rounded-xl transition-colors shrink-0"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
            </svg>
            Inviter
          </button>
        </div>

        {/* ── Flash ── */}
        <AnimatePresence>
          {msg && (
            <motion.div initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
              className={`rounded-xl px-4 py-3 text-sm font-medium border ${
                msg.type === 'ok'
                  ? 'bg-emerald-950/40 text-emerald-400 border-emerald-900'
                  : 'bg-red-950/40 text-red-400 border-red-900'
              }`}>
              {msg.text}
            </motion.div>
          )}
        </AnimatePresence>

        {/* ── KPIs ── */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            { label: 'Ambassadeurs actifs', value: activeCount,                     icon: '🤝', grad: 'from-red-400 to-rose-500'    },
            { label: 'Filleuls inscrits',   value: totalRefs,                        icon: '👥', grad: 'from-sky-400 to-cyan-500'    },
            { label: 'Abonnés convertis',   value: totalSubs,                        icon: '🎓', grad: 'from-emerald-400 to-teal-500'},
            { label: 'À payer (CAD)',        value: `${totalPending.toFixed(2)} $`,  icon: '💸', grad: 'from-amber-400 to-orange-500'},
          ].map((s, i) => (
            <motion.div key={s.label} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.06 }}
              className="bg-slate-900 border border-slate-800 rounded-2xl p-4">
              <p className="text-xs text-slate-500 mb-1.5">{s.icon} {s.label}</p>
              <p className={`text-2xl font-black bg-gradient-to-r ${s.grad} bg-clip-text text-transparent`}
                style={{ fontVariantNumeric: 'tabular-nums' }}>
                {s.value}
              </p>
            </motion.div>
          ))}
        </div>

        {/* ── Liste ambassadeurs ── */}
        <section>
          <h2 className="text-xs font-bold text-slate-600 uppercase tracking-widest mb-3">
            {list.length} ambassadeur{list.length !== 1 ? 's' : ''}
          </h2>

          <div className="space-y-3">
            {list.length === 0 ? (
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-12 text-center text-slate-600">
                <div className="text-4xl mb-3">🤝</div>
                <p className="font-semibold">Aucun ambassadeur</p>
                <p className="text-xs mt-1">Clique sur &quot;Inviter&quot; pour commencer.</p>
              </div>
            ) : list.map((a, i) => {
              const isExp  = expandedId === a.id;
              const isEdit = editingId === a.id;
              const isBusy = saving !== null;

              return (
                <motion.div key={a.id}
                  initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(i * 0.05, 0.25) }}
                  className={`bg-slate-900 border rounded-2xl overflow-hidden transition-colors ${
                    isExp ? 'border-slate-600' : 'border-slate-800 hover:border-slate-700'
                  }`}
                >
                  {/* Ligne principale */}
                  <div
                    className="flex items-center gap-3 px-4 py-3.5 cursor-pointer"
                    onClick={() => {
                      const next = isExp ? null : a.id;
                      setExpandedId(next);
                      setEditingId(null);
                      if (next) loadReferrals(next);
                    }}
                  >
                    {/* Avatar */}
                    <img
                      src={`https://api.dicebear.com/9.x/personas/svg?seed=${a.email}`}
                      className={`w-10 h-10 rounded-xl border border-slate-700 shrink-0 transition-opacity ${a.status !== 'active' ? 'opacity-40' : ''}`}
                      alt=""
                    />

                    {/* Infos principales */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-sm font-bold text-white truncate">{a.fullName}</span>
                        <StatusBadge status={a.status} />
                      </div>
                      <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                        <span className="text-xs text-slate-500 truncate max-w-[180px]">{a.email}</span>
                        <span className="font-mono text-[11px] font-bold bg-slate-800 text-slate-400 border border-slate-700 px-1.5 py-0.5 rounded hidden sm:inline">
                          {a.code}
                        </span>
                      </div>
                    </div>

                    {/* Stats rapides (desktop) */}
                    <div className="hidden md:flex items-center gap-4 shrink-0 text-center">
                      <div>
                        <p className="text-[11px] text-slate-600">Filleuls</p>
                        <p className="text-sm font-black text-slate-300" style={{ fontVariantNumeric: 'tabular-nums' }}>
                          {a.totalReferrals}
                        </p>
                      </div>
                      <div>
                        <p className="text-[11px] text-slate-600">Abonnés</p>
                        <p className="text-sm font-black text-emerald-400" style={{ fontVariantNumeric: 'tabular-nums' }}>
                          {a.subscribers}
                        </p>
                      </div>
                      <div>
                        <p className="text-[11px] text-slate-600">Commission</p>
                        <p className="text-sm font-black text-slate-300">{a.commissionPct}%</p>
                      </div>
                      {a.pendingAmount > 0 && (
                        <div>
                          <p className="text-[11px] text-slate-600">À payer</p>
                          <p className="text-sm font-black text-amber-400" style={{ fontVariantNumeric: 'tabular-nums' }}>
                            {a.pendingAmount.toFixed(2)} $
                          </p>
                        </div>
                      )}
                    </div>

                    {/* Chevron */}
                    <svg className={`w-4 h-4 text-slate-600 shrink-0 transition-transform ${isExp ? 'rotate-180' : ''}`}
                      fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                    </svg>
                  </div>

                  {/* Panneau dépliable */}
                  <AnimatePresence>
                    {isExp && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.2 }}
                        className="overflow-hidden"
                      >
                        <div className="px-4 pb-4 border-t border-slate-800 pt-4 space-y-4">

                          {!isEdit ? (
                            <>
                              {/* Grille d'infos */}
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                {/* Bloc stats */}
                                <div className="bg-slate-800/50 rounded-xl p-3 space-y-0.5">
                                  <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-2">Statistiques</p>
                                  <InfoRow label="Code de parrainage" value={<span className="font-mono">{a.code}</span>} />
                                  <InfoRow label="Commission" value={`${a.commissionPct}%`} />
                                  <InfoRow label="Filleuls inscrits" value={a.totalReferrals} />
                                  <InfoRow label="Filleuls abonnés" value={<span className="text-emerald-400">{a.subscribers}</span>} />
                                  <InfoRow label="Taux de conversion" value={
                                    a.totalReferrals > 0
                                      ? `${Math.round((a.subscribers / a.totalReferrals) * 100)}%`
                                      : '—'
                                  } />
                                </div>

                                {/* Bloc paiements */}
                                <div className="bg-slate-800/50 rounded-xl p-3 space-y-0.5">
                                  <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-2">Paiements</p>
                                  <InfoRow label="En attente" value={
                                    <span className={a.pendingAmount > 0 ? 'text-amber-400 font-bold' : ''}>
                                      {a.pendingAmount.toFixed(2)} $
                                    </span>
                                  } />
                                  <InfoRow label="Déjà payé" value={<span className="text-emerald-400">{a.paidAmount.toFixed(2)} $</span>} />
                                  <InfoRow label="Email Interac" value={a.paymentInfo ?? <span className="text-slate-600 italic">Non défini</span>} />
                                  <InfoRow label="Membre depuis" value={fmt(a.createdAt)} />
                                </div>
                              </div>

                              {/* Filleuls */}
                              {a.totalReferrals > 0 && (
                                <div className="bg-slate-800/50 rounded-xl overflow-hidden">
                                  <div className="flex items-center justify-between px-3 py-2 border-b border-slate-700/50">
                                    <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                                      Filleuls ({a.totalReferrals})
                                    </p>
                                    {loadingRefs === a.id && <Spinner size={12} />}
                                  </div>
                                  {loadingRefs === a.id ? (
                                    <div className="flex justify-center py-4"><Spinner size={20} /></div>
                                  ) : referralsMap[a.id] ? (
                                    <div className="divide-y divide-slate-700/30">
                                      {referralsMap[a.id].map(r => {
                                        const statusCfg = {
                                          subscribed: { label: 'Abonné',  cls: 'bg-emerald-900/60 text-emerald-400 border-emerald-800' },
                                          registered: { label: 'Inscrit', cls: 'bg-sky-900/60 text-sky-400 border-sky-800' },
                                          churned:    { label: 'Parti',   cls: 'bg-slate-800 text-slate-500 border-slate-700' },
                                        }[r.status] ?? { label: r.status, cls: 'bg-slate-800 text-slate-500 border-slate-700' };
                                        return (
                                          <div key={r.id} className="flex items-center gap-3 px-3 py-2.5">
                                            <div className="w-7 h-7 rounded-lg bg-slate-700 flex items-center justify-center text-xs font-bold text-slate-400 shrink-0">
                                              {(r.referredName ?? r.referredEmail).charAt(0).toUpperCase()}
                                            </div>
                                            <div className="flex-1 min-w-0">
                                              <p className="text-xs font-semibold text-slate-300 truncate">
                                                {r.referredName ?? r.referredEmail}
                                              </p>
                                              <p className="text-[11px] text-slate-600 truncate">
                                                {r.referredName ? r.referredEmail + ' · ' : ''}{fmt(r.createdAt)}
                                                {r.subscribedAt ? ` → abonné ${fmt(r.subscribedAt)}` : ''}
                                              </p>
                                            </div>
                                            <div className="shrink-0 flex flex-col items-end gap-0.5">
                                              <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full border ${statusCfg.cls}`}>
                                                {statusCfg.label}
                                              </span>
                                              {r.plan && (
                                                <span className="text-[10px] text-slate-500 capitalize">{r.plan}</span>
                                              )}
                                            </div>
                                          </div>
                                        );
                                      })}
                                    </div>
                                  ) : null}
                                </div>
                              )}

                              {/* Note pause */}
                              {a.status === 'paused' && (
                                <div className="flex items-start gap-2 bg-amber-950/30 border border-amber-900/50 rounded-xl px-3 py-2.5 text-xs text-amber-300">
                                  <span className="mt-0.5 shrink-0">ℹ️</span>
                                  <span>Cet ambassadeur est en <strong>pause</strong> — son code ne génère plus de nouveaux filleuls, mais ses filleuls existants et leurs commissions <strong>restent actifs</strong>.</span>
                                </div>
                              )}

                              {/* Boutons d'action */}
                              <div className="flex flex-wrap gap-2 pt-1" onClick={e => e.stopPropagation()}>

                                {/* Pause / Réactiver */}
                                {a.status === 'active' ? (
                                  <button
                                    onClick={() => setConfirmPause(a)}
                                    className="text-xs font-bold px-3 py-1.5 rounded-xl border border-amber-800 text-amber-400 hover:bg-amber-950/40 transition-colors"
                                  >
                                    ⏸ Mettre en pause
                                  </button>
                                ) : a.status === 'paused' ? (
                                  <button
                                    onClick={() => quickStatus(a, 'active')}
                                    disabled={isBusy}
                                    className="text-xs font-bold px-3 py-1.5 rounded-xl border border-emerald-800 text-emerald-400 hover:bg-emerald-950/40 transition-colors disabled:opacity-50"
                                  >
                                    {saving === 'status-' + a.id ? <Spinner size={12} /> : '▶ Réactiver'}
                                  </button>
                                ) : (
                                  <button
                                    onClick={() => quickStatus(a, 'active')}
                                    disabled={isBusy}
                                    className="text-xs font-bold px-3 py-1.5 rounded-xl border border-emerald-800 text-emerald-400 hover:bg-emerald-950/40 transition-colors disabled:opacity-50"
                                  >
                                    ▶ Réactiver
                                  </button>
                                )}

                                {/* Modifier */}
                                <button
                                  onClick={() => openEdit(a)}
                                  className="text-xs font-bold px-3 py-1.5 rounded-xl border border-indigo-800 text-indigo-400 hover:bg-indigo-950/40 transition-colors"
                                >
                                  ✏️ Modifier
                                </button>

                                {/* Payer */}
                                {a.pendingAmount > 0 && (
                                  <button
                                    onClick={() => payAll(a)} disabled={isBusy}
                                    className="flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-xl border border-slate-700 text-amber-400 bg-amber-950/20 hover:bg-amber-950/40 transition-colors disabled:opacity-50"
                                  >
                                    {saving === 'pay-' + a.id ? <Spinner size={12} /> : null}
                                    💸 Marquer {a.pendingAmount.toFixed(2)} $ payé
                                  </button>
                                )}

                                {/* Désactiver (tout à la fin, moins visible) */}
                                {a.status !== 'inactive' && (
                                  <button
                                    onClick={() => quickStatus(a, 'inactive')}
                                    disabled={isBusy}
                                    className="text-xs font-bold px-3 py-1.5 rounded-xl border border-slate-700 text-slate-500 hover:text-red-400 hover:border-red-900 transition-colors ml-auto disabled:opacity-50"
                                  >
                                    ✕ Désactiver
                                  </button>
                                )}
                              </div>
                            </>
                          ) : (
                            /* ── Formulaire de modification ── */
                            <div className="space-y-4" onClick={e => e.stopPropagation()}>
                              <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Modifier {a.fullName}</p>

                              <div className="grid grid-cols-2 gap-3">
                                <div>
                                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                                    Commission %
                                  </label>
                                  <input
                                    type="number" min={1} max={100}
                                    value={editForm.commissionPct}
                                    onChange={e => setEditForm(p => ({ ...p, commissionPct: Number(e.target.value) }))}
                                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2.5 text-sm text-white outline-none focus:border-indigo-500 transition-colors"
                                  />
                                </div>
                                <div>
                                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                                    Statut
                                  </label>
                                  <select
                                    value={editForm.status}
                                    onChange={e => setEditForm(p => ({ ...p, status: e.target.value }))}
                                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2.5 text-sm text-white outline-none focus:border-indigo-500 transition-colors"
                                  >
                                    <option value="active">Actif</option>
                                    <option value="paused">Pausé</option>
                                    <option value="inactive">Inactif</option>
                                  </select>
                                </div>
                              </div>

                              <div>
                                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                                  Email Interac
                                </label>
                                <input
                                  value={editForm.paymentInfo}
                                  onChange={e => setEditForm(p => ({ ...p, paymentInfo: e.target.value }))}
                                  placeholder="interac@email.com"
                                  className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2.5 text-sm text-white outline-none focus:border-indigo-500 transition-colors placeholder:text-slate-600"
                                />
                              </div>

                              <div className="flex gap-2">
                                <button
                                  onClick={() => setEditingId(null)}
                                  className="px-4 py-2 text-xs font-bold rounded-xl border border-slate-700 text-slate-400 hover:bg-slate-800 transition-colors"
                                >
                                  Annuler
                                </button>
                                <button
                                  onClick={() => saveEdit(a.id)} disabled={saving === 'edit-' + a.id}
                                  className="flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-xl bg-indigo-700 hover:bg-indigo-600 text-white transition-colors disabled:opacity-50"
                                >
                                  {saving === 'edit-' + a.id ? <Spinner size={12} color="#fff" /> : null}
                                  Sauvegarder
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </motion.div>
              );
            })}
          </div>
        </section>

        {/* ── Invitations en attente ── */}
        {invitations.length > 0 && (
          <section>
            <h2 className="text-xs font-bold text-slate-600 uppercase tracking-widest mb-3">
              {invitations.length} invitation{invitations.length !== 1 ? 's' : ''} en attente
            </h2>
            <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden divide-y divide-slate-800/50">
              {invitations.map((inv, i) => (
                <motion.div key={inv.id}
                  initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: i * 0.05 }}
                  className="flex items-center gap-3 px-4 py-3.5"
                >
                  <img src={`https://api.dicebear.com/9.x/personas/svg?seed=${inv.email}`}
                    className="w-9 h-9 rounded-xl border border-slate-700 opacity-50 shrink-0" alt="" />

                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-white truncate">{inv.email}</p>
                    <p className="text-xs text-slate-500">
                      Invité le {fmt(inv.createdAt)} · {inv.commissionPct}% commission
                    </p>
                  </div>

                  <span className="hidden sm:inline-flex text-[11px] font-bold px-2 py-0.5 rounded-full border bg-amber-900/60 text-amber-400 border-amber-800 shrink-0">
                    ⏳ En attente
                  </span>

                  <div className="flex gap-2 shrink-0">
                    <button
                      onClick={() => resendInvitation(inv.email, inv.commissionPct)}
                      disabled={saving === 'resend-' + inv.email}
                      className="text-xs font-bold px-2.5 py-1.5 rounded-lg border border-indigo-800 text-indigo-400 hover:bg-indigo-950/40 transition-colors disabled:opacity-50"
                    >
                      {saving === 'resend-' + inv.email ? <Spinner size={10} /> : 'Renvoyer'}
                    </button>
                    <button
                      onClick={() => cancelInvitation(inv.id, inv.email)}
                      className="text-xs font-bold px-2.5 py-1.5 rounded-lg border border-red-900/60 text-red-400 hover:bg-red-950/40 transition-colors"
                    >
                      Annuler
                    </button>
                  </div>
                </motion.div>
              ))}
            </div>
          </section>
        )}
      </div>

      {/* ── Modal Invitation ── */}
      <AnimatePresence>
        {showInvite && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4"
            onClick={() => { setShowInvite(false); setInviteLink(''); }}
          >
            <motion.div initial={{ opacity: 0, scale: 0.96, y: 8 }} animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96 }}
              className="bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl w-full max-w-sm overflow-hidden"
              onClick={e => e.stopPropagation()}
            >
              <div className="px-6 pt-6 pb-4 border-b border-slate-800 flex items-start justify-between gap-4">
                <div>
                  <h2 className="font-black text-white text-lg">Inviter un ambassadeur</h2>
                  <p className="text-slate-500 text-xs mt-1">Un email est envoyé avec un lien d&apos;activation.</p>
                </div>
                <button onClick={() => { setShowInvite(false); setInviteLink(''); }}
                  className="w-7 h-7 flex items-center justify-center rounded-lg hover:bg-slate-800 text-slate-500 hover:text-white transition-colors">
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>

              <div className="px-6 py-5 space-y-4">
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">Email</label>
                  <input type="email" value={inviteForm.email}
                    onChange={e => setInviteForm(p => ({ ...p, email: e.target.value }))}
                    onKeyDown={e => e.key === 'Enter' && sendInvite()}
                    placeholder="prenom@email.com"
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-3 text-sm text-white outline-none focus:border-indigo-500 transition-colors placeholder:text-slate-600" />
                </div>
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">Commission</label>
                  <div className="relative">
                    <input type="number" min={1} max={100} value={inviteForm.commissionPct}
                      onChange={e => setInviteForm(p => ({ ...p, commissionPct: Number(e.target.value) }))}
                      className="w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-3 text-sm text-white outline-none focus:border-indigo-500 transition-colors pr-8" />
                    <span className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-500 text-sm font-bold">%</span>
                  </div>
                </div>

                {inviteLink && (
                  <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }}
                    className="bg-emerald-950/40 border border-emerald-900 rounded-xl px-4 py-3">
                    <p className="text-[11px] font-bold text-emerald-400 uppercase tracking-wide mb-1.5">✓ Invitation envoyée</p>
                    <div className="flex items-center gap-2">
                      <p className="text-xs font-mono text-emerald-300 flex-1 truncate">{inviteLink}</p>
                      <button onClick={() => { navigator.clipboard.writeText(inviteLink); setCopied(true); setTimeout(() => setCopied(false), 2000); }}
                        className="shrink-0 text-[11px] font-bold text-emerald-400 hover:text-white bg-emerald-900/60 hover:bg-emerald-800 px-2 py-1 rounded-lg transition-colors">
                        {copied ? '✓' : 'Copier'}
                      </button>
                    </div>
                  </motion.div>
                )}
              </div>

              <div className="px-6 pb-6 flex gap-2.5">
                <button onClick={() => { setShowInvite(false); setInviteLink(''); }}
                  className="flex-1 py-3 text-sm font-bold text-slate-400 bg-slate-800 hover:bg-slate-700 rounded-xl transition-colors">
                  Fermer
                </button>
                <button onClick={sendInvite} disabled={saving === 'invite'}
                  className="flex-1 py-3 text-sm font-bold text-white bg-red-600 hover:bg-red-700 rounded-xl transition-colors disabled:opacity-50 flex items-center justify-center gap-2">
                  {saving === 'invite' ? <><Spinner size={16} color="#fff" /> Envoi…</> : 'Envoyer →'}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Modal confirmation pause ── */}
      <AnimatePresence>
        {confirmPause && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4"
            onClick={() => setConfirmPause(null)}
          >
            <motion.div initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              className="bg-slate-900 border border-amber-900/60 rounded-2xl shadow-2xl w-full max-w-sm p-6 space-y-4"
              onClick={e => e.stopPropagation()}
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-900/40 border border-amber-800 flex items-center justify-center text-lg shrink-0">
                  ⏸
                </div>
                <div>
                  <h3 className="font-black text-white">Mettre en pause ?</h3>
                  <p className="text-slate-500 text-xs">{confirmPause.fullName}</p>
                </div>
              </div>

              <div className="bg-slate-800/60 rounded-xl px-4 py-3 text-xs text-slate-400 space-y-1.5 leading-relaxed">
                <p>✅ <strong className="text-slate-300">Ce qui reste actif :</strong> tous ses filleuls déjà inscrits et leurs commissions continuent de fonctionner normalement.</p>
                <p>⏸ <strong className="text-slate-300">Ce qui est suspendu :</strong> son code de parrainage ne génère plus de nouveaux filleuls jusqu'à la réactivation.</p>
              </div>

              <div className="flex gap-2">
                <button onClick={() => setConfirmPause(null)}
                  className="flex-1 py-2.5 text-sm font-bold text-slate-400 bg-slate-800 hover:bg-slate-700 rounded-xl transition-colors">
                  Annuler
                </button>
                <button
                  onClick={() => quickStatus(confirmPause, 'paused')}
                  disabled={saving === 'status-' + confirmPause.id}
                  className="flex-1 py-2.5 text-sm font-bold text-amber-400 border border-amber-800 hover:bg-amber-950/40 rounded-xl transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {saving === 'status-' + confirmPause.id ? <Spinner size={14} /> : '⏸ Confirmer la pause'}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
