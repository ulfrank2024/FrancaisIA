'use client';
import { useEffect } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { useRouter } from 'next/navigation';
import AdminNav from '../../../components/AdminNav';
import Spinner from '../../../components/Spinner';
import { useAuth } from '../../../lib/auth-context';

const PAGES = [
  { href: '/admin/preview-eo', icon: '🎤', title: 'Aperçu EO', desc: 'Expression orale telle que l’élève la voit', color: 'from-rose-500 to-pink-500',     border: 'hover:border-rose-700' },
  { href: '/admin/preview-ee', icon: '✍️', title: 'Aperçu EE', desc: 'Expression écrite telle que l’élève la voit', color: 'from-emerald-500 to-teal-500', border: 'hover:border-emerald-700' },
  { href: '/admin/preview-ce', icon: '📖', title: 'Aperçu CE', desc: 'Compréhension écrite telle que l’élève la voit', color: 'from-violet-500 to-purple-500', border: 'hover:border-violet-700' },
  { href: '/admin/bank-co',    icon: '🎧', title: 'Banque CO', desc: 'Questions de compréhension orale et leurs audios', color: 'from-sky-500 to-cyan-500', border: 'hover:border-sky-700' },
];

export default function AdminApercuPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!authLoading && user && user.role !== undefined && user.role !== 'admin') router.push('/dashboard');
  }, [user, authLoading, router]);

  if (authLoading) return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center"><Spinner size={40} /></div>
  );

  return (
    <div className="min-h-screen bg-slate-950 text-white flex flex-col md:flex-row">
      <AdminNav />
      <div className="flex-1 min-w-0 px-4 sm:px-6 pb-6 space-y-3">

        <div className="sticky top-14 md:top-0 z-30 -mx-4 sm:-mx-6 px-4 sm:px-6 pt-3 pb-2.5 bg-slate-950/95 backdrop-blur border-b border-slate-800/80">
          <h1 className="text-lg font-black leading-none">Aperçus 👁</h1>
          <p className="text-xs text-slate-500 mt-1">Voir les épreuves comme un élève et gérer la banque CO</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {PAGES.map((p, i) => (
            <motion.div key={p.href} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.06 }}>
              <Link href={p.href}
                className={`flex items-center gap-3 bg-slate-900 border border-slate-800 rounded-xl px-4 py-3.5 transition-colors group ${p.border}`}>
                <div className={`w-11 h-11 flex-shrink-0 rounded-lg bg-gradient-to-br ${p.color} flex items-center justify-center text-xl`}>{p.icon}</div>
                <div className="min-w-0 flex-1">
                  <div className="font-black text-sm text-white">{p.title}</div>
                  <div className="text-xs text-slate-500 truncate">{p.desc}</div>
                </div>
                <span className="text-slate-600 group-hover:text-slate-300 transition-colors">→</span>
              </Link>
            </motion.div>
          ))}
        </div>
      </div>
    </div>
  );
}
