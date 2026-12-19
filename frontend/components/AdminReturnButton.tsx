'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '../lib/auth-context';

// Bouton flottant visible uniquement par l'admin, hors de /admin, pour revenir au panneau admin.
export default function AdminReturnButton() {
  const { user } = useAuth();
  const pathname = usePathname() ?? '';
  if (user?.role !== 'admin' || pathname.startsWith('/admin')) return null;
  return (
    <Link href="/admin/dashboard"
      className="fixed bottom-4 left-4 z-[9999] flex items-center gap-2 px-3.5 py-2 rounded-full bg-slate-900/95 text-white text-xs font-bold shadow-lg ring-1 ring-red-500/60 hover:bg-red-600 transition-colors backdrop-blur"
      aria-label="Retour au panneau admin">
      <span>⚙️</span> Retour admin
    </Link>
  );
}
