'use client';
import { useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';
import { useAuth } from '@clerk/nextjs';
import { trackEvent, EVENTS } from '../lib/analytics';

// Pages admin et auth exclues du tracking
const EXCLUDED = ['/login', '/register', '/onboarding', '/admin', '/redirect'];

export default function PageTracker() {
  const pathname  = usePathname();
  const { userId } = useAuth();
  const lastPath  = useRef<string | null>(null);

  useEffect(() => {
    if (!pathname) return;
    if (pathname === lastPath.current) return;
    if (EXCLUDED.some(p => pathname.startsWith(p))) return;

    lastPath.current = pathname;

    trackEvent({
      userId:  userId ?? undefined,
      event:   EVENTS.PAGE_VIEW,
      page:    pathname,
      section: pathname.startsWith('/practice/') ? pathname.split('/')[2]?.toUpperCase() : undefined,
    });
  }, [pathname, userId]);

  return null;
}
