'use client';
import { useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
import { useAuth } from '@clerk/nextjs';

function getCookie(name: string): string | null {
  const match = document.cookie.match(new RegExp('(?:^|;\\s*)' + name + '=([^;]*)'));
  return match ? decodeURIComponent(match[1]) : null;
}

export default function RefTracker() {
  const params  = useSearchParams();
  const { userId, isLoaded } = useAuth();

  // Persist ref code from URL into cookie
  useEffect(() => {
    const code = params.get('ref');
    if (!code) return;
    const expires = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toUTCString();
    document.cookie = `ref_code=${encodeURIComponent(code.toUpperCase())};path=/;expires=${expires};SameSite=Lax`;
  }, [params]);

  // Once authenticated, register referral if unprocessed cookie exists
  useEffect(() => {
    if (!isLoaded || !userId) return;
    const code = getCookie('ref_code');
    if (!code) return;

    fetch('/api/ref/register', {
      method:  'POST',
      headers: { 'Content-Type': 'application/json' },
      body:    JSON.stringify({ refCode: code }),
    })
      .then(() => {
        // Clear cookie after successful registration
        document.cookie = 'ref_code=;path=/;expires=Thu, 01 Jan 1970 00:00:00 GMT';
      })
      .catch(() => {/* silent — retry next load */});
  }, [isLoaded, userId]);

  return null;
}
